<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        isLoading?: boolean;
        title: string;
        overlay?: boolean;
        children?: Snippet;
    }

    let { isLoading = true, title, overlay = false, children }: Props = $props();
</script>

{#if !isLoading || overlay}
{@render children?.()}
{/if}

{#if isLoading}
<div id="loader" class="overlay" title="Loading {title}">
    <i class="bx bx-loader bx-spin"></i>
</div>
{/if}

<style>
    div {
        position: absolute;
        top: 20%;
        left: 0;
        right: 0;
        text-align: center;
    }
</style>