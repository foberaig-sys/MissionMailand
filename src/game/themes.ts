// Themen und ihre Vorräte an Vorschlägen für jede Challenge. Die Fragen der Sidequests stehen in sidequests.ts.
import type { SFSymbol } from 'sf-symbols-typescript';

/** Kennungen werden gespeichert: nicht umbenennen. */
export const THEMES = [
  { id: 'mix', title: 'Gemischt', text: 'Von allem etwas', symbol: 'shuffle' },
  { id: 'food', title: 'Essen & Trinken', text: 'Rund um Pasta, Kaffee und Restaurants', symbol: 'fork.knife' },
  { id: 'italy', title: 'Typisch Italien', text: 'Mode, Gesten, Fußball und Mailand', symbol: 'building.columns.fill' },
  { id: 'party', title: 'Silvester & Party', text: 'Feiern, Glück und gute Vorsätze', symbol: 'sparkles' },
  { id: 'show', title: 'Film & Bühne', text: 'Schauspielern, singen und übertreiben', symbol: 'theatermasks.fill' },
  { id: 'friends', title: 'Freundschaft', text: 'Erinnerungen, Komplimente und Insider', symbol: 'heart.fill' },
] as const satisfies readonly { id: string; title: string; text: string; symbol: SFSymbol }[];

