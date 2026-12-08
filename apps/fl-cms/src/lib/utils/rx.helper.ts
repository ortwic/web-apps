import { take, type Observable } from "rxjs";

/**
 * Reads the current value of a stream that replays its latest value on subscribe
 * (BehaviorSubject, shareReplay with a value ready).
 *
 * Unlike `firstValueFrom` it never waits: if the source does not emit synchronously
 * or completes without a value, this throws instead of hanging silently.
 * An error of the source is rethrown as it is.
 */
export function getCurrentValue<T>(source$: Observable<T>, name = "stream"): T {
    const box: { result?: { value: T }; failure?: { error: unknown } } = {};

    source$
        .pipe(take(1))
        .subscribe({
            next: (value) => (box.result = { value }),
            error: (error) => (box.failure = { error }),
        })
        .unsubscribe();

    if (box.failure) {
        throw box.failure.error;
    }
    if (!box.result) {
        throw new Error(
            `${name} has no current value: it did not emit synchronously on subscribe. ` +
            `Expected a replaying source such as a BehaviorSubject or shareReplay with a value ready.`
        );
    }
    return box.result.value;
}
