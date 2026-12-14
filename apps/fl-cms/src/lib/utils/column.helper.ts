import { marked } from "marked";
import { autoFilter, label, timestamp } from "@web-apps/svelte-tabulator";
import type { ColumnDefinition, CellComponent, Editor, MenuObject } from "@web-apps/svelte-tabulator";
import type { Collection } from "../models/schema.type";
import type { AnyProperty, BlockSetProperty, MapProperty } from "../packages/firecms_core/types/properties.simple";
import type { ColumnOptions } from "../models/column.type";
import { arrayToSectionMap, isFileType, isUrlProperty, isMarkdown, sortByOrder } from "./content.helper";
import { currentStorage$ } from "../stores/storage/storage.service";
import { getCurrentValue } from "./rx.helper";
import type { SectionType } from "../models/content.type";
import { isRelativeUrl } from "./string.helper";
import { arrayInputEditor } from "./tabulator/input.editor";

export function prepareColumnDefinitions<T>(schema: Collection | null, options: ColumnOptions<T>): ColumnDefinition[] {
    const columns = actionColumns(options);
    return sortByOrder(schema?.properties as Record<string, AnyProperty> ?? [])
        .sort(([, a], [, b]) => (a.order ?? Infinity) - (b.order ?? Infinity))
        .reduce((acc, [field, prop]) => {
            const custom = getCustomDefinitionByType(field, prop, options);
            columns.push({
                field,
                title: field,
                resizable: true,
                sorter: 'string',
                width: prop.columnWidth,
                maxWidth: options?.maxWidth,
                headerMenu: [],
                headerFilter: 'input',
                ...autoFilter(),
                ...custom
            });
            return acc;
        }, columns);

    function actionColumns<T>(options: ColumnOptions<T>): ColumnDefinition[] {
        return options.actions?.map((item, i) => {
            const { label, disabled, action, menu, title } = item as MenuObject<CellComponent> & { title?: string };
            return {
                field: `__action_${i}`,
                title: '',
                headerSort: false,
                clickMenu: menu,
                formatter(cell: CellComponent) {
                    const element = cell.getElement();
                    element.style.padding = '0';
                    element.style.textAlign = 'center';
                    element.style.cursor = 'pointer';

                    if (action) {
                        const button = document.createElement('button');
                        button.classList.add('icon', 'clear');
                        button.disabled = typeof disabled === 'function' ? disabled(cell) : disabled ?? false;
                        button.innerHTML = `${label}`;
                        button.title = title ?? '';
                        button.addEventListener('click', (ev) => action(ev, cell));
                        return button;
                    }
                    return `${label}`;
                }
            };
        }) ?? [];
    }

    function getCustomDefinitionByType<T>(field: string, prop: AnyProperty, options: ColumnOptions<T>): Partial<ColumnDefinition> {
        const previewFormatter = (cell: CellComponent) => {
            const element = cell.getElement();
            element.classList.add('content-preview');
            element.style.maxHeight = options?.maxHeight ? `${options.maxHeight}px` : 'auto';
            return cell.getValue();
        };
        const getAffectedRowIds = <T>(cell: CellComponent, idField: string & keyof T): string[] => {
            const table = cell.getTable();
            const selectedRows = table.getSelectedRows();
            const editedRow = cell.getRow();
            const rows = selectedRows.length > 1 && selectedRows.includes(editedRow)
                ? selectedRows
                : [editedRow];
            return rows.map(row => row.getData()[idField]);
        };
        const editor = <TValue>(editor: Editor, values?: TValue[]): Partial<ColumnDefinition> => {
            if (!prop.readOnly) {
                return {
                    editor,
                    editorParams: {
                        values
                    },
                    cellEdited(cell: CellComponent) {
                        if (options?.updateHandler) {
                            const ids = getAffectedRowIds(cell, options.idField);
                            options.updateHandler(ids, field as keyof T, cell.getValue());
                        }
                    }
                };
            }
            return {};
        }

        switch (prop.dataType) {
            case 'boolean':
                return { formatter: 'tickCross', ...editor('tickCross') };

            case 'date':
                return timestamp();
            
            case 'array':
                if (prop.of?.dataType === 'string') {
                    return {
                        ...label(),
                        ...editor(arrayInputEditor),
                    };
                }

                return {
                    formatter(cell: CellComponent) {
                        const value = previewFormatter(cell) as SectionType[];
                        const map = arrayToSectionMap(value);
                        return aggregateReduce(prop.of, map);
                    }
                }
            
            case 'set':
                return {
                    formatter(cell: CellComponent) {
                        const value = previewFormatter(cell) as SectionType[];
                        const map = arrayToSectionMap(value);
                        return aggregateReduce(prop, map);
                    }
                }
                
            case 'map':
                return {
                    formatter(cell: CellComponent) {
                        const value = previewFormatter(cell);
                        return aggregateReduce(prop, value);
                    }
                };

            case 'url':
                return {
                    formatter(cell: CellComponent) {
                        if (prop.dataType === 'url' && prop.url === 'image') {
                            return previewImage(cell.getValue(), prop.name);
                        }
                        return previewFormatter(cell);
                    }
                };

            case 'file':
                return {
                    formatter(cell: CellComponent) {
                        if (prop.dataType === 'file' && prop.preview === 'image') {
                            return previewImage(cell.getValue(), prop.name);
                        }
                        return previewFormatter(cell);
                    }
                };
        
            default:
                if (prop.dataType === 'string' && prop.enumValues) {
                    const values = Array.isArray(prop.enumValues) 
                        ? prop.enumValues.map(e => e.id) 
                        : Object.keys(prop.enumValues);
                    return {
                        formatter: previewFormatter,
                        ...editor('list', values)
                    };
                }

                return { 
                    formatter: previewFormatter,
                    ...editor('input')
                };
        }
    }

    function aggregateReduce(prop: AnyProperty, value: Record<string, unknown>): HTMLElement {
        const span = document.createElement('div');
        span.classList.add('x-flex');
        span.style.gap = '.1em';
        return aggregate(prop, value)
            .reduce((acc, e) => {
                acc.appendChild(e);
                return acc;
            }, span);
    }

    function aggregate(prop: AnyProperty, value: object, key?: string): HTMLElement[] {
        if (typeof value === 'string' && (isUrlProperty(prop, 'image') || isFileType(prop, 'image'))) {
            return [previewImage(value, prop.name)];
        } else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            const span = document.createElement('span');
            if (isMarkdown(prop)) {
                span.innerHTML = marked(value, { mangle: false, headerIds: false });
            } else {
                span.classList.add('no-wrap', 'label');
                span.setAttribute('title', prop?.name ?? '');
                span.innerHTML = key 
                    ? `<span class="caption">${key}:</span> ${value}` 
                    : value;
            }
            return [span];
        } else if (value && Array.isArray(value)) {
            return value.flatMap(item => aggregate(prop, item));
        } else if (value && typeof value === 'object') {
            const props = (prop as BlockSetProperty)?.oneOf?.properties 
                ?? (prop as MapProperty)?.properties;
            return Object.entries(value)
                .reduce((acc, [k, v]) => {
                    acc.push(...aggregate(props?.[k] as AnyProperty, v, k));
                    return acc;
                }, [] as Array<HTMLElement>)
                .filter(Boolean);
        }
        return [];
    }

    function previewImage(value: string, alt?: string): HTMLElement {
        const img = document.createElement('img');
        img.classList.add('preview');
        if (isRelativeUrl(value)) {
            Promise.resolve()
                .then(() => getCurrentValue(currentStorage$, 'currentStorage$').getFileUrl(value))
                .then(url => img.setAttribute('src', url))
                .catch(console.warn);
            img.setAttribute('alt', `Resolving path ${value}`);
        } else {
            img.setAttribute('src', value);
            img.setAttribute('alt', alt ?? '');
        }
        return img;
    }
}


