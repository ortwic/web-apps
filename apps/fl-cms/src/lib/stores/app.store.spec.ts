import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG_KEY, settingsStore } from './settings.store';
import type { AppConfig, AppSettings } from './settings.type';
import { getCurrentValue } from '../utils/rx.helper';
import { appAdapter$, currentClientUser$ } from './app.store';
import { messageStack } from './notification.store';

// Firebase is replaced by small fakes: no network, no emulator.
// onAuthStateChanged only records the listener, so a test can fire it like Firebase does:
// as a plain function call without any `this`.
const fb = vi.hoisted(() => ({
    auth: {} as object,
    authListener: null as null | ((user: unknown) => unknown),
}));

vi.mock('firebase/app', () => ({
    getApps: () => [],
    initializeApp: (options: unknown, name: string) => ({ name, options }),
}));
vi.mock('firebase/auth', () => ({
    connectAuthEmulator: vi.fn(),
    EmailAuthProvider: { credential: vi.fn() },
    getAuth: () => fb.auth,
    GoogleAuthProvider: class {},
    onAuthStateChanged: (_auth: unknown, listener: (user: unknown) => unknown) => { fb.authListener = listener; },
    signInWithCredential: vi.fn(),
    signInWithPopup: vi.fn(),
    signOut: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
    Firestore: class {},
    connectFirestoreEmulator: vi.fn(),
    getFirestore: vi.fn(),
}));
vi.mock('firebase/storage', () => ({
    getStorage: vi.fn(),
    connectStorageEmulator: vi.fn(),
}));

const config: AppConfig = {
    apiKey: 'key',
    authDomain: 'auth.example',
    databaseURL: 'db.example',
    projectId: 'p1',
    storageBucket: 'bucket.example',
    messagingSenderId: 'msg',
    appId: 'app',
};

function selectConfig(next: AppConfig) {
    const settings: AppSettings = { selectedProjectId: next.projectId, firebaseConfigs: { [next.projectId]: next } };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(settings));
    settingsStore.restore();
}

const userWithClaims = (claims: Record<string, unknown>) => ({
    displayName: 'John Doe',
    uid: 'u1',
    getIdTokenResult: async () => ({ claims }),
});

/** Registers the auth listener of the current adapter and returns it. */
function authListener() {
    getCurrentValue(appAdapter$, 'appAdapter$').getAuth();
    return fb.authListener!;
}

beforeEach(() => {
    localStorage.clear();
    fb.auth = {};
    fb.authListener = null;
    while (messageStack.pop()) { /* messages of earlier tests */ }
    selectConfig(config);
});

describe('auth state listener', () => {
    it('sets the client user when the auth state changes to a signed-in user', async () => {
        const user = userWithClaims({});

        await authListener()(user);

        expect(getCurrentValue(currentClientUser$)).toBe(user);
    });

    it('clears the client user when the auth state changes to signed out', async () => {
        const listener = authListener();
        await listener(userWithClaims({}));

        await listener(null);

        expect(getCurrentValue(currentClientUser$)).toBeNull();
    });

    it('rejects a user without the configured role', async () => {
        selectConfig({ ...config, customEditRole: 'admin' });

        await authListener()(userWithClaims({ role: 'guest' }));

        expect(getCurrentValue(currentClientUser$)).toBeNull();
        expect(getCurrentValue(messageStack.messages$)).toEqual([
            expect.objectContaining({ type: 'error', message: expect.stringContaining('You are not an admin') }),
        ]);
    });
});
