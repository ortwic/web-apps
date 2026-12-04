// in einem neuen lazy-load.action.ts
import { currentStorage$ } from '../stores/storage/storage.service';
import { getCurrentValue } from '../utils/rx.helper';

export function fileUrl(img: HTMLImageElement, path: string) {
    const observer = new IntersectionObserver(async ([entry]) => {
        if (!entry.isIntersecting) { return; }
        img.src = await getCurrentValue(currentStorage$, 'currentStorage$').getFileUrl(path);
        observer.disconnect();
    });

    observer.observe(img);

    return {
        destroy() { observer.disconnect(); }
    };
}