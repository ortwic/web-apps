# FL CMS: Migration Svelte 4 → 5 (Arbeitsanweisung für den Agenten)

Geltungsbereich: `apps/fl-cms` und `packages/svelte-tabulator` im Monorepo `ortwic/web-apps`.
Geprüft am Commit `11c45fa` (10.07.2026), am 01.12.2026.

## Regeln

- Das Migrationsskript (`sv migrate svelte-5`) NICHT verwenden.
- Pro Sitzung genau EINEN offenen Punkt bearbeiten, danach prüfen, committen, abhaken.
- Auf einem eigenen Branch arbeiten. Nicht pushen oder deployen ohne Rückfrage.
- Verhalten nicht ändern, nebenbei nichts refactoren.
- State und Streams in eigenem Code laufen über RxJS (Stufe A2).
- Ist ein Check schlechter als vorher: anhalten und berichten, nicht Tests anpassen.
- `apps/random-spa` nicht anfassen. `apps/song-repo` wird nicht mehr gebraucht (Stand
  01.12.2026); es passt nicht mehr zum Svelte-5-Stand von `svelte-tabulator`.

## Checks (im Repo-Root bzw. in `apps/fl-cms`)

    pnpm install
    pnpm -F @web-apps/svelte-tabulator package
    cd apps/fl-cms
    pnpm test:once        # braucht den Firestore-Emulator
    pnpm vite build
    pnpm check

Gemessene Ausgangslage (ohne Emulator): 88 von 96 Tests grün, 8 Fehlschläge in
`schema.service.test.ts`; `svelte-check` 16 Fehler; `vite build` erfolgreich.

## Stufe 0: Sicherheitsnetz

Vorhanden sind 7 Testdateien in fl-cms, keine davon testet eine `.svelte`-Komponente.
Vor Stufe 2 Verhaltenstests ins Repo aufnehmen (Playwright mit Firebase-Emulator oder
@testing-library/svelte):

- [ ] Ausgangswerte mit Emulator messen und hier eintragen
- [ ] `Collection.svelte`: Zelle bearbeiten, Bulk-Edit (laut Ortwin unzuverlässig,
      nicht im Rahmen der Migration umbauen), Nachladen großer Collections
- [ ] `MediaBrowser.svelte`: Liste erscheint nach dem Laden
- [ ] `MarkdownEditor.svelte`: Bild auswählen und Dialog schließen
- [ ] `Modal.svelte`, `PopupMenu.svelte`, `Input.svelte`
- [ ] `Table.svelte`: Daten-Updates, Wechsel Hoch-/Querformat

## Stufe A: Vorbereitung (noch auf Svelte 4)

Jeder Punkt wird auf Svelte 4 umgesetzt und geprüft, ein Commit pro Punkt.
Zeilennummern beziehen sich auf Commit `11c45fa`.

### A1 Brüche beim Upgrade (unter Svelte 4 geprüft: Build, Checks, Verhaltensvergleich)

- [ ] `MarkdownEditor.svelte`: `$on` → `on:select` / `on:close`
- [ ] `MediaBrowser.svelte`: `$: items = $items$;` und `{items}` verwenden
- [ ] `db/document.service.ts`: `Invalidator<T[]>` → `() => void`

### A2 Svelte Stores → RxJS

Muster:

```ts
export function createCurrentUser() {
    const user = new BehaviorSubject<User | null>(null);

    return {
        user$: user.asObservable(),
        setUser(next: User | null) {
            user.next(next);
        },
    };
}

export const appAdapter$ = settings$.pipe(
    map((settings) => new FirebaseAppAdapter(settings)),
    shareReplay({ bufferSize: 1, refCount: false }),
);
```

Regeln:

- Jedes frühere `derived` bekommt `shareReplay`, sonst erzeugt jeder Leser eine eigene
  Instanz (z. B. mehrere `StorageService` mit getrenntem Zustand). Zentrale Instanzen:
  `refCount: false`. Streams mit Firestore-Listenern: `refCount: true`.
