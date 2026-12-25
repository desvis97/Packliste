import type { Wettermerkmal, Wettertag } from '../modell/reise'

const HEISS_AB = 25
const KALT_UNTER = 12
/** Ein Merkmal zählt, wenn es mindestens diesen Anteil der Tage betrifft */
const MINDESTANTEIL = 0.25

/** Leitet aus den einzelnen Tagen die Merkmale für die Packliste ab; mehrere sind möglich. */
export function leiteMerkmaleAb(tage: readonly Wettertag[]): Wettermerkmal[] {
  if (tage.length === 0) return []
  const summe = (wert: (tag: Wettertag) => number) => tage.reduce((s, tag) => s + wert(tag), 0)
  const oft = (wert: number) => wert / tage.length >= MINDESTANTEIL
  const schneetage = summe((t) => t.schnee)

  const zutreffend: Record<Wettermerkmal, boolean> = {
    heiss: oft(summe((t) => Number(t.hoechstwert >= HEISS_AB))),
    mild: oft(summe((t) => Number(t.hoechstwert >= KALT_UNTER && t.hoechstwert < HEISS_AB))),
    kalt: oft(summe((t) => Number(t.hoechstwert < KALT_UNTER))),
    regen: oft(summe((t) => t.regen)),
    // Bei Schnee reicht ein zu erwartender Tag
    schnee: schneetage >= 1 || oft(schneetage),
  }
  return (Object.keys(zutreffend) as Wettermerkmal[]).filter((m) => zutreffend[m])
}
