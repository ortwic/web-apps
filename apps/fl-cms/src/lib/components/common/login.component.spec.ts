import { vi, describe, it, expect, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/svelte';

// signIn behaves like the real one: the user is set while the login is still pending
vi.mock('../../stores/app.store', async () => {
    const { writable, readable } = await import('svelte/store');
    const { tick } = await import('svelte');
    const currentClientUser$ = writable<unknown>(null);
    return {
        currentClientUser$,
        appAdapter$: readable({
            validConfig: true,
            authEmulated: false,
            signIn: async () => {
                currentClientUser$.set({ uid: 'u' });
                await tick();
            },
        }),
    };
});

import { currentClientUser$ } from '../../stores/app.store';
import LoginHost from '../../../tests/stubs/LoginHost.svelte';
import { renderRune } from '../../../tests/render';

describe('Login', () => {
    beforeEach(() => (currentClientUser$ as any).set(null));

    it('calls onlogin although the login replaces the Login component', async () => {
        const onlogin = vi.fn();
        renderRune(LoginHost as any, { onlogin });

        await fireEvent.click(screen.getByRole('button'));

        await waitFor(() => expect(screen.getByText('logged in')).toBeTruthy());
        await waitFor(() => expect(onlogin).toHaveBeenCalledTimes(1));
    });
});
