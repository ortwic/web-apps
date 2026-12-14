import { vi, describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { fireEvent, waitFor, cleanup } from '@testing-library/svelte';
import { doc, getDocFromServer, setDoc, type Firestore } from 'firebase/firestore';
import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { of } from 'rxjs';
import { stubDomApis } from '../../../tests/dom.stubs';
import { setupTestEnvironment } from '../../../tests/firebase.setup';
import { renderRune } from '../../../tests/render';
import '../../extensions/array.extension';
import { ContentService } from '../../stores/db/content.service';
import { DocumentStore } from '../../stores/db/document.service';

vi.mock('../../stores/app.store', async () => {
    const { of } = await import('rxjs');
    return { currentClientUser$: of({ uid: 'u' }), appAdapter$: of({ getFirestore: () => null }) };
});
vi.mock('../ui/CodeEditor.svelte', async () => ({ default: (await import('../../../tests/stubs/BytemdEditor.svelte')).default }));
vi.mock('../ui/MarkdownEditor.svelte', async () => ({ default: (await import('../../../tests/stubs/BytemdEditor.svelte')).default }));

import Document from './Document.svelte';

const COLLECTION = 'persistence';
const text = { dataType: 'string' };
const list = { dataType: 'array', of: { dataType: 'map', properties: { n: text } } };
const added = expect.objectContaining({ n: '' });

// [name, schema properties, stored document, path to the array in that document]
const cases: [string, object, object, (string | number)[]][] = [
    ['document field', { list }, { list: [{ n: 'a' }] }, ['list']],
    ['map field', { meta: { dataType: 'map', properties: { list } } }, { meta: { list: [{ n: 'a' }] } }, ['meta', 'list']],
    [
        'content section',
        { content: { dataType: 'set', oneOf: { properties: { items: list } } } },
        { content: [{ type: 'items', value: [{ n: 'a' }] }] },
        ['content', 0, 'value'],
    ],
    [
        'map in content section',
        { content: { dataType: 'set', oneOf: { properties: { box: { dataType: 'map', properties: { list } } } } } },
        { content: [{ type: 'box', value: { list: [{ n: 'a' }] } }] },
        ['content', 0, 'value', 'list'],
    ],
    [
        'nested array in content section',
        { content: { dataType: 'set', oneOf: { properties: { items: { dataType: 'array', of: { dataType: 'map', properties: { list } } } } } } },
        { content: [{ type: 'items', value: [{ list: [{ n: 'a' }] }] }] },
        ['content', 0, 'value', 0, 'list'],
    ],
];

describe('document view persists array changes', () => {
    let testEnv: RulesTestEnvironment;
    let firestore: Firestore;

    beforeAll(stubDomApis);

    beforeEach(async () => {
        const env = await setupTestEnvironment('fl-cms-test');
        if (!env) {
            throw new Error('Firestore emulator is not running, use `pnpm test:once`');
        }
        testEnv = env;
        firestore = env.unauthenticatedContext().firestore() as unknown as Firestore;
    });

    afterEach(async () => {
        cleanup();
        await testEnv?.clearFirestore();
        await testEnv?.cleanup();
    });

    async function renderDocument(properties: object, data: object) {
        await setDoc(doc(firestore, COLLECTION, 'doc'), data);
        const schema = { id: COLLECTION, path: COLLECTION, name: 'Test', properties } as any;
        const service = new ContentService(new DocumentStore<any>(firestore, COLLECTION), schema, 'doc');
        renderRune(Document as any, { contentService$: of(service), path: `${COLLECTION}/doc` });
        await waitFor(() => expect(document.querySelector('.card.new button')).not.toBeNull());
    }

    // reads from the server, so that the local cache cannot satisfy the assertion
    async function storedValue(path: (string | number)[]) {
        const snapshot = await getDocFromServer(doc(firestore, COLLECTION, 'doc'));
        return path.reduce((node: any, key) => node?.[key], snapshot.data() as any);
    }

    it.each(cases)('stores an element added to an array (%s)', async (_, properties, data, path) => {
        await renderDocument(properties, data);

        await fireEvent.click(document.querySelector('.card.new button')!);

        await waitFor(async () => expect(await storedValue(path)).toEqual([expect.anything(), added]));
    });
});
