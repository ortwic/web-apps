<script lang="ts">
    import { untrack } from "svelte";
    import type { HTMLInputTypeAttribute } from "svelte/elements";
    import { confirmed } from "../../utils/input.helper";

    interface Props {
        id?: string;
        type?: HTMLInputTypeAttribute;
        value: string;
        placeholder?: string;
        disabled?: boolean;
        multiline?: boolean;
        onchanged?: (value: string) => void;
    }

    let { id = '', type = 'text', value, placeholder = '', disabled = false, multiline = false, onchanged }: Props = $props();

    // what is currently shown in the field; follows `value` whenever the parent changes it
    let draft = $state(untrack(() => value));
    let committed = $state(untrack(() => value));

    $effect.pre(() => {
        draft = committed = value;
    });

    const dirty = $derived(draft !== committed);
    const title = $derived(dirty ? 'Press enter to save' : '');

    function input(e: Event & { currentTarget: HTMLInputElement | HTMLTextAreaElement; }) {
        draft = e.currentTarget.value;
    }

    function changed(event: Event & { currentTarget: EventTarget & HTMLInputElement | HTMLTextAreaElement; }) {
        committed = event.currentTarget.value;
        onchanged?.(event.currentTarget.value);
    }
</script>

{#if multiline}
<textarea {id} {disabled} {placeholder} class:dirty {title} rows="8" cols="50"
    oninput={input}
    onblur={changed}>{draft}</textarea>
{:else}
<input {type} {id} {disabled} value={draft} {placeholder} class:dirty {title}
    oninput={input}
    onkeydown={(ev) => confirmed(ev) && changed(ev)}
    onblur={changed} />
{/if}

<style>
    input, input:focus-visible {
        transition: all .25s ease-in-out;
        outline-color: transparent;
    }

    input.dirty, input.dirty:focus-visible {
        background-color: var(--color-bg-0);
        border-color: var(--color-theme-1);
        outline-color: var(--color-theme-1);
        box-shadow: 0 0 4px var(--color-theme-2);
    }
</style>