# FL CMS: Migration Svelte 4 → 5 (Arbeitsanweisung für den Agenten)

Geltungsbereich: `apps/fl-cms` und `packages/svelte-tabulator` im Monorepo `ortwic/web-apps`.
Geprüft am Commit `11c45fa` (10.07.2026), am 01.12.2026; Stand und Haken aktualisiert am 06.12.2026.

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

Gemessene Ausgangslage (ohne Emulator, 06.12.2026): 130 von 138 Tests grün, 8 Fehlschläge in
`schema.service.test.ts`; `svelte-check` 17 Fehler (alle schon vor der Migration vorhanden); `vite build` erfolgreich.
Mit Emulator (`pnpm test:once`): grün (Ortwin, 06.12.2026, auf Svelte 4).
`packages/svelte-tabulator`: `pnpm check` 7 Fehler (fehlendes `$lib/stores/table-view.store.js`, implizite `any`), unabhängig von Svelte 5.

## Stufe 0: Sicherheitsnetz

Komponententests (Vitest + `@testing-library/svelte`) gibt es bisher nur für `MediaBrowser` und
`MarkdownEditor` (`media.component.spec.ts`; Stubs in `src/tests/stubs`).
Vor Stufe 2 weitere Verhaltenstests ins Repo aufnehmen (Playwright mit Firebase-Emulator oder
@testing-library/svelte):

- [x] Ausgangswerte (siehe oben)
- [ ] `Collection.svelte`: Zelle bearbeiten, Bulk-Edit (laut Ortwin unzuverlässig,
      nicht im Rahmen der Migration umbauen), Nachladen großer Collections
- [x] `MediaBrowser.svelte`: Liste erscheint nach dem Laden
- [x] `MarkdownEditor.svelte`: Bild auswählen und Dialog schließen
- [ ] `Modal.svelte`, `PopupMenu.svelte`, `Input.svelte`
- [ ] `createTable` (Action) in `Collection.svelte` / `DynamicMap.svelte`: Daten-Updates, Wechsel Hoch-/Querformat

## Stufe A: Vorbereitung (noch auf Svelte 4)

Jeder Punkt wird auf Svelte 4 umgesetzt und geprüft, ein Commit pro Punkt.
Zeilennummern beziehen sich auf Commit `11c45fa`.

### A1 Brüche beim Upgrade (unter Svelte 4 geprüft: Build, Checks, Verhaltensvergleich)

- [x] `MarkdownEditor.svelte`: `$on` → `on:select` / `on:close` (Commit b968ada)
- [x] `MediaBrowser.svelte`: `$: items = $items$;` und `{items}` verwenden (Commit b968ada)
- [x] `db/document.service.ts`: `Invalidator<T[]>` entfernt (durch A2 erledigt)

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

Reihenfolge, ein Commit pro Punkt (Konsumenten jeweils mit umstellen).
Die Punkte nach `firestore.helper.ts` sind für das Upgrade NICHT nötig (Legacy-Modus unterstützt Svelte Stores);
sie folgen nach Stufe 1 (siehe „Reihenfolge ab hier“):

- [x] `settings.store.ts` samt `settings.store.spec.ts` und `App.svelte` (Patch `fl-cms-a2-rxjs-settings-app.patch`; Fabrik `createSettingsStore()`, `restore()` statt `settingsStore.set(...)`)
- [x] `app.store.ts`: `currentClientUser$`, `appAdapter$` (`shareReplay`); `appStore` bleibt vorläufig als Brücke (`toStore`) bis `currentStorage`/`currentFirestore` umgestellt sind
- [x] `storage.service.ts`: `currentStorage` → `currentStorage$`; `file-url.action.ts`, `column.helper.ts`
      (`get` auf `currentStorage`); Konsumenten `MarkdownEditor`, `MediaBrowser`, `ImageSelect` (Patch `fl-cms-a2-punkt3-currentstorage-rxjs.patch`)
- [x] `notification.store.ts` (`exists` abonniert heute ohne Abmeldung); Konsument `Snackbar.svelte` (Patch `fl-cms-a2-notification-store-rxjs.patch`)
- [x] `document.service.ts`, `schema.service.ts`, `firestore.helper.ts` samt
      `schema.service.test.ts`; `Index`, `CollectionEditor`, `Page`, `Config` (Emulator-Test grün, Ortwin 06.12.)
- [x] Komponenten ohne `derived`: `Page`, `Header`, `Settings`, `Index` (`SelectCollection` war schon in A2/documents erledigt;
      `FirebaseConfigEditForm` enthielt kein `derived`); Anzeigewerte jetzt `$:`
