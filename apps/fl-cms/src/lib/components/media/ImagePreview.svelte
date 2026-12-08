<script lang="ts">
    import Modal from "../ui/Modal.svelte";

    export let src: string | undefined;
    export let name = '';
</script>

<Modal open={!!src} onclose={() => (src = undefined)}>
    {#if src}
        <img {src} alt={name} />
    {/if}
</Modal>