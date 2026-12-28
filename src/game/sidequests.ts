// Jederzeit spielbar, unabhängig vom Tag und ohne Punkte. `it` ist der Satz zum Vorzeigen oder Vorlesen.
import type { SFSymbol } from 'sf-symbols-typescript';

/** `id` wird gespeichert: bestehende Werte nicht umbenennen. */
export type Quest = { id: string; text: string; it: string };

export const SIDEQUESTS: readonly { title: string; symbol: SFSymbol; how: string; quests: readonly Quest[] }[] = [
  {
    title: 'Wer von uns …?',
    symbol: 'hand.point.right.fill',
    how: 'Jeder tippt verdeckt, auf wen der Passant zeigen wird. Dann fragt ihr und vergleicht.',
    quests: [
      { id: 'who-lost', text: 'Wer von uns verläuft sich am ehesten?', it: 'Chi di noi si perde più facilmente?' },
      { id: 'who-late', text: 'Wer von uns kommt immer zu spät?', it: 'Chi di noi arriva sempre in ritardo?' },
      { id: 'who-cook', text: 'Wer von uns kocht am schlechtesten?', it: 'Chi di noi cucina peggio?' },
      { id: 'who-famous', text: 'Wer von uns wird einmal berühmt?', it: 'Chi di noi diventerà famoso?' },
      { id: 'who-sing', text: 'Wer von uns singt unter der Dusche?', it: 'Chi di noi canta sotto la doccia?' },
      { id: 'who-island', text: 'Wer von uns überlebt am längsten auf einer einsamen Insel?', it: 'Chi di noi sopravvive più a lungo su un’isola deserta?' },
      { id: 'who-boss', text: 'Wer von uns ist der Chef der Gruppe?', it: 'Chi di noi è il capo del gruppo?' },
      { id: 'who-secret', text: 'Wer von uns kann kein Geheimnis für sich behalten?', it: 'Chi di noi non sa mantenere un segreto?' },
      { id: 'who-dance', text: 'Wer von uns tanzt am besten?', it: 'Chi di noi balla meglio?' },
      { id: 'who-italian', text: 'Wer von uns geht als Italiener durch?', it: 'Chi di noi potrebbe sembrare italiano?' },
    ],
  },
  {
    title: 'Lebensweisheiten',
    symbol: 'quote.bubble.fill',
    how: 'Holt euch von Passanten einen Ratschlag und kürt gemeinsam den besten.',
    quests: [
      { id: 'wisdom-life', text: 'Welchen Ratschlag fürs Leben würden Sie uns geben?', it: 'Che consiglio di vita ci darebbe?' },
      { id: 'wisdom-love', text: 'Was ist das Geheimnis einer langen Liebe?', it: 'Qual è il segreto di un amore che dura?' },
      { id: 'wisdom-young', text: 'Was hätten Sie gern mit 20 schon gewusst?', it: 'Che cosa avrebbe voluto sapere a vent’anni?' },
      { id: 'wisdom-friends', text: 'Woran erkennt man echte Freunde?', it: 'Come si riconoscono i veri amici?' },
      { id: 'wisdom-pasta', text: 'Was darf man bei Pasta niemals tun?', it: 'Che cosa non si deve mai fare con la pasta?' },
      { id: 'wisdom-year', text: 'Was wünschen Sie uns für das neue Jahr?', it: 'Che cosa ci augura per l’anno nuovo?' },
      { id: 'wisdom-happy', text: 'Was macht Sie glücklich?', it: 'Che cosa la rende felice?' },
      { id: 'wisdom-milan', text: 'Was macht einen echten Mailänder aus?', it: 'Che cosa rende un milanese un vero milanese?' },
    ],
  },
];
