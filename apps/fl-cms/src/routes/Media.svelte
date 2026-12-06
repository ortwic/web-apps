<script lang="ts">
    import { routeParams, push } from '@keenmate/svelte-spa-router';
    import { APP_TITLE } from '../app.info';
    import MediaBrowser from '../lib/components/media/MediaBrowser.svelte';
    import ImagePreview from '../lib/components/media/ImagePreview.svelte';
    import type { StorageFile } from '../lib/models/storage.type';
    import { fromRune } from '../lib/utils/rune.svelte';

    const path = fromRune(() => routeParams<{ wild?: string }>()?.wild ?? '');

    let preview = $state<StorageFile>();
</script>

<svelte:head>
    <title>{APP_TITLE} | Media</title>
</svelte:head>

<MediaBrowser
    {path}
    on:folderChange={({ detail }) => push(`/media/${detail}`)}
    on:fileSelect={({ detail }) => (preview = detail)}
/>

<ImagePreview src={preview?.url} name={preview?.name} />
