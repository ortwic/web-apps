import { defineRoutes } from '@keenmate/svelte-spa-router';

import Config from './routes/Config.svelte';
import Index from './routes/Index.svelte';
import Media from './routes/Media.svelte';
import NotFound from './routes/NotFound.svelte';
import Page from './routes/Page.svelte';
import Settings from './routes/Settings.svelte';

const { routes, nav, paths } = defineRoutes({
    root: { path: '/', component: Index },
    config: { path: '/config/*', component: Config },
    pages: { path: '/page', component: Index },
    page: { path: '/page/*', component: Page },
    media: { path: '/media', component: Media },
    mediaFolder: { path: '/media/*', component: Media },
    settings: { path: '/settings', component: Settings },
    notFound: { path: '*', component: NotFound },
});

export { routes, nav, paths };
