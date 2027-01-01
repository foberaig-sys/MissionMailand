// Alle Texte des Spiels. Platz (0–5) und Tag (0–2) bestimmen die Mission, nicht der Name.

/** Missionen je Schwierigkeit: leicht, mittel, schwer. Je eine pro Platz. */
export const MISSIONS: readonly (readonly string[])[] = [
  [
    'Bring jemanden dazu, dir etwas zu trinken zu holen, ohne direkt darum zu bitten.',
    'Bring zwei Leute dazu, an etwas zu riechen, das nach gar nichts riecht.',
    'Bring das Wort „Murmeltier“ in fünf verschiedenen Gesprächen unter, ohne dass jemand nachfragt.',
    'Lass dir von jemandem einen Witz erklären, den du längst verstanden hast.',
    'Mach drei Leuten ein ernst gemeintes Kompliment für ihre Ellbogen.',
    'Bring jemanden dazu, eine Minute lang mit dir zu flüstern, obwohl es keinen Grund gibt.',
  ],
  [
    'Bring drei Leute dazu, etwas völlig Belangloses zu fotografieren, zum Beispiel einen Poller.',
    'Erfinde einen uralten Brauch und bring mindestens zwei Leute dazu, ihn mitzumachen.',
    'Erfinde ein Wort. Zwei andere müssen es von sich aus verwenden.',
    'Gründe einen Geheimclub mit Namen und Regel. Du brauchst zwei Mitglieder, und die anderen dürfen nichts davon erfahren.',
    'Erzähl zwei Leuten getrennt zwei Versionen derselben harmlosen Geschichte, bis sie darüber streiten, welche stimmt.',
    'Bring jemanden dazu, dir etwas beizubringen, das du längst kannst, und werde dabei immer schlechter.',
  ],
  [
    'Ein Fremder überreicht jemandem aus der Gruppe feierlich einen Gegenstand deiner Wahl.',
    'Bring die ganze Gruppe dazu, 30 Sekunden lang still zu sein, ohne um Ruhe zu bitten.',
    'Bring jemanden dazu, vor allen eine mindestens 30 Sekunden lange Rede auf einen Gegenstand zu halten.',
    'Starte eine Polonaise mit mindestens vier Leuten über zehn Meter, ohne das Wort Polonaise zu sagen.',
    'Benimm dich so verdächtig, dass dich zwei Leute wegen einer falschen Mission beschuldigen.',
    'Erfinde einen Promi und sprich über ihn, bis jemand aus der Gruppe behauptet, ihn zu kennen.',
  ],
];

/** Für den letzten Tag: eine leichte Mission je Platz, damit niemand eine alte noch einmal bekommt. */
export const LAST_DAY_MISSIONS: readonly string[] = [
  'Bring jemanden dazu, dir seinen liebsten Moment mit der Gruppe zweimal zu erzählen.',
  'Bring zwei Leute dazu, sich von einem Gegenstand zu verabschieden, zum Beispiel von einer Laterne.',
  'Lass dir von jemandem etwas tragen, das du leicht selbst tragen könntest.',
  'Bring jemanden dazu, ein Fremdwort nachzusprechen, das du gerade erfunden hast.',
  'Bring zwei Leute dazu, nacheinander auf die Uhr zu schauen, ohne nach der Zeit zu fragen.',
  'Bring jemanden dazu, ein Foto von dir in einer völlig unspektakulären Pose zu machen.',
];

/** Ersatzmission je Platz, falls getauscht wird. */
export const REPLACEMENTS: readonly string[] = [
  'Bring jemanden dazu, dir die Schuhe zu binden.',
  'Hol dir von derselben Person drei High-Fives innerhalb einer Stunde.',
  'Lass dir von jemandem eine Speisekarte dramatisch vorlesen.',
  'Bring jemanden dazu, ein Tier nachzumachen.',
  'Bring jemanden dazu, beim selben Essen zweimal mit dir den Platz zu tauschen.',
  'Bring jemanden dazu, ein Kinderlied zu summen.',
];

