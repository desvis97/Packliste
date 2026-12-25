import { describe, expect, it } from 'vitest'
import { sichtbareListe } from '../checkliste/liste'
import { dupliziere, vorlageAus } from '../modell/kopie'
import { reiseSchema, vorlageSchema, type Reise } from '../modell/reise'
import { erstelleBackup, fuehreZusammen, liesBackup } from '../speicher/backup'
import { erstelleLink, liesLink } from './link'

const reise: Reise = {
  id: 'r1', name: 'Kreta 🏖️ & "Süden"', erstelltAm: '2026-12-01T00:00:00.000Z', geaendertAm: '2026-12-02T00:00:00.000Z',
  daten: {
    ziel: { name: 'Kreta', koordinaten: { breite: 35.2, laenge: 24.9 } }, start: '2027-08-01', ende: '2027-08-10', transport: 'flugzeug',
    unterkunft: 'hotel', gepaeck: 'handgepaeck', aktivitaeten: ['strand'], waschmoeglichkeit: true, extras: ['rasur'],
  },
  wetter: { tage: [], ermittelt: ['heiss'], manuell: null },
  anpassungen: { handy: { abgehakt: true }, socken: { abgehakt: true, menge: 3 }, guertel: { geloescht: true } },
  eigene: [{ id: 'e1', name: 'Kuscheltier', kategorie: 'kleidung', menge: 2, abgehakt: true }],
}
const BASIS = 'https://example.org/Packliste/#/reise/r1'
const packe = async (paket: unknown) => {
  const strom = new Blob([JSON.stringify(paket)]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  const text = Array.from(new Uint8Array(await new Response(strom).arrayBuffer()), (byte) => String.fromCharCode(byte)).join('')
  return `x#teilen=${btoa(text).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`
}

describe('Teilen per Link', () => {
  it('überträgt die Liste ohne Häkchen als eigene Kopie', async () => {
    const link = await erstelleLink(reise, BASIS)
    expect(link).toMatch(/^https:\/\/example\.org\/Packliste\/#teilen=[\w-]+$/)
    const kopie = await liesLink(`Schau mal: ${link} Viele Grüße`)
    expect(reiseSchema.safeParse(kopie).success).toBe(true)
    expect(kopie.id).not.toBe(reise.id)
    expect(kopie.name).toBe(reise.name)
    expect(kopie.anpassungen).toEqual({ socken: { menge: 3 }, guertel: { geloescht: true } })
    const kurz = (r: Reise) => sichtbareListe(r).map((e) => [e.name, e.menge])
    expect(kurz(kopie)).toEqual(kurz(reise))
    expect(sichtbareListe(kopie).some((e) => e.abgehakt)).toBe(false)
  })
  it('lehnt Beschädigtes, Fremdes und Manipuliertes ab', async () => {
    const link = await erstelleLink(reise, BASIS)
    await expect(liesLink('https://example.org')).rejects.toThrow('kein Link')
    await expect(liesLink(link.slice(0, -20))).rejects.toThrow('beschädigt')
    await expect(liesLink(await packe({ v: 1, name: 'x' }))).rejects.toThrow('keine gültige')
    await expect(liesLink(await packe({ v: 2 }))).rejects.toThrow('keine gültige')
    await expect(liesLink(await packe('a'.repeat(2_000_000)))).rejects.toThrow('zu groß')
  })
})

describe('Kopien', () => {
  it('dupliziert mit zurückgesetzten Häkchen', () => {
    const kopie = dupliziere(reise)
    expect(kopie.name).toBe(`${reise.name} (Kopie)`)
    expect(sichtbareListe(kopie).filter((e) => e.abgehakt)).toEqual([])
    expect(reise.anpassungen.handy?.abgehakt).toBe(true)
    expect(dupliziere({ ...reise, name: 'x'.repeat(120) }).name).toHaveLength(120)
  })
  it('macht eine Vorlage ohne Ziel und Zeitraum', () => {
    const vorlage = vorlageAus(reise, 'Strand')
    expect(vorlageSchema.safeParse(vorlage).success).toBe(true)
    expect(vorlage.daten).not.toHaveProperty('ziel')
    expect(vorlage.eigene[0]).toMatchObject({ name: 'Kuscheltier', abgehakt: false })
  })
})

describe('Backup', () => {
  const bestand = { reisen: [reise], vorlagen: [vorlageAus(reise, 'Strand')], extras: reise.daten.extras, standardsachen: [{ id: 's', name: 'Kissen', kategorie: 'transport' as const, menge: 1 }] }
  it('übersteht Export und Import unverändert', () => expect(liesBackup(erstelleBackup(bestand))).toEqual(bestand))
  it('liest auch Backups aus Version 1.0 ohne Standardsachen', () => {
    const { standardsachen: _, ...alt } = bestand
    expect(liesBackup(erstelleBackup(alt as typeof bestand)).standardsachen).toEqual([])
  })
  it('lehnt ungültige Dateien ganz ab', () => {
    expect(() => liesBackup('kein json')).toThrow('kein lesbares')
    expect(() => liesBackup(erstelleBackup({ ...bestand, reisen: [reise, { ...reise, name: '' }] }))).toThrow('nichts geändert')
  })
  it('behält beim Zusammenführen den jüngeren Stand und löscht nichts', () => {
    const alt = { id: 'a', geaendertAm: '2026-01-01T00:00:00Z' }
    const neu = { id: 'a', geaendertAm: '2026-02-01T00:00:00Z' }
    const andere = { id: 'b', geaendertAm: '2026-01-01T00:00:00Z' }
    expect(fuehreZusammen([alt, andere], [neu]).alle).toEqual([neu, andere])
    expect(fuehreZusammen([neu], [alt])).toEqual({ alle: [neu], uebernommen: [] })
  })
})
