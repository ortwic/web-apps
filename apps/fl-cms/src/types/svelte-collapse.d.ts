// The package ships types, but its "exports" field does not expose them
declare module 'svelte-collapse' {
    import type { Action } from 'svelte/action';

    interface CollapseParams {
        open: boolean;
        duration: number;
        easing: string;
    }

    const collapse: Action<HTMLElement, Partial<CollapseParams>>;
    export default collapse;
}