/** Für weitere Missionen am selben Tag, je 1 Punkt. Reicht für eine zusätzliche Runde an jedem Tag, danach wandern sie weiter. */
export const EXTRA_MISSIONS: readonly string[] = [
  'Bring jemanden dazu, dir seine Jacke zu leihen, obwohl dir nicht kalt ist.',
  'Lass dir von zwei Leuten getrennt denselben Weg erklären.',
  'Bring jemanden dazu, mit dir im Gleichschritt zu gehen, bis es auffällt.',
  'Bring jemanden dazu, ein Selfie mit einem Mülleimer zu machen.',
  'Sag dreimal „Davon habe ich schon geträumt“, ohne dass jemand nach dem Grund fragt.',
  'Bring jemanden dazu, eine Zahl zwischen eins und zehn zu raten, die du nie auflöst.',
  'Bring zwei Leute dazu, gleichzeitig nach oben zu schauen, wo nichts ist.',
  'Bring jemanden dazu, dir etwas aus dem Gesicht zu wischen, das gar nicht da ist.',
  'Überzeuge jemanden, dass ihr euch heute schon einmal über genau dieses Thema unterhalten habt.',
  'Lass jemanden deine Tasche durchsuchen, um etwas zu finden, das du in der Hand hältst.',
  'Bring jemanden dazu, dir ein Tier auf eine Serviette oder ins Handy zu zeichnen.',
  'Bring zwei Leute dazu, über das beste Obst zu diskutieren.',
  'Bring jemanden dazu, dir die Bedeutung eines Straßenschilds zu erklären.',
  'Benutze eine Stunde lang bei jeder Antwort das Wort „grundsätzlich“, ohne erwischt zu werden.',
  'Bring jemanden dazu, dir beim Gähnen nachzumachen.',
  'Lass dir von jemandem eine Melodie vorsummen und errate absichtlich dreimal das falsche Lied.',
  'Bring jemanden dazu, mit dir eine Tür gleichzeitig zu durchqueren.',
  'Bring jemanden dazu, dir den Unterschied zwischen zwei gleichen Dingen zu erklären.',
  'Bring jemanden dazu, dir seine Handfläche zu zeigen, und lies ihm daraus die Zukunft.',
  'Bring zwei Leute dazu, denselben Satz zu sagen, ohne sie darum zu bitten.',
  'Bring jemanden dazu, dir bei einem Foto den Daumen ins Bild zu halten.',
  'Lass dir von jemandem einen Spitznamen geben und benutze ihn danach selbst.',
  'Bring jemanden dazu, etwas anzufassen und die Temperatur zu schätzen.',
  'Bring jemanden dazu, sich bei einem Gegenstand zu entschuldigen.',
];

/** Reisetage. Jeder öffnet um Mitternacht Ortszeit des Handys. */
export const DAYS: readonly { label: string; opens: Date }[] = [
  { label: '30.12.', opens: new Date(2026, 11, 30) },
  { label: '31.12.', opens: new Date(2026, 11, 31) },
  { label: '1.1.', opens: new Date(2027, 0, 1) },
  { label: '2.1.', opens: new Date(2027, 0, 2) },
];

/** Bis hierhin läuft der Testmodus, danach das echte Spiel. */
export const GAME_START = DAYS[0].opens;

/** Platzhalter im Testmodus, je Schwierigkeit. Verraten nichts über die echten Missionen. */
export const TEST_MISSIONS: readonly string[] = [
  'Testmission, leicht: Sag einmal laut „Test“.',
  'Testmission, mittel: Bring jemanden dazu, dich zu fragen, was du da am Handy machst.',
  'Testmission, schwer: Bring zwei Leute dazu, diese App zu loben, ohne dass du sie vorher erwähnst. Der Text ist absichtlich etwas länger.',
];
export const TEST_REPLACEMENT = 'Test-Ersatzmission: Zähl leise bis drei.';

export type Kind = 'mission' | 'object' | 'race' | 'word' | 'final';
export const KINDS: readonly Kind[] = ['mission', 'object', 'race', 'word', 'final'];
/** Gibt es nur einmal pro Reise. */
export const ONCE: readonly Kind[] = ['final'];

