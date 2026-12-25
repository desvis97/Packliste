import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { z } from 'zod'
import { EXTRAS, reiseSchema, standardsacheSchema, vorlageSchema, type Extra, type Reise, type Standardsache, type Vorlage } from '../modell/reise'

interface Schema extends DBSchema {
  reisen: { key: string; value: Reise }
  vorlagen: { key: string; value: Vorlage }
  einstellungen: { key: string; value: unknown }
}

let verbindung: Promise<IDBPDatabase<Schema>> | undefined

function db() {
  verbindung ??= openDB<Schema>('packliste', 2, {
    upgrade(neu, alteVersion) {
      if (alteVersion < 1) {
        neu.createObjectStore('reisen', { keyPath: 'id' })
        neu.createObjectStore('einstellungen')
      }
      if (alteVersion < 2) neu.createObjectStore('vorlagen', { keyPath: 'id' })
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

export async function entferneReise(id: string): Promise<void> {
  await (await db()).delete('reisen', id)
}

export async function ladeVorlagen(): Promise<Vorlage[]> {
  const roh: unknown[] = await (await db()).getAll('vorlagen')
  return roh.flatMap((eintrag) => vorlageSchema.safeParse(eintrag).data ?? [])
}

export async function speichereVorlage(vorlage: Vorlage): Promise<void> {
  await (await db()).put('vorlagen', vorlage)
}

export async function entferneVorlage(id: string): Promise<void> {
  await (await db()).delete('vorlagen', id)
}

/** Schreibt importierte Einträge ganz oder gar nicht */
export async function speichereAlles(reisen: Reise[], vorlagen: Vorlage[], standardsachen: Standardsache[]): Promise<void> {
  const vorgang = (await db()).transaction(['reisen', 'vorlagen', 'einstellungen'], 'readwrite')
  await Promise.all([
    ...reisen.map((r) => vorgang.objectStore('reisen').put(r)),
    ...vorlagen.map((v) => vorgang.objectStore('vorlagen').put(v)),
    vorgang.objectStore('einstellungen').put(standardsachen, 'standardsachen'),
    vorgang.done,
  ])
}

/** Zuletzt gewählte persönliche Extras als Vorbelegung für die nächste Reise */
export async function ladeExtras(): Promise<Extra[]> {
  return z.array(z.enum(EXTRAS)).catch([]).parse(await (await db()).get('einstellungen', 'extras'))
}

export async function speichereExtras(extras: Extra[]): Promise<void> {
  await (await db()).put('einstellungen', extras, 'extras')
}

export async function ladeStandardsachen(): Promise<Standardsache[]> {
  const roh = await (await db()).get('einstellungen', 'standardsachen')
  return Array.isArray(roh) ? roh.flatMap((eintrag) => standardsacheSchema.safeParse(eintrag).data ?? []) : []
}

export async function speichereStandardsachen(sachen: Standardsache[]): Promise<void> {
  await (await db()).put('einstellungen', sachen, 'standardsachen')
}
