import { neueId } from './id'
import type { Reise, Vorlage } from './reise'

/** Setzt alle Häkchen zurück; geänderte Mengen, Löschungen und eigene Gegenstände bleiben. */
export function ohneHaekchen<T extends Pick<Reise, 'anpassungen' | 'eigene'>>(liste: T): T {
  const anpassungen = Object.entries(liste.anpassungen).flatMap(([id, { abgehakt: _, ...rest }]) =>
    Object.keys(rest).length > 0 ? [[id, rest] as const] : [],
  )
  return { ...liste, anpassungen: Object.fromEntries(anpassungen), eigene: liste.eigene.map((g) => ({ ...g, abgehakt: false })) }
}

const zeitstempel = () => new Date().toISOString()

export function dupliziere(reise: Reise): Reise {
  const jetzt = zeitstempel()
  const zusatz = ' (Kopie)'
  return { ...ohneHaekchen(reise), id: neueId(), name: reise.name.slice(0, 120 - zusatz.length) + zusatz, erstelltAm: jetzt, geaendertAm: jetzt }
}

export function vorlageAus(reise: Reise, name: string): Vorlage {
  const { ziel: _z, start: _s, ende: _e, ...daten } = reise.daten
  const { anpassungen, eigene } = ohneHaekchen(reise)
  return { id: neueId(), name, geaendertAm: zeitstempel(), daten, anpassungen, eigene }
}
