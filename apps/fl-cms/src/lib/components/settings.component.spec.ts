import { vi, describe, it, expect, beforeEach } from 'vitest';
import { fireEvent, screen } from '@testing-library/svelte';
import { renderRune } from '../../tests/render';

const url = vi.hoisted(() => ({ query: '' }));
vi.mock('@keenmate/svelte-spa-router', () => ({ querystring: () => url.query }));

const mocks = vi.hoisted(() => ({
    saveFirebaseConfig: vi.fn(),
    removeFirebaseConfig: vi.fn(),
    showError: vi.fn(),
}));

vi.mock('../stores/settings.store', async () => {
    const { BehaviorSubject } = await import('rxjs');
    return {
        settingsStore: {
            settings$: new BehaviorSubject({ selectedProjectId: '', firebaseConfigs: {} }),
            saveFirebaseConfig: mocks.saveFirebaseConfig,
            removeFirebaseConfig: mocks.removeFirebaseConfig,
        },
    };
});
vi.mock('../stores/notification.store', () => ({ showError: mocks.showError, showInfo: vi.fn() }));

import FirebaseConfigEditForm from './settings/FirebaseConfigEditForm.svelte';

const config = { apiKey: 'k', authDomain: 'p.example', projectId: 'p' };
const buttons = () => screen.getAllByRole('button') as HTMLButtonElement[];
const type = (value: string) => fireEvent.input(screen.getByRole('textbox'), { target: { value } });

describe('FirebaseConfigEditForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        url.query = '';
    });

    it('shows the config passed in the URL', async () => {
        url.query = 'projectId=p&apiKey=k';
        renderRune(FirebaseConfigEditForm as any, {});

        await vi.waitFor(() => expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toContain('p.firebaseapp.com'));
        expect(buttons().some((button) => button.disabled)).toBe(false);
    });

    it('enables the actions only for a complete config and saves it', async () => {
        renderRune(FirebaseConfigEditForm as any, {});
        expect(buttons().every((button) => button.disabled)).toBe(true);

        await type(`const firebaseConfig = ${JSON.stringify(config)};`);
        expect(buttons().some((button) => button.disabled)).toBe(false);

        await fireEvent.click(buttons()[1]);
        expect(mocks.saveFirebaseConfig).toHaveBeenCalledWith(config);
    });

    it('reports an invalid config and disables the actions', async () => {
        renderRune(FirebaseConfigEditForm as any, {});

        await type('{ nonsense');
        expect(mocks.showError).not.toHaveBeenCalled();
        await type('{ nonsense }');

        expect(mocks.showError).toHaveBeenCalledWith('Invalid Firebase config');
        expect(buttons().every((button) => button.disabled)).toBe(true);
    });

    it('clears the text after removing', async () => {
        renderRune(FirebaseConfigEditForm as any, {});
        await type(JSON.stringify(config));

        await fireEvent.click(buttons()[2]);

        expect(mocks.removeFirebaseConfig).toHaveBeenCalledWith(config);
        expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('');
    });
});
