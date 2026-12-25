import { useState } from 'react'
import { Seitentitel } from '../bausteine/Seitentitel'
import { KATEGORIE_NAMEN } from '../modell/bezeichnungen'
import { KATEGORIEN, type Standardsache } from '../modell/reise'
import { GegenstandDialog } from './GegenstandDialog'

interface Props {
  sachen: Standardsache[]
  onSpeichern: (sache: Standardsache) => void
  onLoeschen: (sache: Standardsache) => void
}

/** Eigene Gegenstände, die auf jeder neuen Liste stehen sollen */
export function Standardsachen({ sachen, onSpeichern, onLoeschen }: Props) {
  const [offen, setOffen] = useState<Standardsache | 'neu' | null>(null)
  const gruppen = KATEGORIEN.map((kategorie) => ({ kategorie, zeilen: sachen.filter((s) => s.kategorie === kategorie) })).filter((g) => g.zeilen.length > 0)

  return (
    <main className="mx-auto max-w-xl px-4 pt-4 pb-32">
      <a href="#/" className="-ml-2 inline-flex min-h-12 items-center px-2 font-semibold text-akzent">‹ Alle Reisen</a>
      <Seitentitel>Meine Standardsachen</Seitentitel>
      <p className="mt-2 text-leise">Diese Gegenstände stehen auf jeder neuen Liste. Bestehende Reisen ändern sich nicht.</p>
      {sachen.length === 0 && (
        <p className="karte mt-6 p-6 text-center">Noch nichts angelegt. Ergänze unten, was bei dir nie fehlen darf.</p>
      )}
      {gruppen.map(({ kategorie, zeilen }) => (
        <section key={kategorie} aria-labelledby={`standard-${kategorie}`} className="mt-6">
          <h2 id={`standard-${kategorie}`} className="text-lg font-semibold">{KATEGORIE_NAMEN[kategorie]}</h2>
          <ul className="karte mt-2 divide-y divide-rand">
            {zeilen.map((sache) => (
              <li key={sache.id}>
                <button
                  type="button"
                  aria-label={`${sache.name} bearbeiten`}
                  className="flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left -outline-offset-3!"
                  onClick={() => setOffen(sache)}
                >
                  <span className="min-w-0 grow wrap-anywhere">
                    {sache.menge > 1 && <strong>{sache.menge}× </strong>}
                    {sache.name}
                  </span>
                  <span aria-hidden="true" className="text-leise">›</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="fixed inset-x-0 bottom-0 border-t border-rand bg-grund px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button type="button" className="taste taste-haupt mx-auto flex w-full max-w-xl" onClick={() => setOffen('neu')}>
          <span aria-hidden="true">+</span> Ergänzen
        </button>
      </div>

      {offen && (
        <GegenstandDialog
          titel={offen === 'neu' ? 'Neue Standardsache' : 'Standardsache bearbeiten'}
          start={offen === 'neu' ? undefined : offen}
          absenden="Speichern"
          onFertig={onSpeichern}
          onLoeschen={offen === 'neu' ? undefined : () => onLoeschen(offen)}
          onSchliessen={() => setOffen(null)}
        />
      )}
    </main>
  )
}
