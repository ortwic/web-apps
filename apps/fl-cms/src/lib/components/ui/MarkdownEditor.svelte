<script lang="ts">
    import 'bytemd/dist/index.css';
    import { untrack } from 'svelte';
    import { Editor, Viewer } from 'bytemd'
    import ImageSelectDialog from '../media/ImageDialog.svelte';
    import { currentStorage$ } from '../../stores/storage/storage.service';
    import { imageSelectPlugin, resolveImagesPlugin } from '../../extensions/bytemd-images.plugins';
    import { purgeHtmlPlugin } from '../../extensions/bytemd-turndown.plugin';
    import { debounce } from '../../utils/input.helper';

    interface Props {
        value?: string;
        placeholder?: string;
        disabled?: boolean;
        mediaPath?: string;
        storeUrl?: boolean;
        debounceInMs?: number;
        onchanged?: (value: string) => void;
    }

    let {
        value = '',
        placeholder = '',
        disabled = false,
        mediaPath = '',
        storeUrl = false,
        debounceInMs = 500,
        onchanged,
    }: Props = $props();

    let showImageSelector = $state(false);
    let resolveSelection: ((path: string) => void) | undefined;

    const handleChange = debounce((value) => onchanged?.(value), untrack(() => debounceInMs));
    const viewerPlugins = [resolveImagesPlugin($currentStorage$)];
    const editorPlugins = [
        imageSelectPlugin(selectImage), 
        resolveImagesPlugin($currentStorage$),
        purgeHtmlPlugin()
    ];

    function selectImage(): Promise<string> {
        showImageSelector = true;

        return new Promise<string>((resolve) => {
            resolveSelection = resolve;
        });
    }

    function finishSelection(path: string) {
        showImageSelector = false;
        resolveSelection?.(path);
        resolveSelection = undefined;
    }
</script>


{#if disabled}
<div class="input">
    <Viewer {value} plugins={viewerPlugins}/>
</div>
{:else}
<Editor {value} {placeholder}
    plugins={editorPlugins} 
    on:change={({ detail }) => handleChange(detail['value'])}/>

<ImageSelectDialog open={showImageSelector} path={mediaPath}
    on:select={({ detail: item }) => finishSelection(storeUrl ? item.url : item.path)}
    on:close={() => finishSelection('')} />
{/if}