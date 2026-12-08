import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/svelte';
import { push } from '@keenmate/svelte-spa-router';
import RuneHost from '../../tests/stubs/RuneHost.svelte';

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('fromRune', () => {
    beforeEach(async () => {
        window.location.hash = '#/start';
        await settle();
    });

    it('emits the current value right away and then every change', async () => {
        const values: string[] = [];
        render(RuneHost, { onValue: (value: string) => { values.push(value); } });

        expect(values).toEqual(['/start']);

        await push('/next');
        await settle();
        await push('/third');
        await settle();
        await push('/fourth');
        await settle();

        expect(values).toEqual(['/start', '/next', '/third', '/fourth']);
    });

    it('does not emit twice for an unchanged value', async () => {
        const values: string[] = [];
        render(RuneHost, { onValue: (value: string) => { values.push(value); } });

        await push('/start');
        await settle();

        expect(values).toEqual(['/start']);
    });

    it('stops emitting after the component is destroyed', async () => {
        const values: string[] = [];
        const { unmount } = render(RuneHost, { onValue: (value: string) => { values.push(value); } });
        unmount();

        await push('/other');
        await settle();

        expect(values).toEqual(['/start']);
    });
});
