import { z } from 'zod'
import { istDatum, reisedauer } from './datum'

/**
 * Datenmodell einer Reise. Die Zod-Schemas sind die einzige Quelle: Aus ihnen
 * entstehen die TypeScript-Typen, und mit ihnen werden später importierte
 * Links und Backups geprüft.
 */

export const TRANSPORTMITTEL = ['flugzeug', 'auto'] as const
export const UNTERKUENFTE = ['hotel', 'ferienwohnung', 'camping'] as const
export const GEPAECKARTEN = ['handgepaeck', 'aufgabegepaeck'] as const
export const AKTIVITAETEN = ['strand', 'wandern', 'ski', 'staedtetrip', 'sport', 'geschaeftsreise'] as const
/** Persönliche Dinge, die nur auf Wunsch auf die Liste kommen */
export const EXTRAS = [
  'schminke',
  'haarstyling',
  'rasur',
  'periode',
  'verhuetung',
  'zahnspange',
  'nasenspuelung',
  'kleider',
  'accessoires',
] as const
export const WETTERMERKMALE = ['heiss', 'mild', 'kalt', 'regen', 'schnee'] as const
export const KATEGORIEN = [
  'dokumente',
  'kleidung',
  'hygiene',
  'reiseapotheke',
  'technik',
  'aktivitaeten',
  'transport',
  'camping',
  'vor-der-abreise',
] as const

export const MAX_REISETAGE = 365
export const MAX_EIGENE = 500

const id = z.string().min(1).max(100)
const name = z.string().trim().min(1).max(120)
const menge = z.number().int().min(1).max(999)
const datum = z.string().refine(istDatum, 'Kein gültiges Datum')
const zeitpunkt = z.iso.datetime()
const ohneDoppelte = <T>(werte: T[]) => [...new Set(werte)]

export const reisezielSchema = z.object({
  name,
  /** Region und Land zur Unterscheidung gleichnamiger Orte */
  zusatz: z.string().max(200).optional(),
  /** Fehlt, wenn der Ort offline nur als Text eingegeben wurde */
  koordinaten: z.object({ breite: z.number().min(-90).max(90), laenge: z.number().min(-180).max(180) }).optional(),
})

const reisedatenFelder = z.object({
  ziel: reisezielSchema,
  start: datum,
  ende: datum,
  transport: z.enum(TRANSPORTMITTEL),
  unterkunft: z.enum(UNTERKUENFTE),
  /** Nur bei Flugreisen gesetzt, sonst null */
  gepaeck: z.enum(GEPAECKARTEN).nullable(),
  aktivitaeten: z.array(z.enum(AKTIVITAETEN)).transform(ohneDoppelte),
  waschmoeglichkeit: z.boolean(),
  extras: z.array(z.enum(EXTRAS)).transform(ohneDoppelte),
})

export const reisedatenSchema = reisedatenFelder.superRefine((daten, ctx) => {
  if (istDatum(daten.start) && istDatum(daten.ende)) {
    const tage = reisedauer(daten.start, daten.ende)
    if (tage < 1) {
      ctx.addIssue({ code: 'custom', path: ['ende'], message: 'Das Enddatum liegt vor dem Startdatum' })
    } else if (tage > MAX_REISETAGE) {
      ctx.addIssue({ code: 'custom', path: ['ende'], message: `Höchstens ${MAX_REISETAGE} Tage möglich` })
    }
  }
  if ((daten.transport === 'flugzeug') !== (daten.gepaeck !== null)) {
    ctx.addIssue({ code: 'custom', path: ['gepaeck'], message: 'Gepäckart gehört genau zu Flugreisen' })
  }
})

export const wettertagSchema = z.object({
  datum,
  /** "klima" = Durchschnitt desselben Zeitraums der letzten fünf Jahre */
  quelle: z.enum(['vorhersage', 'klima']),
  /** Grad Celsius */
  hoechstwert: z.number(),
  tiefstwert: z.number(),
  /** Anteil von 0 bis 1: bei Klimawerten in wie vielen der Jahre es regnete, bei Vorhersagen 0 oder 1 */
  regen: z.number().min(0).max(1),
  schnee: z.number().min(0).max(1),
})

const merkmale = z.array(z.enum(WETTERMERKMALE)).transform(ohneDoppelte)

export const wetterSchema = z.object({
  /** Automatisch ermittelte Tage; leer, solange nichts geladen wurde */
  tage: z.array(wettertagSchema).max(MAX_REISETAGE),
  geladenAm: zeitpunkt.optional(),
  /** Aus den Tagen abgeleitet */
  ermittelt: merkmale,
  /** Eigene Auswahl; hat Vorrang vor "ermittelt". null = nicht überschrieben */
  manuell: merkmale.nullable(),
})

/** Was der Nutzer an einem erzeugten Gegenstand geändert hat */
export const anpassungSchema = z.object({
  abgehakt: z.boolean().optional(),
  menge: menge.optional(),
  geloescht: z.boolean().optional(),
})

export const eigenerGegenstandSchema = z.object({
  id,
  name,
  kategorie: z.enum(KATEGORIEN),
  menge,
  abgehakt: z.boolean(),
})

/** Eigener Gegenstand, der auf jeder neuen Liste stehen soll */
export const standardsacheSchema = eigenerGegenstandSchema.omit({ abgehakt: true })

export const reiseSchema = z.object({
  id,
  name,
  erstelltAm: zeitpunkt,
  geaendertAm: zeitpunkt,
  daten: reisedatenSchema,
  wetter: wetterSchema,
  /** Schlüssel ist die ID des Gegenstands aus der Datendatei */
  anpassungen: z.record(id, anpassungSchema),
  eigene: z.array(eigenerGegenstandSchema).max(MAX_EIGENE),
})

/** Eine Liste ohne Ziel, Zeitraum, Wetter und Häkchen, als Ausgangspunkt für neue Reisen */
export const vorlageSchema = z.object({
  id,
  name,
  geaendertAm: zeitpunkt,
  daten: reisedatenFelder.omit({ ziel: true, start: true, ende: true }),
  anpassungen: reiseSchema.shape.anpassungen,
  eigene: reiseSchema.shape.eigene,
})

export type Transportmittel = (typeof TRANSPORTMITTEL)[number]
export type Unterkunft = (typeof UNTERKUENFTE)[number]
export type Gepaeckart = (typeof GEPAECKARTEN)[number]
export type Aktivitaet = (typeof AKTIVITAETEN)[number]
export type Extra = (typeof EXTRAS)[number]
export type Wettermerkmal = (typeof WETTERMERKMALE)[number]
export type Kategorie = (typeof KATEGORIEN)[number]
export type Reiseziel = z.infer<typeof reisezielSchema>
export type Reisedaten = z.infer<typeof reisedatenSchema>
export type Wettertag = z.infer<typeof wettertagSchema>
export type Wetter = z.infer<typeof wetterSchema>
export type Anpassung = z.infer<typeof anpassungSchema>
export type EigenerGegenstand = z.infer<typeof eigenerGegenstandSchema>
export type Reise = z.infer<typeof reiseSchema>
export type Standardsache = z.infer<typeof standardsacheSchema>
export type Vorlage = z.infer<typeof vorlageSchema>

/** Die Merkmale, die für die Packliste zählen */
export function geltendesWetter(wetter: Wetter): Wettermerkmal[] {
  return wetter.manuell ?? wetter.ermittelt
}
