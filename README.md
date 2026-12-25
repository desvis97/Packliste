# Packliste

Private Packlisten-App fürs Smartphone. Du gibst deine Reisedaten ein und bekommst eine passende Liste zum Abhaken, Anpassen und Teilen. Die App lässt sich installieren, und gespeicherte Listen funktionieren offline.

**App öffnen:** https://desvis97.github.io/Packliste/

## Auf dem Handy installieren

- **iPhone:** Seite in Safari öffnen, auf „Teilen“ tippen, dann „Zum Home-Bildschirm“.
- **Android:** Seite in Chrome öffnen, im Menü „App installieren“ oder „Zum Startbildschirm“ wählen.

Auf dem iPhone speichern Safari und die installierte App getrennt. Geteilte Links öffnen sich dort in Safari. In der installierten App nutzt du deshalb „Geteilten Link einfügen“.

## Auf dem Computer starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22.12.

```bash
npm install      # einmalig: Pakete laden
npm run dev      # Entwicklung, öffnet http://localhost:5173/Packliste/
npm test         # Tests ausführen
npm run build    # fertige Seite im Ordner dist/ erstellen
npm run preview  # fertige Seite ansehen, auch offline testbar
```

## Veröffentlichen (GitHub Pages)

Einmalig: im Repository unter **Settings → Pages → Build and deployment** als **Source** „GitHub Actions“ wählen.

Danach veröffentlicht jede Änderung auf `main` die App automatisch, sofern Tests und Build fehlerfrei sind. Den Verlauf siehst du im Reiter **Actions**. Dort kannst du „Veröffentlichen“ auch von Hand starten.

Heißt dein Repository anders, passe `base` in `vite.config.ts` an. Groß- und Kleinschreibung zählt.

## Eigene Gegenstände ergänzen

**Nur für eine Reise:** in der App auf „+ Ergänzen“ tippen.

**Für jede neue Reise:** beim Ergänzen „Auch für künftige Reisen“ ankreuzen oder in der Übersicht „Meine Standardsachen“ öffnen. Bestehende Reisen ändern sich nicht.

**Für ähnliche Reisen:** eine Liste über „Mehr“ als Vorlage speichern.

**Mit eigenen Regeln, z. B. nur beim Wandern:** eine Zeile in `src/daten/katalog.ts` ergänzen. Zum Beispiel ein Skizzenbuch, das bei Städtetrips und beim Wandern erscheint:

```ts
{ id: 'skizzenbuch', name: 'Skizzenbuch', kategorie: 'aktivitaeten', regeln: [stadt, wandern] },
```

| Feld | Bedeutung |
|---|---|
| `id` | Eindeutig, nur Kleinbuchstaben, Ziffern und Bindestriche. Später nicht mehr ändern, sonst gehen Häkchen verloren. |
| `kategorie` | `dokumente`, `kleidung`, `hygiene`, `reiseapotheke`, `technik`, `aktivitaeten`, `transport`, `camping` oder `vor-der-abreise` |
| `regeln` | Trifft mindestens eine zu, kommt der Gegenstand auf die Liste. Bei mehreren Treffern gilt die höchste Menge. |
| `nichtWenn` | Optional: schließt den Gegenstand trotzdem aus, z. B. `NUR_HANDGEPAECK`. |
| `hinweis` | Optional: kurzer Zusatztext. |

Fertige Regeln wie `strand`, `auto` oder `kalt` stehen oben in der Datei. Weitere Beispiele:

```ts
immer()                                       // auf jeder Liste
immer(dauer({ plus: 1, maxMitWaschen: 7 }))   // Tage + 1, mit Waschmöglichkeit höchstens 7
mit(strand, 2)                                // beim Strand 2 Stück
regel({ transport: ['auto'], wetter: ['schnee'] }, 'Autofahrt bei Schnee')  // beides muss zutreffen
```

Danach `npm test` ausführen. Die Tests melden doppelte IDs, doppelte Namen und Regeln, die nie zutreffen.

## Daten und Datenschutz

- Reisen liegen nur im Browser deines Geräts (IndexedDB). Es gibt kein Konto, keinen eigenen Server und kein Tracking.
- Löschst du die Browserdaten, sind die Listen weg. Speichere deshalb ab und zu ein Backup.
- Für Ortssuche und Wetter gehen Suchtext, ungefähre Koordinaten und abgefragte Zeiträume an [Open-Meteo](https://open-meteo.com/). Wetterdaten stehen unter CC BY 4.0 und sind für private Nutzung kostenlos.
- Geteilte Links enthalten Ziel, Reisedaten, persönliche Extras und Gegenstände, aber keine Häkchen. Wer den Link hat, kann alles lesen.

Wetter, Sicherheits- und Einreisehinweise sind ohne Gewähr. Prüfe vor der Reise die aktuellen Vorgaben.

## Aufbau

Eine Übersicht der Dateien und Festlegungen steht in [PLAN.md](PLAN.md).
