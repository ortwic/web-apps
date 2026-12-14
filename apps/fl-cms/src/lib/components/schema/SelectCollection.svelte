<script lang="ts">
    import { link } from "@keenmate/svelte-spa-router";
    import { untrack } from "svelte";
    import { map } from "rxjs";
    import type { Collection } from "../../models/schema.type";
    import Modal from "../ui/Modal.svelte";
    import Toolbar from "../ui/Toolbar.svelte";
    import { createDocumentStore } from "../../stores/db/firestore.helper";

    import SelectCollection from "./SelectCollection.svelte";
    import { preventDefault } from "../../utils/event.helper";

    interface Props {
        item: Collection;
        path: string;
    }

    let { item, path }: Props = $props();

    let lastSelectedId = $state('');
    const contentStore$ = createDocumentStore(untrack(() => path));
    const navigation$ = $contentStore$.documents$.pipe(
        map(documents => documents.map(d => navigationInfo(d.id)))
    );

    function navigationInfo(id: string) {
        const segments = item.pathSegments || item.path.split('/');
        const current = segments.indexOf(path.split('/').pop()!) + 1;
        return {
            id,
            nested: segments.length > current + 1,
            path: `${path}/${id}/${segments[current]}`
        };
    }

</script>

<Toolbar>
    {#snippet title()}
    <span class="no-wrap">{path}</span>
    {/snippet}
</Toolbar>
<ul>
    {#each $navigation$ as nav}
    {#if nav.nested}
    <li>
        <!-- svelte-ignore a11y_interactive_supports_focus -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_missing_attribute -->
        <a role="button" onclick={preventDefault(() => lastSelectedId = nav.id)} class="pointer">
            {nav.id}
        </a>
        <Modal open={lastSelectedId === nav.id} width="{nav.path.length + 4}em" onclose={() => (lastSelectedId = '')}>
            {#if lastSelectedId === nav.id}
            <SelectCollection {item} path={nav.path} />
            {/if}
        </Modal>
    </li>
    {:else}
    <li>
        <a role="button" use:link href='/page/{nav.path}'>
            {nav.id}
        </a>
    </li>
    {/if}
    {/each}
</ul>

<style>
    ul {
        list-style: none;
    }

    li {
        margin: .5rem 1rem;
    }
</style>