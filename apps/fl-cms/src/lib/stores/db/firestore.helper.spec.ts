import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { Observable } from 'rxjs';
import { onSnapshot } from 'firebase/firestore';

vi.mock('firebase/firestore', () => {
    const instances = new Map<string, object>();
    return {
        getFirestore: (app: { name: string }) => instances.get(app.name) ?? instances.set(app.name, {}).get(app.name),
        connectFirestoreEmulator: vi.fn(),
        collection: vi.fn(() => ({})),
        onSnapshot: vi.fn(() => () => {}),
        Timestamp: class {},
    };
});
vi.mock('rxfire/firestore', () => ({}));

import { settingsStore } from '../settings.store';
import { createDocumentStore, createSchemaStore } from './firestore.helper';

function watch<T>(source$: Observable<T>) {
    const values: T[] = [];
    const subscription = source$.subscribe((value) => values.push(value));
    return { values, stop: () => subscription.unsubscribe() };
}

const config = (projectId: string) => ({ projectId, apiKey: 'k', authDomain: 'a.example', appId: '1' });

describe('firestore helper', () => {
    beforeEach(() => {
        localStorage.clear();
        settingsStore.saveFirebaseConfig(config('one'));
    });

    it('shares one SchemaStore per factory call and rebuilds it', () => {
        const source$ = createSchemaStore();
        const first = watch(source$);
        const second = watch(source$);
        const other = watch(createSchemaStore());

        expect(first.values).toHaveLength(1);
        expect(second.values[0]).toBe(first.values[0]);
        expect(other.values[0]).not.toBe(first.values[0]);

        settingsStore.saveFirebaseConfig(config('two'));

        expect(first.values).toHaveLength(2);
        expect(second.values[1]).toBe(first.values[1]);

        const discarded = first.values[1];
        [first, second, other].forEach((watcher) => watcher.stop());
        const late = watch(source$);

        expect(late.values[0]).not.toBe(discarded);
        late.stop();
    });

    it('creates a DocumentStore per subscriber and per settings change', () => {
        const source$ = createDocumentStore('items');
        const first = watch(source$);
        const second = watch(source$);

        expect(first.values[0]).not.toBe(second.values[0]);

        settingsStore.saveSelectedProjectId('one');

        expect(first.values).toHaveLength(2);
        first.stop();
        second.stop();
    });

    it('listens to the collection only while documents$ is subscribed', () => {
        const detach = vi.fn();
        vi.mocked(onSnapshot).mockClear().mockReturnValue(detach);
        const stores = watch(createDocumentStore('items'));
        const documents$ = stores.values[0]!.documents$;

        expect(onSnapshot).not.toHaveBeenCalled();

        const first = watch(documents$);
        const second = watch(documents$);

        expect(onSnapshot).toHaveBeenCalledTimes(1);
        first.stop();
        expect(detach).not.toHaveBeenCalled();
        second.stop();
        expect(detach).toHaveBeenCalledTimes(1);
        stores.stop();
    });
});
