<script lang="ts">
    import '../../../styles/tabulator.css';
    import yaml from 'js-yaml';
    import { onDestroy, untrack, type Snippet } from 'svelte';
    import { push } from '@keenmate/svelte-spa-router';
    import { combineLatest, firstValueFrom, map, Observable, of, shareReplay, switchMap } from 'rxjs';
    import { createTable, appendColumnSelectorMenu } from '@web-apps/svelte-tabulator';
    import type { CellComponent, ColumnComponent, Options, TableView } from '@web-apps/svelte-tabulator';
    import { createDefault } from '../../utils/content.helper';
    import type { Entity, Collection } from '../../models/schema.type';
    import { currentClientUser$ } from '../../stores/app.store';
    import { DocumentStore } from '../../stores/db/document.service';
    import { timestampToIsoDate } from '../../stores/db/firestore.helper';
    import { createDocumentSource } from '../../stores/data-source.store';
    import type { DocumentSourceOptions } from '../../stores/data-source.types';
    import { showError, showInfo } from '../../stores/notification.store';
    import { prepareColumnDefinitions } from '../../utils/column.helper';
    import Breadcrumb from '../ui/Breadcrumb.svelte';
    import Toolbar from '../ui/Toolbar.svelte';
    import Loading from '../ui/Loading.svelte';
    import Modal from '../ui/Modal.svelte';
    import PopupMenu from '../ui/PopupMenu.svelte';
    import CollectionImport from './CollectionImport.svelte';
    
    interface Props {
        schema$?: Observable<Collection | null>;
        documentStore$: Observable<DocumentStore<Entity>>;
        commands?: Snippet;
    }

    let { schema$ = of<Collection | null>(null), documentStore$, commands }: Props = $props();

    // both streams are wired up once, later values arrive through them
    const schemaSource$ = untrack(() => schema$);
    const storeSource$ = untrack(() => documentStore$);

    let moreMenu = $state<PopupMenu>();

    // for adding entries
    let showAddEntry = $state(false);
    let newEntryId = $state('');

    let collectionImport = $state<CollectionImport>();
    let deleteRowsHandler = () => {};
    
    // for pagination
    let initialized = $state(false);
    let headerEl = $state<HTMLElement>();

    const disabled = $derived(!$currentClientUser$);

    const INFINITE_SCROLL_THRESHOLD_PX = 400;
    const idField = 'id';
    const dsOptions: DocumentSourceOptions = { 
        idField,
        pageSize: 100,
        realtimeThreshold: 250,
        bulkEditUpdateSameValuesOnly: false,
    };
    const source$ = createDocumentSource(storeSource$, dsOptions);
    const shared = { bufferSize: 1, refCount: true };
    const documents$ = source$.pipe(switchMap(s => s), shareReplay(shared));
    const isLoading$ = source$.pipe(switchMap(s => s.isLoading), shareReplay(shared));
    const hasMore$ = source$.pipe(switchMap(s => s.hasMore), shareReplay(shared));
    const totalCount$ = storeSource$.pipe(switchMap(s => s.countDocuments()), shareReplay(shared));
    const options: Options = {
        selectableRows: 'highlight',
        rowHeader: {
            headerSort: false,
            resizable: false,
            frozen: true,
            minWidth: 70,
            formatter: "rowSelection",
            titleFormatter: "rowSelection",
            cellClick(e: MouseEvent, cell: CellComponent) {
                cell.getRow().toggleSelect();
            }
        }
    };

    onDestroy(() => {
        $source$?.destroy();
    });

    const persistenceID$ = storeSource$.pipe(map(s => s.path?.split('/').filter((_, i) => i % 2 === 0).join('_')));
    const columnDefs$ = schemaSource$.pipe(map(s => prepareColumnDefinitions(s, { 
        idField,
        maxWidth: 800, 
        maxHeight: 300,
        updateHandler: (...args) => $source$.updateEntries(...args), 
        actions: [
            {
                label: '<i class="bx bx-edit"></i>',
                title: 'Edit entry',
                action: (e: MouseEvent, cell: CellComponent) => {
                    const id = cell.getData()[idField];
                    push(`/page/${$documentStore$.path}/${id}`);
                }
            }
        ]
    })));
    // columns and persistence id are needed together to create the table, so they are emitted as one value
    const tableConfig$ = combineLatest([columnDefs$, persistenceID$]).pipe(
        map(([columns, persistenceID]) => ({ columns, persistenceID })),
        shareReplay(shared)
    );
    let currentColumns = $state.raw<ColumnComponent[]>([]);

    /**
     * Sets a fixed height to enable Tabulator's Virtual DOM.
     * - eliminates the IntersectionObserver infinite scroll logic, 
     * - allows native progressive loading via scrollVertical event.
     */
    function fitToViewportHeight(element: HTMLElement) {
        const footer = document.querySelector('footer');
        if (footer) {
            const updateHeight = () => {
                const used = (headerEl?.clientHeight ?? 0) + footer.clientHeight;
                element.style.height = `calc(100dvh - ${used}px)`;
            };

            const observer = new ResizeObserver(updateHeight);
            if (headerEl) {
                observer.observe(headerEl);
            }
            observer.observe(footer);
            updateHeight();

            return {
                destroy() {
                    observer.disconnect();
                }
            }
        }
    }

    function tableInit(view: TableView) {
        appendColumnSelectorMenu(view);
        currentColumns = view.table.getColumns(false).filter(c => c.getField());

        const holder = view.table.rowManager.element;
        view.table.on('scrollVertical', (top: number) => handleInfiniteScroll(holder, top));
        view.table.on('dataFiltered', () => handleInfiniteScroll(holder, holder.scrollTop));
        deleteRowsHandler = () => {
            const selectedRows = view.table.getSelectedRows();
            const ids = selectedRows.map(row => row.getData()[idField]);
            $documentStore$.removeDocuments(...ids)
                .then(() => selectedRows.forEach(row => row.delete()))
                .then(() => showInfo(`Deleted ${ids.length} entries.`));
        };
        initialized = true;
    }

    function handleInfiniteScroll(element: HTMLElement, top: number) {
        if ($hasMore$ && top + element.clientHeight >= element.scrollHeight - INFINITE_SCROLL_THRESHOLD_PX) {
            $source$.loadNextPage();
        }
    }

    async function addEntry(schema: Collection | null) {
        const doc = createDefault<Entity>(schema);
        doc.id = newEntryId;
        await $documentStore$.setDocument(doc, true);
        showAddEntry = false;
        newEntryId = '';
    }

    function importDocuments(importData: Entity[]) {
        $documentStore$.setDocuments(...importData);
    }

    async function exportDocuments() {
        try {
            const { docs } = await $documentStore$.getDocumentsAsync();
            const str = yaml.dump(docs, {
                noArrayIndent: true,
                indent: 2,
                replacer: (k, v) => timestampToIsoDate(v),
            }); 
            const blob = new Blob([str], { type: 'application/x-yaml' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${$documentStore$.path}.yaml`; 
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error: any) {
            showError("Failed to download documents:", error.message);
        }
    }
</script>

<header bind:this={headerEl}>
    <Toolbar showNav={true}>
        <button title="Add new entry" {disabled} class="icon clear" onclick={() => showAddEntry = true}>
            <i class="bx bx-plus hl"></i>
        </button>
        <button title="Delete selected rows" {disabled} class="icon clear" onclick={() => deleteRowsHandler()}>
            <i class="bx bx-trash"></i>
        </button>
        <button title="Import from YAML" {disabled} class="icon clear" onclick={() => collectionImport?.showSelectFile()}>
            <i class="bx bx-import"></i>
        </button>
        <button title="Export to YAML" class="icon clear" onclick={exportDocuments}>
            <i class="bx bx-export"></i>
        </button>
        {@render commands?.()}
        <button title="Settings" class="icon clear" onclick={(ev) => moreMenu?.showPopupMenu(ev)}>
            <i class="bx bx-dots-vertical"></i>
        </button>
        {#snippet title()}
        <span>
            <Breadcrumb path={$documentStore$.path ?? ''} rootPath="/page" onnavigate={(path) => push(`/${path}`)} />
        </span>
        {/snippet}
        <span class="no-wrap">
            Σ {$documents$?.length ?? ''}/{$totalCount$ ?? ''}
        </span>
    </Toolbar>
</header>

{#await firstValueFrom(schema$)}
<Loading title="schema"/>
{:then schema}
<Loading title="datasource" isLoading={$isLoading$} overlay={initialized}>
    <section use:fitToViewportHeight>
        {#if $documents$ && $tableConfig$}
        <CollectionImport bind:this={collectionImport} onconfirmed={importDocuments}>
            <!-- on path change columns must be invalidated to keep them in sync -->
            {#key $tableConfig$}
            <div id="table" use:createTable={{
                ...options,
                idField,            
                columns: $tableConfig$.columns,
                data$: documents$,
                persistenceID: $tableConfig$.persistenceID, 
                groupByLabel: 'Group by',
                onInit: tableInit,
                onError: (err) => showError(`${err}`)
            }}></div>
            {/key}
        </CollectionImport>
        {/if}
    </section>
</Loading>

<Modal open={showAddEntry} width="0" onclose={() => showAddEntry = false}>
    <p>Enter unique id for {schema?.name}</p>
    <input id="entry-id" type="text" required placeholder="documentId" pattern="\w+"
        bind:value={newEntryId} onkeydown={(e) => e.key === 'Enter' && addEntry(schema)} />
    <br/>
    <button disabled={!newEntryId} onclick={() => addEntry(schema)}>
        <i class="bx bx-plus"></i>
        Add to collection
    </button>
</Modal>
{/await}

<PopupMenu bind:this={moreMenu}>
    <div class="column-menu small popup-menu no-wrap y-flex">
        <span class="menu-item no-wrap">
            <input type="checkbox" id="bulk-edit-override" checked={dsOptions.bulkEditUpdateSameValuesOnly}
                onchange={(ev) => dsOptions.bulkEditUpdateSameValuesOnly = ev.currentTarget.checked} />
            <label for="bulk-edit-override">Only update same values in bulk edit mode</label>
        </span>
        {#each currentColumns as col}
            <span class="menu-item no-wrap">
                <input type="checkbox" id={col.getField()} 
                    checked={col.isVisible() || false} 
                    onchange={() => col.toggle()} />
                <label for={col.getField()}>{col.getField()}</label>
            </span>
        {/each}
    </div>
</PopupMenu>

<style lang="scss">
    .menu-item {
        padding: .2rem .6rem;
    }

  #table {
    overflow: auto;
    width: 100%;
    height: 100%;
    max-height: 100%;
    overflow: hidden;
  }

  .column-menu {
    max-height: 100%;
    overflow-y: auto;
  }
</style>

