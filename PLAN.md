# Umsetzungsplan

Private Packlisten-PWA auf Deutsch, ohne Backend, ohne Login, ohne Tracking.

- [x] **1. Plan und Datenmodell:** Projektgerüst, Tests, Datentypen
- [x] **2. Generator:** Datendatei mit Gegenständen und Regeln, Unit-Tests
- [x] **3. Oberfläche und Checkliste:** Formular, Abhaken, Filter, Rückgängig, lokales Speichern
- [x] **4. Wetter:** Ortssuche, Vorhersage, Klimawerte, Überschreiben, Fehlerfälle
- [x] **5. Speichern, Teilen, Druck:** Übersicht, Vorlagen, Link, A4-Druck, JSON-Backup
- [ ] **6. PWA und Offline:** Installation, Offline-Betrieb, GitHub Pages, README

## Datenmodell

| Datei | Inhalt |
|---|---|
| `src/modell/reise.ts` | Reise, Wetter, Anpassungen, eigene Gegenstände samt Prüfregeln (Zod) |
| `src/modell/katalog.ts` | Aufbau der Gegenstände, Bedingungen und Mengenregeln |
| `src/modell/datum.ts` | Datumsprüfung und Reisedauer |
| `src/daten/katalog.ts` | Datendatei: alle Gegenstände und Regeln |
| `src/checkliste/liste.ts` | Sichtbare Liste und alle Änderungen daran |
| `src/wetter/` | Open-Meteo-Abfragen und Ableitung der Wettermerkmale |
| `src/speicher/` | Lokaler Speicher (IndexedDB) und JSON-Backup |
| `src/teilen/link.ts` | Packt eine Liste in einen Link und prüft empfangene Links |
| `src/ansichten/`, `src/bausteine/` | Seiten und wiederverwendete Bausteine der Oberfläche |
| `src/generator/generator.ts` | Berechnet aus Reisedaten und Wetter die Liste |

Die sichtbare Liste wird nie gespeichert, sondern immer neu berechnet:

    Reisedaten + Wetter -> Generator -> erzeugte Liste
    erzeugte Liste + Anpassungen + eigene Gegenstände -> sichtbare Liste

So bleiben Häkchen, Mengen, Löschungen und eigene Gegenstände erhalten, wenn sich Reisedaten ändern.

## Festlegungen

- An- und Abreisetag zählen beide als Reisetag.
- Die Datendatei übernimmt die eigenen Vorlagen (Strand, Camping, allgemein); jeder Punkt ist ein eigener Eintrag. Kategorien sind einklappbar.
- Persönliches (Schminke, Haarstyling, Rasur usw.) erscheint nur, wenn es im Formular als Extra gewählt ist. Die Auswahl wird für die nächste Reise gemerkt.
- Passt ein Gegenstand nach einer Änderung nicht mehr, verschwindet er, außer er wurde abgehakt oder seine Menge geändert. Dann bleibt er mit Hinweis stehen.
- Wetter nach Tageshöchstwert: heiß ab 25 °C, kalt unter 12 °C, dazwischen mild. Ein Merkmal zählt ab einem Viertel der Tage, Schnee ab einem Tag. Regentag ab 1 mm, Schneetag ab 1 cm.
- Vorhersage reicht 16 Tage; übrige Tage sind Klimawerte (Durchschnitt derselben Tage der letzten fünf Jahre). Beim Öffnen wird die Vorhersage nach zwölf Stunden erneuert.
- Geteilte Links enthalten Ziel, Reisedaten und Gegenstände, aber keine Häkchen.
- Beim Einspielen eines Backups gewinnt je Reise der jüngere Stand; gelöscht wird nichts.
- Weil iOS Safari und die installierte App getrennt speichern, gibt es zusätzlich „Link einfügen“.

## Nicht in Version 1

Benutzerkonten, Synchronisierung, mehrere Reisende, Bezahlfunktionen
