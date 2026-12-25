import { z } from 'zod'
import { alleTage, minusJahre, plusTage } from '../modell/datum'
import type { Reiseziel, Wettertag } from '../modell/reise'

/**
 * Open-Meteo: kostenlos und ohne Schlüssel für private Nutzung, Daten unter CC BY 4.0.
 * Doku: https://open-meteo.com/en/docs (Stand: Dezember 2026)
 */
const ORTSSUCHE = 'https://geocoding-api.open-meteo.com/v1/search'
const VORHERSAGE = 'https://api.open-meteo.com/v1/forecast'
const ARCHIV = 'https://archive-api.open-meteo.com/v1/archive'

const VORHERSAGETAGE = 16
/** ERA5-Archivdaten erscheinen mit fünf Tagen Verzögerung, dazu ein Tag Reserve */
const ARCHIV_VERZUG = 6
export const KLIMAJAHRE = 5
const ZEITLIMIT_MS = 15_000

const REGEN_AB_MM = 1
const SCHNEE_AB_CM = 1
/** Laut Doku entsprechen 7 cm Neuschnee 10 mm Niederschlag */
const MM_JE_CM_SCHNEE = 10 / 7

type Koordinaten = NonNullable<Reiseziel['koordinaten']>

export class Wetterfehler extends Error {}

async function hole<T>(adresse: string, parameter: Record<string, string | number>, schema: z.ZodType<T>, signal?: AbortSignal): Promise<T> {
  const url = `${adresse}?${new URLSearchParams(Object.entries(parameter).map(([k, v]) => [k, String(v)]))}`
  const antwort = await fetch(url, { signal: signal ?? AbortSignal.timeout(ZEITLIMIT_MS) })
  if (antwort.status === 429) throw new Wetterfehler('Der Wetterdienst nimmt gerade keine weiteren Anfragen an.')
  if (!antwort.ok) throw new Wetterfehler(`Der Wetterdienst antwortet mit Fehler ${antwort.status}.`)
  return schema.parse(await antwort.json())
}

// ── Ortssuche ──

const ortSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().optional(),
        admin1: z.string().optional(),
      }),
    )
    // Fehlt, wenn nichts gefunden wurde
    .default([]),
})

export type Ortsvorschlag = Reiseziel & { id: number; koordinaten: Koordinaten }

export async function sucheOrte(text: string, signal?: AbortSignal): Promise<Ortsvorschlag[]> {
  const { results } = await hole(ORTSSUCHE, { name: text, count: 6, language: 'de', format: 'json' }, ortSchema, signal)
  return results.map((ort) => ({
    id: ort.id,
    name: ort.name,
    zusatz: [ort.admin1 === ort.name ? undefined : ort.admin1, ort.country].filter(Boolean).join(', '),
    // Zwei Nachkommastellen (etwa 1 km) genügen für das Wetter
    koordinaten: { breite: Math.round(ort.latitude * 100) / 100, laenge: Math.round(ort.longitude * 100) / 100 },
  }))
}

// ── Tageswerte ──

const zahlen = z.array(z.number().nullable())
const tageswerteSchema = z.object({
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_max: zahlen,
    temperature_2m_min: zahlen,
    precipitation_sum: zahlen,
    snowfall_sum: zahlen,
  }),
})

type Messwerte = Omit<Wettertag, 'datum' | 'quelle'>

async function holeTageswerte(adresse: string, ort: Koordinaten, zeitraum: Record<string, string | number>): Promise<Map<string, Messwerte>> {
  const { daily } = await hole(
    adresse,
    {
      latitude: ort.breite,
      longitude: ort.laenge,
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum',
      timezone: 'auto',
      ...zeitraum,
    },
    tageswerteSchema,
  )
  const werte = new Map<string, Messwerte>()
  daily.time.forEach((datum, i) => {
    const [max, min, niederschlag, schneefall] = [daily.temperature_2m_max[i], daily.temperature_2m_min[i], daily.precipitation_sum[i], daily.snowfall_sum[i]]
    if (max == null || min == null || niederschlag == null) return // Tage ohne vollständige Werte gelten als fehlend
    const schnee = schneefall ?? 0
    werte.set(datum, {
      hoechstwert: max,
      tiefstwert: min,
      regen: Number(niederschlag - schnee * MM_JE_CM_SCHNEE >= REGEN_AB_MM),
      schnee: Number(schnee >= SCHNEE_AB_CM),
    })
  })
  return werte
}

const mittel = (werte: number[]) => werte.reduce((a, b) => a + b, 0) / werte.length
const runde = (wert: number) => Math.round(wert * 10) / 10

async function holeKlimawerte(ort: Koordinaten, tage: string[], heute: string): Promise<Wettertag[]> {
  const [erster, letzter] = [tage[0], tage.at(-1)]
  if (!erster || !letzter) return []
  // Jüngstes Jahr, für das der ganze Zeitraum schon im Archiv liegt
  let zurueck = 1
  while (minusJahre(letzter, zurueck) > plusTage(heute, -ARCHIV_VERZUG)) zurueck++
  const jahre = Array.from({ length: KLIMAJAHRE }, (_, i) => zurueck + i)

  const jahreswerte = await Promise.all(
    jahre.map((jahr) => holeTageswerte(ARCHIV, ort, { start_date: minusJahre(erster, jahr), end_date: minusJahre(letzter, jahr) })),
  )
  return tage.map((datum) => {
    const werte = jahreswerte.flatMap((je, i) => je.get(minusJahre(datum, jahre[i]!)) ?? [])
    if (werte.length === 0) throw new Wetterfehler('Für diesen Ort fehlen Klimawerte.')
    return {
      datum,
      quelle: 'klima',
      hoechstwert: runde(mittel(werte.map((w) => w.hoechstwert))),
      tiefstwert: runde(mittel(werte.map((w) => w.tiefstwert))),
      regen: mittel(werte.map((w) => w.regen)),
      schnee: mittel(werte.map((w) => w.schnee)),
    }
  })
}

/** Letzter Tag, für den es schon eine Vorhersage gibt */
export const vorhersageBis = (heute: string) => plusTage(heute, VORHERSAGETAGE - 1)

/** Vorhersage, soweit verfügbar; alle übrigen Reisetage als Klimawert (Durchschnitt der letzten fünf Jahre). */
export async function ermittleWetter(ort: Koordinaten, start: string, ende: string, heute: string): Promise<Wettertag[]> {
  const tage = alleTage(start, ende)
  const ueberschneidung = ende >= heute && start <= vorhersageBis(heute)
  const vorhersage = ueberschneidung ? await holeTageswerte(VORHERSAGE, ort, { forecast_days: VORHERSAGETAGE }) : new Map<string, Messwerte>()

  const klima = await holeKlimawerte(ort, tage.filter((datum) => !vorhersage.has(datum)), heute)
  const klimaNachDatum = new Map(klima.map((tag) => [tag.datum, tag]))
  return tage.map((datum) => {
    const werte = vorhersage.get(datum)
    return werte ? { datum, quelle: 'vorhersage', ...werte } : klimaNachDatum.get(datum)!
  })
}
