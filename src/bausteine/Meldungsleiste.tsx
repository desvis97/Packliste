import { useEffect, useRef } from 'react'

export interface Meldung {
  text: string
  aktion?: { name: string; los: () => void }
}

const DAUER_MS = 10_000

export function Meldungsleiste({ meldung, onWeg }: { meldung: Meldung | null; onWeg: () => void }) {
  const knopf = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!meldung) return
    // Die gelöschte Zeile ist weg, also bekommt "Rückgängig" den Tastaturfokus
    knopf.current?.focus({ preventScroll: true })
    const uhr = setTimeout(onWeg, DAUER_MS)
    return () => clearTimeout(uhr)
  }, [meldung])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 px-4 print:hidden">
      {meldung && (
        <div className="pointer-events-auto mx-auto flex max-w-xl items-center justify-between gap-2 rounded-2xl bg-text pl-4 text-grund shadow-lg">
          <span className="min-w-0 py-3 pr-3 wrap-anywhere">{meldung.text}</span>
          {meldung.aktion && (
            <button
              ref={knopf}
              type="button"
              className="min-h-12 shrink-0 px-4 font-bold underline"
              onClick={() => {
                meldung.aktion?.los()
                onWeg()
              }}
            >
              {meldung.aktion.name}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
