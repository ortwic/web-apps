# FL CMS: Arbeitsnotizen für den Agenten (Svelte 5)

Die Migration auf Svelte 5 ist im Code abgeschlossen. Hier steht nur, was für die weitere Arbeit gebraucht wird;
Erledigtes wird gestrichen (Verlauf: Git).

## Regeln

- Änderungen als Patch liefern. Nicht pushen oder deployen ohne Rückfrage.
- Nur das Angefragte ändern. Verhalten nicht ändern, nebenbei nichts refactoren.
- Ist ein Check schlechter als vorher: anhalten und berichten, nicht Tests anpassen.
- `apps/random-spa` nicht anfassen. `apps/song-repo` wird nicht mehr gebraucht.
- `packages/svelte-tabulator` wird nicht migriert.

## Konventionen

- Events sind Callback-Props (`onchanged`, `onupdate`, `onselect`, `onclose` …).
- `preventDefault` über den Helper in `lib/utils/event.helper.ts`, nicht inline.
- Buttons ohne sichtbaren Text haben ein `title`.
- State und Streams laufen über RxJS. Abgeleitete Streams bekommen `shareReplay` (zentrale Instanzen `refCount: false`,
  Firestore-Listener `refCount: true`; `currentStorage$` bewusst `true`). `BehaviorSubject` bleibt privat.
- Pro Ansicht ein zusammengesetzter Stream statt mehrerer Abonnements im Template.
- Die UI ändert gespeicherte Daten nicht selbst, sie zeigt, was aus dem Store zurückkommt.

## Fallen

- Eine Komponente ist erst im Runes-Modus, wenn sie selbst eine Rune verwendet.
- Objekte für Firestore, CodeMirror oder Tabulator: `$state.raw` statt `$state` (Proxys).
- `$store` wird erst beim Lesen abonniert; ein Stream darf keinen Komponenten-State schreiben.
- `$effect` und `onMount` laufen in der Reihenfolge ihrer Deklaration; `$effect.pre` läuft vor beiden.
- Ein erfolgreicher Build beweist nichts über das Laufzeitverhalten.

## Checks

    pnpm install
    pnpm -F @web-apps/svelte-tabulator package
    cd apps/fl-cms
    pnpm test:once        # braucht den Firestore-Emulator
    pnpm vite build
    pnpm check

Stand 14.12.2026 ohne Emulator: 174 Tests grün, 13 Fehlschläge nur in `schema.service.test.ts` und
`document-persistence.test.ts`; `svelte-check` 17 Fehler, 7 Warnungen; `vite build` ok.

Ohne Emulator im Browser prüfen: echtes Firestore-SDK mit `disableNetwork`, `firebase/auth` und `firebase/storage`
per Vite-Alias durch Fakes ersetzen, `getCountFromServer` aus dem Cache bedienen.

## Offen

Prüfen
- `pnpm test:once` mit Emulator.
- Mit echtem Firebase: Login samt Rücksprung, Datei-Upload, Ordner anlegen, Entfernen im Bild-Dialog,
  Spalten ein-/ausblenden, Bulk-Edit, Nachladen großer Collections.
- Node-Version für Build und Deployment (≥ 22, wegen `@keenmate/svelte-spa-router`).

Bekannte Fehler (nur mit eigenem Auftrag beheben)
- `Array.swap` prüft keine Grenzen (Sections: „Move down“ beim letzten Eintrag).
- `Collection.addEntry` mit vorhandener ID schreibt die Vorgabewerte in das bestehende Dokument.
- `Index.add` wartet nicht auf `createCollections`, Fehler werden nicht abgefangen.
- `showError(text, error.message)` in `Collection` und `CollectionImport`: das zweite Argument ist die Anzeigedauer.
- `ImageDialog`: Enter im URL-Feld entfernt das Bild.
- `ImageSelect` zeigt eine Auswahl sofort an, auch wenn das Speichern fehlschlägt.
- `DynamicMap`: Listener am „Add element“-Button sammeln sich bei jedem Neuaufbau der Tabelle.
- `Modal`: der Schließen-Button löst `onclose` doppelt aus.
- Snackbar: ein ablaufender Timer entfernt die älteste Meldung, nicht seine eigene.
- Wechsel von Emulator- auf reguläre Einstellungen ist problematisch (von Ortwin gemeldet, nicht analysiert).
- Geänderte Konfiguration unter gleicher `projectId`: die alte Firebase-App bleibt aktiv (aus dem Code gelesen).
- `settingsStore.load()` gibt bei leerem localStorage das Default-Objekt selbst zurück, `save*()` verändert es.
- Bulk-Edit ist unzuverlässig; Neuentwurf ist separat geplant.

Tests fehlen
- `Collection.svelte` (Zelle bearbeiten, Bulk-Edit, Nachladen) und `createTable` in `Collection` / `DynamicMap`.
