<script lang="ts" generics="T extends CMSType">
    import { flip } from "svelte/animate";
    import type { AnyProperty, CMSType, Properties } from "../../packages/firecms_core/types/properties.simple";
    import type { SectionType } from "../../models/content.type";
    import type { UpdateArgs } from "../../models/schema.type";
    import { arrayPropertyToMapProperty, defaultValueByType, isArrayProperty, isBlockSetProperty, mergeObject } from "../../utils/content.helper";
    import { withKey } from "../../utils/input.helper";
    import Loading from "../ui/Loading.svelte";
    import PopupMenu from '../ui/PopupMenu.svelte';
    import Section from "./Section.svelte";

    interface Props {
        title?: string;
        items: T[];
        property: AnyProperty;
        disabled?: boolean;
        onchanged?: (args: UpdateArgs<T[]>) => void;
    }

    let { title = '', items, property, disabled = false, onchanged }: Props = $props();

    let addElementMenu = $state<PopupMenu>();

    const repeatProperty = $derived(isArrayProperty(property) && property.of);
    const blockSetProperties = $derived(isBlockSetProperty(property) && property.oneOf?.properties);
    function resolveProperty(item: any): AnyProperty {
        const record = blockSetProperties as Properties<any>;
        if (isTyped(item) && record && record[item.type]) {
            return record[item.type];
        } else {
            return repeatProperty as AnyProperty;
        }
    }

    function isTyped(item: any): item is SectionType {
        return typeof item === 'object' && 'type' in item && 'value' in item;
    }

    // `items` is never modified here: the view only shows what comes back from the store,
    // so that a change which was not saved does not look like it was.
    function addElement(event: MouseEvent, type?: string) {
        if (items) {
            if (blockSetProperties) {
                if (type !== undefined) {
                    const prop = resolveProperty({ type, value: null });
                    const value = defaultValueByType(prop) as T;
                    changed([...items, { type, value, __id: Date.now() } as unknown as T]);
                } else {
                    addElementMenu?.showPopupMenu(event);
                }
            } else {
                const prop = resolveProperty({ type, value: null });
                const value = defaultValueByType(prop) as T;
                if (typeof value === 'object') {
                    changed([...items, { ...value, __id: Date.now() }]);
                } else {
                    changed([...items, value]);
                }
            }
        }
    }

    function updateElement({ data }: UpdateArgs<T>, index: number, type?: string) {
        if (items) {
            if (type && blockSetProperties) {
                const value = mergeObject((items[index] as SectionType).value, data);
                changed(items.toSpliced(index, 1, { type, value } as unknown as T));
            } else {
                const value = mergeObject(items[index], data) as T;
                changed(items.toSpliced(index, 1, value));
            }
        }
    }

    function removeElement(index: number) {
        if (items) {
            changed(items.toSpliced(index, 1));
        }
    }

    function swap(from: number, to: number) {
        if (items && to >= 0 && to < items.length) {
            const next = items.toSpliced(from, 1, items[to]);
            next[to] = items[from];
            changed(next);
        }
    }

    function changed(data: T[], merge = true) {
        if (data !== undefined && data !== null) {
            onchanged?.({ data, merge });
        }
    }
</script>


<Loading isLoading={!items} title={title}>
    <div class="x-flex">
        <!-- Using a key-value map here is a bad configuration. A key-value map is already dynamic, so need for an array. -->
        {#each withKey(items) as { item, key }, i (key)}
        <div class="card" animate:flip={{ duration: 300 }}>
            {#if isTyped(item)}
            <Section value={item.value as CMSType} {disabled} {title} 
                property={resolveProperty(item)} type={item.type}
                onchanged={(args) => updateElement(args, i, item.type)}>
                {#snippet commands()}
                <div>
                    <button class="icon clear" {disabled} title="Move up"
                        onclick={() => swap(i, i - 1)}>
                        <i class="bx bx-up-arrow"></i>
                    </button>
                    <button class="icon clear" {disabled} title="Move down"
                        onclick={() => swap(i, i + 1)}>
                        <i class="bx bx-down-arrow"></i>
                    </button>
                    <button title="Remove" class="icon clear" {disabled} onclick={() => removeElement(i)}>
                        <i class="bx bx-x"></i>
                    </button>
                </div>
                {/snippet}
            </Section>
            {:else}
            <Section value={item} {disabled} {title} 
                property={resolveProperty(item)} type="#{i + 1}"
                onchanged={(args) => updateElement(args, i)}>
                {#snippet commands()}
                <div>
                    <button class="icon clear" {disabled} title="Move up"
                        onclick={() => swap(i, i - 1)}>
                        <i class="bx bx-up-arrow"></i>
                    </button>
                    <button class="icon clear" {disabled} title="Move down"
                        onclick={() => swap(i, i + 1)}>
                        <i class="bx bx-down-arrow"></i>
                    </button>
                    <button title="Remove" class="icon clear" {disabled} onclick={() => removeElement(i)}>
                        <i class="bx bx-x"></i>
                    </button>
                </div>
                {/snippet}
            </Section>
            {/if}
        </div>
        {/each}
        <div class="card new y-flex">
            <span></span>
            <button title="Add element" class="icon clear" {disabled} onclick={(ev) => addElement(ev)}>
                <i class="bx bx-plus"></i>
            </button>
            <span></span>
        </div>
    </div>
</Loading>

<PopupMenu bind:this={addElementMenu}>
    <div class="small popup-menu y-flex" title="Add a new element">
        <div class="center emphasis" style="margin:.4em .8em">&mdash; Add &mdash;</div>
        {#each Object.keys(arrayPropertyToMapProperty(property)) as type}
            <button class="btn" {disabled} onclick={(ev) => addElement(ev, type)}>
                <span class="emphasis"> {type}</span>
            </button>
        {/each}
    </div>
</PopupMenu>

<style>
    .card.new {
        margin: 1em;
        border: 0;
    }
</style>