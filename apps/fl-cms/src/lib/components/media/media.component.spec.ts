import { vi, describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/svelte';
import { of } from 'rxjs';

const items = [
    { type: 'folder', name: 'photos', bucket: 'b', path: 'photos', parent: {} },
    { type: 'file', name: 'cat.png', bucket: 'b', path: 'photos/cat.png', parent: {} },
];

vi.mock('../../stores/app.store', () => ({ currentClientUser$: of({ uid: 'u' }) }));
vi.mock('../../stores/storage/storage.service', () => ({
    currentStorage$: of({
        listAll: () => of(items),
        getFileUrl: async (path: string) => `https://files.example/${path}`,
        deleteFile: vi.fn(),
    }),
}));
vi.mock('bytemd', async () => ({
    Editor: (await import('../../../tests/stubs/BytemdEditor.svelte')).default,
    Viewer: (await import('../../../tests/stubs/BytemdEditor.svelte')).default,
}));

import MediaBrowser from './MediaBrowser.svelte';
import MediaBrowserHost from '../../../tests/stubs/MediaBrowserHost.svelte';
import MarkdownEditor from '../ui/MarkdownEditor.svelte';
import { renderRune } from '../../../tests/render';

beforeEach(() => {
    document.body.dataset.inserted = '';
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
});

describe('MediaBrowser', () => {
    it('shows the listed items after loading and hides the loader', async () => {
        render(MediaBrowser);

        expect(await screen.findByText('photos')).toBeInTheDocument();
        expect(screen.getByText('cat.png')).toBeInTheDocument();
        await waitFor(() => expect(document.querySelector('#loader')).toBeNull());
    });

    it('emits fileSelect with the resolved url', async () => {
        const selected = vi.fn();
        render(MediaBrowserHost, { onSelect: selected });

        await fireEvent.click(await screen.findByText('cat.png'));

        await waitFor(() => expect(selected).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://files.example/photos/cat.png' })));
    });
});

describe('MarkdownEditor image selection', () => {
    it('inserts the selected image path and closes the dialog', async () => {
        renderRune(MarkdownEditor, { value: 'x', mediaPath: '' });

        await fireEvent.click(screen.getByText('insert image'));
        await fireEvent.click(await screen.findByText('cat.png'));

        await waitFor(() => expect(document.body.dataset.inserted).toBe('![image](/photos/cat.png)'));
        await waitFor(() => expect(document.querySelector('dialog')?.hasAttribute('open')).toBe(false));
    });

    it('inserts an empty path when the dialog is closed without selection', async () => {
        renderRune(MarkdownEditor, { value: 'x' });

        await fireEvent.click(screen.getByText('insert image'));
        await screen.findByText('cat.png');
        await fireEvent.keyDown(document.querySelector('dialog')!, { key: 'Escape' });

        await waitFor(() => expect(document.body.dataset.inserted).toBe('![image](/)'));
        expect(document.querySelector('dialog')?.hasAttribute('open')).toBe(false);
    });
});
