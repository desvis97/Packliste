import { z } from 'zod'
import { EXTRAS, reiseSchema, standardsacheSchema, vorlageSchema, type Extra, type Reise, type Standardsache, type Vorlage } from '../modell/reise'

export interface Bestand {
  reisen: Reise[]
  vorlagen: Vorlage[]
  extras: Extra[]
  standardsachen: Standardsache[]
}

const backupSchema = z.object({
  app: z.literal('packliste'),
  version: z.literal(1),
  erstelltAm: z.iso.datetime(),
  reisen: z.array(reiseSchema).max(5000),
  vorlagen: z.array(vorlageSchema).max(5000),
  extras: z.array(z.enum(EXTRAS)),
  // Fehlt in Backups vor Version 1.2
  standardsachen: z.array(standardsacheSchema).max(5000).default([]),
})

export function erstelleBackup(bestand: Bestand): string {
  return JSON.stringify({ app: 'packliste', version: 1, erstelltAm: new Date().toISOString(), ...bestand }, null, 2)
}

export function liesBackup(text: string): Bestand {
  let roh: unknown
  try {
    roh = JSON.parse(text)
  } catch {
    throw new Error('Die Datei ist kein lesbares Backup.')
  }
  const ergebnis = backupSchema.safeParse(roh)
  if (!ergebnis.success) throw new Error('Die Datei ist kein gültiges Packlisten-Backup. Es wurde nichts geändert.')
  const { reisen, vorlagen, extras, standardsachen } = ergebnis.data
  return { reisen, vorlagen, extras, standardsachen }
}

/** Neue Einträge kommen dazu, bei gleicher ID gewinnt der jüngere Stand. Gelöscht wird nie etwas. */
export function fuehreZusammen<T extends { id: string; geaendertAm: string }>(vorhanden: T[], backup: T[]): { alle: T[]; uebernommen: T[] } {
  const nachId = new Map(vorhanden.map((e) => [e.id, e]))
  const uebernommen = backup.filter((e) => {
    const bisher = nachId.get(e.id)
    return !bisher || Date.parse(e.geaendertAm) > Date.parse(bisher.geaendertAm)
  })
  for (const e of uebernommen) nachId.set(e.id, e)
  return { alle: [...nachId.values()], uebernommen }
}
