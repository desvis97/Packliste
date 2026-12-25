import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Checkliste } from './ansichten/Checkliste'
import { Formular } from './ansichten/Formular'
import { entwurfAus, entwurfAusVorlage, leererEntwurf } from './ansichten/formularlogik'
import { Import } from './ansichten/Import'
import { Reisemenue, type Reiseaktionen } from './ansichten/Reisemenue'
import { Standardsachen } from './ansichten/Standardsachen'
import { Start } from './ansichten/Start'
import { mitStandardsachen } from './checkliste/liste'
import { Meldungsleiste, type Meldung } from './bausteine/Meldungsleiste'
import { useDesign } from './bausteine/design'
import { neueId } from './modell/id'
import { heute } from './modell/datum'
import { dupliziere, vorlageAus } from './modell/kopie'
import type { Extra, Reise, Reisedaten, Standardsache, Vorlage } from './modell/reise'
import { merke, nochNichtDabei } from './modell/standardsachen'
import type { Wetterstatus } from './ansichten/Wetterkarte'
import { leiteMerkmaleAb } from './wetter/ableitung'
import { brauchtWetter } from './wetter/aktualitaet'
import { ermittleWetter, Wetterfehler } from './wetter/openMeteo'
import { erstelleBackup, fuehreZusammen, liesBackup } from './speicher/backup'
import {
  entferneReise, entferneVorlage, ladeExtras, ladeReisen, ladeStandardsachen, ladeVorlagen, speichereAlles, speichereExtras, speichereReise,
  speichereStandardsachen, speichereVorlage,
} from './speicher/db'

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
  const {
    needRefresh: [neueVersion],
    updateServiceWorker,
  } = useRegisterSW()
  const [reisen, setReisen] = useState<Reise[] | null>(null)
  const [extras, setExtras] = useState<Extra[]>([])
  const [vorlagen, setVorlagen] = useState<Vorlage[]>([])
  const [standardsachen, setStandardsachen] = useState<Standardsache[]>([])
  const [meldung, setMeldung] = useState<Meldung | null>(null)
  const [menueFuer, setMenueFuer] = useState<string | null>(null)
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
    Promise.all([ladeReisen(), ladeExtras(), ladeVorlagen(), ladeStandardsachen()])
      .then(([geladen, gemerkt, gespeicherteVorlagen, sachen]) => {
        setStandardsachen(sachen)
        setVorlagen(gespeicherteVorlagen)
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
    if (alt) sichere({ ...aenderung(alt), geaendertAm: jetzt() })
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
      sichere({ ...alt, wetter: { ...alt.wetter, tage, ermittelt: leiteMerkmaleAb(tage), geladenAm: jetzt() } })
    } catch (fehler) {
      status = { art: 'fehler', text: fehler instanceof Wetterfehler ? fehler.message : 'Das Wetter konnte nicht geladen werden.' }
    }
    setWetterstatus((alt) => ({ ...alt, [id]: status }))
  }

  const jetzt = () => new Date().toISOString()
  const melde = (text: string, rueckgaengig?: () => void) =>
    setMeldung({ text, ...(rueckgaengig && { aktion: { name: 'Rückgängig', los: rueckgaengig } }) })

  const sichereVorlage = (vorlage: Vorlage) => {
    setVorlagen((alt) => (alt.some((v) => v.id === vorlage.id) ? alt.map((v) => (v.id === vorlage.id ? vorlage : v)) : [...alt, vorlage]))
    speichereVorlage(vorlage).catch(meldeSpeicherfehler)
  }
  const loescheVorlage = (vorlage: Vorlage) => {
    setVorlagen((alt) => alt.filter((v) => v.id !== vorlage.id))
    entferneVorlage(vorlage.id).catch(meldeSpeicherfehler)
    melde(`Vorlage „${vorlage.name}“ gelöscht`, () => sichereVorlage(vorlage))
  }

  const sichereStandardsachen = (neu: Standardsache[]) => {
    setStandardsachen(neu)
    speichereStandardsachen(neu).catch(meldeSpeicherfehler)
  }
  const loescheStandardsache = (sache: Standardsache) => {
    const rest = standardsachen.filter((s) => s.id !== sache.id)
    sichereStandardsachen(rest)
    melde(`„${sache.name}“ gelöscht`, () => sichereStandardsachen(merke(rest, sache)))
  }

  const aktionen: Reiseaktionen = {
    umbenennen: (r, name) => aendere(r.id, (alt) => ({ ...alt, name })),
    dupliziere: (r) => {
      const kopie = dupliziere(r)
      sichere(kopie)
      melde(`„${kopie.name}“ angelegt`)
      if (reise) window.location.hash = `#/reise/${kopie.id}`
    },
    loesche: (r) => {
      uebernimm(aktuell.current.filter((andere) => andere.id !== r.id))
      entferneReise(r.id).catch(meldeSpeicherfehler)
      melde(`„${r.name}“ gelöscht`, () => sichere(r))
      if (reise) window.location.replace('#/')
    },
    alsVorlage: (r, name) => {
      sichereVorlage(vorlageAus(r, name))
      melde(`Vorlage „${name}“ gespeichert. Du findest sie in der Übersicht.`)
    },
  }

  const speichereBackup = () => {
    const adresse = URL.createObjectURL(new Blob([erstelleBackup({ reisen: aktuell.current, vorlagen, extras, standardsachen })], { type: 'application/json' }))
    const verweis = document.createElement('a')
    verweis.href = adresse
    verweis.download = `packliste-backup-${heute()}.json`
    verweis.click()
    setTimeout(() => URL.revokeObjectURL(adresse), 60_000)
  }
  const spieleBackupEin = async (datei: File) => {
    try {
      const backup = liesBackup(await datei.text())
      const neueReisen = fuehreZusammen(aktuell.current, backup.reisen)
      const neueVorlagen = fuehreZusammen(vorlagen, backup.vorlagen)
      const neueSachen = nochNichtDabei(backup.standardsachen, standardsachen).map((s) => ({ ...s, id: neueId() }))
      const alleSachen = [...standardsachen, ...neueSachen]
      await speichereAlles(neueReisen.uebernommen, neueVorlagen.uebernommen, alleSachen)
      setStandardsachen(alleSachen)
      uebernimm(neueReisen.alle)
      setVorlagen(neueVorlagen.alle)
      if (extras.length === 0) merkeExtras(backup.extras)
      melde(`Übernommen: ${neueReisen.uebernommen.length} von ${backup.reisen.length} Reisen, ${neueVorlagen.uebernommen.length} von ${backup.vorlagen.length} Vorlagen, ${neueSachen.length} von ${backup.standardsachen.length} Standardsachen. Der Rest war schon aktuell.`)
    } catch (fehler) {
      melde(fehler instanceof Error ? fehler.message : 'Das Backup konnte nicht eingespielt werden.')
    }
  }

  const oeffneNeue = (neu: Reise) => {
    sichere(neu)
    // Bittet den Browser, die Daten nicht von selbst zu löschen
    void navigator.storage?.persist?.().catch(() => {})
    window.location.replace(`#/reise/${neu.id}`)
  }

  const legeAn = (daten: Reisedaten, vorlage?: Vorlage) => {
    merkeExtras(daten.extras)
    const neu: Reise = {
      id: neueId(), name: daten.ziel.name, erstelltAm: jetzt(), geaendertAm: jetzt(), daten,
      wetter: { tage: [], ermittelt: [], manuell: null },
      anpassungen: vorlage?.anpassungen ?? {},
      eigene: vorlage?.eigene.map((g) => ({ ...g, id: neueId() })) ?? [],
    }
    oeffneNeue(mitStandardsachen(neu, standardsachen))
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
    if (fragment.startsWith('#teilen=')) return <Import key={fragment} link={fragment} onSpeichern={oeffneNeue} />
    if (seite === 'neu') {
      const vorlage = vorlagen.find((v) => v.id === id)
      return (
        <Formular
          key={`neu-${id}`}
          titel={vorlage ? `Neue Reise aus „${vorlage.name}“` : 'Neue Reise'}
          start={vorlage ? entwurfAusVorlage(vorlage) : leererEntwurf(extras)}
          absenden="Packliste erstellen"
          zurueck="#/"
          onFertig={(daten) => legeAn(daten, vorlage)}
        />
      )
    }
    if (seite === 'standardsachen') {
      return <Standardsachen sachen={standardsachen} onSpeichern={(sache) => sichereStandardsachen(merke(standardsachen, sache))} onLoeschen={loescheStandardsache} />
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
          onMelden={melde}
          onMerken={(sache) => {
            sichereStandardsachen(merke(standardsachen, { ...sache, id: neueId() }))
            melde(`„${sache.name}“ steht ab jetzt auf jeder neuen Liste.`)
          }}
          onMenue={() => setMenueFuer(reise.id)}
        />
      )
    }
    return (
      <Start
        reisen={reisen}
        vorlagen={vorlagen}
        anzahlStandardsachen={standardsachen.length}
        design={design}
        onDesign={setDesign}
        onMenue={(r) => setMenueFuer(r.id)}
        onVorlageUmbenennen={(vorlage, name) => sichereVorlage({ ...vorlage, name, geaendertAm: jetzt() })}
        onVorlageLoeschen={loescheVorlage}
        onBackupSpeichern={speichereBackup}
        onBackupEinspielen={(datei) => void spieleBackupEin(datei)}
      />
    )
  }

  const menueReise = reisen?.find((r) => r.id === menueFuer)

  return (
    <>
      {stoerung && <p role="alert" className="border-b border-rand bg-auswahl px-4 py-3 print:hidden text-center text-sm font-semibold">{stoerung}</p>}
      {neueVersion && (
        <div role="status" className="flex flex-wrap items-center justify-center gap-x-4 border-b border-rand bg-auswahl px-4 py-2 print:hidden">
          Eine neue Version ist da.
          <button type="button" className="min-h-12 px-2 font-semibold text-akzent" onClick={() => void updateServiceWorker()}>Jetzt aktualisieren</button>
        </div>
      )}
      {ansicht()}
      {menueReise && (
        <Reisemenue
          reise={menueReise}
          aktionen={aktionen}
          onDrucken={reise && (() => setTimeout(() => window.print(), 100))} // erst den Dialog schließen lassen
          onSchliessen={() => setMenueFuer(null)}
        />
      )}
      <Meldungsleiste meldung={meldung} onWeg={() => setMeldung(null)} />
    </>
  )
}
