// Themen und ihre Vorräte an Vorschlägen für jede Challenge. Die Fragen der Sidequests stehen in sidequests.ts.
import type { SFSymbol } from 'sf-symbols-typescript';

import { mixed } from './seed';

/** Kennungen werden gespeichert: nicht umbenennen. */
export const THEMES = [
  { id: 'mix', title: 'Bunter Mix', text: 'Jedes Mal eine neue Überraschung', symbol: 'shuffle' },
  { id: 'food', title: 'Schlemmen', text: 'Kosten, tauschen und um den letzten Bissen streiten', symbol: 'fork.knife' },
  // Hieß früher „Typisch Italien“.
  { id: 'italy', title: 'Abenteuer', text: 'Bluffen, spionieren und Mut beweisen', symbol: 'map.fill' },
  { id: 'party', title: 'Partynacht', text: 'Tanzen, anstoßen und alle mitreißen', symbol: 'party.popper.fill' },
  { id: 'show', title: 'Großes Kino', text: 'Drama, Starallüren und legendäre Auftritte', symbol: 'theatermasks.fill' },
  { id: 'friends', title: 'Beste Freunde', text: 'Insider, Geständnisse und viele Lacher', symbol: 'heart.fill' },
] as const satisfies readonly { id: string; title: string; text: string; symbol: SFSymbol }[];

export type ThemeId = (typeof THEMES)[number]['id'];
export type Themed = Exclude<ThemeId, 'mix'>;

/** Wofür es Themen gibt: alle Challenges und beide Sidequests. */
export const TOPICS = [
  { id: 'mission', title: 'Geheimmission' },
  { id: 'object', title: 'Paranoia' },
  { id: 'word', title: 'Tabu' },
  { id: 'race', title: 'The Race' },
  { id: 'final', title: 'Finale' },
  { id: 'who', title: 'Wer von uns …?' },
  { id: 'wisdom', title: 'Lebensweisheiten' },
] as const;
export type Topic = (typeof TOPICS)[number]['id'];

/** `trip`: ein Thema für die ganze Quest. `challenge`: eines je Challenge. `player`: Wer dran ist, wählt jedes Mal selbst. */
export type ThemeMode = 'trip' | 'challenge' | 'player';
export type ThemeSetting = { mode: ThemeMode; trip: ThemeId; each: Partial<Record<Topic, ThemeId>> };

export const DEFAULT_THEMES: ThemeSetting = { mode: 'trip', trip: 'mix', each: {} };

export const isTheme = (id: unknown): id is ThemeId => THEMES.some((t) => t.id === id);
export const themeInfo = (id: ThemeId) => THEMES.find((t) => t.id === id)!;

/** Das festgelegte Thema. undefined = wer dran ist, wählt selbst. */
export const themeFor = ({ mode, trip, each }: ThemeSetting, topic: Topic): ThemeId | undefined =>
  mode === 'player' ? undefined : mode === 'trip' ? trip : (each[topic] ?? 'mix');

/** Gespeicherte oder geteilte Einstellung. Unbrauchbares wird zum Standard. */
export function parseThemes(raw: unknown): ThemeSetting {
  const { mode, trip, each } = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const entries = typeof each === 'object' && each !== null ? (each as Record<string, unknown>) : {};
  return {
    mode: mode === 'challenge' || mode === 'player' ? mode : 'trip',
    trip: isTheme(trip) ? trip : 'mix',
    each: Object.fromEntries(TOPICS.filter(({ id }) => isTheme(entries[id])).map(({ id }) => [id, entries[id]])),
  };
}

/**
 * Missionen je Thema; „Bunter Mix“ steht in content.ts. Leicht: Platz 1–6 für die ersten Tage, 7–12 für den letzten,
 * 13–18 für zusätzliche Runden. Mittel und schwer: je eine pro Platz.
 */
