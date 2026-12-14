import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/svelte';
import { renderRune } from '../../../tests/render';
import Select from './Select.svelte';
import TagEditor from './TagEditor.svelte';
import Breadcrumb from './Breadcrumb.svelte';
import Modal from './Modal.svelte';
import Expand from './Expand.svelte';
import Loading from './Loading.svelte';

beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
});

describe('Select', () => {
    it('normalizes array and record options and reports changes', async () => {
        const onchanged = vi.fn();
        renderRune(Select, { value: 'b', options: { a: 'Alpha', b: { label: 'Beta' } } as any, onchanged });
        const select = screen.getByRole('combobox') as HTMLSelectElement;
        expect([...select.options].map((o) => o.textContent)).toEqual(['Alpha', 'Beta']);
        expect(select.value).toBe('b');

        await fireEvent.change(select, { target: { value: 'a' } });
        expect(onchanged).toHaveBeenCalledWith('a');
    });
});

describe('TagEditor', () => {
    it('removes a label and emits the remaining ones', async () => {
        const onchange = vi.fn();
        renderRune(TagEditor, { labels: ['x', 'y'], onchange });
        await fireEvent.click(screen.getAllByText('×')[0]);
        expect(onchange).toHaveBeenCalledWith(['y']);
        await waitFor(() => expect(screen.queryByText('x')).toBeNull());
    });

    it('adds an empty label', async () => {
        renderRune(TagEditor, { labels: ['x'] });
        await fireEvent.click(document.querySelector('button.icon')!);
        await waitFor(() => expect(document.querySelectorAll('.label').length).toBe(2));
    });
});

describe('Breadcrumb', () => {
    it('renders links for all but the last segment and emits trimmed paths', async () => {
        const onnavigate = vi.fn();
        renderRune(Breadcrumb, { path: 'a/b/c', rootPath: '/page', onnavigate });
        expect(screen.getByText('c')).toHaveAttribute('aria-current', 'page');

        await fireEvent.click(screen.getByText('b'));
        expect(onnavigate).toHaveBeenLastCalledWith('page/a/b');

        await fireEvent.click(screen.getByText('Index'));
        expect(onnavigate).toHaveBeenLastCalledWith('');
    });
});

describe('Modal', () => {
    it('opens the dialog and reports close via button, but not when not closable', async () => {
        const onclose = vi.fn();
        const { unmount } = renderRune(Modal, { open: true, onclose });
        await waitFor(() => expect(document.querySelector('dialog')).toHaveAttribute('open'));
        await fireEvent.click(document.querySelector('button.clear')!);
        // the click also bubbles to the dialog, so close may be reported more than once (as before)
        expect(onclose).toHaveBeenCalled();
        unmount();

        const onclose2 = vi.fn();
        renderRune(Modal, { open: true, closable: false, onclose: onclose2 });
        await fireEvent.keyDown(document.querySelector('dialog')!, { key: 'Escape' });
        expect(onclose2).not.toHaveBeenCalled();
    });
});

describe('Expand', () => {
    it('toggles and reports open/close', async () => {
        const onopen = vi.fn(), onclose = vi.fn();
        renderRune(Expand, { open: true, onopen, onclose });
        const card = document.querySelector('.card')!;
        await fireEvent.click(screen.getByRole('button'));
        expect(onclose).toHaveBeenCalledTimes(1);
        expect(card).toHaveAttribute('aria-expanded', 'false');
        await fireEvent.click(screen.getByRole('button'));
        expect(onopen).toHaveBeenCalledTimes(1);
        expect(card).toHaveAttribute('aria-expanded', 'true');
    });
});

describe('Loading', () => {
    it('shows the loader while loading', () => {
        renderRune(Loading, { isLoading: true, title: 'x' });
        expect(document.querySelector('#loader')).toHaveAttribute('title', 'Loading x');
    });
});
