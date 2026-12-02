<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import { appAdapter$ } from '../../stores/app.store';
    import { EMULATOR_HOSTNAME } from '../../utils/app.helper';

    const dispatch = createEventDispatcher<{ login: void }>();

    async function login() {
        await $appAdapter$.signIn();
        dispatch('login');
    }
</script>

<button disabled={!$appAdapter$.validConfig} on:click={() => login()}>
    <i class="bx bx-log-in"></i> 
    <span> 
        {#if $appAdapter$.authEmulated}
        Login {EMULATOR_HOSTNAME}
        {:else}
        Login with Google
        {/if}
    </span>
</button>
