import { vi } from 'vitest';

/** Browser APIs which jsdom lacks, but Svelte transitions and bindings rely on. */
export function stubDomApis() {
    vi.stubGlobal('ResizeObserver', class {
        observe() {}
        unobserve() {}
        disconnect() {}
    });
    vi.stubGlobal('IntersectionObserver', class {
        observe() {}
        disconnect() {}
    });
    Element.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() }) as unknown as Animation;
    Element.prototype.getAnimations = () => [];
}
