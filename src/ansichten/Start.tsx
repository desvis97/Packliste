import { useRef, useState, type FormEvent } from 'react'
import { Dialog } from '../bausteine/Dialog'
import { DESIGNS, type Design } from '../bausteine/design'
import { Fortschrittsbalken } from '../bausteine/Fortschrittsbalken'
import { Seitentitel } from '../bausteine/Seitentitel'
import { sichtbareListe, zaehle } from '../checkliste/liste'
import { formatiereDatum } from '../modell/datum'
import type { Reise, Vorlage } from '../modell/reise'
import { NameEingeben } from './Reisemenue'

const DESIGN_NAMEN: Record<Design, string> = { system: 'Wie das Gerät', hell: 'Hell', dunkel: 'Dunkel' }

interface Props {
  reisen: Reise[]
  vorlagen: Vorlage[]
  anzahlStandardsachen: number
  design: Design
  onDesign: (design: Design) => void
  onMenue: (reise: Reise) => void
  onVorlageUmbenennen: (vorlage: Vorlage, name: string) => void
  onVorlageLoeschen: (vorlage: Vorlage) => void
  onBackupSpeichern: () => void
  onBackupEinspielen: (datei: File) => void
}

export function Start(props: Props) {
  const { reisen, vorlagen, design } = props
  const datei = useRef<HTMLInputElement>(null)
  const [linkOffen, setLinkOffen] = useState(false)
  const [vorlage, setVorlage] = useState<Vorlage | null>(null)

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
              <li key={reise.id} className="karte flex items-stretch">
                <a href={`#/reise/${reise.id}`} className="min-w-0 grow rounded-l-2xl py-4 pl-4">
                  <span className="block text-lg font-semibold wrap-anywhere">{reise.name}</span>
                  <span className="mt-0.5 mb-3 block text-sm text-leise">
                    {formatiereDatum(reise.daten.start)} – {formatiereDatum(reise.daten.ende)}
                    <span className="block">{stand.erledigt} von {stand.gesamt} gepackt</span>
                  </span>
                  <Fortschrittsbalken {...stand} />
                </a>
                <button type="button" aria-label={`Aktionen für ${reise.name}`} className="w-14 shrink-0 rounded-r-2xl text-xl text-leise" onClick={() => props.onMenue(reise)}>
                  <span aria-hidden="true">⋯</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {vorlagen.length > 0 && (
        <section aria-labelledby="vorlagen-titel" className="mt-10">
          <h2 id="vorlagen-titel" className="text-lg font-bold">Vorlagen</h2>
          <ul className="karte mt-3 divide-y divide-rand">
            {vorlagen.map((v) => (
              <li key={v.id} className="flex items-stretch">
                <a href={`#/neu/${v.id}`} className="flex min-h-14 min-w-0 grow flex-col justify-center py-2 pl-4">
                  <span className="font-semibold wrap-anywhere">{v.name}</span>
                  <span className="text-sm text-leise">Neue Reise daraus planen</span>
                </a>
                <button type="button" aria-label={`Aktionen für Vorlage ${v.name}`} className="w-14 shrink-0 text-xl text-leise" onClick={() => setVorlage(v)}>
                  <span aria-hidden="true">⋯</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <a href="#/standardsachen" className="karte mt-10 flex min-h-14 items-center gap-3 px-4 py-3">
        <span className="min-w-0 grow">
          <span className="block font-semibold">Meine Standardsachen</span>
          <span className="block text-sm text-leise">
            {props.anzahlStandardsachen === 0 ? 'Eigenes, das auf jeder neuen Liste steht' : `${props.anzahlStandardsachen} auf jeder neuen Liste`}
          </span>
        </span>
        <span aria-hidden="true" className="text-leise">›</span>
      </a>

      <section aria-labelledby="mehr-titel" className="mt-10 space-y-3">
        <h2 id="mehr-titel" className="text-lg font-bold">Daten und Darstellung</h2>
        <button type="button" className="taste taste-neben w-full" onClick={() => setLinkOffen(true)}>Geteilten Link einfügen</button>
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
          <button type="button" className="taste taste-neben px-2!" onClick={props.onBackupSpeichern}>Backup speichern</button>
          <button type="button" className="taste taste-neben px-2!" onClick={() => datei.current?.click()}>Backup einspielen</button>
        </div>
        <input
          ref={datei} type="file" accept=".json,application/json" hidden aria-label="Backup-Datei"
          onChange={(e) => {
            const gewaehlt = e.target.files?.[0]
            if (gewaehlt) props.onBackupEinspielen(gewaehlt)
            e.target.value = '' // dieselbe Datei soll erneut wählbar sein
          }}
        />
        <p className="text-sm text-leise">Deine Listen liegen nur auf diesem Gerät. Ein Backup schützt sie, falls Browserdaten gelöscht werden.</p>
        <label className="flex items-center justify-between gap-4 pt-2">
          <span className="font-semibold">Design</span>
          <select className="eingabe max-w-44" value={design} onChange={(e) => props.onDesign(e.target.value as Design)}>
            {DESIGNS.map((d) => <option key={d} value={d}>{DESIGN_NAMEN[d]}</option>)}
          </select>
        </label>
      </section>

      <div className="fixed inset-x-0 bottom-0 border-t border-rand bg-grund px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <a href="#/neu" className="taste taste-haupt mx-auto flex w-full max-w-xl">Neue Reise planen</a>
      </div>

      {linkOffen && <LinkEinfuegen onSchliessen={() => setLinkOffen(false)} />}
      {vorlage && (
        <Vorlagenmenue
          vorlage={vorlage}
          onSchliessen={() => setVorlage(null)}
          onUmbenennen={(name) => props.onVorlageUmbenennen(vorlage, name)}
          onLoeschen={() => props.onVorlageLoeschen(vorlage)}
        />
      )}
    </main>
  )
}

function LinkEinfuegen({ onSchliessen }: { onSchliessen: () => void }) {
  const [fehler, setFehler] = useState('')
  const sende = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const daten = /#teilen=[\w-]+/.exec(String(new FormData(e.currentTarget).get('link')))?.[0]
    if (!daten) return setFehler('Darin steckt kein Link zu einer Packliste.')
    onSchliessen()
    window.location.hash = daten
  }
  return (
    <Dialog titel="Geteilten Link einfügen" onSchliessen={onSchliessen}>
      <form onSubmit={sende} onChange={() => setFehler('')} className="space-y-4">
        <p className="text-sm text-leise">Praktisch auf dem iPhone: Dort öffnen sich Links in Safari statt in der installierten App.</p>
        <div>
          <label htmlFor="link-eingabe" className="mb-2 block font-semibold">Link</label>
          <input id="link-eingabe" name="link" className="eingabe" autoComplete="off" autoFocus />
          <p role="status" className="mt-1 text-sm font-semibold text-warnung">{fehler}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="taste taste-neben" onClick={onSchliessen}>Abbrechen</button>
          <button type="submit" className="taste taste-haupt">Ansehen</button>
        </div>
      </form>
    </Dialog>
  )
}

interface VorlagenmenueProps {
  vorlage: Vorlage
  onUmbenennen: (name: string) => void
  onLoeschen: () => void
  onSchliessen: () => void
}

function Vorlagenmenue({ vorlage, onUmbenennen, onLoeschen, onSchliessen }: VorlagenmenueProps) {
  const [umbenennen, setUmbenennen] = useState(false)
  if (umbenennen) return <NameEingeben titel="Vorlage umbenennen" name={vorlage.name} onFertig={onUmbenennen} onSchliessen={onSchliessen} />
  return (
    <Dialog titel={vorlage.name} onSchliessen={onSchliessen}>
      <ul className="divide-y divide-rand">
        <li><button type="button" className="min-h-13 w-full text-left font-semibold" onClick={() => setUmbenennen(true)}>Umbenennen</button></li>
        <li>
          <button
            type="button"
            className="min-h-13 w-full text-left font-semibold text-warnung"
            onClick={() => {
              onSchliessen()
              onLoeschen()
            }}
          >
            Löschen
          </button>
        </li>
      </ul>
      <button type="button" className="taste taste-neben mt-4 w-full" onClick={onSchliessen}>Schließen</button>
    </Dialog>
  )
}
