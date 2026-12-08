import { untrack } from 'svelte';
import { BehaviorSubject, distinctUntilChanged, type Observable } from 'rxjs';

/**
 * Bridges a rune based getter (e.g. `routeParams()` of the router) into an Observable.
 * Emits the current value right away and again whenever a signal read by the getter changes.
 * Must be called while a component or effect is initializing, because its effect is bound to it.
 */
export function fromRune<T>(getter: () => T): Observable<T> {
    const subject = new BehaviorSubject<T>(untrack(getter));

    $effect.pre(() => {
        const value = getter();
        // downstream code must not become a dependency of this effect
        untrack(() => subject.next(value));
    });

    return subject.pipe(distinctUntilChanged());
}
