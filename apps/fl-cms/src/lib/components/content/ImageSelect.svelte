<script lang="ts">
    import { from, of } from "rxjs";
    import type { StorageConfig } from "../../packages/firecms_core/types/properties.simple";
    import type { StorageFile } from "../../models/storage.type";
    import { currentStorage$ } from "../../stores/storage/storage.service";
    import { isRelativeUrl } from "../../utils/string.helper";
    import ImageDialog from "../media/ImageDialog.svelte";
    import Input from "../ui/Input.svelte";
    
    interface Props {
        value: string;
        storage?: StorageConfig;
        disabled?: boolean;
        alt?: string;
        onchanged?: (value: string) => void;
    }

    let { value, storage, disabled = false, alt = '', onchanged }: Props = $props();

    // follows `value`, but shows a selection right away
    let shown = $derived(value);
    let open = $state(false);

    const url$ = $derived(isRelativeUrl(shown) ? from($currentStorage$.getFileUrl(shown)) : of(shown));
    
    function showDialog() {
        if (!disabled) {
            open = true;
        }
    }

    function select(storage: StorageConfig, item?: StorageFile) {
        if (item) {
            shown = item.url;
            onchanged?.(storage.storeUrl ? item.url : item.path);
        } else {
            shown = '';
            onchanged?.('');
        }
        open = false;
    }

    function update(url: string) {
        shown = url;
        onchanged?.(url);
    }
</script>

{#if storage}
<button title="Select image" {disabled} onclick={showDialog}>
    {#if shown}
    <img src={$url$} {alt} class="preview" />
    {:else}
    <span>None</span>
    {/if}
</button>

<ImageDialog {open} path={`${storage?.storagePath}`} value={$url$} onclose={() => open = false}
    onselect={(item) => select(storage, item)} onremove={() => select(storage)}/>
{:else}
<span>
    {#if shown}
    <img src={shown} {alt} class="preview" />
    <Input type="url" value={shown} placeholder={alt} onchanged={(detail) => update(detail)}/>
    {:else}
    <span>None</span>
    {/if}
</span>
{/if}

<style lang="scss">
    button {
        padding: 0;
    }
</style>