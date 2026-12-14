/** Wraps an event handler so that the default action of the event is suppressed. */
export function preventDefault<E extends Event>(handler: (event: E) => void): (event: E) => void {
    return (event) => {
        event.preventDefault();
        handler(event);
    };
}
