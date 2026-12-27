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
    'Erfinde einen Mailänder Brauch und bring mindestens zwei Leute dazu, ihn mitzumachen.',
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

/** Ersatzmission je Platz, falls getauscht wird. */
export const REPLACEMENTS: readonly string[] = [
  'Bring jemanden dazu, dir die Schuhe zu binden.',
  'Hol dir von derselben Person drei High-Fives innerhalb einer Stunde.',
  'Lass dir von jemandem eine Speisekarte dramatisch vorlesen.',
  'Bring jemanden dazu, ein Tier nachzumachen.',
  'Bring jemanden dazu, beim selben Essen zweimal mit dir den Platz zu tauschen.',
  'Bring jemanden dazu, ein Kinderlied zu summen.',
];

/** Reisetage. Die Mission öffnet um Mitternacht Ortszeit des Handys. */
export const DAYS: readonly { label: string; opens: Date }[] = [
  { label: '30.12.', opens: new Date(2026, 11, 30) },
  { label: '31.12.', opens: new Date(2026, 11, 31) },
  { label: '1.1.', opens: new Date(2027, 0, 1) },
];

export type CategoryId = 'mission' | 'expose' | 'object' | 'word' | 'tour' | 'who' | 'wisdom';

/** Challenges mit Obergrenze über die ganze Reise (gilt im Plus wie im Minus). */
export const CATEGORIES: readonly { id: CategoryId; name: string; title: string; cap: number }[] = [
  { id: 'mission', name: 'Missionen', title: 'Geheimmission', cap: 4 },
  { id: 'expose', name: 'Enttarnen', title: 'Enttarnen', cap: 3 },
  { id: 'object', name: 'Objekt', title: 'Verfluchtes Objekt', cap: 3 },
  { id: 'word', name: 'Wort', title: 'Verbotenes Wort', cap: 3 },
  { id: 'tour', name: 'Stadtführung', title: 'Falsche Stadtführung', cap: 3 },
  { id: 'who', name: 'Wer von uns', title: 'Wer von uns', cap: 3 },
  { id: 'wisdom', name: 'Weisheit', title: 'Lebensweisheit', cap: 3 },
];

export type ScoreEvent = { id: string; category: CategoryId; label: string; points: number };

/** `id` wird gespeichert: bestehende Werte nicht umbenennen. */
export const EVENTS: readonly ScoreEvent[] = [
  { id: 'mission-1', category: 'mission', label: 'Leicht oder mittel geschafft', points: 1 },
  { id: 'mission-2', category: 'mission', label: 'Schwer geschafft', points: 2 },
  { id: 'expose-right', category: 'expose', label: 'Jemanden enttarnt', points: 1 },
  { id: 'expose-wrong', category: 'expose', label: 'Falsche Anschuldigung', points: -1 },
  { id: 'object-dinner', category: 'object', label: 'Beim Abendessen', points: -1 },
  { id: 'object-midnight', category: 'object', label: 'Um Mitternacht', points: -2 },
  { id: 'word-least', category: 'word', label: 'Wenigste Verstöße', points: 1 },
  { id: 'word-most', category: 'word', label: 'Meiste Verstöße', points: -1 },
  { id: 'tour-1', category: 'tour', label: '1. Platz', points: 3 },
  { id: 'tour-2', category: 'tour', label: '2. Platz', points: 2 },
  { id: 'tour-3', category: 'tour', label: '3. Platz', points: 1 },
  { id: 'who-1', category: 'who', label: '1. Platz', points: 3 },
  { id: 'who-2', category: 'who', label: '2. Platz', points: 2 },
  { id: 'who-3', category: 'who', label: '3. Platz', points: 1 },
  { id: 'wisdom-1', category: 'wisdom', label: '1. Platz', points: 3 },
  { id: 'wisdom-2', category: 'wisdom', label: '2. Platz', points: 2 },
  { id: 'wisdom-3', category: 'wisdom', label: '3. Platz', points: 1 },
];

export const RULES: readonly { title: string; points?: string; text: string }[] = [
  { title: 'Die Obergrenze', text: 'Jede Challenge zählt über die ganze Reise höchstens 3 Punkte, im Plus wie im Minus. Nur die Geheimmissionen zählen bis zu 4. Die App rechnet das selbst.' },
  { title: 'Geheimmission', points: '+1, schwere +2', text: 'Zeit bis zum Abendessen. Jeder bekommt über die Reise je eine leichte, mittlere und schwere. Wer enttarnt wird, bekommt für die Mission nichts.' },
  { title: 'Enttarnen', points: '+1 oder −1', text: 'Wer eine Mission aufdeckt, bekommt immer 1 Punkt, egal wie schwer sie war. Dafür muss er grob sagen, was der andere tun sollte. Jeder hat 2 Anschuldigungen pro Tag, eine falsche kostet 1 Punkt.' },
  { title: 'Mission tauschen', text: 'Einmal pro Reise. Die Ersatzmission zählt immer 1 Punkt.' },
  { title: 'Verfluchtes Objekt', points: '−1', text: 'Wer es beim Abendessen hat, verliert 1 Punkt. Zu Silvester um Mitternacht sind es 2.' },
  { title: 'Verbotenes Wort', points: '+1 oder −1', text: 'Die wenigsten Verstöße des Tages bringen 1 Punkt, die meisten kosten 1 Punkt. Bei Gleichstand gilt es für alle Betroffenen.' },
  { title: 'Falsche Stadtführung', points: '+3, +2, +1', text: 'Geheime Abstimmung über die besten drei Führungen, nicht für sich selbst.' },
  { title: 'Wer von uns', points: '+3, +2, +1', text: 'Vor jeder Frage tippt jeder verdeckt, auf wen der Passant zeigt. Nach allen Interviews bekommen die drei besten Tipper Punkte.' },
  { title: 'Lebensweisheit', points: '+3, +2, +1', text: 'Ihr stimmt über die drei besten Ratschläge ab, nicht für den eigenen. Pro Person zählt nur der beste.' },
  { title: 'Finale am 2. Jänner', text: 'Bei Gleichstand entscheidet ein Fremder, wer sympathischer wirkt. Der Letzte nimmt das verfluchte Objekt mit nach Hause.' },
];
