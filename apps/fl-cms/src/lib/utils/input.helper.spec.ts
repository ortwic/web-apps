import { describe, it, expect } from 'vitest';
import { withKey } from './input.helper';

describe('withKey', () => {
    it('creates unique keys for equal items', () => {
        const keys = withKey(['', '', 'a', '']).map((x) => x.key);
        expect(new Set(keys).size).toBe(4);
    });

    it('keeps keys stable for distinct items', () => {
        expect(withKey([{ a: 1 }, 'x']).map((x) => x.key)).toEqual(withKey([{ a: 1 }, 'x']).map((x) => x.key));
    });

    it('handles undefined items', () => {
        expect(withKey([undefined, undefined]).map((x) => x.key)).toHaveLength(2);
    });
});
