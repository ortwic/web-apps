<script lang="ts">
    // Test stand-in for bytemd's Editor: exposes the image plugin action as a button.
    export let plugins: any[] = [];
    export let value = '';
    export const placeholder = '';

    const editor = { replaceSelection: (text: string) => (document.body.dataset.inserted = text) };
</script>

<button id="insert-image" on:click={() => plugins.flatMap((p) => p.actions ?? []).at(0)?.handler.click({ editor })}>
    insert image
</button>
<span>{value}</span>
