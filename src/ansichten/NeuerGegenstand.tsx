import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Fehlertext } from '../bausteine/Auswahl'
import { KATEGORIE_NAMEN } from '../modell/bezeichnungen'
import { neueId } from '../modell/id'
import { eigenerGegenstandSchema, KATEGORIEN, type EigenerGegenstand } from '../modell/reise'

interface Props {
  onErgaenzen: (gegenstand: EigenerGegenstand) => void
  onSchliessen: () => void
}

export function NeuerGegenstand({ onErgaenzen, onSchliessen }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [fehler, setFehler] = useState('')

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  const sende = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const ergebnis = eigenerGegenstandSchema.safeParse({
      id: neueId(),
      name: form.get('name'),
      kategorie: form.get('kategorie'),
      menge: Number(form.get('menge')),
      abgehakt: false,
    })
    if (ergebnis.success) {
      onErgaenzen(ergebnis.data)
      return onSchliessen()
    }
    const beimNamen = ergebnis.error.issues[0]?.path[0] === 'name'
    setFehler(beimNamen ? 'Bitte gib einen Namen ein.' : 'Die Menge muss zwischen 1 und 999 liegen.')
    e.currentTarget.querySelector<HTMLInputElement>(beimNamen ? '#neu-name' : '#neu-menge')?.focus()
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="neu-titel"
      className="mx-auto mt-auto mb-0 w-full max-w-xl rounded-t-3xl bg-karte p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-text backdrop:bg-black/50 sm:mb-auto sm:rounded-3xl"
      onCancel={(e) => {
        e.preventDefault()
        onSchliessen()
      }}
      onClick={(e) => e.target === e.currentTarget && onSchliessen()}
    >
      <h2 id="neu-titel" className="text-xl font-bold">Eigener Gegenstand</h2>
      <form noValidate onSubmit={sende} onChange={() => setFehler('')} className="mt-4 space-y-4">
        <div>
          <label htmlFor="neu-name" className="mb-2 block font-semibold">Name</label>
          <input id="neu-name" name="name" className="eingabe" maxLength={120} autoComplete="off" autoFocus aria-describedby={fehler ? 'neu-fehler' : undefined} />
        </div>
        <div className="grid grid-cols-[1fr_5.5rem] gap-3">
          <div className="min-w-0">
            <label htmlFor="neu-kategorie" className="mb-2 block font-semibold">Kategorie</label>
            <select id="neu-kategorie" name="kategorie" className="eingabe" defaultValue="kleidung">
              {KATEGORIEN.map((k) => <option key={k} value={k}>{KATEGORIE_NAMEN[k]}</option>)}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="neu-menge" className="mb-2 block font-semibold">Menge</label>
            <input id="neu-menge" name="menge" type="number" inputMode="numeric" min={1} max={999} defaultValue={1} className="eingabe" />
          </div>
        </div>
        <div aria-live="polite">{fehler && <Fehlertext id="neu-fehler">{fehler}</Fehlertext>}</div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="taste taste-neben" onClick={onSchliessen}>Abbrechen</button>
          <button type="submit" className="taste taste-haupt">Hinzufügen</button>
        </div>
      </form>
    </dialog>
  )
}
