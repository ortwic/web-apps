import { render } from '@testing-library/svelte';
import type { Component } from 'svelte';

/**
 * Renders a runes component. The installed @testing-library/svelte typings only know legacy
 * class components, so the component is cast once here instead of in every spec.
 */
export function renderRune<P extends Record<string, any>>(component: Component<P>, props?: P) {
    return render(component as any, { props });
}
