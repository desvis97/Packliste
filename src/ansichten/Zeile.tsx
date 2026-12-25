import { useId, useState } from 'react'
import type { Eintrag } from '../checkliste/liste'

interface Props {
  eintrag: Eintrag
  onHaken: (abgehakt: boolean) => void
  onMenge: (menge: number) => void
  onLoeschen: () => void
}

export function Zeile({ eintrag, onHaken, onMenge, onLoeschen }: Props) {
  const [offen, setOffen] = useState(false)
  const detailId = useId()
  const { name, menge, abgehakt } = eintrag

  return (
    <li className="border-t border-rand">
      <div className="flex items-stretch">
        <label className="flex min-h-13 min-w-0 grow items-center gap-3 py-2 pl-4">
          <input
            type="checkbox"
            data-haken={eintrag.id}
            className="size-6 shrink-0 accent-erledigt"
            checked={abgehakt}
            onChange={(e) => onHaken(e.target.checked)}
          />
          <span className={`min-w-0 wrap-anywhere ${abgehakt ? 'text-leise line-through' : ''}`}>
            {menge > 1 && <strong>{menge}× </strong>}
            {name}
            {eintrag.passtNicht && <span className="block text-sm text-leise">Passt nicht mehr zu deinen Reisedaten</span>}
          </span>
        </label>
        <button
          type="button"
          aria-expanded={offen}
          aria-controls={detailId}
          aria-label={`Details zu ${name}`}
          className="flex w-13 shrink-0 items-center justify-center text-xl text-leise -outline-offset-3!"
          onClick={() => setOffen(!offen)}
        >
          <span aria-hidden="true">{offen ? '×' : '⋯'}</span>
        </button>
      </div>
      <div id={detailId} hidden={!offen} className="space-y-3 px-4 pb-4">
        <div>
          <p className="text-sm font-semibold">Warum auf der Liste?</p>
          <ul className="text-sm text-leise">
            {eintrag.gruende.map((grund) => <li key={grund}>{grund}</li>)}
          </ul>
        </div>
        {eintrag.hinweis && <p className="rounded-xl bg-auswahl px-3 py-2 text-sm">{eintrag.hinweis}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label={`Menge ${name}`} className="flex items-center gap-1">
            <button type="button" aria-label="Weniger" disabled={menge <= 1} className="taste taste-neben w-12 px-0! text-xl disabled:opacity-40" onClick={() => onMenge(menge - 1)}>−</button>
            <span aria-live="polite" className="min-w-10 text-center font-semibold">{menge}</span>
            <button type="button" aria-label="Mehr" disabled={menge >= 999} className="taste taste-neben w-12 px-0! text-xl disabled:opacity-40" onClick={() => onMenge(menge + 1)}>+</button>
          </div>
          <button type="button" aria-label={`${name} löschen`} className="min-h-12 px-3 font-semibold text-warnung" onClick={onLoeschen}>Löschen</button>
        </div>
      </div>
    </li>
  )
}