export const THEME_MISSIONS: Record<Themed, { easy: readonly string[]; medium: readonly string[]; hard: readonly string[] }> = {
  food: {
    easy: [
      'Bring jemanden dazu, dich von seinem Teller kosten zu lassen, ohne direkt darum zu bitten.',
      'Lass dir von jemandem ausführlich erklären, wie man Nudeln kocht.',
      'Bring jemanden dazu, dir den Unterschied zwischen zwei Nudelsorten zu beschreiben.',
      'Bring jemanden dazu, dir ein Stück Brot zu reichen, das näher bei dir liegt als bei ihm.',
      'Lass dir von jemandem das perfekte Frühstück beschreiben und stell mindestens fünf Rückfragen.',
      'Bring jemanden dazu, an deinem Getränk zu riechen und zu sagen, was darin ist.',
      'Bring jemanden dazu, das beste Essen seines Lebens zu küren und seine Wahl zu begründen.',
      'Bring jemanden dazu, dir beim Kaffee den Zucker umzurühren.',
      'Bring jemanden dazu, dir eine Süßigkeit zu schenken.',
      'Bring jemanden dazu, eine Zutat zu nennen, die er niemals essen würde, und versuch dann, ihn umzustimmen.',
      'Bring jemanden dazu, für dich zu bestellen, obwohl du selbst könntest.',
      'Bring jemanden dazu, mit dir auf ein Stück Brot anzustoßen.',
      'Bring jemanden dazu, ein Gericht mit nur drei Wörtern zu beschreiben.',
      'Bring jemanden dazu, dir sein liebstes Rezept zu verraten.',
      'Bring jemanden dazu, dir die Serviette zurechtzulegen.',
      'Bring jemanden dazu, eine Pizza zu erfinden und ihr einen Namen zu geben.',
      'Bring jemanden dazu, eine Tasse mit beiden Händen zu halten, so wie du.',
      'Bring jemanden dazu, dir zu sagen, welches Gemüse du wärst.',
    ],
    medium: [
      'Bring zwei Leute dazu, über die einzig richtige Reihenfolge beim Frühstück zu streiten.',
      'Bring zwei Leute dazu, etwas zu kosten, das du mit einem erfundenen Fachwort angepriesen hast.',
      'Erfinde eine Tischregel und bring zwei Leute dazu, sich ein ganzes Essen lang daran zu halten.',
      'Bring drei Leute dazu, ihr Essen zu fotografieren, bevor jemand einen Bissen nimmt.',
      'Überzeuge zwei Leute getrennt davon, dass ein ganz normales Lebensmittel gerade der große Trend ist.',
      'Bring zwei Leute dazu, untereinander ihr Essen oder ihr Getränk zu tauschen.',
    ],
    hard: [
      'Lass dir von einem Kellner etwas empfehlen und bring die ganze Gruppe dazu, davon zu kosten.',
      'Bring die ganze Gruppe dazu, gleichzeitig den ersten Bissen zu nehmen.',
      'Bring jemanden dazu, vor allen eine Restaurantkritik über ein Glas Wasser zu halten.',
      'Bring einen Fremden dazu, euch sein Familienrezept oder sein liebstes Lokal zu verraten, während mindestens drei von euch zuhören.',
      'Bring vier Leute dazu, nacheinander denselben Bissen mit einer Note von 1 bis 10 zu bewerten.',
      'Bring die ganze Gruppe dazu, einem Gericht zu applaudieren.',
    ],
  },
  italy: {
    easy: [
      'Bring jemanden dazu, dir eine Mutprobe zu stellen, und rede dich dann heraus.',
      'Bring jemanden dazu, mit dir auf Zehenspitzen zu schleichen.',
      'Bring jemanden dazu, dir zu erklären, wie man einen Tag allein in der Wildnis übersteht.',
      'Bring jemanden dazu, sich mit dir hinter etwas zu verstecken.',
      'Bring jemanden dazu, mit dir ein Codewort für den Notfall auszumachen.',
      'Bring jemanden dazu, dir zu gestehen, was er als Kind angestellt hat.',
      'Bring jemanden dazu, dich ein paar Schritte zu führen, während du die Augen geschlossen hast.',
      'Bring jemanden dazu, dir seinen Fluchtplan für einen Zombieangriff zu verraten.',
      'Bring jemanden dazu, mit dir um etwas völlig Unwichtiges zu wetten.',
      'Bring jemanden dazu, dir einen Decknamen für einen Geheimauftrag zu geben.',
      'Bring jemanden dazu, mit dir eine Abkürzung zu nehmen, die keine ist.',
      'Bring jemanden dazu, dir recht zu geben, dass sich hier jemand verdächtig benimmt.',
      'Bring jemanden dazu, dir drei Dinge zu nennen, die er auf eine einsame Insel mitnimmt.',
      'Bring jemanden dazu, mit dir etwas zu suchen, das es gar nicht gibt.',
      'Bring jemanden dazu, eine völlig sinnlose Nachricht an jemand anderen weiterzugeben.',
      'Bring jemanden dazu, wie ein wildes Tier zu brüllen, und sei es nur geflüstert.',
      'Bring jemanden dazu, mit dir ein Wettrennen über höchstens zehn Schritte zu machen.',
      'Bring jemanden dazu, dir von seinem spektakulärsten Sturz zu erzählen.',
    ],
    medium: [
      'Versteck einen Gegenstand und bring zwei Leute dazu, nach ihm zu suchen.',
      'Erfinde eine Legende über den Ort, an dem ihr gerade seid, und bring zwei Leute dazu, sie zu glauben.',
      'Bring drei Leute dazu, im Gänsemarsch hinter dir herzugehen.',
      'Bring zwei Leute dazu, in einer Disziplin gegeneinander anzutreten, die du gerade erfunden hast.',
      'Mach mit zwei Leuten getrennt dasselbe Geheimzeichen aus, bis sie es untereinander verwenden.',
      'Bring zwei Leute dazu, dir bei einem geheimen Plan zu helfen, den du ihnen nie ganz erklärst.',
    ],
    hard: [
      'Bring einen Fremden dazu, euch einen Geheimtipp für die Gegend zu verraten, während mindestens drei von euch zuhören.',
      'Bring die ganze Gruppe dazu, für ein Foto wie Actionhelden zu posieren.',
      'Bring jemanden dazu, vor allen eine Heldengeschichte zu erzählen, in der du die Hauptrolle spielst.',
      'Bring die ganze Gruppe dazu, sich gleichzeitig zu ducken.',
      'Bring die ganze Gruppe dazu, dir auf einem Umweg zu folgen, den nur du für richtig hältst.',
      'Bring vier Leute dazu, einem Geheimbund beizutreten, den du gerade gegründet hast, samt feierlichem Eid.',
    ],
  },
  party: {
    easy: [
      'Bring jemanden dazu, dir seine peinlichste Partygeschichte zu verraten.',
      'Bring jemanden dazu, mitten im Gespräch von fünf herunterzuzählen.',
      'Lass dir von jemandem Glück für etwas wünschen, das gar nicht ansteht.',
      'Bring jemanden dazu, dir einen Tanzschritt beizubringen.',
      'Bring jemanden dazu, mit dir auf etwas völlig Belangloses anzustoßen.',
      'Bring jemanden dazu, dir ein Lied für eine Partyliste vorzuschlagen, und lehn die ersten zwei ab.',
      'Bring jemanden dazu, dir sein Motto für den heutigen Abend zu verraten.',
      'Bring jemanden dazu, dir etwas zu schenken, das Glück bringen soll.',
      'Bring jemanden dazu, dir zum Geburtstag zu gratulieren, obwohl du keinen hast.',
      'Bring jemanden dazu, die letzte Woche in einem einzigen Satz zusammenzufassen.',
      'Bring jemanden dazu, dir wie ein Wahrsager die Zukunft vorherzusagen.',
      'Bring jemanden dazu, sich von dir zu verabschieden, obwohl ihr beide bleibt.',
      'Bring jemanden dazu, im Takt zu einer Musik zu nicken, die nur du summst.',
      'Bring jemanden dazu, dir ein Kompliment für dein Partyoutfit zu machen.',
      'Bring jemanden dazu, einen Trinkspruch auf eine Jahreszeit auszubringen.',
      'Bring jemanden dazu, ein Feuerwerk mit dem Mund nachzumachen.',
      'Bring jemanden dazu, dir drei Dinge zu nennen, die auf keiner Party fehlen dürfen.',
      'Bring jemanden dazu, dir ein High-Five für gar nichts zu geben.',
    ],
    medium: [
      'Bring zwei Leute dazu, sich für heute noch etwas Verrücktes vorzunehmen.',
      'Erfinde einen Glücksbringer und bring zwei Leute dazu, ihn zu berühren.',
      'Bring drei Leute dazu, einen Countdown mitzuzählen, der zu nichts führt.',
      'Bring zwei Leute dazu, auf offener Straße kurz zu tanzen.',
      'Erfinde einen alten Partybrauch und bring zwei Leute dazu, ihn auszuprobieren.',
      'Bring zwei Leute dazu, darüber zu wetten, was als Nächstes passiert.',
    ],
    hard: [
      'Bring die ganze Gruppe dazu, gemeinsam laut zu jubeln, obwohl nichts passiert ist.',
      'Bring einen Fremden dazu, eurer ganzen Gruppe zuzujubeln oder zuzuprosten.',
      'Bring jemanden dazu, vor allen den Abend mit einer feierlichen Rede zu eröffnen.',
      'Bring vier Leute dazu, gleichzeitig zu klatschen, ohne das Wort Klatschen zu verwenden.',
      'Bring die ganze Gruppe dazu, sich an den Händen zu halten.',
      'Bring jemanden dazu, für die ganze Gruppe ein Lied anzustimmen, bei dem mindestens drei mitsingen.',
    ],
  },
  show: {
    easy: [
      'Bring jemanden dazu, ein Filmzitat zu sagen, ohne nach einem Zitat zu fragen.',
      'Bring jemanden dazu, mit verstellter Stimme zu sprechen.',
      'Lass dir von jemandem das Ende eines Films erzählen, den du kennst.',
      'Bring jemanden dazu, für dich in Zeitlupe zu gehen.',
      'Bring jemanden dazu, dir zu sagen, welcher Schauspieler dich im Film spielen sollte.',
      'Bring jemanden dazu, eine berühmte Person nachzumachen.',
      'Bring jemanden dazu, eurer Gruppe einen Filmtitel zu geben.',
      'Bring jemanden dazu, sich wie nach einem Auftritt zu verbeugen.',
      'Bring jemanden dazu, dir eine Szene von heute noch einmal vorzuspielen.',
      'Bring jemanden dazu, dir ein Autogramm zu geben.',
      'Bring jemanden dazu, für ein Foto traurig zu schauen.',
      'Bring jemanden dazu, dir eine Dankesrede in höchstens drei Sätzen zu halten.',
      'Bring jemanden dazu, eine Titelmelodie zu summen.',
      'Bring jemanden dazu, ein Selbstgespräch zu führen.',
      'Bring jemanden dazu, dir zu zeigen, wie man auf Kommando lacht.',
      'Bring jemanden dazu, ein Geräusch für eine Tür zu machen.',
      'Bring jemanden dazu, dir seinen Künstlernamen zu verraten.',
      'Bring jemanden dazu, dich wie ein Moderator anzukündigen.',
    ],
    medium: [
      'Bring zwei Leute dazu, eine kurze Filmszene nachzuspielen.',
      'Tu so, als würde euch eine versteckte Kamera filmen, bis zwei Leute danach suchen.',
      'Bring zwei Leute dazu, sich über den besten Film aller Zeiten zu streiten.',
      'Sprich mit zwei Leuten getrennt über eine Serie, die es nicht gibt, bis beide so tun, als hätten sie davon gehört.',
      'Bring zwei Leute dazu, einen fremden Passanten leise zu synchronisieren.',
      'Bring drei Leute dazu, gemeinsam wie auf einem Filmplakat zu posieren.',
    ],
    hard: [
      'Bring die ganze Gruppe dazu, fünf Sekunden lang einzufrieren.',
      'Bring jemanden dazu, vor allen den Wetterbericht wie im Fernsehen zu sprechen.',
      'Spiel eine kleine Szene so überzeugend, dass dich mindestens zwei Leute trösten oder dir gratulieren.',
      'Bring einen Fremden dazu, für euch „Action!“ zu rufen.',
      'Bring vier Leute dazu, nacheinander je einen Satz zu derselben erfundenen Geschichte beizutragen.',
      'Bring jemanden dazu, vor mindestens drei Zuschauern ein ganzes Lied pantomimisch darzustellen.',
    ],
  },
  friends: {
    easy: [
      'Bring jemanden dazu, dir zu erzählen, wie ihr euch kennengelernt habt, obwohl du dabei warst.',
      'Bring jemanden dazu, dir drei gute Eigenschaften von dir aufzuzählen.',
      'Bring jemanden dazu, dich zu umarmen, ohne danach zu fragen.',
      'Bring jemanden dazu, dir ein altes Foto auf seinem Handy zu zeigen.',
      'Bring jemanden dazu, mit dir einen geheimen Handschlag zu erfinden.',
      'Bring jemanden dazu, dir ein Geheimnis über sich zu verraten, das harmlos ist.',
      'Bring jemanden dazu, dir ein gemeinsames Abenteuer zu versprechen.',
      'Bring jemanden dazu, dir zu sagen, was er von dir gelernt hat.',
      'Bring jemanden dazu, ein Foto von euch beiden zu machen, ohne es selbst vorzuschlagen.',
      'Bring jemanden dazu, dir seinen peinlichsten Moment mit der Gruppe zu verraten.',
      'Bring jemanden dazu, sich bei dir für etwas zu bedanken, das du gar nicht getan hast.',
      'Bring jemanden dazu, dir zu sagen, mit wem aus der Gruppe er eine Bank ausrauben würde.',
      'Bring jemanden dazu, dir einen Schulterklopfer zu geben.',
      'Bring jemanden dazu, dir seine Lieblingsfarbe zu verraten, und rate vorher zweimal falsch.',
      'Bring jemanden dazu, dir eine Kindheitserinnerung zu erzählen.',
      'Bring jemanden dazu, dir die Haare oder die Jacke zurechtzurichten.',
      'Bring jemanden dazu, dich um Rat zu fragen.',
      'Bring jemanden dazu, dir zu sagen, welches Tier am besten zu dir passt.',
    ],
    medium: [
      'Bring zwei Leute dazu, einander ein Kompliment zu machen.',
      'Erfinde einen Insiderwitz und bring zwei Leute dazu, darüber zu lachen, als wäre er alt.',
      'Bring zwei Leute dazu, dieselbe gemeinsame Erinnerung zu erzählen, ohne dass sie voneinander wissen.',
      'Gib jemandem einen neuen Spitznamen, den zwei weitere Leute übernehmen.',
      'Bring zwei Leute dazu, eine gemeinsame Geschäftsidee zu planen.',
      'Bring drei Leute dazu, dir getrennt voneinander zu sagen, wer aus der Gruppe am längsten auf einer Insel überlebt.',
    ],
    hard: [
      'Bring die ganze Gruppe zu einer Gruppenumarmung, ohne das Wort Umarmung zu sagen.',
      'Bring jemanden dazu, vor allen eine Lobrede auf eine andere Person zu halten.',
      'Bring einen Fremden dazu, zu raten, wie lange ihr euch alle schon kennt.',
      'Bring die ganze Gruppe dazu, einen gemeinsamen Schlachtruf zu verwenden.',
      'Bring mindestens vier Leute dazu, reihum ihren schönsten Moment des Tages zu nennen.',
      'Bring zwei Leute dazu, vor den anderen einen feierlichen Freundschaftsschwur abzulegen.',
    ],
  },
};

