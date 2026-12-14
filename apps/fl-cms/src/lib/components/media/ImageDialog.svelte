<script lang="ts">
    import { untrack } from "svelte";
    import { BehaviorSubject } from "rxjs";
    import Modal from "../ui/Modal.svelte";
    import Toolbar from "../ui/Toolbar.svelte";
    import type { StorageFile } from "../../models/storage.type";
    import { confirmed } from "../../utils/input.helper";
    import MediaBrowser from "./MediaBrowser.svelte";

    interface Props {
        path: string | undefined;
        value?: string | null;
        name?: string;
        open?: boolean;
        onselect?: (file: StorageFile) => void;
        onremove?: () => void;
        onclose?: () => void;
    }

    let { path, value = '', name = '', open = false, onselect, onremove, onclose }: Props = $props();

    const urlSubject = new BehaviorSubject(untrack(() => path) ?? '');
    const url$ = urlSubject.asObservable();
</script>

<Modal {open} onclose={() => onclose?.()}>
    <div class="x-grid">
        {#if value}
        <img src="{value}" class="preview" alt="{name}" />
        {:else}
        <button class="preview">None</button>
        {/if}
        <span class="y-grid">
            <Toolbar width="100%">
                <button class="icon clear" title="Remove" onclick={() => onremove?.()}>
                    <i class="bx bx-trash"></i>
                </button>
                {#snippet title()}
                <span>Select image from library</span>
                {/snippet}
            </Toolbar>
            <textarea title="Image URL" onkeyup={(ev) => confirmed(ev) && onremove?.()}>{value}</textarea>
        </span>
        <div class="colspan">
            <MediaBrowser path={url$} 
                onfileselect={(file) => onselect?.(file)}
                onfolderchange={(url) => urlSubject.next(url)} />
        </div>
    </div>
</Modal>

<style lang="scss">
    .preview {
        min-width: 12em;
    }

    .x-grid {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 1rem;

        .colspan {
            grid-column: 1 / span 2;
        }
    }

    .y-grid {
        display: grid;
        grid-template-rows: auto 1fr;
        gap: 1rem;
    }
</style>