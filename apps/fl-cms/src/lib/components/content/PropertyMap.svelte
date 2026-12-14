<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { DocumentData } from 'firebase/firestore';
    import type { AnyProperty } from '../../packages/firecms_core/types/properties.simple';
    import type { UpdateArgs } from '../../models/schema.type';
    import {
        isFileType,
        isUrlProperty,
        isArrayProperty,
        isBlockSetProperty,
        mergeObject,
    } from '../../utils/content.helper';
    import { currentClientUser$ } from '../../stores/app.store';
    import { timestampToIsoDate } from '../../stores/db/firestore.helper';
    import Expand from '../ui/Expand.svelte';
    import MarkdownEditor from '../ui/MarkdownEditor.svelte';
    import TagEditor from '../ui/TagEditor.svelte';
    import Input from '../ui/Input.svelte';
    import CodeEditor from '../ui/CodeEditor.svelte';
    import Select from '../ui/Select.svelte';
    import ImageSelect from './ImageSelect.svelte';
    import SectionCards from './SectionCards.svelte';
    import DynamicMap from './DynamicMap.svelte';
    import PropertyMap from './PropertyMap.svelte';

    interface Props {
        document: DocumentData;
        properties: Record<string, AnyProperty> | undefined;
        onupdate?: (args: UpdateArgs) => void;
        commands?: Snippet;
    }

    let { document, properties, onupdate, commands }: Props = $props();

    const disabled = $derived(!$currentClientUser$);

    function isoToLocal(field: string) {
        try {
            const value = document[field];
            return timestampToIsoDate(value)?.slice(0, 16);
        } catch (error: any) {
            console.warn(`error parsing timestamp for field '${field}`, error.message);
        }
    }

    function update<T>(value: T, field: string, merge = true) {
        onupdate?.({ data: { [field]: value }, merge });
    }

    function updateInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }, field: string) {
        onupdate?.({ data: { [field]: event.currentTarget.value }, merge: true });
    }

    function updateNested(old: object, value: object, field: string, merge: boolean) {
        if (old !== value) {
            const data = { [field]: merge ? mergeObject(old, value) : value };
            onupdate?.({ data, merge });
        }
    }
</script>

{#if document && typeof properties === 'object'}
    <div class="x-flex-full"><span></span>{@render commands?.()}</div>
    <ul>
        {#each Object.entries(properties) as [field, prop]}
            <li title={prop.dataType}>
                {#if prop.dataType === 'map' && prop.keyValue}
                <DynamicMap record={document[field]} title={prop.name ?? field} columns={prop.keyValue}
                    onupdate={(map) => update(map, field, false)}
                />
                {:else if prop.dataType === 'map'}
                <Expand>
                    {#snippet header()}
                    <span class="emphasis no-wrap center">{prop.name ?? field}</span>
                    {/snippet}
                    <div class="input">
                        <PropertyMap
                            document={document[field]}
                            properties={prop.properties}
                            onupdate={({ data, merge }) => updateNested(document[field], data, field, merge)}
                        />
                    </div>
                </Expand>
                {:else if prop.dataType === 'string' && prop.markdown === true}
                    <label for="{field}">{prop.name ?? field}</label>
                    <MarkdownEditor
                        value={document[field] ?? ''}
                        {disabled}
                        placeholder={prop.name}
                        onchanged={(detail) => update(detail, field)}
                    />
                {:else}
                    <div class="grid">
                        <label for={field}>{prop.name ?? field}</label>
                        {#if isFileType(prop, 'image')}
                            <ImageSelect
                                value={document[field]}
                                alt={field}
                                storage={prop.storage}
                                disabled={disabled || prop.editable === false}
                                onchanged={(detail) => update(detail, field)}
                            />
                        {:else if prop.dataType === 'string' && prop.enumValues != undefined}
                            <Select
                                id={field}
                                value={document[field] ?? ''}
                                disabled={disabled || prop.editable === false}
                                options={prop.enumValues}
                                onchanged={(detail) => update(detail, field)}
                            />
                        {:else if isArrayProperty(prop, 'string')}
                            {#key document[field]}
                                <TagEditor
                                    labels={document[field] ?? []}
                                    onchange={(detail) => update(detail, field)}
                                />
                            {/key}
                        {:else if isArrayProperty(prop) || isBlockSetProperty(prop)}
                            <SectionCards
                                property={prop}
                                items={document[field]}
                                onchanged={({ data }) => update(data, field)}
                            />
                        {:else if prop.dataType === 'boolean'}
                            <input
                                type="checkbox"
                                id={field}
                                disabled={disabled || prop.editable === false}
                                checked={document[field] ?? false}
                                oninput={(ev) => updateInput(ev, field)}
                            />
                        {:else if isUrlProperty(prop)}
                            <Input
                                type="url"
                                id={field}
                                value={document[field]}
                                disabled={disabled || prop.editable === false}
                                onchanged={(detail) => update(detail, field)}
                            />
                        {:else if prop.dataType === 'string'}
                            <Input
                                type="text"
                                id={field}
                                disabled={disabled || prop.editable === false}
                                value={document[field] ?? ''}
                                onchanged={(detail) => update(detail, field)}
                            />
                        {:else if prop.dataType === 'number'}
                            <Input
                                type="number"
                                id={field}
                                disabled={disabled || prop.editable === false}
                                value={document[field] ?? ''}
                                onchanged={(detail) => update(detail, field)}
                            />
                        {:else if prop.dataType === 'date'}
                            <Input
                                type="datetime-local"
                                id={field}
                                disabled={disabled || prop.editable === false || !!prop.autoValue}
                                value={isoToLocal(field)}
                                onchanged={(detail) => update(detail, field)}
                            />
                        {:else}
                            <Expand>
                                {#snippet header()}<span class="emphasis no-wrap center">{prop.name ?? field}</span>{/snippet}
                                <CodeEditor
                                    value={document[field]}
                                    onchanged={(detail) => update(detail, field)}
                                />
                            </Expand>
                        {/if}
                    </div>
                {/if}
            </li>
        {/each}
    </ul>
{:else if !document}
    <h2 class="emphasis no-wrap">Missing data node ({document})</h2>
{:else}
    <h2 class="emphasis no-wrap">Unsupported data structure</h2>
    <pre>{JSON.stringify(document, null, 2)}</pre>
{/if}

<style>
    ul {
        list-style: none;
        padding: 0;
    }

    li {
        margin-bottom: 1em;
    }

    .grid {
        width: 30em;
        display: grid;
        grid-template-columns: 1fr 2fr;
        gap: 1rem;
    }

    .grid > .colspan {
        grid-column: 1 / span 2;
    }

    .indent {
        padding: 0.6em 0;
        text-indent: 0.6em;
        border-left: 0.4em solid var(--color-bg-1);
    }
</style>