/** Vorschläge fürs Tabuwort. Jeder Platz sieht drei andere, damit nicht alle dasselbe nehmen. */
export const WORDS: Record<ThemeId, readonly string[]> = {
  mix: ['okay', 'super', 'eigentlich', 'genau', 'schnell', 'Handy', 'warum', 'kalt', 'müde', 'links', 'vielleicht', 'Foto', 'später', 'lustig', 'natürlich', 'Tasche', 'morgen', 'gleich'],
  food: ['Hunger', 'Pizza', 'Kaffee', 'lecker', 'trinken', 'Wasser', 'Pasta', 'bestellen', 'Durst', 'Käse', 'essen', 'Eis', 'Restaurant', 'Rechnung', 'satt', 'Brot', 'süß', 'Frühstück'],
  italy: ['los', 'Weg', 'suchen', 'finden', 'Plan', 'wohin', 'draußen', 'weit', 'Karte', 'mutig', 'Angst', 'Geheimnis', 'rennen', 'verlaufen', 'plötzlich', 'wetten', 'Mission', 'gefährlich'],
  party: ['Runde', 'Prost', 'feiern', 'Musik', 'Party', 'Mitternacht', 'tanzen', 'Glück', 'Drink', 'anstoßen', 'Uhr', 'heute', 'Abend', 'laut', 'Nacht', 'Stimmung', 'wach', 'Tanzfläche'],
  show: ['Film', 'Video', 'Kamera', 'Szene', 'Serie', 'Lied', 'Star', 'peinlich', 'witzig', 'spielen', 'Bild', 'Stimme', 'Action', 'krass', 'singen', 'schauen', 'verrückt', 'Ende'],
  friends: ['wir', 'alle', 'danke', 'gemeinsam', 'Freund', 'weißt du noch', 'lieb', 'Gruppe', 'typisch', 'zusammen', 'immer', 'lachen', 'früher', 'ehrlich', 'sorry', 'warten', 'bitte', 'Spaß'],
};

