<script lang="ts">
    import type { StorageItem } from "../../models/storage.type";
    import { preventDefault } from "../../utils/event.helper";

    interface Props {
        items?: StorageItem[];
        onfolderclick?: (path: string) => void;
        onfileclick?: (item: StorageItem) => void;
        onpreviewclick?: (item: StorageItem) => void;
        ondeleteclick?: (item: StorageItem) => void;
    }

    let { items = [], onfolderclick, onfileclick, onpreviewclick, ondeleteclick }: Props = $props();
</script>

<div class="grid">
    {#each items as item (item.path)}
    {#if item.type !== 'file'}
    <span class="no-wrap colspan">
        <i class="bx bx-{item.type === 'virtual' ? 'folder-plus' : 'folder'}"></i> 
        <a href="#/" onclick={preventDefault(() => onfolderclick?.(item.path))}>{item.name}</a>
    </span>
    {:else}
    <span class="no-wrap">
        <i class="bx bx-file"></i> 
        <a href="#/" onclick={preventDefault(() => onfileclick?.(item))}> {item.name}</a>
    </span>
    <span>
        <button title="Preview" class="icon clear" onclick={preventDefault(() => onpreviewclick?.(item))}>
            <i class="bx bx-search"></i>
        </button>
        <button title="Delete" class="icon clear" onclick={preventDefault(() => ondeleteclick?.(item))}>
            <i class="bx bx-trash"></i>
        </button>
    </span>
    {/if}
    {/each}
</div>

<style lang="scss">
    .grid {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 0 1rem;

        .colspan {
            grid-column: 1 / span 2;
        }
    }
</style>