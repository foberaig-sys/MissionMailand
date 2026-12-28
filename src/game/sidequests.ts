// Jederzeit spielbar, unabhängig vom Tag und ohne Punkte. `it` und `en` sind die Sätze zum Vorzeigen oder Vorlesen.
import type { SFSymbol } from 'sf-symbols-typescript';

/** `id` wird gespeichert: bestehende Werte nicht umbenennen. */
export type Quest = { id: string; text: string; it: string; en: string };

export const SIDEQUESTS: readonly { id: string; title: string; symbol: SFSymbol; how: string; quests: readonly Quest[] }[] = [
  {
    id: 'who',
    title: 'Wer von uns …?',
    symbol: 'hand.point.right.fill',
    how: 'Jeder tippt verdeckt, auf wen der Passant zeigen wird. Dann fragt ihr und vergleicht.',
    quests: [
      { id: 'who-lost', text: 'Wer von uns verläuft sich am ehesten?', it: 'Chi di noi si perde più facilmente?', en: 'Which one of us gets lost most easily?' },
      { id: 'who-late', text: 'Wer von uns kommt immer zu spät?', it: 'Chi di noi arriva sempre in ritardo?', en: 'Which one of us is always late?' },
      { id: 'who-cook', text: 'Wer von uns kocht am schlechtesten?', it: 'Chi di noi cucina peggio?', en: 'Which one of us is the worst cook?' },
      { id: 'who-famous', text: 'Wer von uns wird einmal berühmt?', it: 'Chi di noi diventerà famoso?', en: 'Which one of us will be famous one day?' },
      { id: 'who-sing', text: 'Wer von uns singt unter der Dusche?', it: 'Chi di noi canta sotto la doccia?', en: 'Which one of us sings in the shower?' },
      { id: 'who-island', text: 'Wer von uns überlebt am längsten auf einer einsamen Insel?', it: 'Chi di noi sopravvive più a lungo su un’isola deserta?', en: 'Which one of us would survive the longest on a desert island?' },
      { id: 'who-boss', text: 'Wer von uns ist der Chef der Gruppe?', it: 'Chi di noi è il capo del gruppo?', en: 'Which one of us is the boss of the group?' },
      { id: 'who-secret', text: 'Wer von uns kann kein Geheimnis für sich behalten?', it: 'Chi di noi non sa mantenere un segreto?', en: 'Which one of us can’t keep a secret?' },
      { id: 'who-dance', text: 'Wer von uns tanzt am besten?', it: 'Chi di noi balla meglio?', en: 'Which one of us is the best dancer?' },
      { id: 'who-italian', text: 'Wer von uns geht als Italiener durch?', it: 'Chi di noi potrebbe sembrare italiano?', en: 'Which one of us could pass for an Italian?' },
    ],
  },
  {
    id: 'wisdom',
    title: 'Lebensweisheiten',
    symbol: 'quote.bubble.fill',
    how: 'Holt euch von Passanten einen Ratschlag und kürt gemeinsam den besten.',
    quests: [
      { id: 'wisdom-life', text: 'Welchen Ratschlag fürs Leben würden Sie uns geben?', it: 'Che consiglio di vita ci darebbe?', en: 'What advice for life would you give us?' },
      { id: 'wisdom-love', text: 'Was ist das Geheimnis einer langen Liebe?', it: 'Qual è il segreto di un amore che dura?', en: 'What is the secret of a lasting love?' },
      { id: 'wisdom-young', text: 'Was hätten Sie gern mit 20 schon gewusst?', it: 'Che cosa avrebbe voluto sapere a vent’anni?', en: 'What do you wish you had known at 20?' },
      { id: 'wisdom-friends', text: 'Woran erkennt man echte Freunde?', it: 'Come si riconoscono i veri amici?', en: 'How do you recognise true friends?' },
      { id: 'wisdom-pasta', text: 'Was darf man bei Pasta niemals tun?', it: 'Che cosa non si deve mai fare con la pasta?', en: 'What should you never do with pasta?' },
      { id: 'wisdom-year', text: 'Was wünschen Sie uns für das neue Jahr?', it: 'Che cosa ci augura per l’anno nuovo?', en: 'What do you wish us for the new year?' },
      { id: 'wisdom-happy', text: 'Was macht Sie glücklich?', it: 'Che cosa la rende felice?', en: 'What makes you happy?' },
      { id: 'wisdom-milan', text: 'Was macht einen echten Mailänder aus?', it: 'Che cosa rende un milanese un vero milanese?', en: 'What makes a true Milanese?' },
    ],
  },
];
