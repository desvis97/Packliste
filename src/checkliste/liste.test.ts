import { describe, expect, it } from 'vitest'
import { reiseSchema, type Reise } from '../modell/reise'
import { ergaenze, geloeschteEintraege, hakeAb, loesche, setzeMenge, sichtbareListe, stelleWiederHer, zaehle } from './liste'

const reise: Reise = {
  id: 'r1',
  name: 'Kreta',
  erstelltAm: '2026-12-25T12:00:00.000Z',
  geaendertAm: '2026-12-25T12:00:00.000Z',
  daten: {
    ziel: { name: 'Kreta' }, start: '2027-08-01', ende: '2027-08-10', transport: 'flugzeug', unterkunft: 'hotel',
    gepaeck: 'aufgabegepaeck', aktivitaeten: ['strand'], waschmoeglichkeit: false, extras: [],
  },
  wetter: { tage: [], ermittelt: [], manuell: ['heiss'] },
  anpassungen: {},
  eigene: [],
}
const finde = (r: Reise, id: string) => sichtbareListe(r).find((e) => e.id === id)
const hole = (r: Reise, id: string) => {
  const eintrag = finde(r, id)
  if (!eintrag) throw new Error(`${id} fehlt`)
  return eintrag
}
const mitDaten = (r: Reise, daten: Partial<Reise['daten']>): Reise => ({ ...r, daten: { ...r.daten, ...daten } })
const eigener = { id: 'e1', name: 'Kuscheltier', kategorie: 'kleidung', menge: 1, abgehakt: false } as const

describe('Checkliste', () => {
  it('hakt ab, zählt mit und nimmt das Häkchen zurück', () => {
    const ab = hakeAb(reise, hole(reise, 'socken'), true)
    expect(zaehle(sichtbareListe(ab)).erledigt).toBe(1)
    expect(hakeAb(ab, hole(ab, 'socken'), false).anpassungen).toEqual({})
  })
  it('ändert Mengen in gültigen Grenzen und vergisst die Änderung beim Zurückstellen', () => {
    const anders = setzeMenge(reise, hole(reise, 'unterwaesche'), 5)
    expect(hole(anders, 'unterwaesche').menge).toBe(5)
    expect(hole(setzeMenge(reise, hole(reise, 'socken'), 0), 'socken').menge).toBe(1)
    expect(setzeMenge(anders, hole(anders, 'unterwaesche'), 11).anpassungen).toEqual({})
  })
  it('löscht mit Rückgängig, auch nach weiteren Änderungen', () => {
    const { reise: ohne, rueckgaengig } = loesche(reise, hole(reise, 'socken'))
    expect(finde(ohne, 'socken')).toBeUndefined()
    expect(geloeschteEintraege(ohne)).toEqual([{ id: 'socken', name: 'Socken (Paar)' }])
    const weiter = hakeAb(ohne, hole(ohne, 'handy'), true)
    const zurueck = rueckgaengig(weiter)
    expect(finde(zurueck, 'socken')).toBeDefined()
    expect(hole(zurueck, 'handy').abgehakt).toBe(true)
  })
  it('behält Häkchen und Menge über Löschen und Wiederherstellen', () => {
    const vorher = hakeAb(setzeMenge(reise, hole(reise, 'socken'), 3), hole(reise, 'socken'), true)
    const danach = stelleWiederHer(loesche(vorher, hole(vorher, 'socken')).reise, 'socken')
    expect(danach).toEqual(vorher)
  })
  it('ergänzt und löscht eigene Gegenstände, Rückgängig an alter Stelle', () => {
    const zwei = ergaenze(ergaenze(reise, eigener), { ...eigener, id: 'e2', name: 'Teddy' })
    const { reise: ohne, rueckgaengig } = loesche(zwei, hole(zwei, 'e1'))
    expect(ohne.eigene.map((g) => g.id)).toEqual(['e2'])
    expect(rueckgaengig(ohne)).toEqual(zwei)
    expect(rueckgaengig(rueckgaengig(ohne))).toEqual(zwei)
  })
})

describe('Geänderte Reisedaten', () => {
  const start = ergaenze(reise, { ...eigener, abgehakt: true })
  const abgehakt = hakeAb(start, hole(start, 'handy'), true)
  const menge = setzeMenge(abgehakt, hole(abgehakt, 't-shirts'), 4)
  const vorher = loesche(menge, hole(menge, 'lesestoff')).reise
  const nachher = mitDaten(vorher, { ende: '2027-08-04', transport: 'auto', gepaeck: null, unterkunft: 'camping', aktivitaeten: [] })

  it('erhält Häkchen, Mengen, Löschungen und eigene Gegenstände', () => {
    expect(hole(nachher, 'handy').abgehakt).toBe(true)
    expect(hole(nachher, 't-shirts').menge).toBe(4)
    expect(finde(nachher, 'lesestoff')).toBeUndefined()
    expect(hole(nachher, 'e1').abgehakt).toBe(true)
  })
  it('berechnet unveränderte Mengen neu', () => {
    expect(hole(vorher, 'unterwaesche').menge).toBe(11)
    expect(hole(nachher, 'unterwaesche').menge).toBe(5)
  })
  it('entfernt Unpassendes, behält aber Abgehaktes mit Kennzeichnung', () => {
    const ab = hakeAb(reise, hole(reise, 'strandtuch'), true)
    const ohneStrand = mitDaten(ab, { aktivitaeten: [] })
    expect(finde(ohneStrand, 'strandtasche')).toBeUndefined()
    expect(hole(ohneStrand, 'strandtuch')).toMatchObject({ abgehakt: true, passtNicht: true })
    const offen = hakeAb(ohneStrand, hole(ohneStrand, 'strandtuch'), false)
    expect(hole(offen, 'strandtuch')).toMatchObject({ abgehakt: false, passtNicht: true })
    expect(hole(mitDaten(offen, { aktivitaeten: ['strand'] }), 'strandtuch').passtNicht).toBe(false)
  })
  it('bleibt speicherbar', () => expect(reiseSchema.safeParse(nachher).success).toBe(true))
})