- [x] `Collection.svelte`: `toStore` entfernt, Observables `documents$`, `isLoading$`, `hasMore$`, `totalCount$` mit `shareReplay` (`refCount: true`)
- [x] `rx.store.ts`: `toStore` gelöscht; `fromStore` mit Stufe 2a ebenfalls (ersetzt durch `fromRune`)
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

### A5 Table-Komponente (erledigt von Ortwin)

- [x] `Table.svelte` ist entfallen; `Collection.svelte` und `DynamicMap.svelte` nutzen `createTable` (Action) aus
      `@web-apps/svelte-tabulator`. Die Action erwartet `data$: Observable`.
- [ ] Offene Lücken der Action gegenüber dem alten Stand (Stand `c6397d4`, nicht neu verifiziert): kein `addData` für
      angehängte Zeilen (`addData` wird in `table.action.ts` inzwischen aufgerufen), kein Suchfeld im Hochformat,
      kein `groupContextMenu`, kein Schalter `enableResponsiveLayoutSupport`. Vor Stufe 2 prüfen.
- [ ] `svelte-tabulator`: `media.store.ts` (Svelte Store) und das fehlende `table-view.store.ts` (siehe `pnpm check`)

### A6 Direktiven und DOM-Zugriffe (optional)

- [ ] `DynamicMap.svelte`: `addEventListener` in `init` → `on:click` mit gemerkter Tabelle
      (`init` läuft bei jedem Neuaufbau der Tabelle, Listener sammeln sich)
- [ ] `Modal.svelte`: `$: if (open)` + `bind:this` → `use:dialog={open}`
- [ ] `PopupMenu.svelte`: `document.addEventListener` + `onDestroy` → `use:clickOutside`
      (Capture-Phase beibehalten)
- [ ] `MediaBrowser`, `TagEditor`: `tick()` + `focus()` → Fokus-Action (Zeitpunkt testen)
- [ ] `on:...|preventDefault` → `event.preventDefault()` im Handler (23 Stellen)

## Stufe 1: Svelte 5, Syntax bleibt (Legacy-Modus)

Umgesetzt am 06.12.2026 auf dem Branch (Commit „upgrade to svelte 5 in legacy mode“).

- [x] Abhängigkeiten: `svelte ^5` (aufgelöst 5.60.2), `vite-plugin-svelte ^4`, `svelte-check ^4`, `svelte-i18n ^4`
      in `apps/fl-cms` und `packages/svelte-tabulator`; `pnpm-lock.yaml` aktualisiert
- [x] `main.ts` (App und Tabulator-Demo): `mount()`
- [x] `vitest.config.ts`: `resolve.conditions: ['browser']` (sonst `lifecycle_function_unavailable`, Svelte 5 lädt den Server-Build)
- [x] `$on` in `MarkdownEditor` und Items-Lesen in `MediaBrowser` (A1)
- [x] Checks: vitest 130/138 (nur die 8 Emulator-Tests), `svelte-check` 17 Fehler (Liste identisch zu Svelte 4), `vite build` ok
- [x] Browser (Svelte 5, In-Memory-Firestore-Fake): Index, Unter-Collection-Dialog, Collection, Dokument, Config,
      fehlende Config, Live-Update liefern denselben Text wie unter Svelte 4; keine Seitenfehler
- [ ] `pnpm test:once` mit Emulator auf Svelte 5
- [ ] Manuell mit echtem Firebase-Projekt: Login, Tabelle, Dokument-Editor, Schema-Editor,
      Medien (Upload, Löschen, Ordner), alle Routen
- [x] `svelte-spa-router` 3.3.0 (Build-Warnung) ersetzt durch `@keenmate/svelte-spa-router` (Stufe 2a)
- [ ] `svelte-collapse` (`Expand.svelte`) ist ein Svelte-4-Paket ohne Typen; unter Svelte 5 im Browser prüfen
- Nicht getestet unter Svelte 5: Tabulator-Tabelle (`createTable`) und Bulk-Edit im Browser

## Stufe 2a: Router `@keenmate/svelte-spa-router` und Runes für die Routen-Komponenten

Umgesetzt am 06.12.2026. Hintergrund: `location()`, `querystring()` und `routeParams()` des neuen Routers sind
nur in Runes-Komponenten reaktiv (in Legacy-Komponenten bleibt der erste Wert stehen, auch im Template; im Wegwerf-Projekt
mit Svelte 5.60.2 geprüft). `push` und `link` funktionieren überall.

- [x] Paket getauscht (`^5.3.0`, README: Node 22+ für Produktions-Builds), `src/routes.setup.ts` mit `defineRoutes`
      (`routes`, `nav`, `paths`), `App.svelte` nutzt `routes`
- [x] Runes: `Header` (`$derived`), `Config` (`$derived`), `Media` (`$state`), `Page` (`$state`); Parameter über `fromRune(() => routeParams()?.wild)`
- [x] Legacy geblieben, weil nur einmalig oder bei Ereignis gelesen: `Settings` (`returnUrl()` beim Login),
      `FirebaseConfigEditForm` (`querystring()` in `onMount`); `Document` braucht keinen Router mehr (`path` statt `$params?.wild`)
