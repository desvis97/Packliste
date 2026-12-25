import type { Eintrag } from '../checkliste/liste'
import { KATEGORIE_NAMEN, TRANSPORT_NAMEN, UNTERKUNFT_NAMEN } from '../modell/bezeichnungen'
import { formatiereDatum } from '../modell/datum'
import { KATEGORIEN, type Reise } from '../modell/reise'

/** Nur auf Papier oder im PDF sichtbar: die ganze Liste auf A4, unabhängig von Filter und eingeklappten Kategorien. */
export function Druckansicht({ reise, eintraege }: { reise: Reise; eintraege: Eintrag[] }) {
  const { daten } = reise
  return (
    <div className="hidden text-[10pt] leading-snug text-black print:block">
      <h1 className="text-[18pt] font-bold wrap-anywhere">{reise.name}</h1>
      <p className="mb-4">
        {formatiereDatum(daten.start)} – {formatiereDatum(daten.ende)} · {TRANSPORT_NAMEN[daten.transport]} · {UNTERKUNFT_NAMEN[daten.unterkunft]}
      </p>
      <div className="columns-2 gap-[10mm]">
        {KATEGORIEN.map((kategorie) => ({ kategorie, zeilen: eintraege.filter((e) => e.kategorie === kategorie) }))
          .filter(({ zeilen }) => zeilen.length > 0)
          .map(({ kategorie, zeilen }) => (
            <section key={kategorie} className="mb-4">
              <h2 className="mb-1 break-after-avoid border-b border-black text-[12pt] font-bold">{KATEGORIE_NAMEN[kategorie]}</h2>
              <ul>
                {zeilen.map((e) => (
                  <li key={e.id} className="flex break-inside-avoid gap-2 py-[0.7mm]">
                    <span className="mt-[0.4mm] flex size-[3.5mm] shrink-0 items-center justify-center border border-black text-[9pt] leading-none">{e.abgehakt && '✓'}</span>
                    <span className="min-w-0 wrap-anywhere">{e.menge > 1 && `${e.menge}× `}{e.name}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  )
}
