import type { Fortschritt } from '../checkliste/liste'

/** Rein optisch; die Zahlen stehen immer als Text daneben. */
export function Fortschrittsbalken({ erledigt, gesamt }: Fortschritt) {
  return (
    <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-rand">
      <span className="block h-full rounded-full bg-erledigt transition-[width]" style={{ width: `${gesamt ? (erledigt / gesamt) * 100 : 0}%` }} />
    </span>
  )
}
