import { vi, describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { fireEvent, screen } from '@testing-library/svelte';
import { of } from 'rxjs';
import { stubDomApis } from '../../../tests/dom.stubs';
import { renderRune } from '../../../tests/render';
import '../../extensions/array.extension';

vi.mock('../../stores/app.store', async () => {
    const { of } = await import('rxjs');
    return { currentClientUser$: of({ uid: 'u' }), appAdapter$: of({ getFirestore: () => null }) };
});
vi.mock('../ui/CodeEditor.svelte', async () => ({ default: (await import('../../../tests/stubs/BytemdEditor.svelte')).default }));
vi.mock('../ui/MarkdownEditor.svelte', async () => ({ default: (await import('../../../tests/stubs/BytemdEditor.svelte')).default }));

import Document from './Document.svelte';

const string = { dataType: 'string' };

const properties = {
    title: string,
    meta: { dataType: 'map', properties: { author: string } },
    links: { dataType: 'array', of: { dataType: 'map', properties: { label: string } } },
    visible: { dataType: 'boolean' },
};

function createService() {
    const doc = { id: 'd', title: 'a', meta: { author: 'b' }, links: [{ label: 'c' }], visible: false };
    const content = [
        { type: 'text', value: 'first', __id: 1 },
        { type: 'text', value: 'second', __id: 2 },
    ];
    const section = { update: vi.fn(), moveUp: vi.fn(), moveDown: vi.fn(), insert: vi.fn(), remove: vi.fn() };
    return {
        doc,
        spies: { update: vi.fn(), section, sectionAt: vi.fn() },
        name: 'Page',
        properties,
        types: { text: string },
        hasContentDefinition: true,
        document: of(doc),
        content: of(content),
    };
}

function renderDocument() {
    const fake = createService();
    const service = {
        ...fake,
        update: fake.spies.update,
        section: (index: number) => {
            fake.spies.sectionAt(index);
            return fake.spies.section;
        },
    };
    renderRune(Document as any, { contentService$: of(service), path: 'page/d' });
    return fake;
}

async function enter(shownValue: string, newValue: string) {
    const input = screen.getByDisplayValue(shownValue);
    await fireEvent.input(input, { target: { value: newValue } });
    await fireEvent.keyDown(input, { key: 'Enter' });
}

const click = (title: string, index = 0) => fireEvent.click(screen.getAllByTitle(title)[index]);

describe('Document: changes reach the content service', () => {
    beforeAll(stubDomApis);
    beforeEach(() => {
        HTMLDialogElement.prototype.showModal = function () {};
        HTMLDialogElement.prototype.close = function () {};
    });

    it.each([
        ['a document field', 'a', { title: 'x' }],
        ['a field in a map', 'b', { meta: { author: 'x' } }],
        ['a field in an array element', 'c', { links: [{ label: 'x' }] }],
    ])('passes on the change of %s', async (_, shown, data) => {
        const { doc, spies } = renderDocument();

        await enter(shown, 'x');

        expect(spies.update).toHaveBeenCalledWith(doc, { data, merge: true });
    });

    it('passes on a checkbox', async () => {
        const { doc, spies } = renderDocument();

        await fireEvent.input(document.querySelector('input[type=checkbox]')!, { target: { checked: true } });

        expect(spies.update).toHaveBeenCalledOnce();
        expect(spies.update.mock.calls[0][0]).toBe(doc);
        expect(Object.keys(spies.update.mock.calls[0][1].data)).toEqual(['visible']);
    });

    it('passes on the change of a content section', async () => {
        const { doc, spies } = renderDocument();

        await enter('second', 'x');

        expect(spies.sectionAt).toHaveBeenLastCalledWith(1);
        expect(spies.section.update).toHaveBeenCalledWith(doc, { data: 'x', merge: true });
    });

    it.each([
        ['Move up', 'moveUp'],
        ['Move down', 'moveDown'],
    ] as const)('runs the section command "%s"', async (title, method) => {
        const { doc, spies } = renderDocument();

        // the first buttons with this title belong to the array field, the last ones to the content sections
        const buttons = screen.getAllByTitle(title);
        await fireEvent.click(buttons[buttons.length - 1]);

        expect(spies.sectionAt).toHaveBeenLastCalledWith(1);
        expect(spies.section[method]).toHaveBeenCalledWith(doc);
    });

    it('shows one "Add section" button for the details and one per section', () => {
        renderDocument();

        expect(screen.getAllByTitle('Add section')).toHaveLength(3);
    });
});
