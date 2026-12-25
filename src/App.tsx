import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Checkliste } from './ansichten/Checkliste'
import { Formular } from './ansichten/Formular'
import { entwurfAus, leererEntwurf } from './ansichten/formularlogik'
import { Start } from './ansichten/Start'
import { useDesign } from './bausteine/design'
import { neueId } from './modell/id'
import type { Extra, Reise, Reisedaten, Wetter, Wettermerkmal } from './modell/reise'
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

/** Leere Auswahl heißt "nicht festgelegt", nicht "bewusst kein Wetter" */
const mitWetter = (wetter: Wetter, auswahl: Wettermerkmal[]): Wetter => ({ ...wetter, manuell: auswahl.length > 0 ? auswahl : null })

export function App() {
  const fragment = useFragment()
  const [design, setDesign] = useDesign()
  const [reisen, setReisen] = useState<Reise[] | null>(null)
  const [extras, setExtras] = useState<Extra[]>([])
  const [stoerung, setStoerung] = useState('')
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
    aktuell.current = neu
    setReisen(neu)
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

  const legeAn = (daten: Reisedaten, wetter: Wettermerkmal[]) => {
    const jetzt = new Date().toISOString()
    const reise: Reise = {
      id: neueId(), name: daten.ziel.name, erstelltAm: jetzt, geaendertAm: jetzt, daten,
      wetter: mitWetter({ tage: [], ermittelt: [], manuell: null }, wetter), anpassungen: {}, eigene: [],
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
          onFertig={(daten, wetter) => {
            aendere(reise.id, (alt) => ({
              ...alt,
              daten,
              name: alt.name === alt.daten.ziel.name ? daten.ziel.name : alt.name,
              wetter: mitWetter(alt.wetter, wetter),
            }))
            merkeExtras(daten.extras)
            geheZurueck(`#/reise/${reise.id}`)
          }}
        />
      )
    }
    if (reise) return <Checkliste key={reise.id} reise={reise} onAendern={(aenderung) => aendere(reise.id, aenderung)} />
    return <Start reisen={reisen} design={design} onDesign={setDesign} />
  }

  return (
    <>
      {stoerung && <p role="alert" className="border-b border-rand bg-auswahl px-4 py-3 text-center text-sm font-semibold">{stoerung}</p>}
      {ansicht()}
    </>
  )
}
