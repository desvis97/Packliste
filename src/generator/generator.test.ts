import { describe, expect, it } from 'vitest'
import { KATALOG } from '../daten/katalog'
import type { Gegenstand } from '../modell/katalog'
import { AKTIVITAETEN, EXTRAS, KATEGORIEN, UNTERKUENFTE, WETTERMERKMALE, type Reisedaten, type Wettermerkmal } from '../modell/reise'
import { berechneMenge, erzeugePackliste } from './generator'

const basis: Reisedaten = {
  ziel: { name: 'Test' },
  start: '2027-08-01',
  ende: '2027-08-10',
  transport: 'flugzeug',
  unterkunft: 'hotel',
  gepaeck: 'aufgabegepaeck',
  aktivitaeten: [],
  waschmoeglichkeit: false,
  extras: [],
}

function packe(aenderung: Partial<Reisedaten>, wetter: Wettermerkmal[] = []) {
  const liste = erzeugePackliste({ ...basis, ...aenderung }, wetter)
  const nachId = new Map(liste.map((g) => [g.id, g]))
  return { liste, hat: (id: string) => nachId.has(id), menge: (id: string) => nachId.get(id)?.menge, eintrag: (id: string) => nachId.get(id) }
}

describe('Datendatei', () => {
  it('hat eindeutige, gültige IDs und eindeutige Namen', () => {
    expect(new Set(KATALOG.map((g) => g.id)).size).toBe(KATALOG.length)
    expect(new Set(KATALOG.map((g) => g.name.toLowerCase())).size).toBe(KATALOG.length)
    for (const g of KATALOG) expect(g.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })
  it('gibt jedem Gegenstand mindestens eine Regel, jede mit Begründung', () => {
    for (const g of KATALOG) {
      expect(g.regeln.length, g.id).toBeGreaterThan(0)
      for (const regel of g.regeln) expect(regel.grund.trim(), g.id).not.toBe('')
    }
  })
  it('nutzt alle Kategorien', () => {
    expect(new Set(KATALOG.map((g) => g.kategorie))).toEqual(new Set(KATEGORIEN))
  })
})

describe('Mengen', () => {
  const unterwaesche = { art: 'dauer', plus: 1, maxMitWaschen: 7 } as const
  it('rechnet Tage + 1 und begrenzt mit Waschmöglichkeit auf 7', () => {
    expect(berechneMenge(unterwaesche, 10, false)).toBe(11)
    expect(berechneMenge(unterwaesche, 10, true)).toBe(7)
    expect(berechneMenge(unterwaesche, 3, true)).toBe(4)
  })
  it('rundet auf und beachtet die Obergrenze', () => {
    expect(berechneMenge({ art: 'dauer', jeTage: 4 }, 5, false)).toBe(2)
    expect(berechneMenge({ art: 'dauer', max: 3 }, 10, false)).toBe(3)
  })
})

describe('Regeln zusammenführen', () => {
  const testKatalog: Gegenstand[] = [
    {
      id: 'x', name: 'X', kategorie: 'kleidung',
      regeln: [
        { wenn: { wetter: ['heiss'] }, menge: { art: 'fest', anzahl: 2 }, grund: 'Hitze' },
        { wenn: { aktivitaet: ['strand'] }, menge: { art: 'fest', anzahl: 5 }, grund: 'Strand' },
        { wenn: { transport: ['auto'] }, menge: { art: 'fest', anzahl: 9 }, grund: 'Auto' },
      ],
    },
  ]
  it('ergibt einen Eintrag mit höchster zutreffender Menge und allen Gründen', () => {
    expect(erzeugePackliste({ ...basis, aktivitaeten: ['strand'] }, ['heiss'], testKatalog)).toEqual([
      { id: 'x', name: 'X', kategorie: 'kleidung', menge: 5, gruende: ['Hitze', 'Strand'] },
    ])
  })
})

describe('Alle Kombinationen', () => {
  const reisewege = [
    { transport: 'auto', gepaeck: null },
    { transport: 'flugzeug', gepaeck: 'handgepaeck' },
    { transport: 'flugzeug', gepaeck: 'aufgabegepaeck' },
  ] as const
  const gesehen = new Set<string>()

  for (const weg of reisewege) {
    for (const unterkunft of UNTERKUENFTE) {
      it(`${weg.transport}/${weg.gepaeck ?? 'ohne'}/${unterkunft}: gültige Mengen, keine Duplikate, Flugregeln`, () => {
        for (let a = 0; a < 2 ** AKTIVITAETEN.length; a++) {
          const aktivitaeten = AKTIVITAETEN.filter((_, i) => a & (1 << i))
          for (let w = 0; w < 2 ** WETTERMERKMALE.length; w++) {
            const wetter = WETTERMERKMALE.filter((_, i) => w & (1 << i))
            const { liste, hat } = packe({ ...weg, unterkunft, aktivitaeten, waschmoeglichkeit: a % 2 === 0, extras: a & 2 ? [...EXTRAS] : [] }, wetter)
            const ids = liste.map((g) => g.id)
            ids.forEach((id) => gesehen.add(id))
            if (new Set(ids).size !== ids.length) throw new Error('Duplikat')
            if (liste.some((g) => !Number.isInteger(g.menge) || g.menge < 1 || g.gruende.length === 0)) throw new Error('Menge oder Grund')
            if (weg.transport === 'flugzeug' && (hat('gaskocher') || hat('gaskartusche'))) throw new Error('Gas im Flugzeug')
            if (weg.gepaeck === 'handgepaeck' && (hat('taschenmesser') || hat('kuechenmesser'))) throw new Error('Messer im Handgepäck')
          }
        }
      })
    }
  }
  it('erreicht jeden Gegenstand der Datendatei', () => {
    expect(KATALOG.map((g) => g.id).filter((id) => !gesehen.has(id))).toEqual([])
  })
})

describe('Transport und Camping', () => {
  it('Flugreise: Hinweise zu Flüssigkeiten und Powerbank, keine Autosachen', () => {
    const p = packe({})
    expect(p.eintrag('fluessigkeitsbeutel')?.hinweis).toMatch(/Flüssigkeiten.*prüfen/)
    expect(p.eintrag('powerbank')?.hinweis).toMatch(/Handgepäck.*prüfen/)
    expect(p.hat('warnwesten') || p.hat('fahrzeugschein')).toBe(false)
  })
  it('Camping mit Flugzeug: Kocher vor Ort kaufen; mit Auto: Kocher einpacken', () => {
    const flug = packe({ unterkunft: 'camping' })
    expect(flug.hat('kocher-vor-ort') && flug.hat('zelt')).toBe(true)
    const auto = packe({ unterkunft: 'camping', transport: 'auto', gepaeck: null })
    expect(auto.hat('gaskocher') && auto.hat('gaskartusche')).toBe(true)
    expect(auto.hat('kocher-vor-ort')).toBe(false)
  })
})

describe('Persönliche Extras', () => {
  it('erscheinen nur, wenn sie ausgewählt sind', () => {
    const ohne = packe({})
    for (const id of ['schminke', 'lockenstab', 'rasierer', 'tampons', 'kondome', 'zahnspange', 'bhs']) expect(ohne.hat(id), id).toBe(false)
    const mit = packe({ extras: ['schminke'] })
    expect(mit.hat('schminke') && mit.hat('make-up-entferner')).toBe(true)
    expect(mit.hat('lockenstab')).toBe(false)
    expect(mit.eintrag('schminke')?.gruende).toEqual(['Persönliches Extra: Schminke'])
  })
})

describe('Beispielreisen', () => {
  const pruefe = (p: ReturnType<typeof packe>, dabei: string[], nicht: string[]) => {
    expect(dabei.filter((id) => !p.hat(id)), 'fehlt').toEqual([])
    expect(nicht.filter((id) => p.hat(id)), 'unpassend').toEqual([])
    expect(p.liste.length).toBeGreaterThanOrEqual(70)
  }
  it('a) 10 Tage Kreta im August, Flugzeug, Hotel, Strand', () => {
    const p = packe({ aktivitaeten: ['strand'] }, ['heiss'])
    pruefe(p, ['ausweis', 'bordkarte', 'badesachen', 'sonnencreme', 'strandtuch', 'sonnenhut', 'sandalen'], ['winterjacke', 'zelt', 'warnwesten', 'regenjacke', 'bettwaesche', 'eiskratzer'])
    expect(p.menge('unterwaesche')).toBe(11)
    expect(p.menge('badesachen')).toBe(2)
  })
  it('b) 5 Tage Dänemark im Januar, Auto, Ferienwohnung', () => {
    const p = packe({ start: '2027-01-11', ende: '2027-01-15', transport: 'auto', gepaeck: null, unterkunft: 'ferienwohnung' }, ['kalt', 'regen'])
    pruefe(p, ['fuehrerschein', 'warnwesten', 'winterjacke', 'muetze', 'handschuhe', 'eiskratzer', 'bettwaesche', 'regenjacke'], ['bordkarte', 'zelt', 'strandtuch', 'sandalen', 'kurze-hosen', 'after-sun'])
    expect(p.menge('unterwaesche')).toBe(6)
  })
  it('Ferienhaus mit Auto: Garten und Grill nur bei passendem Wetter, Sperriges nicht im Flugzeug', () => {
    const haus = { start: '2027-07-10', ende: '2027-07-16', transport: 'auto', gepaeck: null, unterkunft: 'ferienwohnung' } as const
    const drinnen = ['kerzen', 'kaminfeuer', 'frischhaltedosen']
    const draussen = ['grillkohle', 'grillzange', 'gartenspiele', 'gartenschuhe', 'picknickdecke']
    const immerDabei = ['spuelmaschinentabs', 'kamin-klaeren']
    pruefe(packe(haus, ['mild']), [...drinnen, ...draussen, ...immerDabei], [])
    pruefe(packe(haus, ['kalt', 'schnee']), [...drinnen, ...immerDabei], draussen)
    pruefe(packe({ ...haus, transport: 'flugzeug', gepaeck: 'aufgabegepaeck' }, ['heiss']), immerDabei, [...drinnen, ...draussen])
    pruefe(packe({ ...haus, unterkunft: 'hotel' }, ['mild']), [], [...drinnen, ...draussen, ...immerDabei])
  })
  it('c) 7 Tage Schweden im Juli, Auto, Camping, Wandern', () => {
    const p = packe({ start: '2027-07-10', ende: '2027-07-16', transport: 'auto', gepaeck: null, unterkunft: 'camping', aktivitaeten: ['wandern'] }, ['mild', 'regen'])
    pruefe(p, ['zelt', 'schlafsack', 'gaskocher', 'gaskartusche', 'wanderschuhe', 'insektenschutz', 'regenjacke', 'fuehrerschein'], ['bordkarte', 'winterjacke', 'strandtuch', 'eiskratzer', 'kocher-vor-ort'])
    expect(p.menge('unterwaesche')).toBe(8)
  })
})
