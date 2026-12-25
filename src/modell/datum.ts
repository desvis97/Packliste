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

/** Heutiges Datum in der Zeitzone des Geräts */
export function heute(jetzt = new Date()): string {
  return [jetzt.getFullYear(), jetzt.getMonth() + 1, jetzt.getDate()].map((teil) => String(teil).padStart(2, '0')).join('-')
}

export function plusTage(datum: string, tage: number): string {
  return new Date(Date.parse(`${datum}T00:00:00Z`) + tage * MS_PRO_TAG).toISOString().slice(0, 10)
}

/** Derselbe Kalendertag vor einigen Jahren; der 29. Februar wird sonst zum 28. */
export function minusJahre(datum: string, jahre: number): string {
  const verschoben = `${String(Number(datum.slice(0, 4)) - jahre).padStart(4, '0')}${datum.slice(4)}`
  return istDatum(verschoben) ? verschoben : `${verschoben.slice(0, 8)}28`
}

/** Alle Tage von Start bis Ende, beide eingeschlossen */
export function alleTage(start: string, ende: string): string[] {
  return Array.from({ length: Math.max(0, reisedauer(start, ende)) }, (_, i) => plusTage(start, i))
}
