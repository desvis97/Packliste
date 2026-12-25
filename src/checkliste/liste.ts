import { KATALOG } from '../daten/katalog'
import { erzeugePackliste } from '../generator/generator'
import { geltendesWetter, KATEGORIEN, type Anpassung, type EigenerGegenstand, type Kategorie, type Reise } from '../modell/reise'

export interface Eintrag {
  id: string
  name: string
  kategorie: Kategorie
  menge: number
  /** Vom Generator berechnete Menge; fehlt bei eigenen und unpassend gewordenen Einträgen */
  berechneteMenge?: number
  abgehakt: boolean
  eigen: boolean
  /** Passt nicht mehr zu den Reisedaten, bleibt aber wegen Häkchen oder geänderter Menge stehen */
  passtNicht: boolean
  gruende: string[]
  hinweis?: string
}

export interface Fortschritt {
  erledigt: number
  gesamt: number
}

const KATALOG_NACH_ID = new Map(KATALOG.map((g) => [g.id, g]))
const istAngefasst = (a: Anpassung) => a.abgehakt !== undefined || a.menge !== undefined

/** Erzeugte Liste + Anpassungen + eigene Gegenstände = das, was der Nutzer sieht */
export function sichtbareListe(reise: Reise): Eintrag[] {
  const erzeugt = erzeugePackliste(reise.daten, geltendesWetter(reise.wetter))
  const erzeugteIds = new Set(erzeugt.map((g) => g.id))

  const passend = erzeugt.map((g): Eintrag => ({
    ...g,
    berechneteMenge: g.menge,
    menge: reise.anpassungen[g.id]?.menge ?? g.menge,
    abgehakt: reise.anpassungen[g.id]?.abgehakt ?? false,
    eigen: false,
    passtNicht: false,
  }))
  const unpassend = Object.entries(reise.anpassungen).flatMap(([id, anpassung]): Eintrag[] => {
    const g = KATALOG_NACH_ID.get(id)
    if (!g || erzeugteIds.has(id) || !istAngefasst(anpassung)) return []
    return [{
      id,
      name: g.name,
      kategorie: g.kategorie,
      menge: anpassung.menge ?? 1,
      abgehakt: anpassung.abgehakt ?? false,
      eigen: false,
      passtNicht: true,
      gruende: ['Bleibt stehen, weil du den Eintrag abgehakt oder geändert hast'],
      ...(g.hinweis !== undefined && { hinweis: g.hinweis }),
    }]
  })
  const eigene = reise.eigene.map((g): Eintrag => ({ ...g, eigen: true, passtNicht: false, gruende: ['Von dir ergänzt'] }))

  return [...passend, ...unpassend, ...eigene]
    .filter((e) => e.eigen || !reise.anpassungen[e.id]?.geloescht)
    .sort((a, b) => KATEGORIEN.indexOf(a.kategorie) - KATEGORIEN.indexOf(b.kategorie))
}

export function zaehle(eintraege: readonly Eintrag[]): Fortschritt {
  return { erledigt: eintraege.filter((e) => e.abgehakt).length, gesamt: eintraege.length }
}

/** Gelöschte Gegenstände, die zu den aktuellen Reisedaten passen würden */
export function geloeschteEintraege(reise: Reise): { id: string; name: string }[] {
  return erzeugePackliste(reise.daten, geltendesWetter(reise.wetter))
    .filter((g) => reise.anpassungen[g.id]?.geloescht)
    .map(({ id, name }) => ({ id, name }))
}

// ── Änderungen: nehmen eine Reise und geben eine neue zurück ──

function passeAn(reise: Reise, id: string, aenderung: Anpassung): Reise {
  const { [id]: bisher, ...rest } = reise.anpassungen
  // Felder mit undefined entfernen, damit nur echte Änderungen gespeichert werden
  const neu = Object.fromEntries(Object.entries({ ...bisher, ...aenderung }).filter(([, wert]) => wert !== undefined))
  return { ...reise, anpassungen: Object.keys(neu).length > 0 ? { ...rest, [id]: neu } : rest }
}

const aendereEigenen = (reise: Reise, id: string, aenderung: Partial<EigenerGegenstand>): Reise => ({
  ...reise,
  eigene: reise.eigene.map((g) => (g.id === id ? { ...g, ...aenderung } : g)),
})

export function hakeAb(reise: Reise, eintrag: Eintrag, abgehakt: boolean): Reise {
  if (eintrag.eigen) return aendereEigenen(reise, eintrag.id, { abgehakt })
  // Unpassende Einträge behalten "false", sonst verschwänden sie beim Entfernen des Häkchens sofort
  return passeAn(reise, eintrag.id, { abgehakt: abgehakt || (eintrag.passtNicht ? false : undefined) })
}

export function setzeMenge(reise: Reise, eintrag: Eintrag, menge: number): Reise {
  const begrenzt = Math.min(999, Math.max(1, Math.round(menge)))
  if (eintrag.eigen) return aendereEigenen(reise, eintrag.id, { menge: begrenzt })
  return passeAn(reise, eintrag.id, { menge: begrenzt === eintrag.berechneteMenge ? undefined : begrenzt })
}

/** Löscht und liefert dazu passend die Funktion zum Rückgängigmachen */
export function loesche(reise: Reise, eintrag: Eintrag): { reise: Reise; rueckgaengig: (aktuell: Reise) => Reise } {
  if (!eintrag.eigen) {
    return { reise: passeAn(reise, eintrag.id, { geloescht: true }), rueckgaengig: (r) => stelleWiederHer(r, eintrag.id) }
  }
  const position = reise.eigene.findIndex((g) => g.id === eintrag.id)
  const gegenstand = reise.eigene[position]
  return {
    reise: { ...reise, eigene: reise.eigene.filter((g) => g.id !== eintrag.id) },
    rueckgaengig: (r) =>
      gegenstand && !r.eigene.some((g) => g.id === gegenstand.id)
        ? { ...r, eigene: r.eigene.toSpliced(position, 0, gegenstand) }
        : r,
  }
}

export const stelleWiederHer = (reise: Reise, id: string): Reise => passeAn(reise, id, { geloescht: undefined })

export const ergaenze = (reise: Reise, gegenstand: EigenerGegenstand): Reise => ({ ...reise, eigene: [...reise.eigene, gegenstand] })
