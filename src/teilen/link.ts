import { z } from 'zod'
import { neueId } from '../modell/id'
import { ohneHaekchen } from '../modell/kopie'
import { geltendesWetter, reiseSchema, WETTERMERKMALE, type Reise } from '../modell/reise'

const VERSION = 1
/** Schutz vor manipulierten Links, die sich beim Entpacken aufblähen */
const MAX_ZEICHEN = 200_000
const MAX_ENTPACKT = 1_000_000

const paketSchema = z.object({
  v: z.literal(VERSION),
  name: reiseSchema.shape.name,
  daten: reiseSchema.shape.daten,
  wetter: z.array(z.enum(WETTERMERKMALE)),
  anpassungen: reiseSchema.shape.anpassungen,
  eigene: reiseSchema.shape.eigene,
})

export class Linkfehler extends Error {}

async function lies(strom: ReadableStream<Uint8Array>, grenze: number): Promise<Uint8Array> {
  const teile: Uint8Array[] = []
  let laenge = 0
  const leser = strom.getReader()
  for (;;) {
    const { done, value } = await leser.read()
    if (done) break
    laenge += value.length
    if (laenge > grenze) {
      await leser.cancel()
      throw new Linkfehler('Die geteilte Liste ist zu groß.')
    }
    teile.push(value)
  }
  const alles = new Uint8Array(laenge)
  teile.reduce((position, teil) => (alles.set(teil, position), position + teil.length), 0)
  return alles
}

const zuBase64Url = (bytes: Uint8Array) => {
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}
const ausBase64Url = (text: string) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (z) => z.charCodeAt(0))

/** Die Liste steckt komplett hinter dem "#" und wird deshalb nie an einen Server übertragen. */
export async function erstelleLink(reise: Reise, basis: string): Promise<string> {
  const { anpassungen, eigene } = ohneHaekchen(reise)
  const paket: z.input<typeof paketSchema> = {
    v: VERSION, name: reise.name, daten: reise.daten, wetter: geltendesWetter(reise.wetter), anpassungen, eigene,
  }
  const strom = new Blob([JSON.stringify(paket)]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return `${basis.split('#')[0]}#teilen=${zuBase64Url(await lies(strom, Infinity))}`
}

/** Liest Link oder Nachrichtentext mit Link und liefert eine eigene, geprüfte Kopie mit neuen IDs. */
export async function liesLink(text: string): Promise<Reise> {
  const daten = /#teilen=([\w-]+)/.exec(text)?.[1]
  if (!daten) throw new Linkfehler('Darin steckt kein Link zu einer Packliste.')
  if (daten.length > MAX_ZEICHEN) throw new Linkfehler('Die geteilte Liste ist zu groß.')
  let roh: unknown
  try {
    const strom = new Blob([ausBase64Url(daten)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    roh = JSON.parse(new TextDecoder().decode(await lies(strom, MAX_ENTPACKT)))
  } catch (fehler) {
    throw fehler instanceof Linkfehler ? fehler : new Linkfehler('Der Link ist unvollständig oder beschädigt.')
  }
  const ergebnis = paketSchema.safeParse(roh)
  if (!ergebnis.success) throw new Linkfehler('Der Link enthält keine gültige Packliste.')
  const { v: _, wetter, eigene, ...rest } = ergebnis.data
  const jetzt = new Date().toISOString()
  return ohneHaekchen({
    ...rest,
    id: neueId(),
    erstelltAm: jetzt,
    geaendertAm: jetzt,
    // Ohne Koordinaten kann das Wetter nicht automatisch geladen werden, dann gilt die mitgeschickte Auswahl
    wetter: { tage: [], ermittelt: wetter, manuell: rest.daten.ziel.koordinaten ? null : wetter },
    eigene: eigene.map((g) => ({ ...g, id: neueId() })),
  })
}
