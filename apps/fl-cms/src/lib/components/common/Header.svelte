<script lang="ts">
    import { link, location, querystring } from "@keenmate/svelte-spa-router";
    import { settingsStore } from '../../stores/settings.store';
  
    const { settings$ } = settingsStore;

    const pathStartsWith = $derived(location().split('/').filter(Boolean).at(0));
    const targetUrl = $derived(querystring()?.split('return=')[1] ?? '/');
    const targetIcon = $derived(targetUrl.length > 1 ? 'bx-arrow-back' : 'bxs-grid');
</script>

<header>
    {#if pathStartsWith !== 'settings' || !$settings$.selectedProjectId}
        <a use:link href="/settings?return={location()}" title="Settings">
            <i class="bx bx-cog"></i>
        </a>
    {:else}
        <a use:link href="{targetUrl}" title="Back">
            <i class="bx {targetIcon}"></i>
        </a>
    {/if}
</header>

<style>
    header {
        position: fixed;
        z-index: 100;
        right: 0;
        top: 0;
        height: 3em;
        display: flex;
        justify-content: center;
        text-align: center;
    }

    a {
        display: flex;
        height: 100%;
        align-items: center;
        padding: 0 .2rem;
        color: var(--color-text);
        font-weight: 700;
        text-decoration: none;
        text-shadow: 0 0 1px black;
    }
</style>