/** Platz im Tagesplan. Eine Challenge, die am selben Tag noch einmal vorkommt, trägt eine laufende Nummer: „race~2“. */
export type Slot = Kind | `${Kind}~${number}`;
export const kindOf = (slot: Slot) => slot.split('~')[0] as Kind;
/** Schlüssel für Dinge, die zu einer bestimmten Mission oder einem bestimmten Tabu eines Tages gehören: „1“ oder „1~2“. */
export const slotKey = (day: number, slot: Slot) => `${day}${slot.slice(kindOf(slot).length)}`;

/** Challenges je Tag, in der Reihenfolge, in der sie beginnen. */
export type Plan = readonly (readonly Slot[])[];
/** Der rote Faden, mit dem jedes Spiel beginnt. In der App lässt er sich ändern. */
export const DEFAULT_PLAN: Plan = [
  ['mission', 'object'],
  ['mission', 'word', 'race'],
  ['mission', 'object'],
  ['mission', 'word', 'final'],
];

export type CategoryId = 'mission' | 'expose' | 'object' | 'word' | 'race';

/** Challenges mit höchstem Plus und höchstem Minus pro Person über die ganze Reise. */
export const CATEGORIES: readonly { id: CategoryId; name: string; title: string; max: number; min: number }[] = [
  { id: 'mission', name: 'Missionen', title: 'Geheimmission', max: 4, min: 0 },
  { id: 'expose', name: 'Enttarnen', title: 'Enttarnen', max: 3, min: -3 },
  { id: 'object', name: 'Paranoia', title: 'Paranoia', max: 0, min: -3 },
  { id: 'word', name: 'Tabu', title: 'Tabu', max: 0, min: -3 },
  { id: 'race', name: 'The Race', title: 'The Race', max: 3, min: 0 },
];

export type ScoreEvent = { id: string; category: CategoryId; label: string; points: number };

/** `id` wird gespeichert: bestehende Werte nicht umbenennen. */
export const EVENTS: readonly ScoreEvent[] = [
  { id: 'mission-1', category: 'mission', label: 'Leicht oder mittel geschafft', points: 1 },
  { id: 'mission-2', category: 'mission', label: 'Schwer geschafft', points: 2 },
  { id: 'expose-right', category: 'expose', label: 'Jemanden enttarnt', points: 1 },
  { id: 'expose-wrong', category: 'expose', label: 'Falsche Anschuldigung', points: -1 },
  { id: 'object-dinner', category: 'object', label: 'Beim Abendessen', points: -1 },
  { id: 'word-most', category: 'word', label: 'Meiste Verstöße', points: -1 },
  { id: 'race-win', category: 'race', label: 'Im schnelleren Team', points: 1 },
  { id: 'race-tour', category: 'race', label: 'Beste Stadtführung', points: 1 },
];