- `BehaviorSubject` bleibt privat; Änderungen nur über Methoden.
- `get(store)` → `firstValueFrom(...)` bzw. gekapselter Getter für den aktuellen Wert.
- `subscribe` liefert eine `Subscription` (`.unsubscribe()`), keine Funktion.
- `$name$` im Markup funktioniert weiter; der erste Wert kann `undefined` sein.

Reihenfolge, ein Commit pro Punkt (Konsumenten jeweils mit umstellen):

- [x] `settings.store.ts` samt `settings.store.spec.ts` und `App.svelte` (Patch `fl-cms-a2-rxjs-settings-app.patch`; Fabrik `createSettingsStore()`, `restore()` statt `settingsStore.set(...)`)
- [x] `app.store.ts`: `currentClientUser$`, `appAdapter$` (`shareReplay`); `appStore` bleibt vorläufig als Brücke (`toStore`) bis `currentStorage`/`currentFirestore` umgestellt sind
- [x] `storage.service.ts`: `currentStorage` → `currentStorage$`; `file-url.action.ts`, `column.helper.ts`
      (`get` auf `currentStorage`); Konsumenten `MarkdownEditor`, `MediaBrowser`, `ImageSelect` (Patch `fl-cms-a2-punkt3-currentstorage-rxjs.patch`)
- [x] `notification.store.ts` (`exists` abonniert heute ohne Abmeldung); Konsument `Snackbar.svelte` (Patch `fl-cms-a2-notification-store-rxjs.patch`)
- [ ] `document.service.ts`, `schema.service.ts`, `firestore.helper.ts` samt
      `schema.service.test.ts` (Emulator nötig); `Index`, `CollectionEditor`, `Page`, `Config`
      — umgesetzt (05.12., siehe Protokoll); Haken erst nach `pnpm test:once` mit Emulator
- [ ] Komponenten ohne `derived`: `Page`, `SelectCollection`, `Header`, `Settings`,
      `FirebaseConfigEditForm`, `Index` (reine Anzeigewerte dürfen `$:` sein)
- [ ] `Collection.svelte`: `toStore` entfernen, Observables mit `shareReplay`
- [ ] `rx.store.ts`: `toStore` löschen; `fromStore` nur noch für `svelte-spa-router`
- [ ] `svelte-tabulator`: `media.store.ts`, `table-view.store.ts` (zusammen mit A5)

### A3 Weitere Hindernisse für Runes

- [ ] `FirebaseConfigEditForm`: `validateJson` (in `$:`) darf weder `config` setzen noch
      `showError` als versteckten Nebeneffekt einer Berechnung auslösen
- [ ] `Collection.svelte:207`: `bind:showSelectFile` → `bind:this`, Methode direkt aufrufen

### A4 `createEventDispatcher` → Callback-Props (`export let onchanged`)

Komponente und ALLE Aufrufer im selben Commit. DOM-Events (`on:click`) bleiben.

- [ ] Unbenutzte Events entfernen: `Expand` (open, close), `PopupMenu` (hide), `DropZone` (enter)
- [ ] `PropertyMap.svelte:115`: hört auf `change`, `SectionCards` sendet nur `changed`
      (Fehler laut Codeanalyse; Korrektur ändert Verhalten, separat testen)
- [ ] ui: `Breadcrumb`, `CodeEditor`, `DropZone`, `Input`, `MarkdownEditor`, `Modal`,
      `Select`, `TagEditor`
- [ ] media: `MediaList`, `MediaGrid`, `MediaBrowser`, `ImageDialog`
- [ ] content: `ImageSelect`, `DynamicMap`, `SectionCards`, `Section`, `PropertyMap`
      (die letzten drei rufen sich gegenseitig auf: zusammen umstellen), `CollectionImport`
- [ ] common: `Login`, `TermsOfUseDialog`

### A5 Table-Komponente (übernimmt Ortwin)

- [ ] `Table.svelte` durch die Action aus `ortwic/song-repo`, Branch `develop`, ersetzen.
      Auf Svelte 4 `table.action.ts` direkt nutzen: der Wrapper `table.svelte.ts` verwendet
      `$state` (nur Svelte 5). App-spezifische Importe (`store/...`) entkoppeln.
