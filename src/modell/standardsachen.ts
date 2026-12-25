import type { Standardsache } from './reise'

const schluessel = (name: string) => name.trim().toLocaleLowerCase('de')

/** Nur, was dem Namen nach noch nicht vorkommt: nichts soll doppelt auf der Liste stehen */
export function nochNichtDabei<T extends { name: string }>(neue: readonly T[], vorhandene: readonly { name: string }[]): T[] {
  const bekannt = new Set(vorhandene.map((g) => schluessel(g.name)))
  return neue.filter((g) => !bekannt.has(schluessel(g.name)))
}

/** Ersetzt den Eintrag mit gleicher ID, sonst den mit gleichem Namen, sonst kommt er dazu */
export function merke(sachen: Standardsache[], neu: Standardsache): Standardsache[] {
  const andere = sachen.filter((s) => s.id === neu.id || schluessel(s.name) !== schluessel(neu.name))
  return andere.some((s) => s.id === neu.id) ? andere.map((s) => (s.id === neu.id ? neu : s)) : [...andere, neu]
}
