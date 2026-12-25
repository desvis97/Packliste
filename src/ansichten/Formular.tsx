import { useState, type FormEvent } from 'react'
import { Auswahl, Fehlertext } from '../bausteine/Auswahl'
import { Seitentitel } from '../bausteine/Seitentitel'
import { AKTIVITAET_NAMEN, EXTRA_NAMEN, GEPAECK_NAMEN, TRANSPORT_NAMEN, UNTERKUNFT_NAMEN, WETTER_NAMEN } from '../modell/bezeichnungen'
import { reisedauer } from '../modell/datum'
import { AKTIVITAETEN, EXTRAS, GEPAECKARTEN, TRANSPORTMITTEL, UNTERKUENFTE, WETTERMERKMALE, type Reisedaten, type Wettermerkmal } from '../modell/reise'
import { FELDER, pruefe, type Entwurf, type Fehler } from './formularlogik'

interface Props {
  titel: string
  start: Entwurf
  absenden: string
  zurueck: string
  onFertig: (daten: Reisedaten, wetter: Wettermerkmal[]) => void
}

export function Formular({ titel, start, absenden, zurueck, onFertig }: Props) {
  const [entwurf, setEntwurf] = useState(start)
  const [fehler, setFehler] = useState<Fehler>({})

  const aendere = (aenderung: Partial<Entwurf>) => {
    setEntwurf((alt) => ({ ...alt, ...aenderung }))
    // Meldung verschwindet, sobald das Feld bearbeitet wird
    setFehler((alt) => Object.fromEntries(Object.entries(alt).filter(([feld]) => !(feld in aenderung))))
  }

  const sende = (e: FormEvent) => {
    e.preventDefault()
    const ergebnis = pruefe(entwurf)
    if ('daten' in ergebnis) return onFertig(ergebnis.daten, entwurf.wetter)
    setFehler(ergebnis.fehler)
    const erstes = FELDER.find((feld) => ergebnis.fehler[feld])
    // Bei Auswahlfeldern trifft das den ersten Knopf der Gruppe
    document.querySelector<HTMLElement>(`[name="${erstes}"]`)?.focus()
  }

  const tage = entwurf.start && entwurf.ende ? reisedauer(entwurf.start, entwurf.ende) : 0

  const textfeld = (feld: 'ziel' | 'start' | 'ende', beschriftung: string, typ: 'text' | 'date') => (
    <div className="min-w-0">
      <label htmlFor={feld} className="mb-2 block font-semibold">{beschriftung}</label>
      <input
        id={feld}
        name={feld}
        type={typ}
        className="eingabe"
        value={entwurf[feld]}
        maxLength={typ === 'text' ? 120 : undefined}
        autoComplete="off"
        min={feld === 'ende' ? entwurf.start || undefined : undefined}
        aria-invalid={!!fehler[feld]}
        aria-describedby={fehler[feld] && `${feld}-fehler`}
        onChange={(e) => aendere({ [feld]: e.target.value })}
      />
      {fehler[feld] && <Fehlertext id={`${feld}-fehler`}>{fehler[feld]}</Fehlertext>}
    </div>
  )

  return (
    <main className="mx-auto max-w-xl px-4 pt-4 pb-32">
      <a href={zurueck} className="-ml-2 inline-flex min-h-12 items-center px-2 font-semibold text-akzent">‹ Zurück</a>
      <Seitentitel>{titel}</Seitentitel>
      <form noValidate onSubmit={sende} className="mt-6 space-y-7">
        {textfeld('ziel', 'Reiseziel', 'text')}
        <div>
          <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2">
            {textfeld('start', 'Von', 'date')}
            {textfeld('ende', 'Bis', 'date')}
          </div>
          <p aria-live="polite" className="mt-2 text-sm text-leise">
            {tage > 0 && `${tage} ${tage === 1 ? 'Tag' : 'Tage'}, An- und Abreise mitgezählt`}
          </p>
        </div>
        <Auswahl
          art="eine" name="transport" titel="Transportmittel" namen={TRANSPORT_NAMEN} optionen={TRANSPORTMITTEL}
          gewaehlt={entwurf.transport ? [entwurf.transport] : []} fehler={fehler.transport}
          onChange={([transport]) => transport && aendere({ transport })}
        />
        {entwurf.transport === 'flugzeug' && (
          <Auswahl
            art="eine" name="gepaeck" titel="Gepäck" namen={GEPAECK_NAMEN} optionen={GEPAECKARTEN}
            gewaehlt={entwurf.gepaeck ? [entwurf.gepaeck] : []} fehler={fehler.gepaeck}
            onChange={([gepaeck]) => gepaeck && aendere({ gepaeck })}
          />
        )}
        <Auswahl
          art="eine" name="unterkunft" titel="Unterkunft" namen={UNTERKUNFT_NAMEN} optionen={UNTERKUENFTE}
          gewaehlt={entwurf.unterkunft ? [entwurf.unterkunft] : []} fehler={fehler.unterkunft}
          onChange={([unterkunft]) => unterkunft && aendere({ unterkunft })}
        />
        <Auswahl
          art="mehrere" name="aktivitaeten" titel="Aktivitäten" hilfe="Mehrere möglich" namen={AKTIVITAET_NAMEN} optionen={AKTIVITAETEN}
          gewaehlt={entwurf.aktivitaeten} onChange={(aktivitaeten) => aendere({ aktivitaeten })}
        />
        <Auswahl
          art="mehrere" name="wetter" titel="Erwartetes Wetter" hilfe="Mehrere möglich. Ohne Auswahl fehlt wetterabhängige Kleidung."
          namen={WETTER_NAMEN} optionen={WETTERMERKMALE} gewaehlt={entwurf.wetter} onChange={(wetter) => aendere({ wetter })}
        />
        <Auswahl
          art="eine" name="waschen" titel="Kannst du vor Ort waschen?" namen={{ ja: 'Ja', nein: 'Nein' }} optionen={['ja', 'nein']}
          gewaehlt={[entwurf.waschmoeglichkeit ? 'ja' : 'nein']} onChange={([wahl]) => aendere({ waschmoeglichkeit: wahl === 'ja' })}
        />
        <Auswahl
          art="mehrere" name="extras" titel="Persönliche Extras" hilfe="Erscheinen nur, wenn du sie antippst. Deine Auswahl wird für die nächste Reise gemerkt."
          namen={EXTRA_NAMEN} optionen={EXTRAS} gewaehlt={entwurf.extras} onChange={(extras) => aendere({ extras })}
        />
        <div className="fixed inset-x-0 bottom-0 border-t border-rand bg-grund px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="submit" className="taste taste-haupt mx-auto flex w-full max-w-xl">{absenden}</button>
        </div>
      </form>
    </main>
  )
}
