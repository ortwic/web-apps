<script lang='ts'>
  import type { Snippet } from "svelte";
  import { fade } from "svelte/transition";

  interface Props {
    width?: string | number;
    onhide?: () => void;
    children?: Snippet;
  }

  let { width = "auto", onhide, children }: Props = $props();

  let menu = $state<HTMLDivElement>();
  let clientX = $state(0), clientY = $state(0);
  let offsetWidth = $state(0), offsetHeight = $state(0);
  let visible = $state(false);

  $effect(() => {
    document.addEventListener('click', clickOutside, true);
    return () => document.removeEventListener('click', clickOutside, true);
  });

  export const showPopupMenu = (e: { clientX: number, clientY: number }) => {
    clientX = e.clientX;
    clientY = e.clientY;
    visible = true;
  };

  const withinBounds = (cur: number, max: number) => Math.max(0, Math.min(cur, max));

  const overflowY = $derived(clientY + offsetHeight > window.innerHeight);
  const maxHeight = $derived(window.innerHeight - offsetHeight);
  const top = $derived(`${withinBounds(overflowY ? clientY - offsetHeight : clientY, maxHeight)}px`);

  const overflowX = $derived(clientX + offsetWidth > window.innerWidth);
  const maxWidth = $derived(window.innerWidth - offsetWidth);
  const left = $derived(`${withinBounds(overflowX ? clientX - offsetWidth : clientX, maxWidth)}px`);

  function clickOutside({ target }: { target: any }) {
    if (!menu?.contains(target)) {
      hide();
    }
  }

  function hide() {
    visible = false;
    onhide?.();
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="container" aria-hidden="{!visible}" bind:this={menu} style:left style:top style:width
    bind:offsetWidth bind:offsetHeight onclick={hide}>
    {#if visible}
    <div class='popup-menu' in:fade={{ duration: 200 }} out:fade={{ duration: 200 }}>
      {@render children?.()}
    </div>
    {/if}
</div>

<style lang="scss">
  div.container {
    position: fixed;
    z-index: 140;
    
    div.popup-menu {
      display: flex;
      flex-direction: column;
      border: 1px solid var(--color-bg-0);
      box-shadow: .1em .1em .4em #00000080;
      max-height: 90vh;
    }
  }
</style>