<script lang="ts">
    // Like Settings.svelte: shows Login, and the logged in state instead as soon as there is a user
    import Login from '../../lib/components/common/Login.svelte';
    import { currentClientUser$ } from '../../lib/stores/app.store';


    let { onlogin }: { onlogin: () => void } = $props();
</script>

{#if $currentClientUser$}
    <span>logged in</span>
{:else}
    <Login onlogin={() => onlogin()} />
{/if}
