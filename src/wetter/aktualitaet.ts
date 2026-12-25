import { heute } from '../modell/datum'
import type { Reise } from '../modell/reise'
import { vorhersageBis } from './openMeteo'

const HALTBARKEIT_MS = 12 * 60 * 60 * 1000

/** Muss das Wetter (neu) geladen werden? Reine Klimawerte veralten erst, wenn die Vorhersage den Zeitraum erreicht. */
export function brauchtWetter({ daten, wetter }: Reise, jetzt = new Date()): boolean {
  const tag = heute(jetzt)
  if (!daten.ziel.koordinaten || daten.ende < tag) return false
  if (!wetter.geladenAm) return true
  return daten.start <= vorhersageBis(tag) && jetzt.getTime() - Date.parse(wetter.geladenAm) > HALTBARKEIT_MS
}
