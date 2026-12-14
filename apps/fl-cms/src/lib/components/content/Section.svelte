<script lang="ts" generics="T extends CMSType">
    import type { Snippet } from 'svelte';
    import type { AnyProperty, CMSType, StringProperty } from '../../packages/firecms_core/types/properties.simple';
    import type { UpdateArgs } from "../../models/schema.type";
    import CodeEditor from '../ui/CodeEditor.svelte';
    import Expand from '../ui/Expand.svelte';
    import Input from '../ui/Input.svelte';
    import MarkdownEditor from '../ui/MarkdownEditor.svelte';
    import { isBlockSetProperty, isFileType, isUrlProperty, isMapProperty, isMarkdown, sortByOrder } from "../../utils/content.helper";
    import ImageSelect from './ImageSelect.svelte';
    import PropertyMap from "./PropertyMap.svelte";
    import SectionCards from './SectionCards.svelte';

    interface Props {
        open?: boolean;
        title?: string;
        type: string | undefined;
        value: T;
        property: AnyProperty;
        disabled?: boolean;
        onchanged?: (args: UpdateArgs<any>) => void;
        commands?: Snippet;
    }

    let { open = true, title = '', type, value, property, disabled = false, onchanged, commands }: Props = $props();

    const keyValueProperty: Record<string, StringProperty> = { key: { dataType: "string" }, value: { dataType: "string" } };

    function getProperties(prop: AnyProperty): Record<string, AnyProperty> {
        if (prop) {
            if (isMapProperty(prop)) {
                return prop.keyValue 
                    ? keyValueProperty 
                    : Object.fromEntries(sortByOrder(prop.properties as Record<string, AnyProperty>));
            }
            if (isBlockSetProperty(prop)) {
                return Object.fromEntries(sortByOrder(prop.oneOf?.properties as Record<string, AnyProperty>));
            }
        }
        return {};
    }

    function changed<U>(data: U, merge = true) {
        if (data !== undefined && data !== null) {
            onchanged?.({ data, merge });
        }
    }

</script>

<Expand {open}>
    {#snippet header()}
    <span class="x-flex-full">
        <span class="clear small emphasis">{title || type}</span>
        <div class="commands">
            {@render commands?.()}
        </div>
    </span>
    {/snippet}
    <div class="section">
        {#if typeof value === 'string' && isMarkdown(property)}
        <MarkdownEditor {value} placeholder={type} disabled={disabled || property.editable === false}
            onchanged={(detail) => changed(detail)} />
        {:else if typeof value === 'string' && isUrlProperty(property)}
        <Input type="url" {value} placeholder={type} disabled={disabled || property.editable === false} 
            onchanged={(detail) => changed(detail)} />
        {:else if typeof value === 'string' && isFileType(property, 'image')}
        <ImageSelect {value} alt={type} storage={property.storage} disabled={disabled || property.editable === false} 
            onchanged={(detail) => changed(detail)} />
        {:else if typeof value === 'string'}
        <Input type="text" {value} placeholder={type} disabled={disabled || property.editable === false} 
            onchanged={(detail) => changed(detail)} multiline={property?.dataType === 'string' ? property.multiline : false}/>
        {:else if Array.isArray(value)}
        <SectionCards {property} items={value} 
            onchanged={({ data, merge }) => changed(data, merge)}/>
        {:else if typeof value === 'object' && value !== null}
        <PropertyMap document={value} properties={getProperties(property)} 
            onupdate={({ data, merge }) => changed(data, merge)}/>
        {:else}
        <Expand>
            {#snippet header()}<span class="emphasis" title="Not implemented">
                Missing '{property?.dataType}' for {typeof value} type
            </span>{/snippet}
            <CodeEditor {value} onchanged={(detail) => changed(detail, false)} />
        </Expand>
        <Expand open={false}>
            {#snippet header()}<span class="emphasis">Details of '{property?.dataType}'</span>{/snippet}
            <CodeEditor value={property} />
        </Expand>
        {/if}
    </div>
</Expand>

<style lang="scss">
    .card {
        background-color: var(--color-bg-2);
        border: 1px solid var(--color-bg-0);
        padding: .2em .4em;

        .overlay {
            background-color: transparent;
        }
    }

    .commands {
        padding-right: .2em;
    }

</style>