# FL CMS: Agent working notes

The migration to Svelte 5 is complete in the code. Keep only what further work needs; delete finished items
(history: git).

## Rules

- Deliver changes as a patch. Do not push or deploy without asking.
- Change only what was requested. Do not change behaviour, no incidental refactoring.
- If a check gets worse than before: stop and report, do not adapt tests.
- Do not touch `apps/random-spa`. `apps/song-repo` is no longer needed.
- `packages/svelte-tabulator` should be moved into fl-cms at some point in the future. But that is part of a bigger discussion whether to keep the mono-repo web-apps.

## Conventions

- Events are callback props (`onchanged`, `onupdate`, `onselect`, `onclose` …).
  Exception: `bytemd` in `MarkdownEditor.svelte` only offers `on:change`.
- `preventDefault` through the helper in `lib/utils/event.helper.ts`, not inline.
- Buttons without visible text have a `title`.
- State and streams run through RxJS. Derived streams get `shareReplay` (central instances `refCount: false`,
  Firestore listeners `refCount: true`; `currentStorage$` deliberately `true`). `BehaviorSubject` stays private.
- "Add new entry" with an existing ID overwriting fields with defaults is by design (creator's responsibility). But it is a good idea to inform the user about an existing ID in the dialog. (visual feedback)
- One combined stream per view instead of several subscriptions in the template.
- The UI does not modify stored data itself, it shows what comes back from the store.

## Pitfalls

- A component is only in runes mode once it uses a rune itself.
- Objects for Firestore, CodeMirror or Tabulator: `$state.raw` instead of `$state` (proxies).
- `$store` subscribes only when read; a stream must not write component state.
- `$effect` and `onMount` run in declaration order; `$effect.pre` runs before both.
- A successful build proves nothing about runtime behaviour.

## Checks

    pnpm install          # also after applying a patch that touches a package.json
    pnpm -F @web-apps/svelte-tabulator package
    cd apps/fl-cms
    pnpm test:once        # needs the Firestore emulator
    pnpm vite build
    pnpm check

As of 2026-12-14 without emulator: 174 tests pass, 13 failures only in `schema.service.test.ts` and
`document-persistence.test.ts`; `svelte-check` 0 errors, 0 warnings; `vite build` ok.

To check in the browser without emulator: real Firestore SDK with `disableNetwork`, replace `firebase/auth` and
`firebase/storage` with fakes via Vite alias, serve `getCountFromServer` from the cache.

## To verify

- `pnpm test:once` with the emulator.
- With real Firebase: login including redirect back, file upload, create folder, remove in the image dialog,
  show/hide columns, bulk edit, lazy loading of large collections.
- Node version for build and deployment (≥ 22, because of `@keenmate/svelte-spa-router`).

## Known bugs

Fix only when requested. A: critical or blocking. B: usually has a workaround. C: cosmetic.

### A

- Editing a number cell in the collection table saves it as a string (from the code, not reproduced).

### B

- A rejected table edit still reports "Updated"; paginated collections (> 250 docs) keep showing the unsaved value.
- Option "Only update same values in bulk edit mode" is not implemented: while checked, no table edit is saved.
  Workaround: uncheck it. A redesign of bulk edit (one cell edit applied to all selected rows) is planned.
- Image dialog: pressing Enter in the URL field removes the image.
- `ImageSelect` shows a new selection even if saving it fails.
- "Add collection": errors from `createCollections` are not caught, the user gets no message.
- Failed export or import: the message lacks the error detail and never disappears (`showError` gets the error
  text as duration). Workaround: reload.
- `DynamicMap`: listeners on "Add element" pile up each time the table is rebuilt.
- Switching from emulator to regular settings is problematic (reported by Ortwin, not analysed).
- Changed config with the same `projectId`: the old Firebase app stays active until reload (from the code).

### C

- `Modal`: the close button fires `onclose` twice.
- Snackbar: an expiring timer removes the oldest message, not its own.
- `settingsStore.load()` returns the default object itself on empty storage, `save*()` mutates it.
- `README.md` still says Svelte 4; `ROADMAP.md` lists the Svelte 5 migration as open.

## Missing tests

- `Collection.svelte` (cell edit, bulk edit, lazy loading) and `createTable` in `Collection` / `DynamicMap`.
