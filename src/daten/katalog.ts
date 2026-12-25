import type { Bedingung, Gegenstand, Mengenregel, Regel } from '../modell/katalog'

/**
 * DATENDATEI: alle Gegenstände und die Regeln, wann sie auf die Liste kommen.
 *
 * Neuer Gegenstand: eine Zeile kopieren und anpassen.
 *   id         eindeutig, nur Kleinbuchstaben, Ziffern und Bindestriche; später nicht mehr ändern
 *   kategorie  eine der Kategorien aus src/modell/reise.ts
 *   regeln     eine oder mehrere; trifft mindestens eine zu, erscheint der Gegenstand
 *   nichtWenn  schließt ihn trotzdem aus
 *   hinweis    kurzer Zusatztext
 *
 * Eine Regel ist: regel(Bedingung, Begründung, Menge). Ohne Menge gilt 1 Stück.
 * Mehrere Angaben in einer Bedingung müssen alle zutreffen.
 */

const regel = (wenn: Bedingung, grund: string, menge: Mengenregel | number = 1): Regel => ({
  wenn,
  grund,
  menge: typeof menge === 'number' ? { art: 'fest', anzahl: menge } : menge,
})
const immer = (menge: Mengenregel | number = 1, grund = 'Gehört zur Grundausstattung') => regel({}, grund, menge)
/** Menge nach Reisedauer, z. B. dauer({ plus: 1, maxMitWaschen: 7 }) = Tage + 1, mit Waschmöglichkeit höchstens 7 */
const dauer = (werte: Omit<Extract<Mengenregel, { art: 'dauer' }>, 'art'> = {}): Mengenregel => ({ art: 'dauer', ...werte })

// Häufige Regeln
const flug = regel({ transport: ['flugzeug'] }, 'Du reist mit dem Flugzeug')
const auto = regel({ transport: ['auto'] }, 'Du reist mit dem Auto')
const hotel = regel({ unterkunft: ['hotel'] }, 'Du übernachtest im Hotel')
const fewo = regel({ unterkunft: ['ferienwohnung'] }, 'Du wohnst in einer Ferienwohnung')
const camping = regel({ unterkunft: ['camping'] }, 'Du campst')
const campingAuto = regel({ unterkunft: ['camping'], transport: ['auto'] }, 'Du campst und hast im Auto Platz')
const strand = regel({ aktivitaet: ['strand'] }, 'Aktivität: Strand')
const strandAuto = regel({ aktivitaet: ['strand'], transport: ['auto'] }, 'Strand, und du hast im Auto Platz')
const wandern = regel({ aktivitaet: ['wandern'] }, 'Aktivität: Wandern')
const ski = regel({ aktivitaet: ['ski'] }, 'Aktivität: Ski')
const stadt = regel({ aktivitaet: ['staedtetrip'] }, 'Aktivität: Städtetrip')
const sport = regel({ aktivitaet: ['sport'] }, 'Aktivität: Sport')
const business = regel({ aktivitaet: ['geschaeftsreise'] }, 'Du bist auf Geschäftsreise')
const heiss = regel({ wetter: ['heiss'] }, 'Es wird heiß')
const mild = regel({ wetter: ['mild'] }, 'Es wird mild')
const kalt = regel({ wetter: ['kalt'] }, 'Es wird kalt')
const regen = regel({ wetter: ['regen'] }, 'Es kann regnen')
const schnee = regel({ wetter: ['schnee'] }, 'Es kann schneien')
/** Gleiche Regel mit anderer Menge */
const mit = (r: Regel, menge: Mengenregel | number): Regel => regel(r.wenn, r.grund, menge)

// Häufige Ausschlüsse und Hinweise
const NUR_HANDGEPAECK: Bedingung = { gepaeck: ['handgepaeck'] }
const FLUGREISE: Bedingung = { transport: ['flugzeug'] }
const EINREISE = 'Aktuelle Einreisevorgaben beim Auswärtigen Amt prüfen.'
const FLUESSIG = 'Im Handgepäck gelten Grenzen für Flüssigkeiten. Aktuelle Vorgaben von Flughafen und Airline prüfen.'
const SICHERHEIT = 'Aktuelle Sicherheitsvorgaben der Airline prüfen.'
const VERKEHR = 'Aktuelle Vorschriften im Reise- und Transitland prüfen.'

