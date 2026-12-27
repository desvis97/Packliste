import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Fehlertext } from '../bausteine/Auswahl'
import type { Reiseziel } from '../modell/reise'
import { sucheOrte, type Ortsvorschlag } from '../wetter/openMeteo'

const WARTEZEIT_MS = 300

interface Props {
  ziel: Reiseziel
  fehler?: string | undefined
  onChange: (ziel: Reiseziel) => void
}

/** Textfeld mit Ortsvorschlägen. Ohne Internet bleibt es ein normales Textfeld. */
export function Ortssuche({ ziel, fehler, onChange }: Props) {
  const [suchtext, setSuchtext] = useState('')
  const [vorschlaege, setVorschlaege] = useState<Ortsvorschlag[]>([])
  const [offen, setOffen] = useState(false)
  const [markiert, setMarkiert] = useState(-1)
  const [status, setStatus] = useState('')
  const rahmen = useRef<HTMLDivElement>(null)
  const feld = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (suchtext.trim().length < 2) return
    const abbruch = new AbortController()
    const uhr = setTimeout(() => {
      sucheOrte(suchtext.trim(), abbruch.signal)
        .then((orte) => {
          setVorschlaege(orte)
          setMarkiert(-1)
          setOffen(orte.length > 0)
          setStatus(orte.length > 0 ? `${orte.length} Vorschläge` : 'Kein Ort gefunden. Du kannst den Namen trotzdem verwenden.')
        })
        .catch(() => {
          if (abbruch.signal.aborted) return
          setOffen(false)
          setStatus('Ortssuche nicht erreichbar. Tippe den Ort einfach ein und wähle das Wetter später selbst.')
        })
    }, WARTEZEIT_MS)
    return () => {
      clearTimeout(uhr)
      abbruch.abort()
    }
  }, [suchtext])

  useEffect(() => {
    if (!offen) return
    // "pointerup" statt "pointerdown": Beim Scrollen kommt es nicht, die Liste bleibt dann offen
    const tippDaneben = (e: PointerEvent) => {
      if (e.target instanceof Node && !rahmen.current?.contains(e.target)) setOffen(false)
    }
    document.addEventListener('pointerup', tippDaneben)
    return () => document.removeEventListener('pointerup', tippDaneben)
  }, [offen])

  const waehle = ({ id: _, ...ort }: Ortsvorschlag) => {
    onChange(ort)
    setSuchtext('')
    setOffen(false)
    setStatus('')
  }

  const taste = (e: KeyboardEvent) => {
    if (!offen) return
    const gewaehlt = vorschlaege[markiert]
    if (e.key === 'ArrowDown') setMarkiert((markiert + 1) % vorschlaege.length)
    else if (e.key === 'ArrowUp') setMarkiert(markiert <= 0 ? vorschlaege.length - 1 : markiert - 1)
    else if (e.key === 'Enter' && gewaehlt) waehle(gewaehlt)
    else if (e.key === 'Escape') setOffen(false)
    else return
    e.preventDefault()
  }

  return (
    <div
      ref={rahmen}
      className="relative"
      // Nur schließen, wenn ein anderes Feld den Fokus bekommt. Auf dem iPhone verliert das Textfeld ihn schon
      // beim Antippen eines Vorschlags; die Liste darf dann nicht vor dem Klick verschwinden.
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOffen(false)}
    >
      <label htmlFor="ziel" className="mb-2 block font-semibold">Reiseziel</label>
      <input
        ref={feld}
        id="ziel"
        name="ziel"
        className="eingabe"
        role="combobox"
        aria-expanded={offen}
        aria-controls="ziel-liste"
        aria-autocomplete="list"
        aria-activedescendant={offen && markiert >= 0 ? `ziel-${markiert}` : undefined}
        aria-invalid={!!fehler}
        aria-describedby={fehler ? 'ziel-status ziel-fehler' : 'ziel-status'}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        placeholder="Ort oder Region suchen"
        maxLength={120}
        value={ziel.name}
        onChange={(e) => {
          const text = e.target.value
          onChange({ name: text })
          setSuchtext(text)
          if (text.trim().length < 2) {
            setOffen(false)
            setStatus('')
          }
        }}
        onKeyDown={taste}
      />
      <ul id="ziel-liste" role="listbox" aria-label="Ortsvorschläge" hidden={!offen} className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-kontur bg-karte shadow-lg">
        {vorschlaege.map((ort, i) => (
          <li
            key={ort.id}
            id={`ziel-${i}`}
            role="option"
            aria-selected={i === markiert}
            className={`flex min-h-13 cursor-pointer flex-col justify-center border-rand px-4 py-1.5 not-first:border-t ${i === markiert ? 'bg-auswahl' : ''}`}
            onMouseDown={(e) => e.preventDefault()} // Fokus im Textfeld halten
            onClick={() => {
              // Erst die Tastatur schließen: Eine Autokorrektur schreibt dabei noch ins Feld und würde die Wahl sonst überschreiben
              feld.current?.blur()
              waehle(ort)
            }}
          >
            <span className="font-semibold wrap-anywhere">{ort.name}</span>
            <span className="text-sm text-leise wrap-anywhere">{ort.zusatz}</span>
          </li>
        ))}
      </ul>
      <p id="ziel-status" aria-live="polite" className={offen ? 'sr-only' : 'mt-1 text-sm text-leise'}>
        {ziel.koordinaten ? `✓ ${ziel.zusatz || 'Ort gefunden'}` : status}
      </p>
      {fehler && <Fehlertext id="ziel-fehler">{fehler}</Fehlertext>}
    </div>
  )
}
