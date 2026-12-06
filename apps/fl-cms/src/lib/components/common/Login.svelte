<script lang="ts">
    import { appAdapter$ } from '../../stores/app.store';
    import { EMULATOR_HOSTNAME } from '../../utils/app.helper';

    interface Props {
        onlogin?: () => void;
    }

    let { onlogin }: Props = $props();

    async function login() {
        await $appAdapter$.signIn();
        onlogin?.();
    }
</script>


<button disabled={!$appAdapter$.validConfig} onclick={login}>
    <i class="bx bx-log-in"></i> 
    <span> 
        {#if $appAdapter$.authEmulated}
        Login {EMULATOR_HOSTNAME}
        {:else}
        Login with Google
        {/if}
    </span>
</button>
