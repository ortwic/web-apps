import { vi, describe, it, expect, beforeAll } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { stubDomApis } from '../../../tests/dom.stubs';
import { renderRune } from '../../../tests/render';
import '../../extensions/array.extension';

vi.mock('../../stores/app.store', async () => {
    const { of } = await import('rxjs');
    return { currentClientUser$: of({ uid: 'u' }), appAdapter$: of({ getFirestore: () => null }) };
});
vi.mock('../ui/CodeEditor.svelte', async () => ({ default: (await import('../../../tests/stubs/BytemdEditor.svelte')).default }));
vi.mock('../ui/MarkdownEditor.svelte', async () => ({ default: (await import('../../../tests/stubs/BytemdEditor.svelte')).default }));

import SectionCards from './SectionCards.svelte';

const property = { dataType: 'array', of: { dataType: 'map', properties: { n: { dataType: 'string' } } } };

function renderCards() {
    const items = [{ n: 'a' }, { n: 'b' }];
    renderRune(SectionCards as any, { items, property });
    return items;
}

const shownValues = () => [...document.querySelectorAll<HTMLInputElement>('input[type=text]')].map((input) => input.value);

async function click(selector: string, index = 0) {
    await fireEvent.click(document.querySelectorAll(selector)[index]);
}

describe('SectionCards', () => {
    beforeAll(stubDomApis);

    it.each([
        ['add', '.card.new button'],
        ['remove', 'i.bx-x'],
        ['move', '[title="Move down"]'],
    ])('does not show the result of "%s" before it comes back from the store', async (_, selector) => {
        const items = renderCards();

        await click(selector);

        expect(shownValues()).toEqual(['a', 'b']);
        expect(items).toEqual([{ n: 'a' }, { n: 'b' }]);
    });
});
