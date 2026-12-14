import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/svelte';
import { renderRune } from '../../../tests/render';
import Input from './Input.svelte';

describe('Input', () => {
    it('renders the value and placeholder', () => {
        renderRune(Input, { value: 'abc', placeholder: 'ph' });
        expect((screen.getByPlaceholderText('ph') as HTMLInputElement).value).toBe('abc');
    });

    it('renders a textarea when multiline', () => {
        renderRune(Input, { value: 'x', multiline: true });
        expect(screen.getByRole('textbox').tagName).toBe('TEXTAREA');
    });

    it('is dirty while typing and clean after committing with enter', async () => {
        const onchanged = vi.fn();
        renderRune(Input, { value: 'abc', onchanged });
        const el = screen.getByRole('textbox') as HTMLInputElement;
        expect(el).not.toHaveClass('dirty');

        await fireEvent.input(el, { target: { value: 'abcd' } });
        expect(el).toHaveClass('dirty');
        expect(el.title).toBe('Press enter to save');

        await fireEvent.keyDown(el, { key: 'Enter' });
        expect(onchanged).toHaveBeenCalledWith('abcd');
        expect(el).not.toHaveClass('dirty');
    });

    it('commits on blur', async () => {
        const onchanged = vi.fn();
        renderRune(Input, { value: '', onchanged });
        const el = screen.getByRole('textbox');
        await fireEvent.input(el, { target: { value: 'x' } });
        await fireEvent.blur(el);
        expect(onchanged).toHaveBeenCalledWith('x');
    });
});
