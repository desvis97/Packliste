import { reisedauer } from '../modell/datum'
import { MAX_REISETAGE, reisedatenSchema, type Gepaeckart, type Reise, type Reisedaten, type Transportmittel, type Unterkunft, type Vorlage } from '../modell/reise'

/** Formularstand: wie Reisedaten, aber Pflichtfelder dürfen noch leer sein */
export interface Entwurf extends Omit<Reisedaten, 'transport' | 'unterkunft' | 'gepaeck'> {
  transport: Transportmittel | null
  unterkunft: Unterkunft | null
  gepaeck: Gepaeckart | null
}

export type Feld = 'ziel' | 'start' | 'ende' | 'transport' | 'gepaeck' | 'unterkunft'
export type Fehler = Partial<Record<Feld, string>>
/** Reihenfolge wie im Formular, um zum ersten Fehler zu springen */
export const FELDER: Feld[] = ['ziel', 'start', 'ende', 'transport', 'gepaeck', 'unterkunft']

export function leererEntwurf(extras: Entwurf['extras']): Entwurf {
  return { ziel: { name: '' }, start: '', ende: '', transport: null, gepaeck: null, unterkunft: null, aktivitaeten: [], waschmoeglichkeit: false, extras }
}

export function entwurfAus(reise: Reise): Entwurf {
  return reise.daten
}

export function entwurfAusVorlage(vorlage: Vorlage): Entwurf {
  return { ...vorlage.daten, ziel: { name: '' }, start: '', ende: '' }
}

export function pruefe(entwurf: Entwurf): { daten: Reisedaten } | { fehler: Fehler } {
  const fehler: Fehler = {}
  if (!entwurf.ziel.name.trim()) fehler.ziel = 'Bitte gib ein Reiseziel ein.'
  if (!entwurf.start) fehler.start = 'Bitte wähle das Startdatum.'
  if (!entwurf.ende) fehler.ende = 'Bitte wähle das Enddatum.'
  if (entwurf.start && entwurf.ende) {
    const tage = reisedauer(entwurf.start, entwurf.ende)
    if (tage < 1) fehler.ende = 'Das Enddatum liegt vor dem Startdatum.'
    if (tage > MAX_REISETAGE) fehler.ende = `Eine Reise kann höchstens ${MAX_REISETAGE} Tage dauern.`
  }
  if (!entwurf.transport) fehler.transport = 'Bitte wähle ein Transportmittel.'
  if (entwurf.transport === 'flugzeug' && !entwurf.gepaeck) fehler.gepaeck = 'Bitte wähle dein Gepäck.'
  if (!entwurf.unterkunft) fehler.unterkunft = 'Bitte wähle eine Unterkunft.'
  if (Object.keys(fehler).length > 0) return { fehler }

  const ergebnis = reisedatenSchema.safeParse({
    ...entwurf,
    gepaeck: entwurf.transport === 'flugzeug' ? entwurf.gepaeck : null,
  })
  if (ergebnis.success) return { daten: ergebnis.data }
  const feld = ergebnis.error.issues[0]?.path[0]
  return { fehler: { [FELDER.find((f) => f === feld) ?? 'ziel']: 'Bitte prüfe diese Angabe.' } }
}
