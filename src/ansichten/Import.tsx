import { useEffect, useState } from 'react'
import { Seitentitel } from '../bausteine/Seitentitel'
import { sichtbareListe } from '../checkliste/liste'
import { TRANSPORT_NAMEN, UNTERKUNFT_NAMEN } from '../modell/bezeichnungen'
import { formatiereDatum } from '../modell/datum'
import type { Reise } from '../modell/reise'
import { liesLink, Linkfehler } from '../teilen/link'

/** Zeigt eine geteilte Liste, bevor sie gespeichert wird. */
export function Import({ link, onSpeichern }: { link: string; onSpeichern: (reise: Reise) => void }) {
  const [reise, setReise] = useState<Reise | null>(null)
  const [fehler, setFehler] = useState('')

  useEffect(() => {
    liesLink(link).then(setReise, (grund: unknown) => setFehler(grund instanceof Linkfehler ? grund.message : 'Der Link konnte nicht gelesen werden.'))
  }, [link])

  return (
    <main className="mx-auto max-w-xl px-4 pt-8 pb-32">
      <Seitentitel>Geteilte Packliste</Seitentitel>
      <div aria-live="polite" className="mt-6">
        {fehler && <p className="font-semibold text-warnung">{fehler}</p>}
        {reise && (
          <div className="karte p-4">
            <p className="text-lg font-semibold wrap-anywhere">{reise.name}</p>
            <p className="mt-1 text-sm text-leise">
              {formatiereDatum(reise.daten.start)} – {formatiereDatum(reise.daten.ende)} · {TRANSPORT_NAMEN[reise.daten.transport]} · {UNTERKUNFT_NAMEN[reise.daten.unterkunft]}
            </p>
            <p className="mt-3">{sichtbareListe(reise).length} Gegenstände, davon {reise.eigene.length} selbst ergänzt</p>
          </div>
        )}
      </div>
      <p className="mt-4 text-sm text-leise">Du speicherst eine eigene Kopie auf diesem Gerät. Deine anderen Reisen bleiben unverändert.</p>
      <div className="fixed inset-x-0 bottom-0 border-t border-rand bg-grund px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-3">
          <a href="#/" className="taste taste-neben px-3!">{fehler ? 'Zur Übersicht' : 'Abbrechen'}</a>
          <button type="button" disabled={!reise} className="taste taste-haupt px-3! disabled:opacity-40" onClick={() => reise && onSpeichern(reise)}>Speichern</button>
        </div>
      </div>
    </main>
  )
}
