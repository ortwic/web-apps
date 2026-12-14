<script lang="ts">
  import { normalizePath, trimSlashes } from '../../utils/string.helper';

  interface Props {
    path: string;
    rootLabel?: string;
    rootPath?: string;
    separator?: string;
    onnavigate?: (path: string) => void;
  }

  let { path, rootLabel = 'Index', rootPath = '', separator = '/', onnavigate }: Props = $props();

  const segments = $derived(normalizePath(path)?.split('/').filter(Boolean) ?? []);

  // build hrefs for each segment: accumulate with leading '/'
  const hrefs = $derived(segments.map((_, i) => `${rootPath}/${segments.slice(0, i + 1).map(encodeURIComponent).join('/')}`));

  function navigate(event: MouseEvent, href: string) {
      event.preventDefault();
      onnavigate?.(trimSlashes(href) ?? '');
  }
</script>


{#key path}
<nav class="breadcrumb" aria-label="Breadcrumb">
  <ol>
    {#if rootLabel}
      <li class="crumb">
        {#if segments.length}
          <a href="/" onclick={e => navigate(e, '/')} aria-label="{rootLabel}">
            {rootLabel}
          </a>
        {:else}
          <span class="current" aria-current="page">{rootLabel}</span>
        {/if}
        {#if segments.length}
          <span class="sep" aria-hidden="true">{separator}</span>
        {/if}
      </li>
    {/if}

    {#each segments as seg, i}
      <li class="crumb">
        {#if i < segments.length - 1}
          <a href={hrefs[i]} onclick={e => navigate(e, hrefs[i])}>
            {@html decodeURIComponent(seg)}
          </a>
        {:else}
          <span class="current" aria-current="page">{@html decodeURIComponent(seg)}</span>
        {/if}

        {#if i < segments.length - 1}
          <span class="sep" aria-hidden="true">{separator}</span>
        {/if}
      </li>
    {/each}
  </ol>
</nav>
{/key}

<style>
  .breadcrumb ol {
    display: flex;
    list-style: none;
    padding: 0;
    margin: 0;
    align-items: center;
    flex-wrap: nowrap;
    overflow: auto;
  }

  .crumb {
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
  }

  .current {
    padding: 0.125rem 0.25rem;
  }

  .sep {
    text-indent: .2em;
    margin: 0 0.35rem;
  }
</style>
