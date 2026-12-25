import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { z } from 'zod'
import { EXTRAS, reiseSchema, type Extra, type Reise } from '../modell/reise'

interface Schema extends DBSchema {
  reisen: { key: string; value: Reise }
  einstellungen: { key: string; value: unknown }
}

let verbindung: Promise<IDBPDatabase<Schema>> | undefined

function db() {
  verbindung ??= openDB<Schema>('packliste', 1, {
    upgrade(neu) {
      neu.createObjectStore('reisen', { keyPath: 'id' })
      neu.createObjectStore('einstellungen')
    },
  }).catch((fehler: unknown) => {
    verbindung = undefined // beim nächsten Zugriff erneut versuchen
    throw fehler
  })
  return verbindung
}

/** Lädt alle Reisen, zuletzt geänderte zuerst. Unlesbare Einträge werden gezählt, nicht gelöscht. */
export async function ladeReisen(): Promise<{ reisen: Reise[]; unlesbar: number }> {
  const roh: unknown[] = await (await db()).getAll('reisen')
  const reisen = roh.flatMap((eintrag) => {
    const ergebnis = reiseSchema.safeParse(eintrag)
    return ergebnis.success ? [ergebnis.data] : []
  })
  return { reisen: reisen.sort((a, b) => b.geaendertAm.localeCompare(a.geaendertAm)), unlesbar: roh.length - reisen.length }
}

export async function speichereReise(reise: Reise): Promise<void> {
  await (await db()).put('reisen', reise)
}

/** Zuletzt gewählte persönliche Extras als Vorbelegung für die nächste Reise */
export async function ladeExtras(): Promise<Extra[]> {
  return z.array(z.enum(EXTRAS)).catch([]).parse(await (await db()).get('einstellungen', 'extras'))
}

export async function speichereExtras(extras: Extra[]): Promise<void> {
  await (await db()).put('einstellungen', extras, 'extras')
}
