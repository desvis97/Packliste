import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Checkliste } from './ansichten/Checkliste'
import { Formular } from './ansichten/Formular'
import { entwurfAus, leererEntwurf } from './ansichten/formularlogik'
import { Start } from './ansichten/Start'
import { useDesign } from './bausteine/design'
import { neueId } from './modell/id'
import { heute } from './modell/datum'
import type { Extra, Reise, Reisedaten } from './modell/reise'
import type { Wetterstatus } from './ansichten/Wetterkarte'
import { leiteMerkmaleAb } from './wetter/ableitung'
import { brauchtWetter } from './wetter/aktualitaet'
import { ermittleWetter, Wetterfehler } from './wetter/openMeteo'
import { ladeExtras, ladeReisen, speichereExtras, speichereReise } from './speicher/db'

/** Seiten liegen im URL-Fragment (#/reise/...): läuft auf GitHub Pages, und die Zurück-Taste funktioniert. */
function useFragment(): string {
  return useSyncExternalStore(
    (melde) => {
      window.addEventListener('hashchange', melde)
      return () => window.removeEventListener('hashchange', melde)
    },
    () => window.location.hash,
  )
}

/** Wovon das Wetter abhängt: Ort und Zeitraum */
const wetterschluessel = ({ ziel, start, ende }: Reisedaten) => JSON.stringify([ziel.koordinaten, start, ende])

