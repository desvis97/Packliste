import { useEffect, useRef, useState } from 'react'
import { Fortschrittsbalken } from '../bausteine/Fortschrittsbalken'
import { Seitentitel } from '../bausteine/Seitentitel'
import { ergaenze, geloeschteEintraege, hakeAb, loesche, setzeMenge, sichtbareListe, stelleWiederHer, zaehle, type Eintrag } from '../checkliste/liste'
import { KATEGORIE_NAMEN, TRANSPORT_NAMEN, UNTERKUNFT_NAMEN } from '../modell/bezeichnungen'
import { formatiereDatum, reisedauer } from '../modell/datum'
import { KATEGORIEN, type Kategorie, type Reise } from '../modell/reise'
import { NeuerGegenstand } from './NeuerGegenstand'
import { Wetterkarte, type Wetterstatus } from './Wetterkarte'
import { Zeile } from './Zeile'

interface Props {
  reise: Reise
  wetterstatus: Wetterstatus
  onWetterLaden: () => void
  onAendern: (aenderung: (aktuell: Reise) => Reise) => void
}

interface Meldung {
  text: string
  rueckgaengig: (aktuell: Reise) => Reise
}

const MELDUNGSDAUER_MS = 10_000

/** Verschwindet die Zeile durch die Aktion, geht der Tastaturfokus an das nächste Kästchen. */
function fokussiereNaechstes(id: string) {
  const alle = [...document.querySelectorAll<HTMLInputElement>('input[data-haken]')]
  const position = alle.findIndex((kasten) => kasten.dataset.haken === id)
  const nachbar = alle[position + 1] ?? alle[position - 1]
  requestAnimationFrame(() => nachbar?.focus({ preventScroll: true }))
}

