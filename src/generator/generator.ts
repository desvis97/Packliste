import { KATALOG } from '../daten/katalog'
import { reisedauer } from '../modell/datum'
import type { Bedingung, Gegenstand, Mengenregel } from '../modell/katalog'
import { KATEGORIEN, type Kategorie, type Reisedaten, type Wettermerkmal } from '../modell/reise'

export interface ErzeugterGegenstand {
  id: string
  name: string
  kategorie: Kategorie
  menge: number
  /** Alle zutreffenden Begründungen, für "Warum steht das auf der Liste?" */
  gruende: string[]
  hinweis?: string
}

const enthaelt = <T>(erlaubt: T[] | undefined, werte: readonly T[]) =>
  erlaubt === undefined || erlaubt.some((wert) => werte.includes(wert))

export function trifftZu(b: Bedingung, daten: Reisedaten, wetter: readonly Wettermerkmal[]): boolean {
  return (
    enthaelt(b.transport, [daten.transport]) &&
    enthaelt(b.unterkunft, [daten.unterkunft]) &&
    enthaelt(b.gepaeck, daten.gepaeck ? [daten.gepaeck] : []) &&
    enthaelt(b.aktivitaet, daten.aktivitaeten) &&
    enthaelt(b.extra, daten.extras) &&
    enthaelt(b.wetter, wetter) &&
    (b.waschmoeglichkeit === undefined || b.waschmoeglichkeit === daten.waschmoeglichkeit) &&
    (b.mindestTage === undefined || reisedauer(daten.start, daten.ende) >= b.mindestTage)
  )
}

export function berechneMenge(regel: Mengenregel, tage: number, waschen: boolean): number {
  if (regel.art === 'fest') return regel.anzahl
  const menge = Math.ceil(tage / (regel.jeTage ?? 1)) + (regel.plus ?? 0)
  const grenze = Math.min(regel.max ?? Infinity, waschen ? (regel.maxMitWaschen ?? Infinity) : Infinity)
  return Math.max(1, Math.min(menge, grenze))
}

/** Erzeugt die Packliste, sortiert nach Kategorie und innerhalb davon wie in der Datendatei. */
export function erzeugePackliste(
  daten: Reisedaten,
  wetter: readonly Wettermerkmal[],
  katalog: readonly Gegenstand[] = KATALOG,
): ErzeugterGegenstand[] {
  const tage = reisedauer(daten.start, daten.ende)
  const liste: ErzeugterGegenstand[] = []

  for (const gegenstand of katalog) {
    if (gegenstand.nichtWenn && trifftZu(gegenstand.nichtWenn, daten, wetter)) continue
    const treffer = gegenstand.regeln.filter((regel) => trifftZu(regel.wenn, daten, wetter))
    if (treffer.length === 0) continue
    liste.push({
      id: gegenstand.id,
      name: gegenstand.name,
      kategorie: gegenstand.kategorie,
      // Mehrere Regeln ergeben einen Eintrag mit der höchsten Menge
      menge: Math.max(...treffer.map((regel) => berechneMenge(regel.menge, tage, daten.waschmoeglichkeit))),
      gruende: [...new Set(treffer.map((regel) => regel.grund))],
      ...(gegenstand.hinweis !== undefined && { hinweis: gegenstand.hinweis }),
    })
  }
  return liste.sort((a, b) => KATEGORIEN.indexOf(a.kategorie) - KATEGORIEN.indexOf(b.kategorie))
}