export const KATALOG: Gegenstand[] = [
  // ───────────── Dokumente ─────────────
  { id: 'ausweis', name: 'Personalausweis oder Reisepass', kategorie: 'dokumente', regeln: [immer()], hinweis: `Gültigkeit prüfen. ${EINREISE}` },
  { id: 'krankenkarte', name: 'Krankenversicherungskarte', kategorie: 'dokumente', regeln: [immer()], hinweis: 'Rückseite: Europäische Krankenversicherungskarte (EHIC).' },
  { id: 'auslandskrankenversicherung', name: 'Nachweis Auslandskrankenversicherung', kategorie: 'dokumente', regeln: [immer(1, 'Wichtig bei Reisen ins Ausland')] },
  { id: 'bankkarten', name: 'Bank- und Kreditkarte', kategorie: 'dokumente', regeln: [immer()] },
  { id: 'bargeld', name: 'Bargeld', kategorie: 'dokumente', regeln: [immer()], hinweis: 'Landeswährung beachten.' },
  { id: 'buchungsbestaetigung', name: 'Buchungsbestätigung der Unterkunft', kategorie: 'dokumente', regeln: [immer(1, 'Für den Check-in')] },
  { id: 'dokumentkopien', name: 'Dokumentkopien, Notfallkontakte und Sperrnummern', kategorie: 'dokumente', regeln: [immer(1, 'Hilft bei Verlust oder Diebstahl')] },
  { id: 'bordkarte', name: 'Flugticket oder Bordkarte', kategorie: 'dokumente', regeln: [flug] },
  { id: 'fuehrerschein', name: 'Führerschein', kategorie: 'dokumente', regeln: [auto], hinweis: 'Außerhalb der EU eventuell internationaler Führerschein nötig.' },
  { id: 'fahrzeugschein', name: 'Fahrzeugschein', kategorie: 'dokumente', regeln: [auto] },
  { id: 'versicherungskarte-auto', name: 'Internationale Versicherungskarte und Schutzbrief', kategorie: 'dokumente', regeln: [auto], hinweis: VERKEHR },
  { id: 'campingkarte', name: 'Campingkarte', kategorie: 'dokumente', regeln: [camping], hinweis: 'Manche Plätze verlangen eine Campingkarte oder geben damit Rabatt.' },
  { id: 'geschaeftsunterlagen', name: 'Geschäftsunterlagen', kategorie: 'dokumente', regeln: [business] },
  { id: 'belegmappe', name: 'Mappe für Belege', kategorie: 'dokumente', regeln: [business] },

  // ───────────── Kleidung ─────────────
  { id: 'unterwaesche', name: 'Unterwäsche', kategorie: 'kleidung', regeln: [immer(dauer({ plus: 1, maxMitWaschen: 7 }), 'Eine pro Tag plus Reserve')] },
  {
    id: 'socken', name: 'Socken (Paar)', kategorie: 'kleidung',
    regeln: [
      immer(dauer({ jeTage: 2, maxMitWaschen: 7 })),
      ...[mild, kalt, regen, schnee].map((r) => mit(r, dauer({ plus: 1, maxMitWaschen: 7 }))),
    ],
  },
  {
    id: 't-shirts', name: 'T-Shirts', kategorie: 'kleidung',
    regeln: [
      immer(dauer({ jeTage: 2, plus: 1, max: 10, maxMitWaschen: 5 })),
      mit(heiss, dauer({ plus: 1, max: 14, maxMitWaschen: 7 })),
      mit(mild, dauer({ max: 14, maxMitWaschen: 7 })),
    ],
  },
  { id: 'schlafkleidung', name: 'Schlafkleidung', kategorie: 'kleidung', regeln: [immer(dauer({ jeTage: 7, max: 3, maxMitWaschen: 2 }))] },
  { id: 'lange-hosen', name: 'Lange Hosen', kategorie: 'kleidung', regeln: [immer(1, 'Für den Abend und die Anreise'), ...[mild, kalt].map((r) => mit(r, dauer({ jeTage: 4, plus: 1, max: 4, maxMitWaschen: 3 })))] },
  { id: 'pullover', name: 'Pullover oder Strickjacke', kategorie: 'kleidung', regeln: [immer(1, 'Für kühle Abende'), mit(mild, dauer({ jeTage: 7, plus: 1, max: 3 })), mit(kalt, dauer({ jeTage: 3, plus: 1, max: 5, maxMitWaschen: 3 }))] },
  { id: 'schuhe-bequem', name: 'Bequeme Schuhe', kategorie: 'kleidung', regeln: [immer(), mit(stadt, 2)] },
  { id: 'guertel', name: 'Gürtel', kategorie: 'kleidung', regeln: [immer()] },
  { id: 'kurze-hosen', name: 'Kurze Hosen oder Röcke', kategorie: 'kleidung', regeln: [mit(heiss, dauer({ jeTage: 3, plus: 1, max: 5, maxMitWaschen: 3 })), mit(mild, 1)] },
  { id: 'sommerkleidung-leicht', name: 'Leichtes Hemd, Bluse oder Kleid', kategorie: 'kleidung', regeln: [mit(heiss, dauer({ jeTage: 4, max: 4 }))] },
  { id: 'sandalen', name: 'Sandalen', kategorie: 'kleidung', regeln: [heiss] },
  { id: 'sonnenhut', name: 'Sonnenhut oder Kappe', kategorie: 'kleidung', regeln: [heiss, strand, wandern] },
  { id: 'sonnenbrille', name: 'Sonnenbrille', kategorie: 'kleidung', regeln: [immer(1, 'Sonnenschutz zu jeder Jahreszeit')] },
  { id: 'uebergangsjacke', name: 'Leichte Jacke', kategorie: 'kleidung', regeln: [heiss, mild], hinweis: 'Für Abende und klimatisierte Räume.' },
  { id: 'regenjacke', name: 'Regenjacke', kategorie: 'kleidung', regeln: [regen, wandern, camping] },
  { id: 'regenschirm', name: 'Kleiner Regenschirm', kategorie: 'kleidung', regeln: [regen] },
  { id: 'schuhe-wasserfest', name: 'Wasserfeste Schuhe', kategorie: 'kleidung', regeln: [regen, kalt] },
  { id: 'winterjacke', name: 'Winterjacke', kategorie: 'kleidung', regeln: [kalt, schnee] },
  { id: 'muetze', name: 'Warme Mütze', kategorie: 'kleidung', regeln: [kalt, schnee, ski] },
  { id: 'schal', name: 'Schal', kategorie: 'kleidung', regeln: [kalt, schnee] },
  { id: 'handschuhe', name: 'Handschuhe', kategorie: 'kleidung', regeln: [kalt, schnee] },
  { id: 'langarmshirts', name: 'Langarmshirts', kategorie: 'kleidung', regeln: [mit(kalt, dauer({ jeTage: 2, max: 6, maxMitWaschen: 4 }))] },
  { id: 'thermounterwaesche', name: 'Thermounterwäsche', kategorie: 'kleidung', regeln: [kalt, schnee, mit(ski, dauer({ jeTage: 3, max: 3, maxMitWaschen: 2 }))] },
  { id: 'winterstiefel', name: 'Winterstiefel', kategorie: 'kleidung', regeln: [schnee] },
  { id: 'warme-socken', name: 'Dicke Socken (Paar)', kategorie: 'kleidung', regeln: [mit(kalt, 2)] },
  { id: 'hausschuhe', name: 'Hausschuhe', kategorie: 'kleidung', regeln: [fewo] },
  { id: 'jogginghose', name: 'Jogginghose', kategorie: 'kleidung', regeln: [fewo, sport] },
  { id: 'outfit-schick', name: 'Schickes Outfit', kategorie: 'kleidung', regeln: [stadt, hotel], hinweis: 'Für Restaurant oder Abendprogramm.' },
  { id: 'badesachen', name: 'Badesachen', kategorie: 'kleidung', regeln: [mit(strand, 2), mit(heiss, 1), regel({ unterkunft: ['hotel', 'ferienwohnung'] }, 'Für Pool oder Sauna, falls vorhanden')] },
  { id: 'anzug', name: 'Anzug oder Kostüm', kategorie: 'kleidung', regeln: [mit(business, dauer({ jeTage: 4, max: 3 }))] },
  { id: 'business-hemden', name: 'Hemden oder Blusen', kategorie: 'kleidung', regeln: [mit(business, dauer({ max: 10, maxMitWaschen: 5 }))] },
  { id: 'business-schuhe', name: 'Business-Schuhe', kategorie: 'kleidung', regeln: [business] },

  // ───────────── Hygiene ─────────────
  { id: 'kulturbeutel', name: 'Kulturbeutel', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'zahnbuerste', name: 'Zahnbürste', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'zahnpasta', name: 'Zahnpasta und Zahnseide', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'duschgel', name: 'Duschgel', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'shampoo', name: 'Shampoo', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'deo', name: 'Deo', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'gesichtspflege', name: 'Gesichts- und Hautcreme', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'buerste', name: 'Haarbürste oder Kamm', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'rasierer', name: 'Rasierer', kategorie: 'hygiene', regeln: [immer()], hinweis: 'Im Handgepäck keine losen Klingen.' },
  { id: 'nagelpflege', name: 'Nagelknipser und Pinzette', kategorie: 'hygiene', regeln: [immer()] },
  { id: 'taschentuecher', name: 'Taschentücher', kategorie: 'hygiene', regeln: [immer(dauer({ jeTage: 5, max: 4 }))] },
  { id: 'handdesinfektion', name: 'Handdesinfektion', kategorie: 'hygiene', regeln: [immer(1, 'Praktisch unterwegs')] },
  { id: 'monatshygiene', name: 'Monatshygiene', kategorie: 'hygiene', regeln: [immer(1, 'Falls benötigt')] },
  { id: 'kontaktlinsen', name: 'Brille oder Kontaktlinsen mit Pflegemittel', kategorie: 'hygiene', regeln: [immer(1, 'Falls benötigt')] },
  { id: 'lippenpflege', name: 'Lippenpflege', kategorie: 'hygiene', regeln: [heiss, kalt, schnee, ski, wandern, strand] },
  { id: 'sonnencreme', name: 'Sonnencreme', kategorie: 'hygiene', regeln: [mit(heiss, dauer({ jeTage: 7, max: 3 })), mild, mit(strand, dauer({ jeTage: 7, max: 3 })), wandern, ski] },
  { id: 'after-sun', name: 'After-Sun-Lotion', kategorie: 'hygiene', regeln: [heiss, strand] },
  { id: 'foehn', name: 'Föhn', kategorie: 'hygiene', regeln: [fewo], nichtWenn: NUR_HANDGEPAECK, hinweis: 'Vorher klären, ob vor Ort einer vorhanden ist.' },
  { id: 'handtuecher', name: 'Handtücher', kategorie: 'hygiene', regeln: [mit(fewo, 2), mit(camping, 2)], hinweis: 'Bei Ferienwohnungen klären, ob Handtücher gestellt werden.' },
  { id: 'bettwaesche', name: 'Bettwäsche und Laken', kategorie: 'hygiene', regeln: [fewo], hinweis: 'Vorher klären, ob Bettwäsche gestellt wird.' },
  { id: 'waschmittel', name: 'Reisewaschmittel', kategorie: 'hygiene', regeln: [regel({ waschmoeglichkeit: true }, 'Du kannst vor Ort waschen')] },
  { id: 'waescheleine', name: 'Wäscheleine und Klammern', kategorie: 'hygiene', regeln: [camping, regel({ waschmoeglichkeit: true }, 'Du kannst vor Ort waschen')] },
  { id: 'toilettenpapier', name: 'Toilettenpapier und Feuchttücher', kategorie: 'hygiene', regeln: [mit(camping, dauer({ jeTage: 4, max: 4 })), fewo] },
  { id: 'spuelzeug', name: 'Spülmittel, Schwamm und Geschirrtuch', kategorie: 'hygiene', regeln: [camping, fewo] },
  { id: 'muellbeutel', name: 'Müllbeutel', kategorie: 'hygiene', regeln: [mit(camping, 5), mit(fewo, 3)] },

  // ───────────── Reiseapotheke ─────────────
  { id: 'medikamente', name: 'Persönliche Medikamente', kategorie: 'reiseapotheke', regeln: [immer(1, 'Falls benötigt')], hinweis: 'Für die ganze Reise plus Reserve. Im Flugzeug ins Handgepäck, bei Bedarf mit ärztlicher Bescheinigung.' },
  { id: 'schmerzmittel', name: 'Schmerz- und Fiebermittel', kategorie: 'reiseapotheke', regeln: [immer()] },
  { id: 'durchfallmittel', name: 'Mittel gegen Durchfall', kategorie: 'reiseapotheke', regeln: [immer()] },
  { id: 'elektrolyte', name: 'Elektrolytpulver', kategorie: 'reiseapotheke', regeln: [heiss, sport] },
  { id: 'pflaster', name: 'Pflaster', kategorie: 'reiseapotheke', regeln: [immer()] },
  { id: 'wunddesinfektion', name: 'Wunddesinfektion', kategorie: 'reiseapotheke', regeln: [immer()] },
  { id: 'allergiemittel', name: 'Mittel gegen Allergien und Juckreiz', kategorie: 'reiseapotheke', regeln: [immer()] },
  { id: 'reiseuebelkeit', name: 'Mittel gegen Reiseübelkeit', kategorie: 'reiseapotheke', regeln: [immer(1, 'Falls benötigt')] },
  { id: 'erkaeltungsmittel', name: 'Nasenspray und Halstabletten', kategorie: 'reiseapotheke', regeln: [flug, kalt, schnee] },
  { id: 'insektenschutz', name: 'Insektenschutz', kategorie: 'reiseapotheke', regeln: [heiss, camping, wandern] },
  { id: 'zeckenzange', name: 'Zeckenzange', kategorie: 'reiseapotheke', regeln: [camping, wandern] },
  { id: 'blasenpflaster', name: 'Blasenpflaster', kategorie: 'reiseapotheke', regeln: [wandern, stadt, ski] },
  { id: 'verbandszeug', name: 'Erste-Hilfe-Set mit Rettungsdecke', kategorie: 'reiseapotheke', regeln: [wandern, camping, ski] },
  { id: 'sportsalbe', name: 'Salbe gegen Prellungen und Muskelkater', kategorie: 'reiseapotheke', regeln: [ski, sport] },

  // ───────────── Technik ─────────────
  { id: 'handy', name: 'Handy', kategorie: 'technik', regeln: [immer()] },
  { id: 'ladegeraet', name: 'Ladegerät und Ladekabel', kategorie: 'technik', regeln: [immer()] },
  { id: 'powerbank', name: 'Powerbank', kategorie: 'technik', regeln: [immer(1, 'Strom für unterwegs')], hinweis: `Bei Flugreisen gehört sie ins Handgepäck, nie in den Koffer. ${SICHERHEIT}` },
  { id: 'kopfhoerer', name: 'Kopfhörer', kategorie: 'technik', regeln: [immer()] },
  { id: 'reiseadapter', name: 'Reiseadapter', kategorie: 'technik', regeln: [immer(1, 'Je nach Reiseland nötig')], hinweis: 'Steckertyp des Reiselands prüfen.' },
  { id: 'lesestoff', name: 'Buch oder E-Reader', kategorie: 'technik', regeln: [immer()] },
  { id: 'kamera', name: 'Kamera mit Speicherkarte und Ladegerät', kategorie: 'technik', regeln: [stadt, wandern, strand] },
  { id: 'stirnlampe', name: 'Stirnlampe mit Ersatzbatterien', kategorie: 'technik', regeln: [camping, wandern] },
  { id: 'mehrfachsteckdose', name: 'Mehrfachsteckdose', kategorie: 'technik', regeln: [fewo] },
  { id: 'laptop', name: 'Laptop mit Netzteil', kategorie: 'technik', regeln: [business] },
  { id: 'headset', name: 'Headset', kategorie: 'technik', regeln: [business] },
  { id: 'sportuhr', name: 'Sportuhr mit Ladekabel', kategorie: 'technik', regeln: [sport] },

  // ───────────── Aktivitäten ─────────────
  { id: 'tagesrucksack', name: 'Tagesrucksack', kategorie: 'aktivitaeten', regeln: [immer(1, 'Für Ausflüge'), wandern, stadt] },
  { id: 'trinkflasche', name: 'Trinkflasche', kategorie: 'aktivitaeten', regeln: [immer(1, 'Für unterwegs'), mit(wandern, 2)], hinweis: 'Im Flugzeug leer durch die Sicherheitskontrolle nehmen.' },
  { id: 'taschenmesser', name: 'Taschenmesser', kategorie: 'aktivitaeten', regeln: [camping, wandern], nichtWenn: NUR_HANDGEPAECK, hinweis: 'Bei Flugreisen nur ins Aufgabegepäck.' },
  { id: 'strandtuch', name: 'Strandtuch', kategorie: 'aktivitaeten', regeln: [mit(strand, dauer({ jeTage: 7, max: 2 }))] },
  { id: 'strandtasche', name: 'Strandtasche', kategorie: 'aktivitaeten', regeln: [strand] },
  { id: 'badeschuhe', name: 'Badeschuhe oder Badeschlappen', kategorie: 'aktivitaeten', regeln: [strand, camping] },
  { id: 'schnorchel', name: 'Schnorchel und Taucherbrille', kategorie: 'aktivitaeten', regeln: [strand] },
  { id: 'handyhuelle-wasserdicht', name: 'Wasserdichte Handyhülle', kategorie: 'aktivitaeten', regeln: [strand] },
  { id: 'nassbeutel', name: 'Beutel für nasse Sachen', kategorie: 'aktivitaeten', regeln: [strand, sport] },
  { id: 'strandspiel', name: 'Strandspiel oder Ball', kategorie: 'aktivitaeten', regeln: [strand] },
  { id: 'sonnenschirm', name: 'Sonnenschirm oder Strandmuschel', kategorie: 'aktivitaeten', regeln: [strandAuto] },
  { id: 'wanderschuhe', name: 'Wanderschuhe', kategorie: 'aktivitaeten', regeln: [wandern] },
  { id: 'wandersocken', name: 'Wandersocken (Paar)', kategorie: 'aktivitaeten', regeln: [mit(wandern, dauer({ jeTage: 2, max: 5, maxMitWaschen: 3 }))] },
  { id: 'wanderhose', name: 'Wanderhose', kategorie: 'aktivitaeten', regeln: [mit(wandern, dauer({ jeTage: 5, max: 2 }))] },
  { id: 'funktionsshirts', name: 'Funktionsshirts', kategorie: 'aktivitaeten', regeln: [wandern, ski, sport].map((r) => mit(r, dauer({ jeTage: 2, max: 5, maxMitWaschen: 3 }))) },
  { id: 'wanderstoecke', name: 'Wanderstöcke', kategorie: 'aktivitaeten', regeln: [wandern], nichtWenn: NUR_HANDGEPAECK },
  { id: 'wanderkarte', name: 'Wanderkarte oder Offline-Karte', kategorie: 'aktivitaeten', regeln: [wandern] },
  { id: 'rucksack-regenhuelle', name: 'Regenhülle für den Rucksack', kategorie: 'aktivitaeten', regeln: [wandern] },
  { id: 'proviantdose', name: 'Brotdose', kategorie: 'aktivitaeten', regeln: [wandern] },
  { id: 'skijacke', name: 'Skijacke', kategorie: 'aktivitaeten', regeln: [ski] },
  { id: 'skihose', name: 'Skihose', kategorie: 'aktivitaeten', regeln: [ski] },
  { id: 'skihandschuhe', name: 'Skihandschuhe', kategorie: 'aktivitaeten', regeln: [ski] },
  { id: 'skisocken', name: 'Skisocken (Paar)', kategorie: 'aktivitaeten', regeln: [mit(ski, dauer({ jeTage: 2, max: 5, maxMitWaschen: 3 }))] },
  { id: 'skihelm', name: 'Skihelm', kategorie: 'aktivitaeten', regeln: [ski] },
  { id: 'skibrille', name: 'Skibrille', kategorie: 'aktivitaeten', regeln: [ski] },
  { id: 'schlauchtuch', name: 'Schlauchtuch', kategorie: 'aktivitaeten', regeln: [ski] },
  { id: 'rueckenprotektor', name: 'Rückenprotektor', kategorie: 'aktivitaeten', regeln: [ski] },
  { id: 'skiausruestung', name: 'Ski, Stöcke und Skischuhe', kategorie: 'aktivitaeten', regeln: [ski], nichtWenn: NUR_HANDGEPAECK, hinweis: 'Alternativ vor Ort leihen. Bei Flugreisen als Sportgepäck anmelden.' },
  { id: 'skipass', name: 'Skipass', kategorie: 'aktivitaeten', regeln: [ski] },
  { id: 'reisefuehrer', name: 'Reiseführer', kategorie: 'aktivitaeten', regeln: [stadt] },
  { id: 'eintrittskarten', name: 'Eintrittskarten und Reservierungen', kategorie: 'aktivitaeten', regeln: [stadt] },
  { id: 'ermaessigungsausweise', name: 'Ausweise für Ermäßigungen', kategorie: 'aktivitaeten', regeln: [stadt] },
  { id: 'einkaufsbeutel', name: 'Faltbarer Einkaufsbeutel', kategorie: 'aktivitaeten', regeln: [stadt, fewo] },
  { id: 'sportschuhe', name: 'Sportschuhe', kategorie: 'aktivitaeten', regeln: [sport] },
  { id: 'sporthosen', name: 'Sporthosen', kategorie: 'aktivitaeten', regeln: [mit(sport, dauer({ jeTage: 3, max: 4, maxMitWaschen: 2 }))] },
  { id: 'sportsocken', name: 'Sportsocken (Paar)', kategorie: 'aktivitaeten', regeln: [mit(sport, dauer({ jeTage: 2, max: 5, maxMitWaschen: 3 }))] },
  { id: 'sporthandtuch', name: 'Sporthandtuch', kategorie: 'aktivitaeten', regeln: [sport] },
  { id: 'visitenkarten', name: 'Visitenkarten', kategorie: 'aktivitaeten', regeln: [business] },
  { id: 'notizbuch', name: 'Notizbuch und Stift', kategorie: 'aktivitaeten', regeln: [business] },
  { id: 'spiele', name: 'Kartenspiel oder Gesellschaftsspiel', kategorie: 'aktivitaeten', regeln: [fewo, camping] },

  // ───────────── Transport ─────────────
  { id: 'waeschebeutel', name: 'Beutel für Schmutzwäsche', kategorie: 'transport', regeln: [immer()] },
  { id: 'reisesnacks', name: 'Snacks für die Reise', kategorie: 'transport', regeln: [immer(1, 'Für die An- und Abreise')] },
  { id: 'grundvorrat', name: 'Kaffee, Tee, Salz, Öl und Gewürze', kategorie: 'transport', regeln: [regel({ unterkunft: ['ferienwohnung', 'camping'] }, 'Du versorgst dich selbst')], hinweis: 'Bei Nicht-EU-Zielen Einfuhrregeln für Lebensmittel prüfen.' },
  { id: 'fluessigkeitsbeutel', name: 'Durchsichtiger Beutel für Flüssigkeiten', kategorie: 'transport', regeln: [flug], hinweis: FLUESSIG },
  { id: 'reisefluessigkeiten', name: 'Leere Reisefläschchen zum Abfüllen', kategorie: 'transport', regeln: [regel({ gepaeck: ['handgepaeck'] }, 'Du reist nur mit Handgepäck', 4)], hinweis: FLUESSIG },
  { id: 'wechselkleidung-handgepaeck', name: 'Wechselkleidung im Handgepäck', kategorie: 'transport', regeln: [regel({ gepaeck: ['aufgabegepaeck'] }, 'Falls der Koffer verspätet ankommt')] },
  { id: 'kofferanhaenger', name: 'Kofferanhänger mit Kontaktdaten', kategorie: 'transport', regeln: [regel({ gepaeck: ['aufgabegepaeck'] }, 'Du gibst Gepäck auf')] },
  { id: 'kofferwaage', name: 'Kofferwaage', kategorie: 'transport', regeln: [regel({ gepaeck: ['aufgabegepaeck'] }, 'Du gibst Gepäck auf')] },
  { id: 'nackenkissen', name: 'Nackenkissen', kategorie: 'transport', regeln: [flug] },
  { id: 'schlafmaske', name: 'Schlafmaske und Ohrstöpsel', kategorie: 'transport', regeln: [flug, hotel] },
  { id: 'warnwesten', name: 'Warnwesten', kategorie: 'transport', regeln: [mit(auto, 2)], hinweis: `Eine pro Person, griffbereit im Innenraum. ${VERKEHR}` },
  { id: 'verbandkasten', name: 'Warndreieck und Verbandkasten', kategorie: 'transport', regeln: [auto], hinweis: `Ablaufdatum des Verbandkastens prüfen. ${VERKEHR}` },
  { id: 'handyhalterung', name: 'Handyhalterung und Ladegerät fürs Auto', kategorie: 'transport', regeln: [auto] },
  { id: 'parkscheibe', name: 'Parkscheibe und Kleingeld', kategorie: 'transport', regeln: [auto] },
  { id: 'eiskratzer', name: 'Eiskratzer und Schneebesen', kategorie: 'transport', regeln: [regel({ transport: ['auto'], wetter: ['kalt', 'schnee'] }, 'Autofahrt bei Kälte')] },
  { id: 'scheibenfrostschutz', name: 'Scheibenfrostschutz', kategorie: 'transport', regeln: [regel({ transport: ['auto'], wetter: ['kalt', 'schnee'] }, 'Autofahrt bei Kälte')] },
  { id: 'autodecke', name: 'Warme Decke fürs Auto', kategorie: 'transport', regeln: [regel({ transport: ['auto'], wetter: ['kalt', 'schnee'] }, 'Bei Stau oder Panne in der Kälte')] },
  { id: 'schneeketten', name: 'Schneeketten', kategorie: 'transport', regeln: [regel({ transport: ['auto'], wetter: ['schnee'] }, 'Autofahrt bei Schnee')], hinweis: VERKEHR },
  { id: 'sonnenschutz-auto', name: 'Sonnenschutz für die Autoscheibe', kategorie: 'transport', regeln: [regel({ transport: ['auto'], wetter: ['heiss'] }, 'Autofahrt bei Hitze')] },

  // ───────────── Camping ─────────────
  { id: 'zelt', name: 'Zelt mit Unterlage, Heringen, Leinen und Hammer', kategorie: 'camping', regeln: [camping], hinweis: `Heringe sind im Handgepäck oft nicht erlaubt. ${SICHERHEIT}` },
  { id: 'schlafsack', name: 'Schlafsack', kategorie: 'camping', regeln: [camping], hinweis: 'Temperaturbereich mit den Nachtwerten vergleichen.' },
  { id: 'isomatte', name: 'Isomatte oder Luftmatratze', kategorie: 'camping', regeln: [camping] },
  { id: 'campingkissen', name: 'Reisekissen', kategorie: 'camping', regeln: [camping] },
  { id: 'gaskocher', name: 'Gaskocher', kategorie: 'camping', regeln: [camping], nichtWenn: FLUGREISE },
  { id: 'gaskartusche', name: 'Gaskartuschen', kategorie: 'camping', regeln: [mit(camping, dauer({ jeTage: 5, max: 4 }))], nichtWenn: FLUGREISE, hinweis: 'Sicher und nicht in der Hitze lagern.' },
  { id: 'kocher-vor-ort', name: 'Kocher und Gas vor Ort kaufen', kategorie: 'camping', regeln: [regel({ unterkunft: ['camping'], transport: ['flugzeug'] }, 'Gaskocher und Gaskartuschen kommen bei Flugreisen nicht ins Gepäck')], hinweis: `Verkaufsstellen am Zielort vorab heraussuchen. ${SICHERHEIT}` },
  { id: 'feuerzeug', name: 'Feuerzeug oder Streichhölzer', kategorie: 'camping', regeln: [camping], nichtWenn: FLUGREISE },
  { id: 'kochtopf', name: 'Campingtopf und Pfanne', kategorie: 'camping', regeln: [camping] },
  { id: 'campinggeschirr', name: 'Teller, Schüssel und Becher', kategorie: 'camping', regeln: [camping] },
  { id: 'campingbesteck', name: 'Campingbesteck und Dosenöffner', kategorie: 'camping', regeln: [camping], hinweis: 'Messer dürfen nicht ins Handgepäck.' },
  { id: 'zeltreparatur', name: 'Reparaturset und Klebeband', kategorie: 'camping', regeln: [camping] },
  { id: 'campingtisch', name: 'Campingtisch und Stühle', kategorie: 'camping', regeln: [campingAuto] },
  { id: 'kuehlbox', name: 'Kühlbox', kategorie: 'camping', regeln: [campingAuto] },
  { id: 'wasserkanister', name: 'Wasserkanister', kategorie: 'camping', regeln: [campingAuto] },
  { id: 'cee-kabel', name: 'Stromkabel mit CEE-Adapter', kategorie: 'camping', regeln: [campingAuto] },
  { id: 'tarp', name: 'Tarp oder Vorzelt', kategorie: 'camping', regeln: [campingAuto] },

  // ───────────── Vor der Abreise ─────────────
  { id: 'einreise-pruefen', name: 'Einreisebestimmungen prüfen', kategorie: 'vor-der-abreise', regeln: [immer(1, 'Vorgaben können sich kurzfristig ändern')], hinweis: EINREISE },
  { id: 'offline-karten', name: 'Karten und Tickets offline speichern', kategorie: 'vor-der-abreise', regeln: [immer()] },
  { id: 'geraete-laden', name: 'Alle Geräte aufladen', kategorie: 'vor-der-abreise', regeln: [immer()] },
  { id: 'kuehlschrank-leeren', name: 'Kühlschrank leeren und Müll rausbringen', kategorie: 'vor-der-abreise', regeln: [immer()] },
  { id: 'fenster-schliessen', name: 'Fenster schließen und Haustür abschließen', kategorie: 'vor-der-abreise', regeln: [immer()] },
  { id: 'stecker-ziehen', name: 'Elektrogeräte ausschalten und Heizung herunterdrehen', kategorie: 'vor-der-abreise', regeln: [immer()] },
  { id: 'pflanzen-post', name: 'Pflanzen, Briefkasten und Ersatzschlüssel regeln', kategorie: 'vor-der-abreise', regeln: [regel({ mindestTage: 5 }, 'Du bist mehrere Tage weg')] },
  { id: 'online-check-in', name: 'Online einchecken', kategorie: 'vor-der-abreise', regeln: [flug] },
  { id: 'gepaeckregeln', name: 'Gepäckmaße und Gewicht der Airline prüfen', kategorie: 'vor-der-abreise', regeln: [flug], hinweis: SICHERHEIT },
  { id: 'anfahrt-flughafen', name: 'Anfahrt zum Flughafen planen', kategorie: 'vor-der-abreise', regeln: [flug] },
  { id: 'auto-check', name: 'Tanken oder laden, Reifendruck, Öl und Wischwasser prüfen', kategorie: 'vor-der-abreise', regeln: [auto] },
  { id: 'maut', name: 'Maut, Vignette, Fähre und Umweltzonen klären', kategorie: 'vor-der-abreise', regeln: [auto], hinweis: VERKEHR },
  { id: 'winterreifen', name: 'Winterreifen prüfen', kategorie: 'vor-der-abreise', regeln: [regel({ transport: ['auto'], wetter: ['kalt', 'schnee'] }, 'Autofahrt bei Kälte')], hinweis: VERKEHR },
  { id: 'schluesseluebergabe', name: 'Schlüsselübergabe und Ausstattung klären', kategorie: 'vor-der-abreise', regeln: [fewo], hinweis: 'Nach Bettwäsche, Handtüchern und Endreinigung fragen.' },
  { id: 'zelt-testen', name: 'Zelt probeweise aufbauen', kategorie: 'vor-der-abreise', regeln: [camping] },
]
