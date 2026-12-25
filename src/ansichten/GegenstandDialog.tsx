import { useState, type FormEvent } from 'react'
import { Fehlertext } from '../bausteine/Auswahl'
import { Dialog } from '../bausteine/Dialog'
import { KATEGORIE_NAMEN } from '../modell/bezeichnungen'
import { neueId } from '../modell/id'
import { KATEGORIEN, standardsacheSchema, type Standardsache } from '../modell/reise'

interface Props {
  titel: string
  start?: Partial<Standardsache> | undefined
  absenden: string
  /** Zeigt zusätzlich "Auch für künftige Reisen" */
  mitMerken?: boolean
  onFertig: (gegenstand: Standardsache, merken: boolean) => void
  onLoeschen?: (() => void) | undefined
  onSchliessen: () => void
}

export function GegenstandDialog({ titel, start, absenden, mitMerken, onFertig, onLoeschen, onSchliessen }: Props) {
  const [fehler, setFehler] = useState('')

  const sende = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const ergebnis = standardsacheSchema.safeParse({
      id: start?.id ?? neueId(),
      name: form.get('name'),
      kategorie: form.get('kategorie'),
      menge: Number(form.get('menge')),
    })
    if (ergebnis.success) {
      onFertig(ergebnis.data, form.has('merken'))
      return onSchliessen()
    }
    const beimNamen = ergebnis.error.issues[0]?.path[0] === 'name'
    setFehler(beimNamen ? 'Bitte gib einen Namen ein.' : 'Die Menge muss zwischen 1 und 999 liegen.')
    e.currentTarget.querySelector<HTMLInputElement>(beimNamen ? '#neu-name' : '#neu-menge')?.focus()
  }

  return (
    <Dialog titel={titel} onSchliessen={onSchliessen}>
      <form noValidate onSubmit={sende} onChange={() => setFehler('')} className="space-y-4">
        <div>
          <label htmlFor="neu-name" className="mb-2 block font-semibold">Name</label>
          <input
            id="neu-name" name="name" className="eingabe" maxLength={120} autoComplete="off" autoFocus defaultValue={start?.name}
            aria-describedby={fehler ? 'neu-fehler' : undefined}
          />
        </div>
        <div className="grid grid-cols-[1fr_5.5rem] gap-3">
          <div className="min-w-0">
            <label htmlFor="neu-kategorie" className="mb-2 block font-semibold">Kategorie</label>
            <select id="neu-kategorie" name="kategorie" className="eingabe" defaultValue={start?.kategorie ?? 'kleidung'}>
              {KATEGORIEN.map((k) => <option key={k} value={k}>{KATEGORIE_NAMEN[k]}</option>)}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="neu-menge" className="mb-2 block font-semibold">Menge</label>
            <input id="neu-menge" name="menge" type="number" inputMode="numeric" min={1} max={999} defaultValue={start?.menge ?? 1} className="eingabe" />
          </div>
        </div>
        {mitMerken && (
          <label className="flex min-h-12 items-center gap-3">
            <input type="checkbox" name="merken" className="size-6 shrink-0 accent-erledigt" />
            <span>
              Auch für künftige Reisen
              <span className="block text-sm text-leise">Kommt zu deinen Standardsachen</span>
            </span>
          </label>
        )}
        <div aria-live="polite">{fehler && <Fehlertext id="neu-fehler">{fehler}</Fehlertext>}</div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="taste taste-neben" onClick={onSchliessen}>Abbrechen</button>
          <button type="submit" className="taste taste-haupt">{absenden}</button>
        </div>
        {onLoeschen && (
          <button
            type="button"
            className="min-h-12 w-full font-semibold text-warnung"
            onClick={() => {
              onSchliessen()
              onLoeschen()
            }}
          >
            Löschen
          </button>
        )}
      </form>
    </Dialog>
  )
}