/** Drei Vorschläge für einen Platz. An einem Tag überschneiden sich zwei Plätze nie. */
export const wordsFor = (theme: ThemeId, player: number, day: number, seed = 0): string[] =>
  [0, 1, 2].map((i) => mixed(WORDS[theme], seed, `${theme}/words`)[(player * 3 + day * 7 + i) % WORDS[theme].length]);

export type Idea = { title: string; text: string };

/** Paranoia: das verfluchte Objekt und wie ihr es weitergebt. Es bleibt das ganze Spiel dasselbe. */
const OBJECTS: Record<ThemeId, readonly Idea[]> = {
  mix: [
    { title: 'Wäscheklammer', text: 'Zwickt sie jemandem unbemerkt an Jacke, Tasche oder Kapuze.' },
    { title: 'Einzelne Socke', text: 'Steckt sie jemandem in die Tasche, ohne dass er es merkt.' },
    { title: 'Kleine Plastikente', text: 'Sie wandert von Tasche zu Tasche. Wer sie findet, sagt nichts.' },
    { title: 'Spielkarte', text: 'Schiebt sie in Handyhüllen, Bücher oder Jackentaschen.' },
    { title: 'Alter Schlüssel', text: 'Lasst ihn unauffällig in eine fremde Tasche gleiten.' },
    { title: 'Würfel', text: 'Wer ihn hat, muss ihn weitergeben, ohne dabei angesprochen zu werden.' },
  ],
  food: [
    { title: 'Rohe Nudel', text: 'Eine Rigatoni ist immer dabei. Bricht sie, nehmt ihr eine neue.' },
    { title: 'Zuckersackerl', text: 'Aus dem ersten Café. Schmuggelt es in Jacken und Taschen.' },
    { title: 'Weinkorken', text: 'Klein, leise und passt in jede Kapuze.' },
    { title: 'Kaffeelöffel', text: 'Nehmt einen eigenen mit und steckt ihn jemandem unbemerkt zu.' },
    { title: 'Teebeutel', text: 'Er versteckt sich gut zwischen anderen Sachen.' },
    { title: 'Walnuss', text: 'Übergabe nur, solange gerade jemand isst.' },
  ],
  italy: [
    { title: 'Schatzmünze', text: 'Markiert eine Münze mit einem Kreuz. Wer sie findet, ist leider nur reich an Pech.' },
    { title: 'Geheimbotschaft', text: 'Schreibt gemeinsam einen rätselhaften Satz auf einen Zettel und steckt ihn euch heimlich zu.' },
    { title: 'Kleiner Kompass', text: 'Er zeigt immer auf die Person, die gerade verliert.' },
    { title: 'Plastikspinne', text: 'Sie lauert in Kapuzen und Taschen. Wer erschrickt, behält sie.' },
    { title: 'Karabiner', text: 'Klickt ihn unbemerkt an fremde Taschen und Reißverschlüsse.' },
    { title: 'Spielzeugdino', text: 'Klein, wild und ständig auf der Flucht in die nächste Tasche.' },
  ],
  party: [
    { title: 'Luftschlange', text: 'Gut gerollt passt sie in jede Kapuze.' },
    { title: 'Glücksschwein', text: 'Dieses eine bringt ausnahmsweise kein Glück.' },
    { title: 'Partyhut', text: 'Schwer zu verstecken, dafür umso lustiger.' },
    { title: 'Sektkorken', text: 'Vom ersten Anstoßen. Lasst ihn heimlich wandern.' },
    { title: 'Tröte', text: 'Wer sie beim Weitergeben zum Tönen bringt, behält sie.' },
    { title: 'Rotes Band', text: 'Knotet es unbemerkt an fremde Taschen. Es leuchtet, und trotzdem merkt es keiner.' },
  ],
  show: [
    { title: 'Falscher Schnurrbart', text: 'Klebt oder steckt ihn jemandem unbemerkt zu.' },
    { title: 'Sonnenbrille', text: 'Wer sie bei sich entdeckt, setzt sie für zehn Sekunden auf und lässt sie dann wieder verschwinden.' },
    { title: 'Goldener Stern', text: 'Schneidet ihn aus Papier aus. Wer ihn hat, ist leider der Star des Abends.' },
    { title: 'Kinokarte', text: 'Eine alte Karte wandert durch Geldbörsen und Handyhüllen.' },
    { title: 'Zettel mit einem Drehbuchsatz', text: 'Schreibt gemeinsam einen dramatischen Satz auf und steckt ihn euch zu.' },
    { title: 'Kleine Maske', text: 'Übergabe nur, während jemand anderes die Gruppe ablenkt.' },
  ],
  friends: [
    { title: 'Freundschaftsband', text: 'Knotet es heimlich an Taschen und Rucksäcke.' },
    { title: 'Peinliches Gruppenfoto', text: 'Druckt eines aus und versteckt es in fremden Taschen.' },
    { title: 'Bemalter Stein', text: 'Alle sechs malen etwas darauf. Danach will ihn niemand haben.' },
    { title: 'Zettel mit sechs Unterschriften', text: 'Wer ihn am Abend hat, hat den Vertrag am Hals.' },
    { title: 'Haargummi', text: 'Klein, unauffällig und schnell in einer fremden Jackentasche.' },
    { title: 'Kleines Kuscheltier', text: 'Gebt ihm gemeinsam einen Namen. Süß ist es nur bis zum Abendessen.' },
  ],
};

