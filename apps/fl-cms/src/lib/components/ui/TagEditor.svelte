<script lang="ts">
  import { tick } from "svelte";
  import { confirmed } from "../../utils/input.helper";

  interface Props {
    labels: string[];
    onchange?: (labels: string[]) => void;
  }

  let { labels, onchange }: Props = $props();

  let list = $state<string[]>([]);
  let editRefs: Array<HTMLElement | null> = [];

  $effect.pre(() => {
    list = [...labels];
  });

  function emit() {
    onchange?.($state.snapshot(list));
  }

  async function add() {
    list.push("");

    await tick();
    const el = editRefs[list.length - 1];
    el?.focus();
  }

  function update(event: Event & { currentTarget: EventTarget & HTMLSpanElement; }, i: number) {
    list[i] = event.currentTarget.innerText;
    emit();
    event.currentTarget.blur();
  }

  function remove(tag: string) {
    list = list.filter(t => t !== tag);
    emit();
  }
</script>


<div class="tag-cloud">
  {#each list as value, i}
    <span class="label">
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <span contenteditable="true" bind:this={editRefs[i]}
        onkeyup={(ev) => confirmed(ev) && update(ev, i)}
        onblur={(ev) => update(ev, i)}>
        {value}
      </span>
      <button title="Remove tag" class="remove" onclick={() => remove(value)}>×</button>
    </span>
  {/each}
  <button title="Add tag" class="icon clear" onclick={add}><i class="bx bx-plus"></i></button>
</div>

<style>
  .tag-cloud {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  span[contenteditable="true"] {
    cursor: text;
    outline: none;
  }

  .remove {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 0.9rem;
  }
</style>
