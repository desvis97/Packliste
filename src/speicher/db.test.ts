import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { expect, it } from 'vitest'
import type { Reise } from '../modell/reise'
import { ladeExtras, ladeReisen, speichereExtras, speichereReise } from './db'

const reise = (id: string, geaendertAm: string): Reise => ({
  id, name: id, erstelltAm: '2026-12-01T00:00:00.000Z', geaendertAm,
  daten: {
    ziel: { name: 'Ziel' }, start: '2027-01-01', ende: '2027-01-02', transport: 'auto', unterkunft: 'hotel',
    gepaeck: null, aktivitaeten: [], waschmoeglichkeit: false, extras: [],
  },
  wetter: { tage: [], ermittelt: [], manuell: null }, anpassungen: { socken: { abgehakt: true } }, eigene: [],
})

it('speichert, überschreibt und sortiert Reisen; beschädigte Einträge stören nicht', async () => {
  const alt = reise('alt', '2026-12-01T00:00:00.000Z')
  const neu = reise('neu', '2026-12-02T00:00:00.000Z')
  await speichereReise(alt)
  await speichereReise(neu)
  await speichereReise({ ...alt, name: 'umbenannt' })
  const roh = await openDB('packliste')
  await roh.put('reisen', { id: 'kaputt' })
  expect(await ladeReisen()).toEqual({ reisen: [neu, { ...alt, name: 'umbenannt' }], unlesbar: 1 })
})

it('merkt sich die Extras', async () => {
  expect(await ladeExtras()).toEqual([])
  await speichereExtras(['rasur'])
  expect(await ladeExtras()).toEqual(['rasur'])
})
