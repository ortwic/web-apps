<script lang="ts">
    // Test stand-in for bytemd's Editor: exposes the image plugin action as a button.
    let { plugins = [], value = '' }: { plugins?: any[], value?: unknown, placeholder?: string } = $props();

    const editor = { replaceSelection: (text: string) => (document.body.dataset.inserted = text) };
</script>

<button id="insert-image" onclick={() => plugins.flatMap((p) => p.actions ?? []).at(0)?.handler.click({ editor })}>
    insert image
</button>
<span>{value}</span>
