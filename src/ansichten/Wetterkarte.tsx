import { useState } from 'react'
import { Auswahl } from '../bausteine/Auswahl'
import { WETTER_NAMEN } from '../modell/bezeichnungen'
import { formatiereDatum } from '../modell/datum'
import { geltendesWetter, WETTERMERKMALE, type Reise, type Wettermerkmal } from '../modell/reise'
import { KLIMAJAHRE } from '../wetter/openMeteo'

export type Wetterstatus = { art: 'laedt' } | { art: 'fehler'; text: string } | undefined

interface Props {
  reise: Reise
  status: Wetterstatus
  onLaden: () => void
  /** null = wieder automatisch */
  onManuell: (merkmale: Wettermerkmal[] | null) => void
}

const QUELLEN = { vorhersage: 'Vorhersage', klima: 'Klimawert' } as const
const grad = (wert: number) => Math.round(wert)

export function Wetterkarte({ reise, status, onLaden, onManuell }: Props) {
  const { tage, manuell } = reise.wetter
  const merkmale = geltendesWetter(reise.wetter)
  const unbekannt = manuell === null && tage.length === 0
  const [offen, setOffen] = useState(false)
  const zeigeAuswahl = offen || (unbekannt && status?.art !== 'laedt')

  const klimatage = tage.filter((t) => t.quelle === 'klima').length
  const marken = manuell !== null ? ['Von dir gewählt'] : [klimatage < tage.length && QUELLEN.vorhersage, klimatage > 0 && QUELLEN.klima].filter((m) => m !== false)
  const hoechst = tage.map((t) => t.hoechstwert)

  return (
    <section aria-labelledby="wetter-titel" className="karte mt-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="wetter-titel" className="text-sm font-semibold text-leise">Wetter</h2>
          <p className="font-semibold">
            {unbekannt ? (status?.art === 'laedt' ? 'Wird ermittelt …' : 'Noch nicht bekannt') : merkmale.map((m) => WETTER_NAMEN[m]).join(', ') || 'Keine Besonderheiten'}
          </p>
        </div>
        <span className="flex flex-wrap justify-end gap-1">
          {marken.map((m) => <span key={m} className="rounded-full bg-auswahl px-3 py-1 text-sm font-semibold">{m}</span>)}
        </span>
      </div>

      {tage.length > 0 && (
        <p className="mt-1 text-sm text-leise">
          Tagsüber {grad(Math.min(...hoechst)) === grad(Math.max(...hoechst)) ? '' : `${grad(Math.min(...hoechst))} bis `}
          {grad(Math.max(...hoechst))} °C, nachts bis {grad(Math.min(...tage.map((t) => t.tiefstwert)))} °C.
          {klimatage > 0 && ` ${klimatage === tage.length ? 'Werte' : `${klimatage} von ${tage.length} Tagen`}: Durchschnitt der letzten ${KLIMAJAHRE} Jahre.`}
        </p>
      )}
      <div role="status">
        {status?.art === 'fehler' && <p className="mt-2 text-sm font-semibold text-warnung">{status.text} {unbekannt ? 'Wähle das Wetter selbst.' : 'Die bisherigen Werte bleiben.'}</p>}
      </div>
      {unbekannt && !reise.daten.ziel.koordinaten && (
        <p className="mt-2 text-sm text-leise">Für automatisches Wetter wähle unter „Bearbeiten“ einen Ortsvorschlag aus.</p>
      )}

      {zeigeAuswahl && (
        <div className="mt-4 space-y-4">
          <Auswahl
            art="mehrere" name="wetter" titel="Welches Wetter erwartest du?" hilfe="Mehrere möglich. Deine Wahl hat Vorrang."
            namen={WETTER_NAMEN} optionen={WETTERMERKMALE} gewaehlt={merkmale}
            onChange={(auswahl) => {
              setOffen(true) // sonst klappte die Auswahl nach dem ersten Merkmal zu
              onManuell(auswahl)
            }}
          />
          {tage.length > 0 && (
            <details>
              <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-akzent">Einzelne Tage</summary>
              <ul className="max-h-72 divide-y divide-rand overflow-y-auto text-sm" tabIndex={0} aria-label="Wetter der einzelnen Tage">
                {tage.map((t) => (
                  <li key={t.datum} className="flex flex-wrap justify-between gap-x-3 py-2">
                    <span>{formatiereDatum(t.datum)}</span>
                    <span>{grad(t.hoechstwert)} / {grad(t.tiefstwert)} °C</span>
                    <span className="text-leise">{QUELLEN[t.quelle]}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <p className="text-sm text-leise">
            Wetterdaten: <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0)
          </p>
        </div>
      )}

      <div className="-mb-2 -ml-2 flex flex-wrap">
        {!unbekannt && (
          <button type="button" aria-expanded={offen} className="min-h-12 px-2 font-semibold text-akzent" onClick={() => setOffen(!offen)}>
            {offen ? 'Fertig' : 'Ansehen und ändern'}
          </button>
        )}
        {manuell !== null && reise.daten.ziel.koordinaten && (
          <button type="button" className="min-h-12 px-2 font-semibold text-akzent" onClick={() => onManuell(null)}>Automatisch</button>
        )}
        {status?.art === 'fehler' && (
          <button type="button" className="min-h-12 px-2 font-semibold text-akzent" onClick={onLaden}>Erneut versuchen</button>
        )}
      </div>
    </section>
  )
}
