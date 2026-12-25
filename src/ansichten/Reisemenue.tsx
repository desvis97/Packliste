import { useEffect, useState, type FormEvent } from 'react'
import { Dialog } from '../bausteine/Dialog'
import type { Reise } from '../modell/reise'
import { erstelleLink } from '../teilen/link'

export interface Reiseaktionen {
  umbenennen: (reise: Reise, name: string) => void
  dupliziere: (reise: Reise) => void
  loesche: (reise: Reise) => void
  alsVorlage: (reise: Reise, name: string) => void
}

interface Props {
  reise: Reise
  aktionen: Reiseaktionen
  /** Fehlt in der Übersicht, weil dort keine einzelne Liste zu sehen ist */
  onDrucken?: (() => void) | undefined
  onSchliessen: () => void
}

type Seite = 'menue' | 'umbenennen' | 'vorlage' | 'teilen'

export function Reisemenue({ reise, aktionen, onDrucken, onSchliessen }: Props) {
  const [seite, setSeite] = useState<Seite>('menue')
  const dann = (aktion: () => void) => () => {
    onSchliessen()
    aktion()
  }

  if (seite === 'teilen') return <Teilen reise={reise} onSchliessen={onSchliessen} />
  if (seite === 'umbenennen') {
    return <NameEingeben titel="Reise umbenennen" name={reise.name} onSchliessen={onSchliessen} onFertig={(name) => aktionen.umbenennen(reise, name)} />
  }
  if (seite === 'vorlage') {
    return (
      <NameEingeben
        titel="Als Vorlage speichern" name={reise.name} onSchliessen={onSchliessen} onFertig={(name) => aktionen.alsVorlage(reise, name)}
        hilfe="Die Vorlage merkt sich Reiseart, geänderte Mengen, Löschungen und eigene Gegenstände, aber nicht Ziel, Datum und Häkchen."
      />
    )
  }
  const eintrag = (text: string, los: () => void, warnung = false) => (
    <li><button type="button" className={`min-h-13 w-full text-left font-semibold ${warnung ? 'text-warnung' : ''}`} onClick={los}>{text}</button></li>
  )
  return (
    <Dialog titel={reise.name} onSchliessen={onSchliessen}>
      <ul className="divide-y divide-rand">
        {eintrag('Teilen per Link', () => setSeite('teilen'))}
        {onDrucken && eintrag('Drucken oder als PDF speichern', dann(onDrucken))}
        {eintrag('Als Vorlage speichern', () => setSeite('vorlage'))}
        {eintrag('Umbenennen', () => setSeite('umbenennen'))}
        {eintrag('Duplizieren', dann(() => aktionen.dupliziere(reise)))}
        {eintrag('Löschen', dann(() => aktionen.loesche(reise)), true)}
      </ul>
      <button type="button" className="taste taste-neben mt-4 w-full" onClick={onSchliessen}>Schließen</button>
    </Dialog>
  )
}

interface NameProps {
  titel: string
  name: string
  hilfe?: string
  onFertig: (name: string) => void
  onSchliessen: () => void
}

export function NameEingeben({ titel, name, hilfe, onFertig, onSchliessen }: NameProps) {
  const [text, setText] = useState(name)
  const sende = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    onSchliessen()
    onFertig(text.trim())
  }
  return (
    <Dialog titel={titel} onSchliessen={onSchliessen}>
      <form onSubmit={sende} className="space-y-4">
        {hilfe && <p className="text-sm text-leise">{hilfe}</p>}
        <div>
          <label htmlFor="name-eingabe" className="mb-2 block font-semibold">Name</label>
          <input id="name-eingabe" className="eingabe" required maxLength={120} autoComplete="off" autoFocus value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="taste taste-neben" onClick={onSchliessen}>Abbrechen</button>
          <button type="submit" className="taste taste-haupt">Speichern</button>
        </div>
      </form>
    </Dialog>
  )
}

function Teilen({ reise, onSchliessen }: { reise: Reise; onSchliessen: () => void }) {
  const [link, setLink] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    erstelleLink(reise, window.location.href).then(setLink, () => setStatus('Dieser Browser kann keine Links erstellen. Bitte aktualisiere ihn.'))
  }, [reise])

  const kopiere = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('Link kopiert.')
    } catch {
      setStatus('Kopieren nicht möglich. Markiere den Link und kopiere ihn von Hand.')
    }
  }
  const teile = () => {
    // Abbrechen im Teilen-Menü ist kein Fehler
    navigator.share({ title: `Packliste ${reise.name}`, url: link }).catch(() => {})
  }

  return (
    <Dialog titel="Teilen per Link" onSchliessen={onSchliessen}>
      <div className="space-y-4">
        <p>Wer den Link öffnet, bekommt eine eigene Kopie. Spätere Änderungen werden nicht abgeglichen.</p>
        <p className="rounded-xl bg-auswahl px-3 py-2 text-sm">
          Im Link stehen Reiseziel, Reisedaten, persönliche Extras und alle Gegenstände. Jeder mit dem Link kann das lesen. Häkchen sind nicht enthalten.
        </p>
        <div>
          <label htmlFor="teilen-link" className="mb-2 block font-semibold">Link</label>
          <input id="teilen-link" className="eingabe" readOnly value={link} onFocus={(e) => e.target.select()} />
        </div>
        <p role="status" className="text-sm font-semibold">{status}</p>
        <div className="grid grid-cols-2 gap-3">
          {'share' in navigator && <button type="button" disabled={!link} className="taste taste-haupt" onClick={teile}>Teilen</button>}
          <button type="button" disabled={!link} className="taste taste-neben" onClick={() => void kopiere()}>Kopieren</button>
          <button type="button" className="taste taste-neben last:odd:col-span-2" onClick={onSchliessen}>Schließen</button>
        </div>
      </div>
    </Dialog>
  )
}