export type ThemeId = (typeof THEMES)[number]['id'];
type Themed = Exclude<ThemeId, 'mix'>;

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
 * Missionen je Thema; „Gemischt“ steht in content.ts. Leicht: Platz 1–6 für die ersten Tage, 7–12 für den letzten,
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
      'Bring jemanden dazu, das beste Essen dieser Reise zu küren und seine Wahl zu begründen.',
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
      'Bring jemanden dazu, dir eine italienische Handbewegung beizubringen.',
      'Bring jemanden dazu, dir „Ich habe mich verlaufen“ auf Italienisch zu übersetzen.',
      'Lass dir von jemandem bestätigen, dass deine Jacke in Mailand gerade modern ist.',
      'Bring jemanden dazu, eine Vespa oder ein kleines Auto zu bewundern.',
      'Bring jemanden dazu, dreimal hintereinander „Mamma mia“ zu sagen.',
      'Bring jemanden dazu, dir zu erklären, warum der Dom so viele Spitzen hat.',
      'Bring jemanden dazu, sich auf Italienisch von einem Gebäude zu verabschieden.',
      'Bring jemanden dazu, dir seinen neuen italienischen Namen zu verraten.',
      'Bring jemanden dazu, dir drei italienische Wörter aufzuzählen, die er auf der Reise gelernt hat.',
      'Bring jemanden dazu, zu schätzen, wie viele Tauben es in Mailand gibt.',
      'Bring jemanden dazu, dir eine Postkarte oder ein Andenken auszusuchen.',
      'Bring jemanden dazu, ein italienisches Lied anzustimmen.',
      'Bring jemanden dazu, das Outfit eines Schaufensters für dich zusammenzustellen.',
      'Bring jemanden dazu, dir den Weg zum Dom zu zeigen, obwohl du ihn kennst.',
      'Bring jemanden dazu, ein Schild laut auf Italienisch vorzulesen.',
      'Bring jemanden dazu, über die Straßenbahn zu schwärmen.',
      'Bring jemanden dazu, dir einen italienischen Fußballer zu nennen, und behaupte, ihn persönlich zu kennen.',
      'Bring jemanden dazu, seine Sonnenbrille oder Haube so aufzusetzen wie ein Model.',
    ],
    medium: [
      'Bring zwei Leute dazu, eine Unterhaltung nur mit italienischen Gesten zu führen.',
      'Erfinde eine Sage über ein Gebäude und bring zwei Leute dazu, sie zu glauben.',
      'Bring drei Leute dazu, im Laufe des Tages „Allora“ zu sagen.',
      'Bring zwei Leute dazu, wie auf dem Laufsteg ein paar Schritte vor dir herzugehen.',
      'Bring zwei Leute dazu, sich darüber zu einigen, welcher von ihnen der echtere Italiener ist.',
      'Bring zwei Leute dazu, eine unwichtige Tür oder Mauer wie ein Kunstwerk zu besprechen.',
    ],
    hard: [
      'Bring einen Einheimischen dazu, der Gruppe ein italienisches Wort beizubringen, das danach mindestens drei von euch nachsprechen.',
      'Bring die ganze Gruppe dazu, für ein Foto dieselbe italienische Geste zu machen.',
      'Bring jemanden dazu, vor allen wie ein Fußballkommentator eine alltägliche Szene zu kommentieren.',
      'Bring die ganze Gruppe dazu, sich mit Wangenküssen in der Luft zu begrüßen.',
      'Bring einen Fremden dazu, ein Gruppenfoto zu machen und dabei selbst Regie zu führen.',
      'Bring vier Leute dazu, sich in einer geraden Reihe vor ein Gebäude zu stellen, ohne ein Foto zu erwähnen.',
    ],
  },
  party: {
    easy: [
      'Bring jemanden dazu, dir seinen peinlichsten Neujahrsvorsatz zu verraten.',
      'Bring jemanden dazu, mitten im Gespräch von fünf herunterzuzählen.',
      'Lass dir von jemandem Glück für etwas wünschen, das gar nicht ansteht.',
      'Bring jemanden dazu, dir einen Tanzschritt beizubringen.',
      'Bring jemanden dazu, mit dir auf etwas völlig Belangloses anzustoßen.',
      'Bring jemanden dazu, dir ein Lied für eine Partyliste vorzuschlagen, und lehn die ersten zwei ab.',
      'Bring jemanden dazu, dir sein Motto für das neue Jahr zu verraten.',
      'Bring jemanden dazu, dir etwas zu schenken, das Glück bringen soll.',
      'Bring jemanden dazu, dir zum Geburtstag zu gratulieren, obwohl du keinen hast.',
      'Bring jemanden dazu, das alte Jahr in einem Satz zusammenzufassen.',
      'Bring jemanden dazu, eine Vorhersage für dein neues Jahr zu machen.',
      'Bring jemanden dazu, beim Verabschieden „Bis nächstes Jahr“ zu sagen.',
      'Bring jemanden dazu, im Takt zu einer Musik zu nicken, die nur du summst.',
      'Bring jemanden dazu, dir ein Kompliment für dein Partyoutfit zu machen.',
      'Bring jemanden dazu, einen Trinkspruch auf eine Jahreszeit auszubringen.',
      'Bring jemanden dazu, ein Feuerwerk mit dem Mund nachzumachen.',
      'Bring jemanden dazu, dir drei Dinge zu nennen, die auf keiner Party fehlen dürfen.',
      'Bring jemanden dazu, dir ein High-Five für gar nichts zu geben.',
    ],
    medium: [
      'Bring zwei Leute dazu, einen gemeinsamen Vorsatz fürs neue Jahr zu fassen.',
      'Erfinde einen Glücksbringer und bring zwei Leute dazu, ihn zu berühren.',
      'Bring drei Leute dazu, einen Countdown mitzuzählen, der zu nichts führt.',
      'Bring zwei Leute dazu, auf offener Straße kurz zu tanzen.',
      'Erfinde einen alten Neujahrsbrauch und bring zwei Leute dazu, ihn auszuprobieren.',
      'Bring zwei Leute dazu, darüber zu wetten, was als Nächstes passiert.',
    ],
    hard: [
      'Bring die ganze Gruppe dazu, gemeinsam laut zu jubeln, obwohl nichts passiert ist.',
      'Bring einen Fremden dazu, eurer ganzen Gruppe ein gutes neues Jahr zu wünschen, bevor ihr es ihm wünscht.',
      'Bring jemanden dazu, vor allen eine feierliche Neujahrsansprache zu halten.',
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
      'Bring jemanden dazu, eurer Reise einen Filmtitel zu geben.',
      'Bring jemanden dazu, sich wie nach einem Auftritt zu verbeugen.',
      'Bring jemanden dazu, dir eine Szene der Reise noch einmal vorzuspielen.',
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
      'Bring jemanden dazu, dir zu versprechen, dass ihr noch einmal gemeinsam verreist.',
      'Bring jemanden dazu, dir zu sagen, was er auf der Reise von dir gelernt hat.',
      'Bring jemanden dazu, ein Foto von euch beiden zu machen, ohne es selbst vorzuschlagen.',
      'Bring jemanden dazu, dir seinen peinlichsten Moment dieser Reise zu verraten.',
      'Bring jemanden dazu, sich bei dir für etwas zu bedanken, das du gar nicht getan hast.',
      'Bring jemanden dazu, dir zu sagen, wer aus der Gruppe am besten packen kann.',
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
  italy: ['Mailand', 'Dom', 'ciao', 'grazie', 'Italien', 'U-Bahn', 'bella', 'Mode', 'prego', 'schön', 'Stadt', 'allora', 'Platz', 'teuer', 'Euro', 'Kirche', 'Straße', 'Italiener'],
  party: ['Silvester', 'Prost', 'feiern', 'Musik', 'Party', 'Mitternacht', 'tanzen', 'Glück', 'Jahr', 'anstoßen', 'Uhr', 'heute', 'Abend', 'laut', 'Nacht', 'Vorsatz', 'wach', 'Feuerwerk'],
  show: ['Film', 'Video', 'Kamera', 'Szene', 'Serie', 'Lied', 'Star', 'peinlich', 'witzig', 'spielen', 'Bild', 'Stimme', 'Action', 'krass', 'singen', 'schauen', 'verrückt', 'Ende'],
  friends: ['wir', 'alle', 'danke', 'gemeinsam', 'Freund', 'weißt du noch', 'lieb', 'Gruppe', 'typisch', 'zusammen', 'immer', 'lachen', 'früher', 'ehrlich', 'sorry', 'warten', 'bitte', 'Spaß'],
};

/** Drei Vorschläge für einen Platz. An einem Tag überschneiden sich zwei Plätze nie. */
export const wordsFor = (theme: ThemeId, player: number, day: number): string[] =>
  [0, 1, 2].map((i) => WORDS[theme][(player * 3 + day * 7 + i) % WORDS[theme].length]);

export type Idea = { title: string; text: string };

/** Paranoia: das verfluchte Objekt und wie ihr es weitergebt. Es bleibt die ganze Reise dasselbe. */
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
    { title: 'Rohe Nudel', text: 'Eine Rigatoni reist mit. Bricht sie, nehmt ihr eine neue.' },
    { title: 'Zuckersackerl', text: 'Aus dem ersten Café. Schmuggelt es in Jacken und Taschen.' },
    { title: 'Weinkorken', text: 'Klein, leise und passt in jede Kapuze.' },
    { title: 'Kaffeelöffel', text: 'Nehmt einen eigenen mit und steckt ihn jemandem unbemerkt zu.' },
    { title: 'Teebeutel', text: 'Er versteckt sich gut zwischen anderen Sachen.' },
    { title: 'Walnuss', text: 'Übergabe nur, solange gerade jemand isst.' },
  ],
  italy: [
    { title: 'Hässlicher Kühlschrankmagnet', text: 'Sucht gemeinsam den kitschigsten mit dem Mailänder Dom aus.' },
    { title: 'Benutzter Fahrschein', text: 'Dünn und gemein: Er passt in jede Geldbörse.' },
    { title: 'Mini-Vespa', text: 'Ein kleines Modell aus dem Souvenirladen fährt heimlich mit.' },
    { title: 'Postkarte', text: 'Wer sie weitergibt, schreibt vorher ein Wort darauf.' },
    { title: 'Schlüsselanhänger mit Flagge', text: 'Hängt ihn unbemerkt an fremde Taschen und Reißverschlüsse.' },
    { title: 'Ein-Cent-Münze', text: 'Markiert sie mit einem Punkt, damit ihr sie erkennt.' },
  ],
  party: [
    { title: 'Luftschlange', text: 'Gut gerollt passt sie in jede Kapuze.' },
    { title: 'Glücksschwein', text: 'Dieses eine bringt ausnahmsweise kein Glück.' },
    { title: 'Partyhut', text: 'Schwer zu verstecken, dafür umso lustiger.' },
    { title: 'Sektkorken', text: 'Vom ersten Anstoßen der Reise. Lasst ihn heimlich wandern.' },
    { title: 'Tröte', text: 'Wer sie beim Weitergeben zum Tönen bringt, behält sie.' },
    { title: 'Rotes Band', text: 'Knotet es unbemerkt an fremde Taschen. Rot bringt in Italien zu Silvester sonst Glück.' },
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
    { title: 'Letzter Espresso', text: 'Stoßt mit Kaffee an. Der Letzte bestellt für alle auf Italienisch.' },
    { title: 'Siegermenü', text: 'Der Sieger bestimmt, wo und was ihr zum Abschluss esst.' },
  ],
  italy: [
    { title: 'Siegerfoto am Dom', text: 'Der Sieger in der Mitte, alle anderen zeigen mit italienischer Geste auf ihn.' },
    { title: 'Laufsteg', text: 'Alle gehen in der Reihenfolge der Wertung über den Laufsteg, der Sieger zuletzt.' },
    { title: 'Meisterfeier', text: 'Empfangt den Sieger wie eine Fußballmannschaft nach dem Titel.' },
  ],
  party: [
    { title: 'Countdown', text: 'Zählt gemeinsam von zehn herunter und verkündet dann den Sieger.' },
    { title: 'Trinkspruch', text: 'Jeder bringt einen Satz auf den Sieger aus, der Letzte beginnt.' },
    { title: 'Siegertanz', text: 'Der Sieger gibt einen Tanz vor und alle machen mit.' },
  ],
  show: [
    { title: 'Preisverleihung', text: 'Der Letzte öffnet den Umschlag, der Sieger hält eine Dankesrede.' },
    { title: 'Abspann', text: 'Lest reihum vor, wer in eurem Reisefilm welche Rolle gespielt hat.' },
    { title: 'Letztes Interview', text: 'Der Zweite interviewt den Sieger mit laufender Kamera.' },
  ],
  friends: [
    { title: 'Lobrunde', text: 'Jeder sagt über die Person rechts neben sich, was sie auf der Reise am besten gemacht hat.' },
    { title: 'Bester Moment', text: 'Jeder nennt einen Moment. Der Sieger wählt den schönsten aus.' },
    { title: 'Nächste Reise', text: 'Der Sieger darf das erste Reiseziel fürs nächste Mal vorschlagen.' },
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
    'Erzähl von der berühmten Großmutter, die diesen Ort bis heute heimlich leitet.',
    'Erkläre, wie hier die italienische Handbewegung erfunden wurde, und führe sie vor.',
    'Dieser Ort war einmal ein Laufsteg. Stell die Mode von damals vor.',
    'Berichte vom wichtigsten Fußballspiel, das nie jemand gesehen hat und das hier stattfand.',
    'Erkläre, wo hier die erste Vespa geparkt wurde und warum sie noch immer Strafe zahlt.',
    'Führe wie ein Einheimischer, der über alles schimpft und trotzdem nie wegziehen würde.',
  ],
  party: [
    'Erzähl von der längsten Party der Geschichte, die hier gefeiert wurde.',
    'Erkläre den uralten Neujahrsbrauch, der nur an diesem Ort funktioniert.',
    'Zeig, wo hier das Glück vergraben liegt und wer es bisher gesucht hat.',
    'Führe durch den Ort, als wäre er ein Nachtclub: Eingang, Tanzfläche, Garderobe.',
    'Berichte live vom Countdown, der hier jedes Jahr um elf Minuten zu spät endet.',
    'Erkläre, welcher gute Vorsatz zum Bau dieses Orts geführt hat.',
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
