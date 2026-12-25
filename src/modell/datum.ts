const MS_PRO_TAG = 24 * 60 * 60 * 1000

/** Prüft auf ein echtes Kalenderdatum im Format JJJJ-MM-TT (lehnt z. B. 2026-02-30 ab). */
export function istDatum(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const datum = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(datum.getTime()) && datum.toISOString().slice(0, 10) === text
}

/**
 * Reisedauer in Tagen; An- und Abreisetag zählen beide mit.
 * Gerechnet wird in UTC, damit die Zeitumstellung keinen Tag verschluckt.
 */
export function reisedauer(start: string, ende: string): number {
  return Math.round((Date.parse(`${ende}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / MS_PRO_TAG) + 1
}

/** "2027-08-01" -> "01.08.2027" */
export function formatiereDatum(datum: string): string {
  const [jahr, monat, tag] = datum.split('-')
  return `${tag}.${monat}.${jahr}`
}