/** Finale: wie ihr den Sieg feiert. */
const FINALS: Record<ThemeId, readonly Idea[]> = {
  mix: [
    { title: 'Podest', text: 'Stellt die ersten drei auf Stufen oder eine Treppe und macht ein Siegerfoto.' },
    { title: 'Ehrenrunde', text: 'Der Sieger läuft eine Runde, alle anderen jubeln am Rand.' },
    { title: 'Übergabe des Objekts', text: 'Der Vorletzte überreicht dem Letzten feierlich das verfluchte Objekt.' },
  ],
  food: [
    { title: 'Süßer Pokal', text: 'Alle legen zusammen und der Sieger sucht sich eine Nachspeise aus.' },
    { title: 'Letzter Espresso', text: 'Stoßt mit Kaffee an. Der Letzte spielt für alle den Kellner.' },
    { title: 'Siegermenü', text: 'Der Sieger bestimmt, wo und was ihr zum Abschluss esst.' },
  ],
  italy: [
    { title: 'Ritterschlag', text: 'Der Sieger kniet nieder und wird vom Letzten feierlich zum Ritter geschlagen.' },
    { title: 'Heldenempfang', text: 'Bildet ein Spalier und empfangt den Sieger wie nach der Rettung der Welt.' },
    { title: 'Schatzübergabe', text: 'Versteckt eine Kleinigkeit. Der Sieger sucht sie, die anderen rufen nur „heiß“ oder „kalt“.' },
  ],
  party: [
    { title: 'Countdown', text: 'Zählt gemeinsam von zehn herunter und verkündet dann den Sieger.' },
    { title: 'Trinkspruch', text: 'Jeder bringt einen Satz auf den Sieger aus, der Letzte beginnt.' },
    { title: 'Siegertanz', text: 'Der Sieger gibt einen Tanz vor und alle machen mit.' },
  ],
  show: [
    { title: 'Preisverleihung', text: 'Der Letzte öffnet den Umschlag, der Sieger hält eine Dankesrede.' },
    { title: 'Abspann', text: 'Lest reihum vor, wer in eurem Film welche Rolle gespielt hat.' },
    { title: 'Letztes Interview', text: 'Der Zweite interviewt den Sieger mit laufender Kamera.' },
  ],
  friends: [
    { title: 'Lobrunde', text: 'Jeder sagt über die Person rechts neben sich, was sie am besten gemacht hat.' },
    { title: 'Bester Moment', text: 'Jeder nennt einen Moment. Der Sieger wählt den schönsten aus.' },
    { title: 'Nächstes Abenteuer', text: 'Der Sieger bestimmt, was ihr als Nächstes gemeinsam unternehmt.' },
  ],
};

