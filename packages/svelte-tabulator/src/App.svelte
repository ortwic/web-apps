<script lang="ts">
  import DemoToolbar from './demo/DemoToolbar.svelte';
  import { createPeopleStore, type Person } from './demo/people';
  import { createTable, type TableParams, type TableView } from './lib/table.action';
  import { column } from './lib/templates/column.helper';

  const AGE_RANGE = 10;

  const people = createPeopleStore();

  let status = 'Loading…';
  let view: TableView | undefined;

  function toAgeRange({ age }: Person): string {
    const start = Math.floor(age / AGE_RANGE) * AGE_RANGE;
    return `${start}–${start + AGE_RANGE - 1}`;
  }

  const columns = [
    column('Name', 1, 'name', '20%', 'string'),
    { ...column('Age', 2, 'age', '5%', 'number'), groupByFunc: toAgeRange },
    column('City', 3, 'city', '20%', 'string'),
    column('Country', 4, 'country', '20%', 'string'),
    column('Favorite color', 5, 'favoriteColor', '20%', 'string'),
  ].map((definition) => ({
    ...definition,
    // createTable adds the "Group by" entry only to columns having a header menu
    headerMenu: [],
  }));

  function showView(builtView: TableView): void {
    view = builtView;
    status = `Ready (${builtView.useResponsiveLayout ? 'portrait' : 'landscape'} layout)`;
    setTimeout(() => status = '', 2000);
  }

  const tableParams: TableParams<Person> = {
    idField: 'name',
    // Tabulator's own row id, required for updateData()
    index: 'name',
    columns,
    data$: people.data$,
    placeholder: 'Empty table',
    persistenceID: 'demo-table',
    groupByLabel: 'Group by',
    groupStartOpen: true,
    groupFormatter: (value, count) => `${value} (${count})`,
    addAction: {
      label: 'Add guest',
      action: async () => people.add(),
    },
    exportAction: {
      fileName: 'Demo data',
    },
    onInit: showView,
    onDestroy: () => (view = undefined),
    onError: (error) => (status = `Error: ${error}`),
  };
</script>

<main>
  {#if view}
    <DemoToolbar {view} {people} {status} />
  {/if}

  <!-- createTable expects this element as footer target -->
  <div id="footer"></div>
  <div use:createTable={tableParams}></div>
</main>