import 'tabulator-tables/dist/css/tabulator_bulma.min.css';
import {
    type ColumnComponent,
    type GroupArg,
    type GroupComponent,
    type Options,
    Tabulator,
    AccessorModule,
    ClipboardModule,
    DownloadModule,
    EditModule,
    ExportModule,
    FilterModule,
    FormatModule,
    GroupRowsModule,
    HistoryModule,
    HtmlTableImportModule,
    KeybindingsModule,
    MenuModule,
    MoveColumnsModule,
    PersistenceModule,
    PrintModule,
    ResizeColumnsModule,
    ResizeRowsModule,
    ResizeTableModule,
    SelectRowModule,
    SortModule,
    ValidateModule,
} from 'tabulator-tables';
import * as luxon from 'luxon';
import type { ColumnDefinition } from './tabulator/types';
import { default as ResponsiveLayoutModule, type CollapsedCellData } from './tabulator/modules/ResponsiveLayout';
import { Observable } from 'rxjs';
import { orientation, type Orientation } from './stores/media.store';
import responsiveCollapse from './tabulator/modules/formatters/responsiveCollapse';

window['luxon'] = luxon;

Tabulator.registerModule([
    AccessorModule,
    ClipboardModule,
    DownloadModule,
    EditModule,
    ExportModule,
    FilterModule,
    FormatModule,
    GroupRowsModule,
    HistoryModule,
    HtmlTableImportModule,
    KeybindingsModule,
    MenuModule,
    MoveColumnsModule,
    PersistenceModule,
    PrintModule,
    ResizeColumnsModule,
    ResizeRowsModule,
    ResizeTableModule,
    ResponsiveLayoutModule,
    SelectRowModule,
    SortModule,
    ValidateModule,
]);

Tabulator.extendModule('format', 'formatters', {
    responsiveCollapse,
});

interface TableViewParams {
    addAction?: {
        label: string;
        action: () => Promise<void>;
    },
    exportAction?: {
        fileName: string;
    }
}

export interface TableView extends TableViewParams {
    id?: string;
    table: Tabulator;
    groups: string[];
    toggleGroup(field: string): void;
    useResponsiveLayout: boolean;
}

type GroupFormatter<T> = (value: unknown, count: number, data: T[], group?: GroupComponent) => string | HTMLElement;

export interface TableParams<T> extends Options, Partial<TableViewParams> {
    idField: keyof T;
    columns?: ColumnDefinition[];
    data$: Observable<T[]>;
    groupByLabel?: string;
    groupFormatter?: GroupFormatter<T>;
    detailFormatter?: (data: CollapsedCellData[]) => HTMLElement;
    onInit?: (view: TableView) => void;
    onDestroy?: () => void;
    onError?: (error: string | Error) => void;
}