- [x] `src/lib/utils/rune.helper.svelte.ts` (`fromRune`) ersetzt `rx.store.ts`/`fromStore`; muss während der
      Komponenteninitialisierung aufgerufen werden (Effekt hängt an der Komponente). Eine erste Variante mit
      `$effect.root` aktualisierte nur einmal, das hat der Browser-Test gezeigt, nicht der Unit-Test
- [x] Tests: `rune.helper.spec.ts` (3), Host-Stub `src/tests/stubs/RuneHost.svelte`
- [x] Checks: vitest 133/141 (nur Emulator-Tests), `svelte-check` Liste identisch zur Ausgangslage, `vite build` ok
- [x] Browser (Firestore-Fake): Index, Collection, Dokument, Config (inkl. Unterpfad und unbekannter Pfad) mit
      Routenwechseln ohne Reload, Header-Link mit `return`, Settings, 404
- [ ] Nicht im Browser geprüft: `Media`-Route (Fake ohne Storage), Login-Rückkehr (`returnUrl`), `FirebaseConfigEditForm` mit URL-Parametern
- [ ] Manuell mit echtem Projekt, dazu Node-Version von Build und Deployment (≥ 22) prüfen
- [ ] Offen: weitere Router-Funktionen (`nav`, `paths`) statt Pfad-Strings nutzen, optional

## Reihenfolge ab hier (Stand 06.12.2026)

1. Stufe 1 und 2a abschließen (die offenen Punkte oben, vor allem Emulator-Test und manueller Test).
2. Rest von A2 (derived, `Collection.svelte`, `rx.store.ts`, `media.store.ts`): Einheitlichkeit, nicht Voraussetzung.
3. A3 und A4 nur, soweit sie in Stufe 2 ohnehin pro Komponente anfallen (Dispatcher → Callback-Props).
4. A6: optional, am wenigsten zielführend.
5. Stufe 2 (Runes) komponentenweise; vorher Verhaltenstests für die jeweilige Komponente.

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

### 06.12.2026: A1, Stufe 1 (Upgrade), Basis 4f017e1

- Commits: `b968ada` (A1, Komponententests), danach das Upgrade. Nicht gepusht.
- Die Stufe-1-Haken stammten vorher aus einem alten Patch und waren im Code nicht umgesetzt.
- Checks und Browservergleich: siehe Stufe 1.
- Fund: der Komponententest für Events braucht in Svelte 5 einen Host (`$on` entfällt); `MediaBrowserHost.svelte`.

### 06.12.2026: A2 Rest (Komponenten, Collection, rx.store), unter Svelte 5 (Legacy-Modus)

- `derived` in `Header`, `Settings`, `Index`, `Page` ersetzt (`$:` bzw. `fromStore(params).pipe(...)` mit `shareReplay`).
- `Collection.svelte` ohne `toStore`; `rx.store.ts` enthält nur noch `fromStore`.
- Checks: vitest 130/138 (8 Emulator-Tests), `svelte-check` Liste identisch zur Ausgangslage, `vite build` ok.
- Browser (In-Memory-Firestore-Fake): Index, Collection (Zeilen, Zähler), Dokument, Config, Settings (Zurück-Link mit `return`, Theme-Umschalter), Header-Icon je Route.
- Offen für diesen Punkt: Tabulator-Tabelle mit echten Daten (Paginierung, `hasMore`), Bulk-Edit.

### 06.12.2026: Stufe 2a (Router und Runes für Routen-Komponenten)

- Siehe Abschnitt „Stufe 2a“. Abweichung vom Plan: 4 statt 7 Komponenten auf Runes; `Settings`, `FirebaseConfigEditForm`
  und `Document` brauchen keine reaktiven Routenwerte.
- `Document` zeigt bei fehlendem Dokument jetzt `path` statt `$params?.wild`; identisch bis auf einen abschließenden Schrägstrich.
- Die Dependency `svelte-spa-router` bleibt in `apps/song-repo` und `apps/random-spa` (nicht Teil dieser Migration).
- Korrektur: `Config.svelte` war zunächst keine Runes-Komponente (kein Rune im Code), die Route-Anzeige im Template
  war dadurch nicht reaktiv. Jetzt `$derived`; im Browser 5 Routenwechsel hintereinander geprüft.
  Merke: Eine Komponente ist erst Runes-Komponente, wenn sie selbst eine Rune verwendet (`$props`, `$state`, `$derived`, `$effect`).

### 06.12.2026: Stufe 2, Teil 1: `ui/*` (ohne Tabulator) und `common/*` auf Runes

