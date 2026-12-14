<script lang="ts">
    import { settingsStore } from '../../stores/settings.store';

    const { settings$ } = settingsStore;

    interface Props {
        disabled?: boolean;
        width?: string;
    }

    let { disabled = false, width = '6rem' }: Props = $props();

    function selectProject(ev: Event) {
        const target = ev.target as HTMLSelectElement;
        if (target?.value) {
            settingsStore.saveSelectedProjectId(target.value);
        }
    }
</script>

<select style:width={width} {disabled} name="config" 
    value={$settings$.selectedProjectId} onchange={selectProject}>
    {#each Object.entries($settings$.firebaseConfigs) as [value, config]}
        <option {value}>{value}</option>
    {/each}
</select>

<style>
    select,
    option {
        padding: 0.2rem;
    }
</style>
