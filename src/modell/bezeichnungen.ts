import type { Aktivitaet, Extra, Gepaeckart, Kategorie, Transportmittel, Unterkunft, Wettermerkmal } from './reise'

/** Anzeigetexte zu den Schlüsseln aus dem Datenmodell */
export const TRANSPORT_NAMEN: Record<Transportmittel, string> = { flugzeug: 'Flugzeug', auto: 'Auto' }
export const UNTERKUNFT_NAMEN: Record<Unterkunft, string> = { hotel: 'Hotel', ferienwohnung: 'Ferienwohnung oder Ferienhaus', camping: 'Camping' }
export const GEPAECK_NAMEN: Record<Gepaeckart, string> = { handgepaeck: 'Nur Handgepäck', aufgabegepaeck: 'Mit Aufgabegepäck' }
export const AKTIVITAET_NAMEN: Record<Aktivitaet, string> = {
  strand: 'Strand', wandern: 'Wandern', ski: 'Ski', staedtetrip: 'Städtetrip', sport: 'Sport', geschaeftsreise: 'Geschäftsreise',
}
export const WETTER_NAMEN: Record<Wettermerkmal, string> = { heiss: 'Heiß', mild: 'Mild', kalt: 'Kalt', regen: 'Regen', schnee: 'Schnee' }
export const EXTRA_NAMEN: Record<Extra, string> = {
  schminke: 'Schminke', haarstyling: 'Haarstyling', rasur: 'Rasur', periode: 'Periode', verhuetung: 'Verhütung',
  zahnspange: 'Zahnspange', nasenspuelung: 'Nasenspülung', kleider: 'BHs und Kleider', accessoires: 'Schmuck, Parfum, Handtasche',
}
export const KATEGORIE_NAMEN: Record<Kategorie, string> = {
  dokumente: 'Dokumente', kleidung: 'Kleidung', hygiene: 'Hygiene', reiseapotheke: 'Reiseapotheke', technik: 'Technik',
  aktivitaeten: 'Aktivitäten', transport: 'Transport', camping: 'Camping', 'vor-der-abreise': 'Vor der Abreise',
}
