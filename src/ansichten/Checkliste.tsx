import { useRef, useState } from 'react'
import { Fortschrittsbalken } from '../bausteine/Fortschrittsbalken'
import { Seitentitel } from '../bausteine/Seitentitel'
import { ergaenze, geloeschteEintraege, hakeAb, loesche, setzeMenge, sichtbareListe, stelleWiederHer, suche, zaehle, type Eintrag } from '../checkliste/liste'
import { KATEGORIE_NAMEN, TRANSPORT_NAMEN, UNTERKUNFT_NAMEN } from '../modell/bezeichnungen'
import { formatiereDatum, reisedauer } from '../modell/datum'
import { KATEGORIEN, type Kategorie, type Reise, type Standardsache } from '../modell/reise'
import { Druckansicht } from './Druckansicht'
import { GegenstandDialog } from './GegenstandDialog'
import { Wetterkarte, type Wetterstatus } from './Wetterkarte'
import { Zeile } from './Zeile'

interface Props {
  reise: Reise
  wetterstatus: Wetterstatus
  onWetterLaden: () => void
  onAendern: (aenderung: (aktuell: Reise) => Reise) => void
  onMelden: (text: string, rueckgaengig: () => void) => void
  onMerken: (sache: Standardsache) => void
  onMenue: () => void
}

/** Verschwindet die Zeile durch die Aktion, geht der Tastaturfokus an das nächste Kästchen. */
function fokussiereNaechstes(id: string) {
  const alle = [...document.querySelectorAll<HTMLInputElement>('input[data-haken]')]
  const position = alle.findIndex((kasten) => kasten.dataset.haken === id)
  const nachbar = alle[position + 1] ?? alle[position - 1]
  requestAnimationFrame(() => nachbar?.focus({ preventScroll: true }))
}

export function Checkliste({ reise, wetterstatus, onWetterLaden, onAendern, onMelden, onMerken, onMenue }: Props) {
  const [nurOffene, setNurOffene] = useState(false)
  const [zu, setZu] = useState<ReadonlySet<Kategorie>>(new Set())
  const [neuOffen, setNeuOffen] = useState(false)
  const [suchtext, setSuchtext] = useState('')
  const suchfeld = useRef<HTMLInputElement>(null)
  const listenanfang = useRef<HTMLDivElement>(null)
  const sucht = suchtext.trim() !== ''

  const eintraege = sichtbareListe(reise)
  const gesamt = zaehle(eintraege)
  const geloescht = geloeschteEintraege(reise)
  // Die Suche geht immer durch die ganze Liste, auch durch Abgehaktes und Eingeklapptes
  const treffer = sucht ? suche(eintraege, suchtext) : nurOffene ? eintraege.filter((e) => !e.abgehakt) : eintraege
  const gruppen = KATEGORIEN.map((kategorie) => {
    const alle = eintraege.filter((e) => e.kategorie === kategorie)
    return { kategorie, stand: zaehle(alle), sichtbar: treffer.filter((e) => e.kategorie === kategorie) }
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
    if (nurOffene && !sucht && wert) fokussiereNaechstes(eintrag.id)
    onAendern((r) => hakeAb(r, eintrag, wert))
  }

  const aendereSuche = (text: string) => {
    setSuchtext(text)
    // Weiter unten auf der Seite würden Treffer sonst hinter dem Kopf verschwinden
    requestAnimationFrame(() => {
      const anfang = listenanfang.current
      if (anfang && anfang.getBoundingClientRect().top < 0) anfang.scrollIntoView({ block: 'start' })
    })
  }

  const entferne = (eintrag: Eintrag) => {
    onAendern((r) => loesche(r, eintrag).reise)
    onMelden(`„${eintrag.name}“ gelöscht`, () => onAendern(loesche(reise, eintrag).rueckgaengig))
  }

  return (
    <>
    <Druckansicht reise={reise} eintraege={eintraege} />
    <main className="mx-auto max-w-xl px-4 pt-4 pb-44 print:hidden">
      <div className="flex items-center justify-between">
        <a href="#/" className="-ml-2 inline-flex min-h-12 items-center px-2 font-semibold text-akzent">‹ Alle Reisen</a>
        <span className="-mr-2 flex">
          <a href={`#/reise/${reise.id}/bearbeiten`} className="inline-flex min-h-12 items-center px-2 font-semibold text-akzent">Bearbeiten</a>
          <button type="button" className="min-h-12 px-2 font-semibold text-akzent" onClick={onMenue}>Mehr</button>
        </span>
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
        <div className="relative mt-3">
          <input
            ref={suchfeld}
            type="search"
            enterKeyHint="search"
            aria-label="Liste durchsuchen"
            placeholder="Suchen"
            autoComplete="off"
            className="eingabe pr-12! [&::-webkit-search-cancel-button]:hidden"
            value={suchtext}
            onChange={(e) => aendereSuche(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur() // schließt die Bildschirmtastatur
              if (e.key === 'Escape') setSuchtext('')
            }}
          />
          {suchtext && (
            <button
              type="button"
              aria-label="Suche leeren"
              className="absolute inset-y-0 right-0 w-12 text-xl text-leise"
              onClick={() => {
                setSuchtext('')
                suchfeld.current?.focus()
              }}
            >
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
        <p role="status" className="sr-only">{sucht && `${treffer.length} Treffer`}</p>
      </div>
      <div ref={listenanfang} className="scroll-mt-36" />

      {sucht && gruppen.length === 0 && (
        <div className="karte mt-4 p-6 text-center">
          <p className="wrap-anywhere">„{suchtext.trim()}“ steht nicht auf der Liste.</p>
          <button type="button" className="taste taste-neben mt-4 w-full" onClick={() => setNeuOffen(true)}>Jetzt ergänzen</button>
        </div>
      )}

      {!sucht && gruppen.length > 0 && (
        <button
          type="button"
          className="-ml-2 min-h-12 px-2 font-semibold text-akzent"
          onClick={() => setZu(allesZu ? new Set() : new Set(KATEGORIEN))}
        >
          {allesZu ? 'Alle ausklappen' : 'Alle einklappen'}
        </button>
      )}

      {!sucht && gruppen.length === 0 && (
        <p className="karte mt-4 p-6 text-center">
          {gesamt.gesamt > 0 ? 'Alles gepackt. Gute Reise!' : 'Die Liste ist leer. Ergänze unten einen eigenen Gegenstand.'}
        </p>
      )}

      <div className="space-y-4">
        {gruppen.map(({ kategorie, stand, sichtbar }) => {
          const offen = sucht || !zu.has(kategorie)
          return (
            <section key={kategorie} className="karte overflow-clip" aria-labelledby={`titel-${kategorie}`}>
              <h2 id={`titel-${kategorie}`}>
                <button
                  type="button"
                  aria-expanded={offen}
                  disabled={sucht}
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
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={nurOffene}
              disabled={sucht}
              className={`taste px-3! disabled:opacity-40 ${nurOffene ? 'border border-akzent bg-auswahl' : 'taste-neben'}`}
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
        <GegenstandDialog
          titel="Eigener Gegenstand"
          start={sucht ? { name: suchtext.trim() } : undefined}
          absenden="Hinzufügen"
          mitMerken
          onSchliessen={() => setNeuOffen(false)}
          onFertig={(gegenstand, merken) => {
            onAendern((r) => ergaenze(r, { ...gegenstand, abgehakt: false }))
            if (merken) onMerken(gegenstand)
            setZu((alt) => new Set([...alt].filter((k) => k !== gegenstand.kategorie)))
          }}
        />
      )}
    </main>
    </>
  )
}