export const IDEAS = { object: OBJECTS, final: FINALS };
export type IdeaTopic = keyof typeof IDEAS;

/** Gespeicherte Auswahl: „food/0“. */
export const ideaId = (theme: ThemeId, index: number) => `${theme}/${index}`;
export function ideaOf(topic: IdeaTopic, id: string | undefined): Idea | undefined {
  const [theme, index] = (id ?? '').split('/');
  return isTheme(theme) ? IDEAS[topic][theme][Number(index)] : undefined;
}

/** The Race: worum es in der falschen Stadtführung gehen kann. */
export const TOURS: Record<ThemeId, readonly string[]> = {
  mix: [
    'Behaupte, dieser Ort sei aus Versehen gebaut worden, und erkläre, was eigentlich geplant war.',
    'Erkläre die geheime Bedeutung von drei völlig normalen Dingen um dich herum.',
    'Erzähl, welches Tier hier früher regiert hat und warum es abgewählt wurde.',
    'Führe durch die Eröffnungsfeier von damals. Es ist alles schiefgegangen.',
    'Erkläre, warum dieser Ort in hundert Jahren nur noch halb so groß ist.',
    'Du bist zum ersten Mal hier, sollst es dir aber auf keinen Fall anmerken lassen.',
  ],
  food: [
    'Erkläre, dass dieser Ort ursprünglich aus Pasta gebaut wurde und was dann passiert ist.',
    'Erzähl vom großen Streit zweier Köche, der sich genau hier zugetragen hat.',
    'Beschreibe das Bauwerk wie ein Gericht auf der Speisekarte: Zutaten, Zubereitung, Beilage.',
    'Hier wurde angeblich das Eis erfunden. Zeig die wichtigsten Beweise.',
    'Erkläre, welches geheime Restaurant sich hinter dieser Mauer verbirgt und wie man hineinkommt.',
    'Halte eine Weinverkostung ab, nur dass du statt Wein diesen Ort verkostest.',
  ],
  italy: [
    'Unter deinen Füßen liegt ein Schatz. Erkläre, warum ihn noch niemand ausgegraben hat.',
    'Du bist Geheimagent und führst nur zur Tarnung. Verplappere dich mindestens dreimal.',
    'Erzähl vom mutigsten Feigling der Geschichte, der genau hier gelebt hat.',
    'Hier beginnt der Weg in eine unterirdische Stadt. Beschreib, wer dort wohnt.',
    'Führe wie ein Entdecker, der als erster Mensch diesen Ort betritt und alles falsch deutet.',
    'Erkläre, welche Falle hier auf Eindringlinge wartet und wie ihr gerade noch entkommt.',
  ],
  party: [
    'Erzähl von der längsten Party der Geschichte, die hier gefeiert wurde.',
    'Erkläre den uralten Partybrauch, der nur an diesem Ort funktioniert.',
    'Zeig, wo hier das Glück vergraben liegt und wer es bisher gesucht hat.',
    'Führe durch den Ort, als wäre er ein Nachtclub: Eingang, Tanzfläche, Garderobe.',
    'Berichte live vom Countdown, der hier jedes Jahr um elf Minuten zu spät endet.',
    'Erkläre, welche verrückte Wette zum Bau dieses Orts geführt hat.',
  ],
  show: [
    'Moderiere wie in einer Tierdoku: Die Passanten sind eine seltene Art.',
    'Hier wurde ein weltberühmter Film gedreht, den es nicht gibt. Erzähl die wichtigste Szene nach.',
    'Führe wie im Krimi: An diesem Ort ist etwas verschwunden, und jeder ist verdächtig.',
    'Mach einen Filmtrailer über diesen Ort, mit möglichst tiefer Stimme.',
    'Berichte als Reporter live von einem Ereignis, das nur du sehen kannst.',
    'Halte die Führung als Liebesdrama zwischen zwei Gebäuden.',
  ],
  friends: [
    'Erkläre, dass jemand aus eurem Team von den Gründern dieses Orts abstammt, und nenne Beweise.',
    'Erzähl, wie sich eure ganze Gruppe hier vor 200 Jahren kennengelernt hat.',
    'Stell eine Gedenktafel vor, die einer Person aus eurer Gruppe gewidmet ist, samt Heldentat.',
    'Führe durch das zukünftige Museum über eure Freundschaft. Was steht in welchem Raum?',
    'Berichte vom geheimen Schwur, der hier abgelegt wurde, und bring dein Team dazu, ihn zu wiederholen.',
    'Erzähl, welche Person aus der Gruppe hier noch immer Hausverbot hat und weshalb.',
  ],
};
