import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messageStack } from '../notification.store';

const fb = vi.hoisted(() => ({
    onSnapshot: vi.fn(),
    unsubscribe: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
    collection: (_store: unknown, path: string) => ({ path }),
    onSnapshot: fb.onSnapshot,
    doc: vi.fn(),
    writeBatch: vi.fn(),
    query: vi.fn(),
    getDocs: vi.fn(),
    setDoc: vi.fn(),
    startAfter: vi.fn(),
    limit: vi.fn(),
    getCountFromServer: vi.fn(),
}));
vi.mock('rxfire/firestore', () => ({ collectionData: vi.fn(), docData: vi.fn(), collectionCount: vi.fn() }));

import { DocumentStore } from './document.service';

const store = {} as never;

describe('DocumentStore.documents$', () => {
    beforeEach(() => {
        fb.onSnapshot.mockReset().mockReturnValue(fb.unsubscribe);
        fb.unsubscribe.mockReset();
        while (messageStack.pop());
    });

    it('emits the documents of a snapshot', () => {
        fb.onSnapshot.mockImplementation((_ref, next) => {
            next({ docs: [{ id: 'a', data: () => ({ name: 'A' }) }] });
            return fb.unsubscribe;
        });
        const seen: unknown[] = [];
        new DocumentStore(store, 'schemas').documents$.subscribe((d) => seen.push(d));
        expect(seen).toEqual([[], [{ id: 'a', name: 'A' }]]);
    });

    it('shows a readable error instead of failing silently when Firestore rejects the listener', () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        fb.onSnapshot.mockImplementation((_ref, _next, error) => {
            error(Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' }));
            return fb.unsubscribe;
        });
        const errors: unknown[] = [];
        let completed = false;
        new DocumentStore(store, 'schemas').documents$.subscribe({
            next: () => {},
            error: (e) => errors.push(e),
            complete: () => (completed = true),
        });

        expect(errors).toEqual([]);
        expect(completed).toBe(true);
        const message = messageStack.pop();
        expect(message?.type).toBe('error');
        expect(message?.message).toContain('"schemas"');
    });

    it('stops the Firestore listener on unsubscribe', () => {
        const subscription = new DocumentStore(store, 'schemas').documents$.subscribe();
        subscription.unsubscribe();
        expect(fb.unsubscribe).toHaveBeenCalledTimes(1);
    });
});