- Die Action erwartet `data$: Observable` (siehe A2, `Collection.svelte`).
- Lücken der Action (Stand `c6397d4`): `SelectRowModule` nicht registriert; kein `addData`
  für angehängte Zeilen; kein Suchfeld im Hochformat; kein `groupContextMenu`; kein
  Schalter `enableResponsiveLayoutSupport`

### A6 Direktiven und DOM-Zugriffe (optional)

- [ ] `DynamicMap.svelte`: `addEventListener` in `init` → `on:click` mit gemerkter Tabelle
      (`init` läuft bei jedem Neuaufbau der Tabelle, Listener sammeln sich)
- [ ] `Modal.svelte`: `$: if (open)` + `bind:this` → `use:dialog={open}`
- [ ] `PopupMenu.svelte`: `document.addEventListener` + `onDestroy` → `use:clickOutside`
      (Capture-Phase beibehalten)
- [ ] `MediaBrowser`, `TagEditor`: `tick()` + `focus()` → Fokus-Action (Zeitpunkt testen)
- [ ] `on:...|preventDefault` → `event.preventDefault()` im Handler (23 Stellen)

## Stufe 1: Svelte 5, Syntax bleibt (Legacy-Modus) — im Patch umgesetzt

Nach Stufe A muss der Patch neu aufgebaut werden, er überschneidet sich mit A1, A2 und A4.

- [x] Abhängigkeiten: `svelte ^5`, `vite-plugin-svelte ^4`, `svelte-check ^4`, `svelte-i18n ^4`
- [x] `main.ts` (App und Tabulator-Demo): `mount()`
- [x] `MarkdownEditor.svelte`: `$on` ersetzt
- [x] `document.service.ts`: Typ `Invalidator` entfernt
- [x] `MediaBrowser.svelte`: Store wird im Script gelesen (sonst endloser Ladekreis)
- [x] `Table.svelte`: `setData` ignoriert die zerstörte Instanz (entfällt nach A5)
- [ ] Manuell mit echtem Firebase-Projekt: Login, Tabelle, Dokument-Editor, Schema-Editor,
      Medien (Upload, Löschen, Ordner), alle Routen
- [ ] `pnpm test:once` mit Emulator
- [ ] `svelte-spa-router` 3.3.0 erzeugt eine Build-Warnung (fehlende `exports`-Bedingung);
      Update separat prüfen

## Typische Fallen (in Stufe 1 aufgetreten)

- Svelte 5 abonniert `$store` erst beim Lesen. Hängt ein Seiteneffekt im Stream (`tap`)
  von Markup ab, das erst danach sichtbar wird, blockiert sich beides gegenseitig.
- `$:` läuft erneut, sobald eine Store-Variable neu zugewiesen wird; `$store` kann dann
  noch den alten Wert enthalten.
- Ein erfolgreicher Build beweist nichts über das Laufzeitverhalten.

## Stufe 2: Runes, eine Komponente pro Commit

Reihenfolge: Blattkomponenten in `components/ui`, dann `media`, `common`, `settings`,
`schema`, `content`, `routes`.

Pro Komponente:

- `export let` → `$props()`
- `$:` mit reiner Berechnung → `$derived`; mit Seiteneffekt → `$effect`
- Lokaler State, der die Anzeige aktualisieren muss → `$state`
- `createEventDispatcher` → Callback-Props; ALLE Aufrufer im selben Commit anpassen
- `on:click` → `onclick`; `<slot>` → `{@render ...}`, erst wenn alle Aufrufer passen
  (Ausnahme: Custom Elements behalten `<slot>`)
- Props, die in der Komponente verändert werden, hier entscheiden (Callback, lokaler
  State oder `$bindable`): `Input`, `TagEditor`, `Expand`, `ImageSelect`, `SectionCards`,
  `ImagePreview`, `TermsOfUseDialog`, `CollectionEditor`
- Objekte, die an Tabulator, CodeMirror oder Firebase gehen: prüfen, ob `$state.raw`
  nötig ist (`$state` erzeugt Proxys bei Objekten und Arrays)

## Offene Punkte / Protokoll

(Agent trägt hier nach jeder Sitzung ein: erledigt, Check-Ergebnisse, Auffälligkeiten.)

