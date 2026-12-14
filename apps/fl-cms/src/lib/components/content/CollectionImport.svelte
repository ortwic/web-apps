<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { Entity } from '../../models/schema.type';
    import { showError } from '../../stores/notification.store';
    import { parseDocument as parseDocs } from '../../utils/parse-doc.helper';
    import CodeEditor from '../ui/CodeEditor.svelte';
    import DropZone from '../ui/DropZone.svelte';
    import Modal from '../ui/Modal.svelte';
    import Toolbar from '../ui/Toolbar.svelte';

    const ACCEPTED_FORMATS = ['application/json', 'application/yaml', 'application/yml', 'text/yaml', 'text/yml'];

    interface Props {
        onconfirmed?: (documents: Entity[]) => void;
        children?: Snippet;
    }

    let { onconfirmed, children }: Props = $props();
    
    export function showSelectFile() {
        // ensure onchange fires for same file again
        if (uploadInput) {
            uploadInput.value = '';
            uploadInput.click();
        }
    }

    let open = $state(false);
    let uploadInput = $state<HTMLInputElement>();
    let rawContent = '';
    let fileName = '';
    let idFromKey = $state('name');
    // raw: the objects are handed over to Firestore and must not be proxies
    let importData = $state.raw<Entity[] | null>(null);
    let importWarnings = $state.raw<string[] | undefined>();
    let errorMessage = $state<string | undefined>();
    
    async function handleImportClick() {
        if (uploadInput?.files?.length) {
            const file = uploadInput.files[0];
            showValidationDialog(await file.text(), file);
        }
    }

    function showValidationDialog(content: string, file: File) {
        open = true;
        rawContent = content;
        fileName = file.name;
        processData();
    }

    function processData() {
        const { doc, warnings, error } = parseDocs<Entity>(rawContent, fileName, idFromKey.split(','));
        if (!error) {
            importWarnings = warnings;
            importData = doc;
            return;
        }

        showError(`Failed to parse file ${fileName}: ${error}`);
    }
    
    async function importDocuments() {
        if (!importData?.length) {
            showError("No data to import");
            return;
        }

        try {
            onconfirmed?.(importData);
        } catch (error: any) {
            showError("Failed to import documents:", error.message);
        } finally {
            close();
        }
    }

    function close() {
        open = false;
        rawContent = '';
        importData = null;
    }
</script>

<DropZone ondrop={(d) => showValidationDialog(d.data, d.file)} accept={ACCEPTED_FORMATS}>
    {@render children?.()}
</DropZone>

<Modal {open} width="100%" onclose={close}>
    {#if importData}
    <Toolbar>
        {#snippet title()}<span>Import</span>{/snippet}
        {#if errorMessage}
        <span>{errorMessage}</span>
        {:else}
        <button onclick={importDocuments}>
            <i class="bx bx-check"></i> Confirm
        </button>
        <span title="Id from fields (multiple fields separated by comma)">
            <label for="idFromKey">Id from </label>
            <input bind:value={idFromKey} type="text" onchange={processData} />
        </span>
        {/if}
    </Toolbar>
    {#if importWarnings?.length}
        {#each importWarnings as warning}
        <div class="warn">{warning}</div>
        {/each}
    {/if}
    <div class="input">
        <CodeEditor value={importData} onerror={(detail) => errorMessage = detail} />
    </div>
    {/if}
</Modal>

<input type="file" bind:this={uploadInput} onchange={handleImportClick} 
    accept=".json,.yaml,.yml,{ACCEPTED_FORMATS.join(',')}" />


<style>
    input[type="file"] {
        display: none;
    }

    .input {
        padding: 0;
        height: calc(100% - 3.8rem);
        overflow: auto;
    }

    .warn {
        padding: 1em;
        width: 100%;
        text-align: center;
        color: white;
        background-color: var(--color-theme-2);
    }
</style>