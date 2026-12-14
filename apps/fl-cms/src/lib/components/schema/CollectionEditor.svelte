<script lang="ts">
    import { untrack, type Snippet } from 'svelte';
    import { switchMap } from 'rxjs';
    import { push } from '@keenmate/svelte-spa-router';
    import type { Properties } from '../../packages/firecms_core/types/properties.simple';
    import { templates } from '../../schema/predefined-collections';
    import type { Collection, Entity } from '../../models/schema.type';
    import { currentClientUser$ } from '../../stores/app.store';
    import { createSchemaStore, createDocumentStore } from '../../stores/db/firestore.helper';
    import { showError, showInfo } from '../../stores/notification.store';
    import Expand from '../ui/Expand.svelte';
    import PopupMenu from '../ui/PopupMenu.svelte';
    import Toolbar from '../ui/Toolbar.svelte';
    import CodeEditor from '../ui/CodeEditor.svelte';
    import Breadcrumb from '../ui/Breadcrumb.svelte';
    
    // TODO this auto generated schema is yet too complex for codemirror-json-schema lib to interpret!
    // import schema from '../../schema/generated/property-record.schema.json';
    import schema from '../../schema/generated/property-claude-ai.schema.json';

    interface Props {
        item: Collection;
        commands?: Snippet;
    }

    let { item, commands }: Props = $props();

    let dirty = $state(false);
    // raw: handed over to CodeMirror and Firebase, which must not get proxies
    let properties = $state.raw(untrack(() => item.properties || {}));
    let templateMenu = $state<PopupMenu>();
    let validationMessages = $state.raw<string[]>([]);

    const disabled = $derived(!$currentClientUser$);

    const schemaStore$ = createSchemaStore();
    const service = createDocumentStore(untrack(() => item.path));
    const documents = service.pipe(switchMap(s => s.getDocuments()));

    async function saveCollection() {
        try {
            await $schemaStore$.updateProperties(item, false);
            showInfo(`${item.path} saved`);
            dirty = false;
            if (window.history.length) {
                window.history.back();
            }
        } catch (error) {
            showError(`${error}`);
        }
    }
        
    async function appendInferredPropsFromData(documents: Entity[]) {
        const { buildEntityProperties } = await import('../../schema/inference.helper');
        properties = { 
            ...item.properties, 
            ...await buildEntityProperties(documents) 
        };
        item.properties = properties;
    }

    function loadTemplate(key: string) {
        properties = templates[key].properties;
        item.properties = properties;
        dirty = true;
    }

    function setProperties<T>(props: T) {
        item.properties = props as Properties;
        validationMessages = [];
        dirty = true;
    }
</script>

<header>
    <Toolbar showNav={true}>
        <button disabled={disabled || !dirty} title="Save properties" class="icon clear" onclick={saveCollection}>
            <i class="bx bx-save hl"></i>
        </button>
        <button title="From templates" class="icon clear" onclick={(ev) => templateMenu?.showPopupMenu(ev)}>
            <i class="bx bxs-box"></i>
        </button>
        <button title="Infer from data" class="icon clear" disabled={!!item.parent} onclick={() => appendInferredPropsFromData($documents)}>
            <i class="bx bxs-magic-wand"></i>
        </button>
        {@render commands?.()}
        {#snippet title()}
        <span>
            <Breadcrumb path={item.path} rootPath="/config" onnavigate={(path) => push(`/${path}`)} />
        </span>
        {/snippet}
    </Toolbar>
</header>

<div class="input">
    <CodeEditor value={properties} {schema}
        onchanged={(detail) => setProperties(detail)} 
        onerror={(detail) => validationMessages = [detail]} />
</div>

<div class="validation">
    <Expand open={!!validationMessages.length}>
        {#snippet header()}<span class="emphasis">Validation output</span>{/snippet}
        <textarea readonly>{validationMessages.join('\n')}</textarea>
    </Expand>
</div>

<PopupMenu bind:this={templateMenu}>
    <div class="small popup-menu y-flex">
        <div class="center emphasis" style="margin:.4em .8em">&mdash; Load &mdash;</div>
        {#each Object.keys(templates) as key}
            <button class="btn" onclick={() => loadTemplate(key)}>
                <span class="emphasis"> {key}</span>
            </button>
        {/each}
    </div>
</PopupMenu>

<style lang="scss">
    .input {
        min-height: 12em;
    }

    .validation {
        position: sticky;
        left: 0;
        right: 0;
        bottom: 0;
        max-height: 30%;
        background-color: var(--color-bg-2);
        border: 1px solid var(--color-bg-0);

        textarea {
            white-space: pre;
            overflow-wrap: normal;
            width: calc(100% - 2.6em);
            min-height: 12em;
            height: 100%;
        }
    }
</style>