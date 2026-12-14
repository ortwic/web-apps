import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG_KEY, settingsStore } from '../settings.store';
import type { AppConfig, AppSettings } from '../settings.type';
import { getCurrentValue } from '../../utils/rx.helper';
import { appAdapter$ } from '../app.store';
import { currentStorage$, type StorageService } from './storage.service';

// ---------------------------------------------------------------------------
// Firebase is replaced by small fakes: no network, no emulator.
// getApps/initializeApp mirror the real name registry, getStorage returns a
// plain object that points back to the app, so a test can see which project
// (= which settings) a StorageService was built from.
// ---------------------------------------------------------------------------

const fb = vi.hoisted(() => ({
    apps: new Map<string, { name: string; options: { projectId: string } }>(),
    ref: vi.fn(),
    listAll: vi.fn(),
}));

vi.mock('firebase/app', () => ({
    getApps: () => [...fb.apps.values()],
    initializeApp: (options: { projectId: string }, name: string) => {
        const app = { name, options };
        fb.apps.set(name, app);
        return app;
    },
}));
vi.mock('firebase/storage', () => ({
    getStorage: (app: unknown, bucket?: string) => ({ app, bucket }),
    connectStorageEmulator: vi.fn(),
    ref: fb.ref,
    listAll: fb.listAll,
    getDownloadURL: vi.fn(),
    uploadBytes: vi.fn(),
    deleteObject: vi.fn(),
}));
vi.mock('firebase/auth', () => ({
    connectAuthEmulator: vi.fn(),
    EmailAuthProvider: { credential: vi.fn() },
    getAuth: vi.fn(),
    GoogleAuthProvider: class {},
    onAuthStateChanged: vi.fn(),
    signInWithCredential: vi.fn(),
    signInWithPopup: vi.fn(),
    signOut: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
    Firestore: class {},
    connectFirestoreEmulator: vi.fn(),
    getFirestore: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const makeConfig = (projectId: string): AppConfig => ({
    apiKey: 'key-' + projectId,
    authDomain: 'auth.' + projectId,
    databaseURL: 'db.' + projectId,
    projectId,
    storageBucket: 'bucket.' + projectId,
    messagingSenderId: 'msg-' + projectId,
    appId: 'app-' + projectId,
});

function selectProject(projectId: string): void {
    const settings: AppSettings = {
        selectedProjectId: projectId,
        firebaseConfigs: { [projectId]: makeConfig(projectId) },
    };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(settings));
    settingsStore.restore();
}

/** Switches the settings the way the settings page does. */
function switchToProject(projectId: string): void {
    settingsStore.saveFirebaseConfig(makeConfig(projectId));
}

/** Project a StorageService works on: listAll() resolves its reference with the service's storage. */
function projectOf(service: StorageService): string | undefined {
    fb.ref.mockClear();
    service.listAll('probe');
    return fb.ref.mock.calls[0][0].app.options.projectId;
}

const file = (name: string) => ({ name, fullPath: name, bucket: 'b', parent: null });

beforeEach(() => {
    localStorage.clear();
    fb.apps.clear();
    fb.ref.mockReset().mockImplementation((storage: unknown, path: string) => ({ storage, fullPath: path }));
    fb.listAll.mockReset().mockResolvedValue({ prefixes: [], items: [] });
    selectProject('p1');
});

// ---------------------------------------------------------------------------
// appAdapter$
// ---------------------------------------------------------------------------

describe('appAdapter$', () => {
    it('provides an adapter for the current settings', () => {
        const storage = getCurrentValue(appAdapter$, 'appAdapter$').getStorage() as any;

        expect(storage.app.options.projectId).toBe('p1');
    });

    it('provides a new adapter for the new settings, also if nobody was subscribed in between', () => {
        const before = getCurrentValue(appAdapter$);

        switchToProject('p2');
        const after = getCurrentValue(appAdapter$);

        expect(after).not.toBe(before);
        expect((after.getStorage() as any).app.options.projectId).toBe('p2');
    });
});

// ---------------------------------------------------------------------------
// currentStorage$
// ---------------------------------------------------------------------------

describe('currentStorage$', () => {
    it('provides a StorageService for the current settings right on subscribe', () => {
        const service = getCurrentValue(currentStorage$, 'currentStorage$');

        expect(projectOf(service)).toBe('p1');
    });

    it('shares one instance between concurrent subscribers', () => {
        const first: StorageService[] = [];
        const second: StorageService[] = [];
        const a = currentStorage$.subscribe((s) => first.push(s));
        const b = currentStorage$.subscribe((s) => second.push(s));

        expect(first).toHaveLength(1);
        expect(second[0]).toBe(first[0]);

        a.unsubscribe();
        b.unsubscribe();
    });

    it('emits a new StorageService to an active subscriber when the settings change', () => {
        const emitted: StorageService[] = [];
        const sub = currentStorage$.subscribe((s) => emitted.push(s));

        switchToProject('p2');
        switchToProject('p3');
        sub.unsubscribe();

        expect(emitted).toHaveLength(3);
        expect(new Set(emitted).size).toBe(3);
        expect(emitted.map(projectOf)).toEqual(['p1', 'p2', 'p3']);
    });

    it('serves a late subscriber the new settings, not the old service', () => {
        const old = getCurrentValue(currentStorage$);

        switchToProject('p2');
        const current = getCurrentValue(currentStorage$);

        expect(current).not.toBe(old);
        expect(projectOf(current)).toBe('p2');
    });

    it('follows the settings when they are restored from storage', () => {
        const old = getCurrentValue(currentStorage$);

        selectProject('p4');

        expect(projectOf(getCurrentValue(currentStorage$))).toBe('p4');
        expect(projectOf(old)).toBe('p1');
    });

    it('does not carry the item cache over to the service of the new settings', async () => {
        fb.listAll.mockResolvedValueOnce({ prefixes: [], items: [file('a.png')] });
        const emitted: StorageService[] = [];
        const sub = currentStorage$.subscribe((s) => emitted.push(s));
        emitted[0].listAll('');
        await vi.waitFor(() => expect(getCurrentValue(emitted[0].items$)).toHaveLength(1));

        switchToProject('p2');
        sub.unsubscribe();

        expect(emitted).toHaveLength(2);
        expect(getCurrentValue(emitted[1].items$)).toEqual([]);
    });

    it('drops the service, and with it the item cache, after the last unsubscribe', async () => {
        fb.listAll.mockResolvedValueOnce({ prefixes: [], items: [file('a.png')] });
        const sub = currentStorage$.subscribe();
        const active = getCurrentValue(currentStorage$);
        active.listAll('');
        await vi.waitFor(() => expect(getCurrentValue(active.items$)).toHaveLength(1));
        sub.unsubscribe();

        const next = getCurrentValue(currentStorage$);

        expect(next).not.toBe(active);
        expect(getCurrentValue(next.items$)).toEqual([]);
    });
});