export function createTable<T extends {}>(node: HTMLElement, params: TableParams<T>) {
    const rowGroups: Record<string, GroupArg> = {};
    let lastData: T[] | undefined;
    const options: Options = {
        columns: params.columns,
        placeholder: params.placeholder,
        clipboard: true,
        movableColumns: true,
        groupBy: params.groupBy,
        groupHeader: params.groupFormatter as Options['groupHeader'],
        groupStartOpen: params.groupStartOpen,
        groupToggleElement: 'header',
        groupUpdateOnCellEdit: true,
        footerElement: '#footer',
        history: true,
        reactiveData: true,
        responsiveLayoutCollapseStartOpen: false,
        responsiveLayoutCollapseFormatter: params.detailFormatter,
        pagination: false,
        persistenceID: params.persistenceID,
        persistenceMode: 'local',
        persistenceWriterFunc(id, type, settings) {
            if (type === 'group') {
                settings = {
                    // Issue #41: workaround for inability to persist custom groupBy functions
                    groupBy: Object.keys(rowGroups),
                };
            }
            localStorage.setItem(id + '-' + type, JSON.stringify(settings));
        },
    };

    let _table: Tabulator;
    let _useResponsiveLayout = false;
    // Tabulator is built asynchronously; its renderer does not exist before that
    let _isTableBuilt = false;

    function destroyTable() {
        if (_table) {
            if (!node.parentNode) {
                // Tabulator calls unobserve(element.parentNode) on destroy, which throws
                // for a detached node (e.g. already removed by the framework).
                document.createElement('div').append(node);
            }
            _table.destroy();
        }
    }

    function createTabulator(node: HTMLElement, orientation: Orientation) {
        destroyTable();

        _useResponsiveLayout = orientation === 'portrait';
        const usePersistance = !!params.persistenceID;
        const persistence = {
            columns: usePersistance && !_useResponsiveLayout ? ['width', 'visible'] : false,
            sort: usePersistance,
            headerFilter: usePersistance && !_useResponsiveLayout,
            filter: usePersistance && _useResponsiveLayout,
            group: usePersistance,
        };

        _table = new Tabulator(node, {
            ...options,
            layout: _useResponsiveLayout ? 'fitDataStretch' : 'fitData',
            headerVisible: !_useResponsiveLayout,
            responsiveLayout: _useResponsiveLayout ? 'collapse' : undefined,
            persistence,
            ...params
        });

        _table.on('tableBuilt', () => handleTableBuilt(_table, _useResponsiveLayout));
        _table.on('tableDestroyed', () => {
            _isTableBuilt = false;
            params.onDestroy?.();
        });
    }

    function handleTableBuilt(table: Tabulator, useResponsiveLayout: boolean) {
        _isTableBuilt = true;
        if (lastData !== undefined) {
            table.setData(lastData);
        }
        initHeaderMenu(table);
        initGroupBy(table);

        params.onInit?.({
            id: params.persistenceID,
            addAction: params.addAction,
            exportAction: params.exportAction,
            table,
            useResponsiveLayout,
            groups: Object.keys(rowGroups),
            toggleGroup: (field: string) => toggleGroup(table, field),
        });
        return table;
    }

    function initHeaderMenu(table: Tabulator) {
        params.columns
            ?.filter((c) => c.headerMenu)
            .forEach((c) => {
                if (c.headerMenu?.length) {
                    c.headerMenu = [];
                }
                if (Array.isArray(c.headerMenu)) {
                    c.headerMenu.push({
                        label: `${params.groupByLabel} ${c.title}`,
                        action: (ev: Event, column: ColumnComponent) => toggleGroup(table, c.field),
                    });
                }
            });
    }

    function initGroupBy(table: Tabulator) {
        if (Array.isArray(table.options.groupBy)) {
            table.options.groupBy.forEach((field) => {
                if (field && typeof field === 'string') {
                    rowGroups[field] = getGroupArg(field);
                    const column = table.getColumn(field);
                    column && column.getElement()?.classList.add('primary');
                }
            });
            setGroupBy(table);
        }
    }

    function toggleGroup(table: Tabulator, field?: string) {
        if (field !== undefined) {
            const element = table.getColumn(field)?.getElement();
            if (!(field in rowGroups)) {
                rowGroups[field] = getGroupArg(field);
                element?.classList.add('primary');
            } else {
                delete rowGroups[field];
                element?.classList.remove('primary');
            }
            setGroupBy(table);
        }
    }

    function getGroupArg(field: string): GroupArg {
        return params.columns?.find((c) => c.field === field)?.groupByFunc ?? field;
    }

    function setGroupBy(table: Tabulator) {
        const groups = Object.values(rowGroups).flatMap((group) =>
            Array.isArray(group) ? group : [group]
        );
        table.setGroupBy(groups.length ? groups : undefined as unknown as GroupArg);
    }

    function collectIds(items: T[]): Set<unknown> {
        return new Set(items.map((item) => item[params.idField]));
    }

    function containsAllRows(incoming: T[], current: T[]): boolean {
        const incomingIds = collectIds(incoming);
        return current.every((item) => incomingIds.has(item[params.idField]));
    }

    function hasSameRows(current: T[], incoming: T[]): boolean {
        return current.length === incoming.length && containsAllRows(incoming, current);
    }

    function isAppendOnly(current: T[], incoming: T[]): boolean {
        return current.length > 0 && incoming.length > current.length && containsAllRows(incoming, current);
    }

    async function setData(table: Tabulator, data: T[]): Promise<void> {
        lastData = data;

        // Data emitted while the table is not built yet is applied in handleTableBuilt
        if (table && data && _isTableBuilt) {
            try {
                const current = table.getData();
                const canMerge = data.length > 0 && !!params.idField;

                if (canMerge && hasSameRows(current, data)) {
                    await updateRows(table, data);
                } else if (canMerge && isAppendOnly(current, data)) {
                    await appendRows(table, current, data);
                } else {
                    await replaceRows(table, data);
                }
            } catch (error) {
                params.onError ? params.onError(error as Error) : console.error(error);
            }
        }
    }
    
    async function updateRows(table: Tabulator, data: T[]): Promise<void> {
        // avoids flickering and better performance
        await table.updateData(data).catch((err) => {
            // Since the Svelte 5 migration, this will throw
            // 'Update error: Unable to find row' error after
            // an update, but this is not critical as it will
            // be fixed with the next Firebase emit.
            if (import.meta.env.DEV) {
                console.warn(err);
            }
        });

        if (import.meta.env.DEV) {
            console.debug('upd', data.length);
        }
    }
    
    async function appendRows(table: Tabulator, current: T[], data: T[]): Promise<void> {
        // keeps scroll position and existing row elements
        const currentIds = collectIds(current);
        const newRows = data.filter((item) => !currentIds.has(item[params.idField]));

        await updateRows(table, data.filter((item) => currentIds.has(item[params.idField])));
        await table.addData(newRows);

        if (import.meta.env.DEV) {
            console.debug('add', newRows.length);
        }
    }

    async function replaceRows(table: Tabulator, data: T[]): Promise<void> {
        await table.setData(data);

        if (import.meta.env.DEV) {
            console.debug('set', data.length);
        }
    }

    const dataSubscription = params.data$.subscribe((value) => setData(_table, value));
    const unsubscribe = orientation.subscribe((o) => createTabulator(node, o));

    return {
        destroy() {
            destroyTable();
            dataSubscription.unsubscribe();
            unsubscribe();
        },
    };
}