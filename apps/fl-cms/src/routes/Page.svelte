<script lang="ts">
    import { link, routeParams } from '@keenmate/svelte-spa-router';
    import { combineLatest, map, shareReplay, switchMap } from 'rxjs';
    import type { Content } from '../lib/models/content.type';
    import { ContentService } from '../lib/stores/db/content.service';
    import { APP_TITLE } from "../app.info";
    import { createDocumentStore, createSchemaStore } from '../lib/stores/db/firestore.helper';
    import { fromRune } from '../lib/utils/rune.svelte';
    import List from '../lib/components/content/Collection.svelte';
    import Details from '../lib/components/content/Document.svelte';
    import PopupMenu from '../lib/components/ui/PopupMenu.svelte';

    type PathInfo = {
        type: 'Collection' | 'Document';
        schemaPath: string;
        path: string;
        id?: string;
    };

    const pathInfo$ = fromRune(() => routeParams<{ wild?: string }>()?.wild).pipe(
        map((wild) => parsePath(wild)),
        shareReplay({ bufferSize: 1, refCount: true }),
    );
    const documentStore$ = createDocumentStore<Content>(pathInfo$.pipe(map((p) => p?.path)));
    const schema$ = combineLatest([createSchemaStore(), pathInfo$]).pipe(
        switchMap(([store, info]) => store.getCollectionFromFullPath(info?.path)),
    );
    const contentService$ = combineLatest([documentStore$, schema$, pathInfo$]).pipe(
        map(([store, schema, path]) => new ContentService(store, schema, path?.id)),
    );

    let selectCollectionMenu = $state<PopupMenu>();

    function parsePath(wild: string | undefined): PathInfo | undefined {
        const segments = wild?.split('/') || [];
        if (wild && segments.length > 0) {
            const schemaPath = segments.filter((_, i) => i % 2 === 0).join('/');
            if (segments.length % 2 !== 0) {
                return {
                    type: 'Collection',
                    schemaPath,
                    path: wild,
                };
            }
            return {
                type: 'Document',
                schemaPath,
                id: segments.pop(),
                path: segments.join('/'),
            };
        }
    }
</script>

<svelte:head>
    <title>{APP_TITLE} | {$pathInfo$?.type}</title>
</svelte:head>

{#if $pathInfo$?.type === 'Collection'}
    <List schema$={schema$} {documentStore$}>
        {#snippet commands()}
        <span>
            <a
                role="button"
                href="/config/{$pathInfo$.schemaPath}"
                use:link={`/config/${$pathInfo$.schemaPath}`}
                class="icon clear"
                title="Edit schema"
            >
                <i class="bx bx-wrench"></i>
            </a>
        </span>
        {/snippet}
    </List>
{:else if $pathInfo$?.type === 'Document'}
    <Details {contentService$} path={`${$pathInfo$.path}/${$pathInfo$.id}`}>
        {#snippet commands()}
        <span>
            <a
                role="button"
                href="/config/{$pathInfo$.schemaPath}"
                use:link={`/config/${$pathInfo$.schemaPath}`}
                class="icon clear"
                title="Edit schema"
            >
                <i class="bx bx-wrench"></i>
            </a>
            {#if $schema$?.subcollections?.length}
            <button title="Select subcollection" class="icon clear" 
                onclick={(ev) => selectCollectionMenu?.showPopupMenu(ev)}>
                <i class="bx bx-list-ul"></i>
            </button>
            {/if}
        </span>
        {/snippet}
    </Details>

    <PopupMenu bind:this={selectCollectionMenu}>
        <div class="small popup-menu no-wrap y-flex">
        {#each $schema$?.subcollections || [] as col}
            <a
                role="button"
                href="/page/{$pathInfo$.path}/{$pathInfo$?.id}/{col.name}"
                use:link={`/page/${$pathInfo$.path}/${$pathInfo$?.id}/${col.name}`}
                class="icon clear"
                title="Edit schema"
            >
                <i class="bx bx-right-arrow-alt"></i> <span class="emphasis">{col.name}</span>
            </a>
        {/each}
        </div>
    </PopupMenu>
{/if}
