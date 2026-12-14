<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        open?: boolean;
        width?: string;
        height?: string;
        closable?: boolean;
        onclose?: () => void;
        children?: Snippet;
    }

    let { open = false, width = "auto", height = "", closable = true, onclose, children }: Props = $props();

    let modal = $state<HTMLDialogElement>();

    function closeModal() {
        if (closable) {
            onclose?.();
        }
    }

    function handleEscapeKey(event: KeyboardEvent) {
        if (event.key === 'Escape') {
            closeModal();
        }
    }

    $effect(() => {
        if (open) {
            modal?.showModal();
        } else {
            modal?.close();
        }
    });
</script>


<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog bind:this={modal} style:width={width} style:height={height} onclick={closeModal} onkeydown={handleEscapeKey}>
    {#if open}
    {#if closable}
    <div class="header x-flex-full">
        <button title="Close" class="clear" onclick={closeModal}>
            <i class="bx bx-x clear"></i>
        </button>
    </div>
    {/if}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="content" onclick={(ev) => ev.stopImmediatePropagation()}>
        {@render children?.()}
    </div>
    {/if}
</dialog>

<style>
    dialog {
        opacity: 0;
        transform: scale(0);

        position: fixed;
        display: flex;
        flex-direction: column;
        padding: 0;
        min-width: 18rem;
        max-height: calc(100% - 2rem);
        border-radius: 0.5rem;
        background-color: var(--color-bg-2);
        border: 1px solid var(--color-theme-2);
        box-shadow: 2px 2px 8px #00000080;
        transition: all 0.3s allow-discrete;
    }

    dialog[open] {
        opacity: 1;
        transform: scale(1);
    }

    dialog::backdrop {
        background-color: #00000000;
        transition: all 0.3s allow-discrete;
    }

    dialog[open]::backdrop {
        background-color: #00000080;
    }

    .header {
        position: absolute;
        top: 0;
        right: 0;
    }

    .header > button {
        padding: 0;
        font-size: x-large;
    }

    .content {
        display: flex;
        flex-direction: column;
        padding: 1rem;
        height: 100%;
        overflow: auto;
        transition: all 0.3s allow-discrete;
    }
</style>