export function App() {
  const fragment = useFragment()
  const [design, setDesign] = useDesign()
  const [reisen, setReisen] = useState<Reise[] | null>(null)
  const [extras, setExtras] = useState<Extra[]>([])
  const [stoerung, setStoerung] = useState('')
  const [wetterstatus, setWetterstatus] = useState<Record<string, Wetterstatus>>({})
  // Immer der neueste Stand, auch wenn mehrere Änderungen vor dem nächsten Zeichnen kommen
  const aktuell = useRef<Reise[]>([])

  // Merkt sich die vorige Seite, damit nach dem Bearbeiten kein doppelter Schritt im Verlauf bleibt
  const verlauf = useRef({ vorher: '', jetzt: fragment })
  if (verlauf.current.jetzt !== fragment) verlauf.current = { vorher: verlauf.current.jetzt, jetzt: fragment }
  const geheZurueck = (ziel: string) => {
    if (verlauf.current.vorher === ziel) window.history.back()
    else window.location.replace(ziel)
  }

  const uebernimm = (neu: Reise[]) => {
    // Zuletzt geänderte Reise zuerst
    aktuell.current = neu.toSorted((a, b) => b.geaendertAm.localeCompare(a.geaendertAm))
    setReisen(aktuell.current)
  }
  const meldeSpeicherfehler = () => setStoerung('Speichern nicht möglich. Deine Änderungen gehen beim Schließen verloren.')

  useEffect(() => {
    Promise.all([ladeReisen(), ladeExtras()])
      .then(([geladen, gemerkt]) => {
        uebernimm(geladen.reisen)
        setExtras(gemerkt)
        if (geladen.unlesbar > 0) setStoerung(`${geladen.unlesbar} gespeicherte Reise(n) konnten nicht gelesen werden.`)
      })
      .catch(() => {
        uebernimm([])
        setStoerung('Der lokale Speicher ist nicht verfügbar. Listen bleiben nur bis zum Schließen erhalten.')
      })
  }, [])

  const sichere = (reise: Reise) => {
    uebernimm([reise, ...aktuell.current.filter((r) => r.id !== reise.id)])
    speichereReise(reise).catch(meldeSpeicherfehler)
  }
  const aendere = (id: string, aenderung: (alt: Reise) => Reise) => {
    const alt = aktuell.current.find((r) => r.id === id)
    if (alt) sichere({ ...aenderung(alt), geaendertAm: new Date().toISOString() })
  }
  const merkeExtras = (neu: Extra[]) => {
    setExtras(neu)
    speichereExtras(neu).catch(meldeSpeicherfehler)
  }

  const ladeWetter = async ({ id, daten }: Reise) => {
    if (!daten.ziel.koordinaten) return
    setWetterstatus((alt) => ({ ...alt, [id]: { art: 'laedt' } }))
    let status: Wetterstatus
    try {
      const tage = await ermittleWetter(daten.ziel.koordinaten, daten.start, daten.ende, heute())
      const alt = aktuell.current.find((r) => r.id === id)
      // Wurden Ort oder Zeitraum inzwischen geändert, ist das Ergebnis überholt
      if (!alt || wetterschluessel(alt.daten) !== wetterschluessel(daten)) return
      sichere({ ...alt, wetter: { ...alt.wetter, tage, ermittelt: leiteMerkmaleAb(tage), geladenAm: new Date().toISOString() } })
    } catch (fehler) {
      status = { art: 'fehler', text: fehler instanceof Wetterfehler ? fehler.message : 'Das Wetter konnte nicht geladen werden.' }
    }
    setWetterstatus((alt) => ({ ...alt, [id]: status }))
  }

  const legeAn = (daten: Reisedaten) => {
    const jetzt = new Date().toISOString()
    const reise: Reise = {
      id: neueId(), name: daten.ziel.name, erstelltAm: jetzt, geaendertAm: jetzt, daten,
      wetter: { tage: [], ermittelt: [], manuell: null }, anpassungen: {}, eigene: [],
    }
    sichere(reise)
    merkeExtras(daten.extras)
    // Bittet den Browser, die Daten nicht von selbst zu löschen
    void navigator.storage?.persist?.().catch(() => {})
    window.location.replace(`#/reise/${reise.id}`)
  }

  const [, seite, id, unterseite] = fragment.split('/')
  const reise = seite === 'reise' ? reisen?.find((r) => r.id === id) : undefined

  useEffect(() => {
    document.title = reise ? `${reise.name} – Packliste` : 'Packliste'
  }, [reise])

  const wetterFuer = reise && !unterseite ? `${reise.id} ${wetterschluessel(reise.daten)}` : ''
  useEffect(() => {
    if (reise && wetterFuer && brauchtWetter(reise)) void ladeWetter(reise)
    // Bewusst nur beim Öffnen und bei neuem Ort oder Zeitraum, nicht bei jedem Häkchen
    // oder nach einem Fehler: dafür gibt es "Erneut versuchen"
  }, [wetterFuer])

  const ansicht = () => {
    if (!reisen) return <p className="p-6 text-center text-leise">Wird geladen …</p>
    if (seite === 'neu') {
      return <Formular key="neu" titel="Neue Reise" start={leererEntwurf(extras)} absenden="Packliste erstellen" zurueck="#/" onFertig={legeAn} />
    }
    if (reise && unterseite === 'bearbeiten') {
      return (
        <Formular
          key={`bearbeiten-${reise.id}`}
          titel="Reise bearbeiten"
          start={entwurfAus(reise)}
          absenden="Änderungen übernehmen"
          zurueck={`#/reise/${reise.id}`}
          onFertig={(daten) => {
            aendere(reise.id, (alt) => ({
              ...alt,
              daten,
              name: alt.name === alt.daten.ziel.name ? daten.ziel.name : alt.name,
              // Bei neuem Ort oder Zeitraum sind die alten Werte falsch; die eigene Auswahl bleibt
              wetter: wetterschluessel(alt.daten) === wetterschluessel(daten) ? alt.wetter : { tage: [], ermittelt: [], manuell: alt.wetter.manuell },
            }))
            merkeExtras(daten.extras)
            geheZurueck(`#/reise/${reise.id}`)
          }}
        />
      )
    }
    if (reise) {
      return (
        <Checkliste
          key={reise.id}
          reise={reise}
          wetterstatus={reise.daten.ziel.koordinaten && wetterstatus[reise.id]}
          onWetterLaden={() => void ladeWetter(reise)}
          onAendern={(aenderung) => aendere(reise.id, aenderung)}
        />
      )
    }
    return <Start reisen={reisen} design={design} onDesign={setDesign} />
  }

  return (
    <>
      {stoerung && <p role="alert" className="border-b border-rand bg-auswahl px-4 py-3 text-center text-sm font-semibold">{stoerung}</p>}
      {ansicht()}
    </>
  )
}