export const RULES: readonly { title: string; points?: string; text: string }[] = [
  { title: 'Das Maximum pro Challenge', text: 'Pro Person zählt jede Challenge über die ganze Reise nur bis zu einem Maximum: Missionen bis +4, Enttarnen bis +3 oder −3, The Race bis +3, Paranoia und Tabu bis −3. Beispiel: Wer fünf Leute enttarnt, bekommt trotzdem nur 3 Punkte. Die App rechnet das selbst.' },
  { title: 'Geheimmission', points: '+1, schwere +2', text: 'Zeit bis zum Abendessen. Jeder bekommt je eine leichte, mittlere und schwere und am letzten Tag noch eine leichte. Zusätzlich eingeplante Missionen zählen 1 Punkt. Wer enttarnt wird, bekommt für die Mission nichts.' },
  { title: 'Enttarnen', points: '+1 oder −1', text: 'Wer eine Mission aufdeckt, bekommt immer 1 Punkt, egal wie schwer sie war. Dafür muss er grob sagen, was der andere tun sollte. Jeder hat 2 Anschuldigungen pro Tag, eine falsche kostet 1 Punkt.' },
  { title: 'Mission tauschen', text: 'Einmal pro Reise. Die Ersatzmission zählt immer 1 Punkt.' },
  { title: 'Paranoia', points: '−1', text: 'Wer das verfluchte Objekt beim Abendessen bei sich hat, verliert 1 Punkt.' },
  { title: 'Tabu', points: '−1', text: 'Jeder schreibt am Morgen heimlich ein Wort. Ein doppeltes gilt sofort, sonst stimmt ihr anonym ab. Wer am Tag die meisten Verstöße hat, verliert 1 Punkt. Bei Gleichstand gilt es für alle Betroffenen. Pluspunkte gibt es keine.' },
  { title: 'The Race', points: 'bis +2', text: 'Zwei Teams zu dritt fahren mehrere Orte an, normalerweise je drei Sehenswürdigkeiten, und nehmen dort falsche Stadtführungen auf. Danach geht es für beide zum selben Zielort. Jede Person im schnelleren Team bekommt 1 Punkt. Danach stimmt ihr geheim über die beste falsche Stadtführung ab. Sie bringt noch 1 Punkt.' },
  { title: 'Themen', text: 'Unter „Einstellungen“ bestimmt ihr, woher Missionen, Vorschläge und Fragen kommen: ein Thema für die ganze Quest, eines je Challenge oder jedes Mal frei nach Wahl der Person, die dran ist. Eine gezogene Mission behält ihr Thema.' },
  { title: 'Straßenumfragen', points: 'ohne Punkte', text: '„Wer von uns …?“ und die Lebensweisheiten findet ihr unter „Games“ bei den Sidequests. Sie laufen nur zum Spaß und ändern nichts am Punktestand.' },
  { title: 'Mini-Games', points: 'ohne Punkte', text: 'Neun kurze Spiele für zwischendurch, von Busfahren bis Kopfkino. Ihr findet sie unter „Games“. Auch sie ändern nichts am Punktestand.' },
  { title: 'Finale', text: 'Bei Gleichstand entscheidet ein Fremder, wer sympathischer wirkt. Der Letzte nimmt das verfluchte Objekt mit nach Hause.' },
];

export type PlayerColor = { id: string; name: string; color: string; /** Schrift darauf. */ on: string };

/** Farben zur Auswahl. Jede gehört höchstens einer Person. */
export const COLORS: readonly PlayerColor[] = [
  { id: 'red', name: 'Rot', color: '#D92D20', on: '#FFFFFF' },
  { id: 'orange', name: 'Orange', color: '#F28C28', on: '#1D1608' },
  { id: 'yellow', name: 'Gelb', color: '#F7C51E', on: '#1D1608' },
  { id: 'lime', name: 'Limette', color: '#A9CF3F', on: '#1D1608' },
  { id: 'green', name: 'Grün', color: '#2B7A4B', on: '#FFFFFF' },
  { id: 'mint', name: 'Mint', color: '#74D3B6', on: '#1D1608' },
  { id: 'teal', name: 'Petrol', color: '#0B7285', on: '#FFFFFF' },
  { id: 'sky', name: 'Himmelblau', color: '#74C2F0', on: '#1D1608' },
  { id: 'blue', name: 'Blau', color: '#2563C9', on: '#FFFFFF' },
  { id: 'navy', name: 'Marine', color: '#1F3A78', on: '#FFFFFF' },
  { id: 'violet', name: 'Violett', color: '#7A45BD', on: '#FFFFFF' },
  { id: 'lilac', name: 'Flieder', color: '#C6AAF2', on: '#1D1608' },
  { id: 'pink', name: 'Rosa', color: '#F487B6', on: '#1D1608' },
  { id: 'berry', name: 'Beere', color: '#B32D6E', on: '#FFFFFF' },
  { id: 'brown', name: 'Braun', color: '#7D4B2A', on: '#FFFFFF' },
];
/** Farbe je Platz, solange niemand etwas anderes gewählt hat. */
export const DEFAULT_COLORS: readonly string[] = ['blue', 'green', 'violet', 'orange', 'teal', 'berry'];
