<script lang="ts">
    import { tick, untrack } from "svelte";
    import { combineLatest, map, of, startWith, switchMap } from "rxjs";
    import type { Observable } from "rxjs";
    import type { StorageFile, StorageItem } from "../../models/storage.type";
    import { currentClientUser$ } from "../../stores/app.store";
    import { currentStorage$ } from "../../stores/storage/storage.service";
    import { confirmed } from "../../utils/input.helper";
    import Breadcrumb from "../ui/Breadcrumb.svelte";
    import Loading from "../ui/Loading.svelte";
    import Modal from "../ui/Modal.svelte";
    import Toolbar from "../ui/Toolbar.svelte";
    import ImagePreview from "./ImagePreview.svelte";
    import MediaList from "./MediaList.svelte";
    import MediaGrid from "./MediaGrid.svelte";
    import { preventDefault } from "../../utils/event.helper";

    type ViewMode = 'list' | 'grid';

    interface Props {
        path?: Observable<string>;
        onfolderchange?: (path: string) => void;
        onfileselect?: (file: StorageFile) => void;
    }

    let { path = of(''), onfolderchange, onfileselect }: Props = $props();

    const disabled = $derived(!$currentClientUser$);

    let viewMode = $state<ViewMode>('list');
    let preview = $state.raw<StorageFile | undefined>();
    let upload = $state<HTMLInputElement>();
    let prompt = $state<HTMLInputElement>();
    let promptVisible = $state(false);

    // items and loading state come as one value, so the stream never has to write component state
    const listing$ = combineLatest([currentStorage$, untrack(() => path)]).pipe(
        switchMap(([storage, path]) => storage.listAll(path).pipe(
            map((items) => ({ items, isLoading: false })),
            startWith({ items: [] as StorageItem[], isLoading: true })
        ))
    );
    const items = $derived($listing$?.items ?? []);
    const isLoading = $derived($listing$?.isLoading ?? true);

    async function folderClicked(path: string) {
        onfolderchange?.(path);
    }

    async function fileClicked(item: StorageItem) {
        onfileselect?.(await withUrl(item));
    }

    async function withUrl(item: StorageItem): Promise<StorageFile> {
        const url = await $currentStorage$.getFileUrl(item.path);
        return { ...item, url };
    }

    function toggleViewMode() {
        viewMode = viewMode === 'list' ? 'grid' : 'list';
    }

    async function previewClicked(item: StorageItem) {
        preview = await withUrl(item);
    }

    function deleteClicked(item: StorageItem) {
        if (confirm('Delete?')) {
            $currentStorage$.deleteFile(item.path);
        }
    }

    async function showPrompt() {
        promptVisible = true;
        
        await tick();
        prompt?.focus();
    }

    function createFolder(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
        $currentStorage$.createFolder($path, event.currentTarget.value);
        promptVisible = false;
    }

    function selectFile() {
        // ensure onchange fires for same file again
        if (upload) {
            upload.value = '';
            upload.click();
        }
    }

    async function uploadFile() {
        if (upload?.files?.length) {
            const file = upload.files[0];
            await $currentStorage$.uploadFile($path, file);
        }
    }
</script>

<header>
    <Toolbar width="100%">
        <span class="no-wrap">
            <button {disabled} class="icon clear" title="Create folder"
                onclick={preventDefault(showPrompt)}>
                <i class="bx bx-folder-plus"></i>
            </button>
            <button {disabled} class="icon clear" title="Upload file"
                onclick={preventDefault(selectFile)}>
                <i class="bx bx-upload"></i>
            </button>
            <button
                class="icon clear"
                title="Toggle to {viewMode === 'list' ? 'grid' : 'list'} view"
                onclick={toggleViewMode}>
                <i class="bx bx-{viewMode === 'list' ? 'grid-alt' : 'list-ul'}"></i>
            </button>
        </span>
        {#snippet title()}
        <span>
            <Breadcrumb
                path={$path}
                rootLabel="Media"
                onnavigate={(path) => folderClicked(path)} />
        </span>
        {/snippet}
    </Toolbar>
</header>

<section class="content-64">
    <Loading {isLoading} title={$path}>
        {#if viewMode === 'list'}
            <MediaList
                {items}
                onfolderclick={folderClicked}
                onfileclick={fileClicked}
                onpreviewclick={previewClicked}
                ondeleteclick={deleteClicked} />
        {:else}
            <MediaGrid
                {items}
                onfolderclick={folderClicked}
                onfileclick={fileClicked}
                onpreviewclick={previewClicked}
                ondeleteclick={deleteClicked} />
        {/if}
    </Loading>
</section>

<ImagePreview src={preview?.url} name={preview?.name} onclose={() => preview = undefined} />

<Modal open={promptVisible} width="12em" onclose={() => promptVisible = false}>
    <p>
        <label for="folder-prompt">Enter folder name</label>
    </p>
    <input
        id="folder-prompt"
        type="text"
        bind:this={prompt}
        placeholder="Folder name"
        onkeyup={(ev) => confirmed(ev) && createFolder(ev)} />
</Modal>

<input type="file" bind:this={upload} onchange={uploadFile} accept="image/*" />

<style lang="scss">

    input[type="file"] {
        display: none;
    }
</style>