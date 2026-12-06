<script lang="ts">
    import { routeParams } from "@keenmate/svelte-spa-router";
    import { combineLatest, of, switchMap } from "rxjs";
    import CollectionEditor from "../lib/components/schema/CollectionEditor.svelte";
    import { APP_TITLE } from "../app.info";
    import { createSchemaStore } from "../lib/stores/db/firestore.helper";
    import { fromRune } from "../lib/utils/rune.svelte";

    const schemaStore$ = createSchemaStore();
    // $derived also makes this a runes component, so that the template reads route changes reactively
    const schemaPath = $derived(routeParams<{ wild?: string }>()?.wild);
    const schemaPath$ = fromRune(() => schemaPath);
    const schema = combineLatest([schemaStore$, schemaPath$]).pipe(
        switchMap(([store, wild]) => wild ? store.getCollectionFromSchemaPath(...wild.split('/')) : of(null)),
    );
</script>

<svelte:head>
    <title>{APP_TITLE} | Config</title>
</svelte:head>

{#if $schema}
{#key $schema.path}
<CollectionEditor item={$schema} />
{/key}
{:else}
<p>Config for schema with schematic path '{schemaPath}' not found</p>
{/if}