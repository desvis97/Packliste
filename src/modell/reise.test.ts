import { describe, expect, it } from 'vitest'
import { istDatum, reisedauer } from './datum'
import { geltendesWetter, reisedatenSchema, reiseSchema } from './reise'

const kreta = {
  ziel: { name: 'Kreta', zusatz: 'Griechenland', koordinaten: { breite: 35.2, laenge: 24.9 } },
  start: '2027-08-01',
  ende: '2027-08-10',
  transport: 'flugzeug',
  unterkunft: 'hotel',
  gepaeck: 'aufgabegepaeck',
  aktivitaeten: ['strand'],
  waschmoeglichkeit: false,
  extras: ['rasur'],
}

describe('Datum', () => {
  it('zählt An- und Abreisetag mit', () => {
    expect(reisedauer('2027-08-01', '2027-08-10')).toBe(10)
    expect(reisedauer('2027-08-01', '2027-08-01')).toBe(1)
  })
  it('rechnet über Zeitumstellung und Jahreswechsel richtig', () => {
    expect(reisedauer('2027-03-27', '2027-03-29')).toBe(3)
    expect(reisedauer('2026-12-30', '2027-01-02')).toBe(4)
  })
  it('erkennt unmögliche Daten', () => {
    expect(istDatum('2028-02-29')).toBe(true)
    expect(istDatum('2027-02-29')).toBe(false)
    expect(istDatum('1.8.2027')).toBe(false)
  })
})

describe('Reisedaten', () => {
  const gueltig = (aenderung: object) => reisedatenSchema.safeParse({ ...kreta, ...aenderung }).success

  it('akzeptiert eine vollständige Flugreise', () => expect(gueltig({})).toBe(true))
  it('akzeptiert Camping mit beiden Transportmitteln', () => {
    expect(gueltig({ unterkunft: 'camping' })).toBe(true)
    expect(gueltig({ unterkunft: 'camping', transport: 'auto', gepaeck: null })).toBe(true)
  })
  it('akzeptiert ein Ziel ohne Koordinaten (offline)', () => expect(gueltig({ ziel: { name: 'Kreta' } })).toBe(true))
  it('lehnt vertauschte und überlange Zeiträume ab', () => {
    expect(gueltig({ ende: '2027-07-31' })).toBe(false)
    expect(gueltig({ ende: '2029-08-01' })).toBe(false)
  })
  it('verlangt die Gepäckart genau bei Flugreisen', () => {
    expect(gueltig({ gepaeck: null })).toBe(false)
    expect(gueltig({ transport: 'auto' })).toBe(false)
  })
  it('lehnt unbekannte Aktivitäten ab und entfernt doppelte', () => {
    expect(gueltig({ aktivitaeten: ['tauchen'] })).toBe(false)
    expect(reisedatenSchema.parse({ ...kreta, aktivitaeten: ['strand', 'strand'] }).aktivitaeten).toEqual(['strand'])
  })
})

describe('Reise', () => {
  const reise = {
    id: 'r1',
    name: 'Kreta',
    erstelltAm: '2026-12-25T12:00:00.000Z',
    geaendertAm: '2026-12-25T12:00:00.000Z',
    daten: kreta,
    wetter: { tage: [], ermittelt: ['heiss'], manuell: null },
    anpassungen: { unterwaesche: { abgehakt: true, menge: 8 } },
    eigene: [{ id: 'e1', name: 'Kuscheltier', kategorie: 'kleidung', menge: 1, abgehakt: false }],
  }

  it('übersteht Speichern und Laden als JSON unverändert', () => {
    expect(reiseSchema.parse(JSON.parse(JSON.stringify(reise)))).toEqual(reise)
  })
  it('lehnt unsinnige Mengen ab', () => {
    for (const menge of [0, -1, 1.5, 1000]) {
      expect(reiseSchema.safeParse({ ...reise, anpassungen: { unterwaesche: { menge } } }).success).toBe(false)
    }
  })
  it('gibt der eigenen Wetterauswahl Vorrang, auch wenn sie leer ist', () => {
    expect(geltendesWetter({ tage: [], ermittelt: ['heiss'], manuell: null })).toEqual(['heiss'])
    expect(geltendesWetter({ tage: [], ermittelt: ['heiss'], manuell: ['regen'] })).toEqual(['regen'])
    expect(geltendesWetter({ tage: [], ermittelt: ['heiss'], manuell: [] })).toEqual([])
  })
})
