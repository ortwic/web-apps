<script lang="ts">
  import type { TableView } from '../lib/table.action';
  import type { PeopleStore } from './people';

  const GROUPABLE_COLUMNS = [
    { field: 'age', title: 'Age' },
    { field: 'city', title: 'City' },
    { field: 'country', title: 'Country' },
  ];
  const EXPORT_FORMATS = ['csv', 'json'] as const;

  export let view: TableView;
  export let people: PeopleStore;
  export let status: string;

  function exportTable(format: (typeof EXPORT_FORMATS)[number]): void {
    view.table.download(format, `${view.exportAction?.fileName}.${format}`);
  }
</script>

<nav aria-label="Data">
  {#if view.addAction}
    <button type="button" on:click={view.addAction.action}>{view.addAction.label}</button>
  {/if}
  <button type="button" on:click={people.increaseAges}>Inc. ages</button>
  <button type="button" on:click={people.clear}>clear</button>
  <button type="button" on:click={people.reset}>reset</button>

  {#each GROUPABLE_COLUMNS as { field, title } (field)}
    <button type="button" on:click={() => view.toggleGroup(field)}>group {title}</button>
  {/each}
  {#if view.exportAction}
    {#each EXPORT_FORMATS as format (format)}
      <button type="button" on:click={() => exportTable(format)}>as {format.toUpperCase()}</button>
    {/each}
  {/if}

  <input title="Status" placeholder="Status" value={status}>
</nav>

<style>
  nav {
    white-space: nowrap;
  }
</style>