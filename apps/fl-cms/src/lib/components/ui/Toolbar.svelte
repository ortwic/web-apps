<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        width?: string;
        showNav?: boolean;
        children?: Snippet;
        title?: Snippet;
    }

    let { width = 'auto', showNav = false, children, title }: Props = $props();
</script>

<section class="toolbar x-flex-full" style:width>
    <span class="corner">
        {#if showNav}
        <button title="Back" disabled={!history.length} class="icon clear" onclick={() => history.back()}>
            <i class="bx bx-arrow-back"></i>
        </button>
        {/if}
        {@render children?.()}
    </span>
    <h2 class="emphasis">
        {@render title?.()}
    </h2>
    <span class="corner"></span>
</section>

<style>
    .toolbar > .corner {
        padding: 0 .8rem;
        min-width: 10%;
    }
</style>
