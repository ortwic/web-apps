<script lang="ts">
    import { untrack, type Snippet } from 'svelte';
    import { flip } from 'svelte/animate';
    import { push } from '@keenmate/svelte-spa-router';
    import json from 'json5';
    import { combineLatest, map, Observable, switchMap } from 'rxjs';
    import Toolbar from '../ui/Toolbar.svelte';
    import PopupMenu from '../ui/PopupMenu.svelte';
    import { currentClientUser$ } from '../../stores/app.store';
    import type { ContentService } from '../../stores/db/content.service';
    import Breadcrumb from '../ui/Breadcrumb.svelte';
    import Section from './Section.svelte';

    interface Props {
        contentService$: Observable<ContentService>;
        path: string;
        rootPath?: string;
        commands?: Snippet;
    }

    let { contentService$, path, rootPath = '/page', commands }: Props = $props();

    const disabled = $derived(!$currentClientUser$);

    /**
     * Service, document and content as one consistent snapshot.
     * Emits only when all parts are available, so the template never sees a partial state.
     */
    const view$ = untrack(() => contentService$).pipe(
        switchMap((service) => combineLatest([service.document, service.content]).pipe(
            map(([doc, content]) => doc ? { service, doc, content } : undefined)
        ))
    );

    let currentIndex: number | undefined;
    let addSectionMenu = $state<PopupMenu>();
    let editSectionMenu = $state<PopupMenu>();

    function showPopupMenu(event: MouseEvent, role: 'add' | 'edit', index?: number) {
        currentIndex = index;
        if (role === 'edit') {
            editSectionMenu?.showPopupMenu(event);
        } else {
            addSectionMenu?.showPopupMenu(event);
        }
    }
</script>

<header>
    <Toolbar showNav={true}>
        {@render commands?.()}
        {#snippet title()}
        <span>
            <Breadcrumb {path} {rootPath} onnavigate={(path) => push(`/${path}`)} />
        </span>
        {/snippet}
    </Toolbar>
</header>

<section class="content-64">
    {#if $view$}
        {@const { service, doc, content } = $view$}
        <Section open={!content.length} value={doc} title="Details of {service.name}"
            property={{ dataType: 'map', properties: service.properties }} type="details"
            onchanged={(args) => service.update(doc, args)}>
            {#snippet commands()}
            <span>
                <button class="icon clear" disabled={disabled || !service.hasContentDefinition} title="Add section"
                    onclick={(ev) => showPopupMenu(ev, 'add', 0)}>
                    <i class="bx bx-plus"></i>
                </button>
            </span>
            {/snippet}
        </Section>
        
        {#each content as { type, value, __id }, i (__id ?? json.stringify({ type, value }))}
        <div animate:flip={{ duration: 300 }}>
        {#if value !== null && service.types[type]}
        <Section {value} {type} property={service.types[type]} {disabled}
            onchanged={(args) => service.section(i).update(doc, args)}>
            {#snippet commands()}
            <span>
                <button class="icon clear" {disabled} title="Add section"
                    onclick={(ev) => showPopupMenu(ev, 'add', i)}>
                    <i class="bx bx-plus"></i>
                </button>
                <button class="icon clear" {disabled} title="Move up"
                    onclick={() => service.section(i).moveUp(doc)}>
                    <i class="bx bx-up-arrow"></i>
                </button>
                <button class="icon clear" {disabled} title="Move down"
                    onclick={() => service.section(i).moveDown(doc)}>
                    <i class="bx bx-down-arrow"></i>
                </button>
                <button class="icon clear" {disabled} title="Edit section"
                    onclick={(ev) => showPopupMenu(ev, 'edit', i)}>
                    <i class="bx bx-dots-vertical"></i> <!-- ⋮ -->
                </button>
            </span>
            {/snippet}
        </Section>
        {:else}
        <h2 class="input">Property definition for <span class="emphasis">'{type}'</span> not found!</h2>
        {/if}
        </div>
        {/each}

        <PopupMenu bind:this={editSectionMenu}>
            <div class="small popup-menu no-wrap y-flex">
                <button class="btn" {disabled} 
                    onclick={() => currentIndex !== undefined && service.section(currentIndex).remove(doc)}>
                    <span class="emphasis"><i class="bx bx-trash"></i> remove</span>
                </button>
            </div>
        </PopupMenu>

        <PopupMenu bind:this={addSectionMenu}>
            <div class="small popup-menu y-flex">
                <div class="center emphasis" style="margin:.4em .8em">&mdash; Add &mdash;</div>
                {#each Object.keys(service.types) as type}
                    <button class="btn" {disabled} 
                        onclick={() => currentIndex !== undefined && service.section(currentIndex).insert(type, doc)}>
                        <span class="emphasis"> {type}</span>
                    </button>
                {/each}
            </div>
        </PopupMenu>
    {:else}
        <h2 class="emphasis">Document '{path}' not found</h2>
    {/if}
</section>

<style lang="scss">
</style>
