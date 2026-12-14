import { describe, expect, it } from 'vitest';
import { BehaviorSubject, EMPTY, NEVER, ReplaySubject, Subject, throwError, timer } from 'rxjs';
import { getCurrentValue } from './rx.helper';

describe('getCurrentValue()', () => {
    it('returns the value of a BehaviorSubject', () => {
        expect(getCurrentValue(new BehaviorSubject('a'))).toBe('a');
    });

    it('returns the latest value of a ReplaySubject', () => {
        const source = new ReplaySubject<number>(1);
        source.next(1);
        source.next(2);

        expect(getCurrentValue(source)).toBe(2);
    });

    it('accepts falsy values as valid values', () => {
        expect(getCurrentValue(new BehaviorSubject(0))).toBe(0);
        expect(getCurrentValue(new BehaviorSubject(null))).toBeNull();
        expect(getCurrentValue(new BehaviorSubject(undefined))).toBeUndefined();
    });

    it('throws with the given name when the source has not emitted yet', () => {
        expect(() => getCurrentValue(new Subject<string>(), 'currentStorage$')).toThrow(/currentStorage\$ has no current value/);
    });

    it('throws instead of waiting for a source that never emits', () => {
        expect(() => getCurrentValue(NEVER)).toThrow(/no current value/);
    });

    it('throws when the source emits only later (asynchronously)', () => {
        expect(() => getCurrentValue(timer(0))).toThrow(/no current value/);
    });

    it('throws when the source completes without a value', () => {
        expect(() => getCurrentValue(EMPTY, 'empty$')).toThrow(/empty\$ has no current value/);
    });

    it('rethrows the error of the source unchanged', () => {
        const failure = new Error('boom');

        expect(() => getCurrentValue(throwError(() => failure))).toThrow(failure);
    });

    it('does not keep a subscription on the source', () => {
        const source = new BehaviorSubject(1);

        getCurrentValue(source);
        getCurrentValue(source);

        expect(source.observed).toBe(false);
    });

    it('does not keep a subscription when it throws', () => {
        const source = new Subject<number>();

        expect(() => getCurrentValue(source)).toThrow();

        expect(source.observed).toBe(false);
    });
});