### 03.12.2026: A2 Punkt 3 (`currentStorage`), Basis Branch `fl-cms/svelte5` @ a6294a4, unter Svelte 4

- Erledigt: siehe Haken oben. Nicht committet, nicht gepusht (Patch).
- Checks: vitest 88/96 (dieselben 8 Fehlschläge); svelte-check 17 Fehler / 5 Warnungen, Liste identisch zu a6294a4
  (gemessen in dieser Umgebung; MD nennt 16, Abweichung ungeklärt); `vite build` ok; `tsc -p tsconfig.node.json` ok.
- Verhaltensvergleich a6294a4 gegen neu, jeweils identisch: `app.py` (Auth-Emulator), `run.py`/`run2.py` (Mock-Harness),
  `media.py` (echte App, echte Anmeldung, `firebase/storage` durch In-Memory-Fake ersetzt, da Storage-Emulator-Download gesperrt).
- Abweichung von der Regel „zentrale Instanzen: refCount: false“: `currentStorage$` nutzt `refCount: true`, weil das alte
  `derived` die Instanz nach dem letzten Abmelden verworfen hat (`StorageService.items$` ist ein `BehaviorSubject`-Cache).
  Entscheidung 04.12.: `refCount: true` bleibt; per Test festgeschrieben (siehe Nachtrag).
- `column.helper.ts`: `previewImage` löst den Storage beim Aufruf statt beim Spaltenaufbau auf (`prepareColumnDefinitions` bleibt synchron).
- Nicht geprüft: Firestore-Pfade, `pnpm test:once` mit Emulator, echtes Firebase-Projekt.
- Testskripte: `Harness.svelte` ohne `Table` (seit ff6c397 entfernt); `vite.harness.mjs` neu geschrieben (fehlte im Archiv).

### 04.12.2026: Nachtrag A2 Punkt 3 (Folgecommit auf 59cee4a)

- `firstValueFrom(currentStorage$)` ersetzt durch `getCurrentValue(source$, name)` (`utils/rx.helper.ts`, gekapselter Getter
  laut A2-Regel). Er liest den Wert synchron und wirft, wenn die Quelle nicht synchron emittiert oder ohne Wert endet
  (statt endlos zu warten); Fehler der Quelle werden unverändert weitergeworfen. Eingesetzt in `file-url.action.ts` und
  `column.helper.ts` (`previewImage`, dort weiter über das bestehende `.catch(console.warn)`).
- Neue Tests: `rx.helper.spec.ts` (10), `storage.service.spec.ts` (9; `firebase/*` gemockt). Sie legen fest: Settings-Wechsel
  liefert neue Adapter und neue `StorageService`-Instanz, auch für Abonnenten, die erst danach kommen; kein Übertrag von
  `items$`; Instanz wird nach dem letzten Abmelden verworfen.
- Gegenprobe (Code absichtlich kaputt gemacht, Tests schlagen fehl): `take(1)` in `currentStorage$` (5 Tests rot),
  `take(1)` in `appAdapter$` (6 rot), `refCount: false` (1 rot, nur der Test zum Verwerfen).
- Checks: vitest 107/115 (dieselben 8 Fehlschläge); svelte-check unverändert (17 Fehler, Liste identisch); `vite build` ok;
  `tsc -p tsconfig.node.json` ok; `media.py` identisch zu a6294a4.
- Nicht Teil der Migration, separat zu betrachten:
  - (vom Entwickler gemeldet) Wechsel von Emulator- auf reguläre Settings ist problematisch: die emulatorspezifische
    Initialisierung (`emulatedFirestores`/`emulatedStorages`/`currentAuths`, `connect*Emulator`) wurde schon aufgerufen und
    wird nicht verworfen. Umgekehrt (regulär → Emulator) funktioniert es. Nicht analysiert.
  - (nur aus dem Code gelesen, nicht ausgeführt) `FirebaseAppAdapter.getClientApp` nutzt `getApps().find(name)` mit dem
    Projektschlüssel als Namen; wird eine Konfiguration unter gleicher `projectId` geändert, bleibt die zuvor
    initialisierte Firebase-App mit den alten Optionen bestehen.
  - (nur aus dem Code gelesen) `settingsStore.load()` gibt bei leerem localStorage das Objekt `DefaultAppSettings` selbst
    zurück; `save*()` verändert dieses dann.

