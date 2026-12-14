import { vi, describe, it, expect } from 'vitest';
import { preventDefault } from './event.helper';

describe('preventDefault', () => {
    it('suppresses the default action before it passes the event on', () => {
        const event = new Event('click', { cancelable: true });
        const handler = vi.fn((passed: Event) => expect(passed.defaultPrevented).toBe(true));

        preventDefault(handler)(event);

        expect(handler).toHaveBeenCalledWith(event);
    });
});
