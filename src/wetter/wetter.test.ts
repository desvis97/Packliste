import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { alleTage, heute, minusJahre } from '../modell/datum'
import type { Reise, Wettertag } from '../modell/reise'
import { leiteMerkmaleAb } from './ableitung'
import { brauchtWetter } from './aktualitaet'
import { ermittleWetter, sucheOrte } from './openMeteo'

const ORT = { breite: 35.21, laenge: 24.9 }
const HEUTE = '2026-12-25'

describe('Merkmale ableiten', () => {
  const tag = (hoechstwert: number, regen = 0, schnee = 0): Wettertag => ({ datum: '2027-01-01', quelle: 'klima', hoechstwert, tiefstwert: 0, regen, schnee })
  it('kennt die Grenzen für heiß, mild und kalt', () => {
    expect(leiteMerkmaleAb([tag(25)])).toEqual(['heiss'])
    expect(leiteMerkmaleAb([tag(24.9)])).toEqual(['mild'])
    expect(leiteMerkmaleAb([tag(12)])).toEqual(['mild'])
    expect(leiteMerkmaleAb([tag(11.9)])).toEqual(['kalt'])
  })
  it('zählt ein Merkmal ab einem Viertel der Tage', () => {
    expect(leiteMerkmaleAb([tag(30), tag(20), tag(20), tag(20)])).toEqual(['heiss', 'mild'])
    expect(leiteMerkmaleAb([tag(30), tag(20), tag(20), tag(20), tag(20)])).toEqual(['mild'])
    expect(leiteMerkmaleAb([tag(20, 0.2), tag(20, 0.2)])).toEqual(['mild'])
    expect(leiteMerkmaleAb([tag(20, 0.4), tag(20, 0.2)])).toEqual(['mild', 'regen'])
  })
  it('meldet Schnee schon ab einem Tag', () => {
    expect(leiteMerkmaleAb([tag(2, 0, 1), ...Array(9).fill(tag(2))])).toEqual(['kalt', 'schnee'])
  })
  it('kommt mit fehlenden Daten klar', () => expect(leiteMerkmaleAb([])).toEqual([]))
})

describe('Open-Meteo', () => {
  const abfragen: URL[] = []
  /** Wert je Tag: Vorhersage 10 °C; Archiv = Jahreszahl - 2000, Regen nur 2026 und 2025 */
  const antworte = (url: URL, tage: string[]) =>
    Response.json({
      daily: {
        time: tage,
        temperature_2m_max: tage.map((t) => (url.host.startsWith('archive') ? Number(t.slice(0, 4)) - 2000 : 10)),
        temperature_2m_min: tage.map(() => 5),
        precipitation_sum: tage.map((t) => (['2026', '2025'].includes(t.slice(0, 4)) && url.host.startsWith('archive') ? 5 : 0)),
        snowfall_sum: tage.map(() => 0),
      },
    })

  beforeEach(() => {
    abfragen.length = 0
    vi.stubGlobal('fetch', async (adresse: string) => {
      const url = new URL(adresse)
      abfragen.push(url)
      const p = url.searchParams
      return antworte(url, p.has('forecast_days') ? alleTage(HEUTE, '2027-01-09') : alleTage(p.get('start_date')!, p.get('end_date')!))
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('nutzt im Vorhersagezeitraum nur die Vorhersage', async () => {
    const tage = await ermittleWetter(ORT, '2026-12-28', '2027-01-09', HEUTE)
    expect(tage).toHaveLength(13)
    expect(new Set(tage.map((t) => t.quelle))).toEqual(new Set(['vorhersage']))
    expect(abfragen).toHaveLength(1)
  })
  it('ergänzt bei teilweiser Abdeckung nur die fehlenden Tage', async () => {
    const tage = await ermittleWetter(ORT, '2027-01-08', '2027-01-11', HEUTE)
    expect(tage.map((t) => t.quelle)).toEqual(['vorhersage', 'vorhersage', 'klima', 'klima'])
    expect(abfragen.slice(1).map((u) => u.searchParams.get('start_date'))).toEqual(['2026-01-10', '2025-01-10', '2024-01-10', '2023-01-10', '2022-01-10'])
  })
  it('mittelt bei späteren Reisen die letzten fünf Jahre', async () => {
    const [tag] = await ermittleWetter(ORT, '2027-08-01', '2027-08-10', HEUTE)
    expect(tag).toEqual({ datum: '2027-08-01', quelle: 'klima', hoechstwert: 24, tiefstwert: 5, regen: 0.4, schnee: 0 })
    expect(abfragen).toHaveLength(5)
  })
  it('fragt nie Tage ab, die noch nicht im Archiv liegen', async () => {
    await ermittleWetter(ORT, '2027-12-20', '2027-12-30', HEUTE)
    expect(abfragen[0]!.searchParams.get('end_date')).toBe('2025-12-30')
  })
  it('übersteht den 29. Februar', async () => {
    expect(minusJahre('2028-02-29', 4)).toBe('2024-02-29')
    expect(await ermittleWetter(ORT, '2028-02-28', '2028-03-01', HEUTE)).toHaveLength(3)
  })
  it('meldet Überlastung und kaputte Antworten als Fehler', async () => {
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 429 }))
    await expect(ermittleWetter(ORT, HEUTE, HEUTE, HEUTE)).rejects.toThrow('keine weiteren Anfragen')
    vi.stubGlobal('fetch', async () => Response.json({ daily: {} }))
    await expect(ermittleWetter(ORT, HEUTE, HEUTE, HEUTE)).rejects.toThrow()
  })
  it('liest Ortsvorschläge und leere Ergebnisse', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ results: [{ id: 1, name: 'Kreta', latitude: 35.20523, longitude: 24.90308, country: 'Griechenland', admin1: 'Kreta' }] }))
    expect(await sucheOrte('Kre')).toEqual([{ id: 1, name: 'Kreta', zusatz: 'Griechenland', koordinaten: ORT }])
    vi.stubGlobal('fetch', async () => Response.json({ generationtime_ms: 0.1 }))
    expect(await sucheOrte('xqz')).toEqual([])
  })
})

describe('Aktualität', () => {
  const jetzt = new Date('2026-12-25T12:00:00Z')
  const reise = (start: string, ende: string, geladenAm?: string, koordinaten: typeof ORT | undefined = ORT) =>
    ({ daten: { ziel: { name: 'x', koordinaten }, start, ende }, wetter: { geladenAm } }) as unknown as Reise
  it('lädt nur, wenn es etwas Neues geben kann', () => {
    expect(heute(jetzt)).toBe(HEUTE)
    expect(brauchtWetter(reise('2027-08-01', '2027-08-10'), jetzt)).toBe(true)
    expect(brauchtWetter(reise('2027-08-01', '2027-08-10', '2026-12-01T00:00:00Z'), jetzt)).toBe(false)
    expect(brauchtWetter(reise('2026-12-28', '2027-01-02', '2026-12-24T00:00:00Z'), jetzt)).toBe(true)
    expect(brauchtWetter(reise('2026-12-28', '2027-01-02', '2026-12-25T09:00:00Z'), jetzt)).toBe(false)
    expect(brauchtWetter(reise('2026-12-01', '2026-12-05'), jetzt)).toBe(false)
  })
})