export function Checkliste({ reise, wetterstatus, onWetterLaden, onAendern }: Props) {
  const [nurOffene, setNurOffene] = useState(false)
  const [zu, setZu] = useState<ReadonlySet<Kategorie>>(new Set())
  const [meldung, setMeldung] = useState<Meldung | null>(null)
  const [neuOffen, setNeuOffen] = useState(false)
  const rueckgaengigRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!meldung) return
    rueckgaengigRef.current?.focus({ preventScroll: true })
    const uhr = setTimeout(() => setMeldung(null), MELDUNGSDAUER_MS)
    return () => clearTimeout(uhr)
  }, [meldung])

  const eintraege = sichtbareListe(reise)
  const gesamt = zaehle(eintraege)
  const geloescht = geloeschteEintraege(reise)
  const gruppen = KATEGORIEN.map((kategorie) => {
    const alle = eintraege.filter((e) => e.kategorie === kategorie)
    return { kategorie, stand: zaehle(alle), sichtbar: nurOffene ? alle.filter((e) => !e.abgehakt) : alle }
  }).filter((g) => g.sichtbar.length > 0)
  const allesZu = gruppen.length > 0 && gruppen.every((g) => zu.has(g.kategorie))

  const { daten } = reise
  const eckdaten = [
    `${formatiereDatum(daten.start)} – ${formatiereDatum(daten.ende)}`,
    `${reisedauer(daten.start, daten.ende)} ${daten.start === daten.ende ? 'Tag' : 'Tage'}`,
    TRANSPORT_NAMEN[daten.transport],
    UNTERKUNFT_NAMEN[daten.unterkunft],
  ]

  const schalte = (kategorie: Kategorie) =>
    setZu((alt) => {
      const neu = new Set(alt)
      if (!neu.delete(kategorie)) neu.add(kategorie)
      return neu
    })

  const haken = (eintrag: Eintrag, wert: boolean) => {
    if (nurOffene && wert) fokussiereNaechstes(eintrag.id)
    onAendern((r) => hakeAb(r, eintrag, wert))
  }

  const entferne = (eintrag: Eintrag) => {
    onAendern((r) => loesche(r, eintrag).reise)
    setMeldung({ text: `„${eintrag.name}“ gelöscht`, rueckgaengig: loesche(reise, eintrag).rueckgaengig })
  }

  return (
    <main className="mx-auto max-w-xl px-4 pt-4 pb-44">
      <div className="flex items-center justify-between">
        <a href="#/" className="-ml-2 inline-flex min-h-12 items-center px-2 font-semibold text-akzent">‹ Alle Reisen</a>
        <a href={`#/reise/${reise.id}/bearbeiten`} className="-mr-2 inline-flex min-h-12 items-center px-2 font-semibold text-akzent">Bearbeiten</a>
      </div>
      <Seitentitel>{reise.name}</Seitentitel>
      <p className="mt-1 text-sm text-leise">{eckdaten.join(' · ')}</p>
      <Wetterkarte
        reise={reise}
        status={wetterstatus}
        onLaden={onWetterLaden}
        onManuell={(manuell) => onAendern((r) => ({ ...r, wetter: { ...r.wetter, manuell } }))}
      />

      <div className="sticky top-0 z-10 -mx-4 bg-grund px-4 py-3">
        <p className="mb-2 flex justify-between gap-4 font-semibold">
          <span aria-live="polite">{gesamt.erledigt} von {gesamt.gesamt} gepackt</span>
          <span>{gesamt.gesamt ? Math.floor((gesamt.erledigt / gesamt.gesamt) * 100) : 0} %</span>
        </p>
        <Fortschrittsbalken {...gesamt} />
      </div>

      {gruppen.length > 0 && (
        <button
          type="button"
          className="-ml-2 min-h-12 px-2 font-semibold text-akzent"
          onClick={() => setZu(allesZu ? new Set() : new Set(KATEGORIEN))}
        >
          {allesZu ? 'Alle ausklappen' : 'Alle einklappen'}
        </button>
      )}

      {gruppen.length === 0 && (
        <p className="karte mt-4 p-6 text-center">
          {gesamt.gesamt > 0 ? 'Alles gepackt. Gute Reise!' : 'Die Liste ist leer. Ergänze unten einen eigenen Gegenstand.'}
        </p>
      )}

      <div className="space-y-4">
        {gruppen.map(({ kategorie, stand, sichtbar }) => {
          const offen = !zu.has(kategorie)
          return (
            <section key={kategorie} className="karte overflow-clip" aria-labelledby={`titel-${kategorie}`}>
              <h2 id={`titel-${kategorie}`}>
                <button
                  type="button"
                  aria-expanded={offen}
                  aria-controls={`inhalt-${kategorie}`}
                  className="block w-full px-4 py-3 text-left -outline-offset-3!"
                  onClick={() => schalte(kategorie)}
                >
                  <span className="mb-2 flex items-center gap-3">
                    <span className="grow text-lg font-semibold">{KATEGORIE_NAMEN[kategorie]}</span>
                    <span className="text-sm text-leise">
                      {stand.erledigt}<span aria-hidden="true">/</span><span className="sr-only"> von </span>{stand.gesamt}
                    </span>
                    <span aria-hidden="true" className={`text-leise transition-transform ${offen ? 'rotate-90' : ''}`}>›</span>
                  </span>
                  <Fortschrittsbalken {...stand} />
                </button>
              </h2>
              <ul id={`inhalt-${kategorie}`} hidden={!offen}>
                {sichtbar.map((eintrag) => (
                  <Zeile
                    key={eintrag.id}
                    eintrag={eintrag}
                    onHaken={(wert) => haken(eintrag, wert)}
                    onMenge={(menge) => onAendern((r) => setzeMenge(r, eintrag, menge))}
                    onLoeschen={() => entferne(eintrag)}
                  />
                ))}
              </ul>
            </section>
          )
        })}
      </div>

      {geloescht.length > 0 && (
        <details className="mt-6">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-akzent">Gelöschte Gegenstände ({geloescht.length})</summary>
          <ul className="karte mt-2 divide-y divide-rand">
            {geloescht.map(({ id, name }) => (
              <li key={id} className="flex items-center justify-between gap-3 py-1 pl-4">
                <span className="min-w-0 wrap-anywhere">{name}</span>
                <button
                  type="button"
                  aria-label={`${name} wiederherstellen`}
                  className="min-h-12 shrink-0 px-4 font-semibold text-akzent"
                  onClick={() => onAendern((r) => stelleWiederHer(r, id))}
                >
                  Zurückholen
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-rand bg-grund px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl">
          <div role="status">
            {meldung && (
              <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-text pl-4 text-grund">
                <span className="min-w-0 py-2 wrap-anywhere">{meldung.text}</span>
                <button
                  ref={rueckgaengigRef}
                  type="button"
                  className="min-h-12 shrink-0 px-4 font-bold underline"
                  onClick={() => {
                    onAendern(meldung.rueckgaengig)
                    setMeldung(null)
                  }}
                >
                  Rückgängig
                </button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={nurOffene}
              className={`taste px-3! ${nurOffene ? 'border border-akzent bg-auswahl' : 'taste-neben'}`}
              onClick={() => setNurOffene(!nurOffene)}
            >
              {nurOffene && <span aria-hidden="true">✓</span>} Nur offene
            </button>
            <button type="button" className="taste taste-haupt px-3!" onClick={() => setNeuOffen(true)}>
              <span aria-hidden="true">+</span> Ergänzen
            </button>
          </div>
        </div>
      </div>

      {neuOffen && (
        <NeuerGegenstand
          onSchliessen={() => setNeuOffen(false)}
          onErgaenzen={(gegenstand) => {
            onAendern((r) => ergaenze(r, gegenstand))
            setZu((alt) => new Set([...alt].filter((k) => k !== gegenstand.kategorie)))
          }}
        />
      )}
    </main>
  )
}
