// Vorrat für Kopfkino: je Stufe 30 Begriffe. Stufe 1 bringt 1 Punkt, Stufe 3 bringt 3 Punkte.
import { shuffle } from './logic';

export type Way = 'mime' | 'talk' | 'draw';
export type Level = 1 | 2 | 3;
/** Eine Karte: drei Begriffe zur Wahl und je Art vielleicht eine Extra-Regel. */
export type Idea = { words: readonly [string, string, string]; twists: Partial<Record<Way, string>> };
type Levels = readonly [readonly string[], readonly string[], readonly string[]];

export const IDEAS: Record<'normal' | 'spicy', Levels> = {
  normal: [
    ['Zähneputzen', 'Regenschirm', 'Pinguin', 'Angeln', 'Pizza', 'Friseur', 'Schaukel', 'Elefant', 'Brille', 'Duschen', 'Gitarre', 'Schneemann', 'Boxen', 'Kerze', 'Roller', 'Affe', 'Bügeln', 'Koffer', 'Golf', 'Hubschrauber', 'Schlange', 'Staubsauger', 'Tennis', 'Baby', 'Leiter', 'Niesen', 'Krone', 'Schwimmen', 'Handschuh', 'Känguru'],
    ['Achterbahn', 'Türsteher', 'Muskelkater', 'Selfie-Stick', 'Schlafwandeln', 'Rolltreppe', 'Zahnarzt', 'Seekrank', 'Fahrprüfung', 'Flohmarkt', 'Schluckauf', 'Escape Room', 'Tiefkühlpizza', 'Vogelscheuche', 'Sicherheitskontrolle', 'Stau', 'Sonnenbrand', 'Fitnessstudio', 'Hochzeitstorte', 'Funkloch', 'Verstecken', 'Luftgitarre', 'Drehtür', 'Wackelpudding', 'Paparazzi', 'Kellner', 'Campingplatz', 'Eisprinzessin', 'Marionette', 'Wasserrutsche'],
    ['Schwarzfahren', 'Lampenfieber', 'Zeitumstellung', 'Fremdschämen', 'Schadenfreude', 'Ohrwurm', 'Heimweh', 'Bürokratie', 'Schwerkraft', 'Winterschlaf', 'Klimaanlage', 'Eifersucht', 'Déjà-vu', 'Jetlag', 'Steuererklärung', 'Fernbeziehung', 'Aberglaube', 'Warteschleife', 'Doppelgänger', 'Frühjahrsputz', 'Kurzschluss', 'Notlüge', 'Tapetenwechsel', 'Bauchgefühl', 'Midlife-Crisis', 'Sommerloch', 'Kettenreaktion', 'Gruppenzwang', 'Langeweile', 'Inflation'],
  ],
  spicy: [
    ['Kuss', 'Bikini', 'Flirten', 'Kondom', 'Massage', 'Knutschfleck', 'String-Tanga', 'Whirlpool', 'Zwinkern', 'Unterhose', 'Zungenkuss', 'Handschellen', 'Dekolleté', 'Muskeln', 'Oben ohne', 'Tinder', 'Kuscheln', 'Netzstrumpfhose', 'Erdbeeren mit Sahne', 'Sauna', 'Luftkuss', 'Nacktbaden', 'Strapse', 'Schmetterlinge im Bauch', 'Popo', 'High Heels', 'Romantisches Dinner', 'BH öffnen', 'Parfum', 'Wasserbett'],
    ['Striptease', 'One-Night-Stand', 'Vibrator', 'FKK-Strand', 'Lapdance', 'Vorspiel', 'Dirty Talk', 'Walk of Shame', 'Dessous', 'Seitensprung', 'Poledance', 'Gleitgel', 'Viagra', 'Nacktfoto', 'Rollenspiel', 'Morgenlatte', 'Sexshop', 'Augenbinde', 'Flotter Dreier', 'Missionarsstellung', 'Freundschaft Plus', 'Quickie', 'Kamasutra', 'Körbchengröße', 'Bettgeflüster', 'Intimrasur', 'Strip-Poker', 'Pornodarsteller', 'Löffelchenstellung', 'Ins falsche Zimmer platzen'],
    ['Vorgetäuschter Höhepunkt', 'Swingerclub', 'Domina', 'Liebeskugeln', 'Fußfetisch', 'Tantra', 'Telefonsex', 'Sex im Auto', 'Mile High Club', 'Latexanzug', 'Schlechtester Sex aller Zeiten', 'Samenbank', 'Gerissenes Kondom', 'Erogene Zone', 'Offene Beziehung', 'Aphrodisiakum', 'Peitsche', 'Libido', 'Von den Nachbarn gehört werden', 'Aktmodell', 'Beckenbodentraining', 'Bodypainting', 'Sexting an die falsche Person', 'Exhibitionist', 'Stellungswechsel', 'Kopfkino', 'Safeword', 'Verführung', 'Sex am Strand', 'Orgie'],
  ],
};

/** Extra-Regeln je Art. Wer sie annimmt, bekommt einen Punkt mehr. */
export const TWISTS: Record<Way, readonly string[]> = {
  mime: ['Nur im Sitzen', 'Nur mit einer Hand', 'In Zeitlupe', 'Mit geschlossenen Augen', 'Ohne die Hände', 'Auf einem Bein', 'Ohne das Gesicht zu verziehen', 'Mit dem Rücken zu den anderen'],
  talk: ['Nur flüstern', 'Mit höchstens fünf Wörtern', 'Alles singen', 'Mit italienischem Akzent', 'Nur Fragen stellen', 'Wie eine Durchsage am Bahnhof', 'Ohne zu lachen', 'Mit zugehaltener Nase'],
  draw: ['Mit der schwachen Hand', 'Ohne den Finger abzusetzen', 'Mit geschlossenen Augen', 'Nur gerade Striche', 'Nur Kreise', 'Mit dem kleinen Finger'],
};
/** Etwa jede dritte Art hat eine Extra-Regel. */
const TWIST_CHANCE = 1 / 3;

/** Zieht Karten, ohne einen Begriff zu wiederholen, bis alle dran waren. */
export function ideaDeck(levels: Levels, random: () => number = Math.random) {
  const piles: string[][] = levels.map(() => []);
  const next = (i: number) => {
    if (!piles[i].length) piles[i] = shuffle(levels[i], random);
    return piles[i].pop()!;
  };
  return (): Idea => {
    const twists: Idea['twists'] = {};
    for (const way of Object.keys(TWISTS) as Way[]) {
      if (random() < TWIST_CHANCE) twists[way] = TWISTS[way][Math.floor(random() * TWISTS[way].length)];
    }
    return { words: [next(0), next(1), next(2)], twists };
  };
}

export const ideaPoints = (level: Level, twist?: string) => level + (twist ? 1 : 0);
