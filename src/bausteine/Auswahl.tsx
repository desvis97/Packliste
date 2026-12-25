interface Props<T extends string> {
  /** "eine" = Radioknöpfe, "mehrere" = Kontrollkästchen */
  art: 'eine' | 'mehrere'
  name: string
  titel: string
  hilfe?: string
  fehler?: string | undefined
  namen: Record<T, string>
  optionen: readonly T[]
  gewaehlt: readonly T[]
  onChange: (gewaehlt: T[]) => void
}

/** Antippbare Auswahlfelder auf Basis echter Eingabefelder, damit Tastatur und Vorlesen funktionieren. */
export function Auswahl<T extends string>({ art, name, titel, hilfe, fehler, namen, optionen, gewaehlt, onChange }: Props<T>) {
  const beschreibung = [hilfe && `${name}-hilfe`, fehler && `${name}-fehler`].filter(Boolean).join(' ') || undefined
  return (
    <fieldset aria-describedby={beschreibung} className="min-w-0">
      <legend className="font-semibold">{titel}</legend>
      {hilfe && <p id={`${name}-hilfe`} className="text-sm text-leise">{hilfe}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {optionen.map((option) => {
          const aktiv = gewaehlt.includes(option)
          return (
            <label
              key={option}
              className={`flex min-h-12 items-center gap-2 rounded-xl border px-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-akzent ${
                aktiv ? 'border-akzent bg-auswahl font-semibold' : 'border-kontur bg-karte'
              }`}
            >
              <input
                type={art === 'eine' ? 'radio' : 'checkbox'}
                name={name}
                className="sr-only"
                checked={aktiv}
                onChange={() =>
                  onChange(art === 'eine' ? [option] : aktiv ? gewaehlt.filter((g) => g !== option) : [...gewaehlt, option])
                }
              />
              {aktiv && <span aria-hidden="true">✓</span>}
              {namen[option]}
            </label>
          )
        })}
      </div>
      {fehler && <Fehlertext id={`${name}-fehler`}>{fehler}</Fehlertext>}
    </fieldset>
  )
}

export function Fehlertext({ id, children }: { id: string; children: string }) {
  return <p id={id} className="mt-1 text-sm font-semibold text-warnung">{children}</p>
}
