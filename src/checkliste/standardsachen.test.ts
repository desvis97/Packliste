import { describe, expect, it } from 'vitest'
import type { Reise, Standardsache } from '../modell/reise'
import { merke } from '../modell/standardsachen'
import { mitStandardsachen, sichtbareListe, suche } from './liste'

const reise: Reise = {
  id: 'r', name: 'Test', erstelltAm: '2026-12-01T00:00:00.000Z', geaendertAm: '2026-12-01T00:00:00.000Z',
  daten: {
    ziel: { name: 'Test' }, start: '2027-08-01', ende: '2027-08-10', transport: 'auto', unterkunft: 'ferienwohnung',
    gepaeck: null, aktivitaeten: [], waschmoeglichkeit: false, extras: [],
  },
  wetter: { tage: [], ermittelt: [], manuell: null }, anpassungen: {},
  eigene: [{ id: 'e', name: 'Kuscheltier', kategorie: 'kleidung', menge: 1, abgehakt: false }],
}
const sache = (id: string, name: string, menge = 1): Standardsache => ({ id, name, kategorie: 'technik', menge })

describe('Standardsachen', () => {
  it('kommen offen und mit neuer ID auf die Liste, aber nie doppelt', () => {
    const neu = mitStandardsachen(reise, [sache('a', 'Tablet', 2), sache('b', 'kuscheltier'), sache('c', 'HANDY')])
    expect(neu.eigene.map((g) => g.name)).toEqual(['Kuscheltier', 'Tablet'])
    expect(neu.eigene[1]).toMatchObject({ menge: 2, abgehakt: false })
    expect(neu.eigene[1]?.id).not.toBe('a')
  })
  it('sprengen die Höchstzahl eigener Gegenstände nicht', () => {
    const viele = Array.from({ length: 600 }, (_, i) => sache(`s${i}`, `Ding ${i}`))
    expect(mitStandardsachen(reise, viele).eigene).toHaveLength(500)
  })
  it('werden beim Merken ersetzt statt verdoppelt', () => {
    const alt = [sache('a', 'Tablet'), sache('b', 'Kissen')]
    expect(merke(alt, sache('a', 'iPad'))).toEqual([sache('a', 'iPad'), sache('b', 'Kissen')])
    expect(merke(alt, sache('x', 'tablet', 3))).toEqual([sache('b', 'Kissen'), sache('x', 'tablet', 3)])
    expect(merke(alt, sache('a', 'Kissen'))).toEqual([sache('a', 'Kissen')])
  })
})

describe('Suche', () => {
  const namen = (text: string) => suche(sichtbareListe(reise), text).map((e) => e.name)
  it('findet Teilwörter ohne Rücksicht auf Groß-/Kleinschreibung und Umlaute', () => {
    expect(namen('FÖHN')).toEqual(['Föhn'])
    expect(namen('fohn')).toEqual(['Föhn'])
    expect(namen('  alufolie frisch ')).toEqual(['Frischhaltedosen und Alufolie'])
    expect(namen('kuschel')).toContain('Kuscheltier')
    expect(namen('xyz')).toEqual([])
  })
})