### 04.12.2026: A2 `notification.store.ts`, Basis d65e94d, unter Svelte 4 (auf ausdrückliche Freigabe in derselben Sitzung wie Punkt 3)

- `messageStack` ist jetzt eine Fabrik `createMessageStack()` mit privatem `BehaviorSubject`: `messages$`, `push`, `pop`, `exists`.
  `exists` liest den aktuellen Wert direkt; das frühere Abonnement ohne Abmeldung (Leck bei jedem `show*`-Aufruf) entfällt.
  `showInfo`/`showWarn`/`showError` unverändert. `Snackbar.svelte`: `$messageStack` → `$messages$`. Weitere Konsumenten von
  `messageStack` gibt es nicht (alle anderen nutzen `show*`).
- Neu: `notification.store.spec.ts` (16 Tests, Fake-Timer). Die Tests zu `show*` (7) laufen auch gegen die alte Implementierung grün
  (temporäre Kopie, wieder entfernt): Verhalten gleich.
- Gegenprobe mit absichtlich kaputtem Code (Reihenfolge, `pop`, Typvergleich in `exists`, invertiertes `exists`, Timeout):
  jeweils 1 bis 7 Tests rot.
- Checks: vitest 123/131 (dieselben 8 Fehlschläge); svelte-check unverändert (17 Fehler, Liste identisch); `vite build` ok;
  `tsc -p tsconfig.node.json` ok. Browser (`snackbar.py`, echte App, Auth-Emulator): Meldungen, Reihenfolge, Typen und Verschwinden
  nach 5 s identisch zu d65e94d.
- Nicht Teil der Migration (bestehendes Verhalten, mit der neuen Implementierung gemessen; `show`/`pop` sind unverändert):
  Der Timer in `show()` ruft `pop()` auf und entfernt damit die älteste Meldung, nicht die eigene. `showError('long', 10)` gefolgt
  von `showInfo('short', 5)`: nach 5 s verschwindet `long`, `short` bleibt bis 10 s.
- Nicht geprüft: Verhalten unter Svelte 5.

### 05.12.2026: A2 `document.service.ts`, `schema.service.ts`, `firestore.helper.ts`, Basis ab79d06, unter Svelte 4

- `DocumentStore`: `documents$` statt `subscribe`. `SchemaStore`: `collections$` statt `subscribe`.
- `currentFirestore` → `currentFirestore$`; `createSchemaStore` liefert ein Observable. Brücke `appStore` entfernt.
- `refCount: true` für `currentFirestore$`, `createSchemaStore`, `collections$` (wie das frühere `derived`).
- Konsumenten: `Index`, `Config`, `Page`, `CollectionEditor`, zusätzlich `SelectCollection` (las `DocumentStore` als Store;
  dessen `derived` ist damit entfallen).
- Neu: `firestore.helper.spec.ts` (2). `schema.service.test.ts` und `data-source.store.spec.ts` angepasst.
- Checks: vitest 125/133 ohne Emulator (dieselben 8 Fehlschläge); svelte-check 17 Fehler wie vorher (nur Zeilen verschoben);
  `vite build` ok; `tsc -p tsconfig.node.json` ok.
- Mit temporärem In-Memory-Firestore-Fake (nicht im Repo): die 8 Schema-Tests alt und neu grün; Browservergleich alt/neu
  (Index, Unter-Collection-Dialog, Collection, Dokument, Config, Live-Update) identisch, keine Seitenfehler.
- Offen: `pnpm test:once` mit Emulator; Anlegen/Löschen/Speichern in der Oberfläche; echtes Firebase-Projekt.
- Nachtrag (auf Wunsch von Ortwin): `documents$` ohne `BehaviorSubject`; der `onSnapshot`-Listener entsteht beim ersten
  Abonnement und wird nach dem letzten abgemeldet (`refCount: true`). `unsubscribe` an `DocumentStore`/`SchemaStore` entfällt.