- Umgestellt: `Breadcrumb`, `CodeEditor` (`generics="T"`), `DropZone`, `Expand` (`open` als `$bindable`), `Input`, `Loading`,
  `MarkdownEditor`, `Modal`, `PopupMenu`, `Select`, `TagEditor`, `Toolbar`, `Login`, `Logout`, `Snackbar`, `TermsOfUseDialog`.
- Events → Callback-Props (`onchanged`, `onchange` bei `TagEditor`, `onnavigate`, `onclose`, `ondrop`, `onerror`, `onlogin`,
  `onaccept`, `onhide`, `onopen`); alle Aufrufer im selben Commit angepasst. Slots → Snippets (`children`, `title`, `header`,
  `message`); Aufrufer verwenden `{#snippet title()}` / `{#snippet header()}` (sonst meldet svelte-check `$$slot_def is of type unknown`).
- `MarkdownEditor` nutzt `on:change` von `bytemd` und `on:select`/`on:close` von `ImageDialog` weiter, bis `ImageDialog` umgestellt ist.
- Verhaltensänderung (Fehlerbehebung): `Input` markierte „dirty“ („Press enter to save“) nie, weil `$: original = value`
  bei jedem Tippen überschrieb (per Test gegen den Legacy-Stand belegt). Jetzt: `draft` (Anzeige) gegen `committed`.
- Bekannt, unverändert: Der Schließen-Button in `Modal` löst `onclose` doppelt aus (Klick bubbelt zum `dialog`).
  Im Browser zusätzlich zwei identische `.popup-menu` in der Collection-Ansicht, auch vor dieser Änderung.
- Neu: `src/tests/render.ts` (`renderRune`, weil die installierten Typen von `@testing-library/svelte` 5.2.0 nur Legacy-Klassen kennen),
  `ui/Input.spec.ts`, `ui/ui.component.spec.ts`.
- Checks: vitest ohne Emulator-Tests 144/144, `svelte-check` 17 Fehler wie zuvor, `vite build` ok.
  Browser (In-Memory-Fake): alle Routen unverändert, Breadcrumb-Navigation, Expand (Dokument, Settings), Modal (Öffnen/Escape),
  PopupMenu (Öffnen/Klick außerhalb), CodeEditor in Config.
- Nicht im Browser geprüft: Eingabe in `Input` (Dokument ist ohne Login deaktiviert), `DropZone`, `TagEditor`, `TermsOfUseDialog`, Login.
- Das Tabulator-Paket ist laut Ortwin irrelevant und wird nicht migriert.

### 06.12.2026: Laufzeitfehler aus dem manuellen Test (echtes Firebase)

- `Document.svelte`: `Cannot read properties of undefined (reading 'properties')`. Ursache vermutlich ein Rennen: `contentService$` ist kalt
  (3 Abonnements: `$contentService$`, `document$`, `content$`), `document$`/`content$` können vor `$contentService$` Werte liefern
  (gecachte Daten, Schema lädt asynchron). Nicht aus der Rune-Umstellung entstanden; im Fake nicht reproduzierbar. Fix: `{#if $contentService$ && ...}`.
  Offen: `contentService$` in `Page.svelte` per `shareReplay` teilen, damit nur eine `ContentService`-Instanz existiert.
- `each_key_duplicate` in `SectionCards.svelte`: `withKey` bildete den Schlüssel aus dem Inhalt; gleiche Einträge (z. B. zwei leere Strings)
  ergaben doppelte Schlüssel. Fix: eindeutige Schlüssel mit Zähler-Suffix, Test in `input.helper.spec.ts`.

### 06.12.2026: Ein Stream pro Ansicht statt mehrerer Abonnements im Template

- Auslöser: `Cannot read properties of undefined (reading 'properties')` in `Document.svelte` und `... (reading 'slice')` beim Laden der Tabelle
  (`Collection.svelte`). Ursache beider: mehrere unabhängige, kalte `$x$`-Abonnements, die zu verschiedenen Zeiten Werte liefern.
- `Document.svelte`: `view$` (`{ service, doc, content }`) per `switchMap` + `combineLatest`; ein Abonnement, ein konsistenter Snapshot.
  Der Guard `{#if $contentService$ && ...}` entfällt.
- `Collection.svelte`: `tableConfig$` (`{ columns, persistenceID }`) per `combineLatest`; die Tabelle wird erst erzeugt, wenn beides vorliegt.
  Damit ist auch `persistenceID` beim ersten Erzeugen gesetzt.
- Im Fake mit 1,5 s verzögertem Schema ließ sich das Rennen weder vorher noch nachher nachstellen; geprüft ist nur: keine Regression
  (alle Routen, Expand, Modal, PopupMenu, CodeEditor). Echtes Firebase muss es bestätigen.
