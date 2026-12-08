<script lang="ts">
    import MediaBrowser from '../../lib/components/media/MediaBrowser.svelte';

    // Test host: component events can't be observed from outside in Svelte 5 ($on is gone).
    export let onSelect: (detail: unknown) => void;
</script>

<MediaBrowser on:fileSelect={({ detail }) => onSelect(detail)} />
