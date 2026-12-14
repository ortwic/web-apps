<script lang="ts">
    import Modal from "../ui/Modal.svelte";

    interface Props {
        src: string | undefined;
        name?: string;
        onclose?: () => void;
    }

    let { src, name = '', onclose }: Props = $props();
</script>

<Modal open={!!src} onclose={() => onclose?.()}>
    {#if src}
        <img {src} alt={name} />
    {/if}
</Modal>