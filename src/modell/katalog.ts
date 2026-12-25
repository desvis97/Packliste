import type { Aktivitaet, Gepaeckart, Kategorie, Transportmittel, Unterkunft, Wettermerkmal } from './reise'

/** Aufbau der Datendatei mit Gegenständen und Regeln (Inhalt folgt in Schritt 2). */

/**
 * Alle angegebenen Felder müssen zutreffen (UND); innerhalb eines Feldes
 * genügt ein Treffer (ODER). Ohne Felder gilt die Regel immer.
 */
export interface Bedingung {
  transport?: Transportmittel[]
  unterkunft?: Unterkunft[]
  gepaeck?: Gepaeckart[]
  aktivitaet?: Aktivitaet[]
  wetter?: Wettermerkmal[]
  waschmoeglichkeit?: boolean
  mindestTage?: number
}

export type Mengenregel =
  | { art: 'fest'; anzahl: number }
  /** Tage geteilt durch "jeTage" (aufgerundet) plus "plus", danach begrenzt */
  | { art: 'dauer'; jeTage?: number; plus?: number; max?: number; maxMitWaschen?: number }

export interface Regel {
  wenn: Bedingung
  menge: Mengenregel
  /** Antwort auf "Warum steht das auf der Liste?" */
  grund: string
}

export interface Gegenstand {
  /** Nach Veröffentlichung nie ändern: Häkchen und Anpassungen hängen daran */
  id: string
  name: string
  kategorie: Kategorie
  /** Treffen mehrere Regeln zu, gilt die höchste Menge */
  regeln: Regel[]
  /** Schließt den Gegenstand trotz passender Regel aus, z. B. Gaskocher im Flugzeug */
  nichtWenn?: Bedingung
  /** Zusatzinfo, z. B. "Aktuelle Vorgaben der Airline prüfen" */
  hinweis?: string
}
