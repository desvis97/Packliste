import { Fortschrittsbalken } from '../bausteine/Fortschrittsbalken'
import { DESIGNS, type Design } from '../bausteine/design'
import { sichtbareListe, zaehle } from '../checkliste/liste'
import { formatiereDatum } from '../modell/datum'
import type { Reise } from '../modell/reise'
import { Seitentitel } from '../bausteine/Seitentitel'

const DESIGN_NAMEN: Record<Design, string> = { system: 'Wie das Gerät', hell: 'Hell', dunkel: 'Dunkel' }

interface Props {
  reisen: Reise[]
  design: Design
  onDesign: (design: Design) => void
}

export function Start({ reisen, design, onDesign }: Props) {
  return (
    <main className="mx-auto max-w-xl px-4 pt-8 pb-32">
      <Seitentitel>Meine Packlisten</Seitentitel>
      {reisen.length === 0 ? (
        <p className="mt-4 text-leise">Noch keine Reise geplant. Gib deine Reisedaten ein und du bekommst sofort eine passende Liste.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {reisen.map((reise) => {
            const stand = zaehle(sichtbareListe(reise))
            return (
              <li key={reise.id}>
                <a href={`#/reise/${reise.id}`} className="karte block p-4">
                  <span className="block text-lg font-semibold wrap-anywhere">{reise.name}</span>
                  <span className="mt-0.5 mb-3 flex flex-wrap justify-between gap-x-4 text-sm text-leise">
                    <span>{formatiereDatum(reise.daten.start)} – {formatiereDatum(reise.daten.ende)}</span>
                    <span>{stand.erledigt} von {stand.gesamt} gepackt</span>
                  </span>
                  <Fortschrittsbalken {...stand} />
                </a>
              </li>
            )
          })}
        </ul>
      )}
      <label className="mt-10 flex items-center justify-between gap-4">
        <span className="font-semibold">Design</span>
        <select className="eingabe max-w-44" value={design} onChange={(e) => onDesign(e.target.value as Design)}>
          {DESIGNS.map((d) => <option key={d} value={d}>{DESIGN_NAMEN[d]}</option>)}
        </select>
      </label>
      <div className="fixed inset-x-0 bottom-0 border-t border-rand bg-grund px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <a href="#/neu" className="taste taste-haupt mx-auto flex w-full max-w-xl">Neue Reise planen</a>
      </div>
    </main>
  )
}
