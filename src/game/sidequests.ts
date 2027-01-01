// Jederzeit spielbar, unabhängig vom Tag und ohne Punkte. `it` und `en` sind die Sätze zum Vorzeigen oder Vorlesen.
import type { SFSymbol } from 'sf-symbols-typescript';

import type { ThemeId, Topic } from './themes';

type QuestTopic = Extract<Topic, 'who' | 'wisdom'>;

/** `id` wird gespeichert: bestehende Werte nicht umbenennen. */
export type Quest = { id: string; text: string; it: string; en: string };

export const SIDEQUESTS: readonly { id: QuestTopic; title: string; symbol: SFSymbol; how: string; /** Das Thema „Bunter Mix“. */ quests: readonly Quest[] }[] = [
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
      { id: 'who-spy', text: 'Wer von uns wäre ein guter Spion?', it: 'Chi di noi sarebbe una brava spia?', en: 'Which one of us would make a good spy?' },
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
      { id: 'wisdom-wish', text: 'Was wünschen Sie uns für die Zukunft?', it: 'Che cosa ci augura per il futuro?', en: 'What do you wish us for the future?' },
      { id: 'wisdom-happy', text: 'Was macht Sie glücklich?', it: 'Che cosa la rende felice?', en: 'What makes you happy?' },
      { id: 'wisdom-dare', text: 'Was sollte man im Leben einmal wagen?', it: 'Che cosa bisogna osare almeno una volta nella vita?', en: 'What should you dare to do once in your life?' },
    ],
  },
];

/** Fragen der übrigen Themen: Deutsch, Italienisch, Englisch. Neue nur hinten anfügen, die Kennung zählt durch. */
const THEMED: Record<QuestTopic, Record<Exclude<ThemeId, 'mix'>, readonly (readonly [text: string, it: string, en: string])[]>> = {
  who: {
    food: [
      ['Wer von uns isst am meisten?', 'Chi di noi mangia di più?', 'Which one of us eats the most?'],
      ['Wer von uns bestellt immer das Falsche?', 'Chi di noi ordina sempre il piatto sbagliato?', 'Which one of us always orders the wrong dish?'],
      ['Wer von uns klaut den anderen das Essen vom Teller?', 'Chi di noi ruba il cibo dal piatto degli altri?', 'Which one of us steals food from the others’ plates?'],
      ['Wer von uns wird ohne Kaffee grantig?', 'Chi di noi è di cattivo umore senza caffè?', 'Which one of us gets grumpy without coffee?'],
      ['Wer von uns würde Ananas auf die Pizza legen?', 'Chi di noi metterebbe l’ananas sulla pizza?', 'Which one of us would put pineapple on pizza?'],
      ['Wer von uns könnte ein Restaurant führen?', 'Chi di noi potrebbe gestire un ristorante?', 'Which one of us could run a restaurant?'],
    ],
    italy: [
      ['Wer von uns ist am mutigsten?', 'Chi di noi è il più coraggioso?', 'Which one of us is the bravest?'],
      ['Wer von uns würde aus einem Flugzeug springen?', 'Chi di noi si lancerebbe da un aereo?', 'Which one of us would jump out of a plane?'],
      ['Wer von uns läuft bei Gefahr als Erster davon?', 'Chi di noi scappa per primo davanti al pericolo?', 'Which one of us is the first to run from danger?'],
      ['Wer von uns führt ein Doppelleben?', 'Chi di noi ha una doppia vita?', 'Which one of us leads a double life?'],
      ['Wer von uns würde einen Schatz finden und nichts sagen?', 'Chi di noi troverebbe un tesoro senza dirlo agli altri?', 'Which one of us would find a treasure and not tell the others?'],
      ['Wer von uns landet am ehesten im Gefängnis?', 'Chi di noi rischia di più di finire in prigione?', 'Which one of us is most likely to end up in jail?'],
    ],
    party: [
      ['Wer von uns schläft auf jeder Party als Erster ein?', 'Chi di noi si addormenta sempre per primo alle feste?', 'Which one of us is always the first to fall asleep at parties?'],
      ['Wer von uns ist als Erster auf der Tanzfläche?', 'Chi di noi è il primo a scendere in pista?', 'Which one of us is first on the dance floor?'],
      ['Wer von uns geht als Letzter nach Hause?', 'Chi di noi torna a casa per ultimo?', 'Which one of us goes home last?'],
      ['Wer von uns tanzt auf den Tischen?', 'Chi di noi balla sui tavoli?', 'Which one of us dances on the tables?'],
      ['Wer von uns hat beim Spielen am meisten Glück?', 'Chi di noi è più fortunato al gioco?', 'Which one of us is the luckiest at games?'],
      ['Wer von uns gibt die besten Partys?', 'Chi di noi organizza le feste migliori?', 'Which one of us throws the best parties?'],
    ],
    show: [
      ['Wer von uns könnte Schauspieler sein?', 'Chi di noi potrebbe fare l’attore?', 'Which one of us could be an actor?'],
      ['Wer von uns wäre im Film der Bösewicht?', 'Chi di noi sarebbe il cattivo in un film?', 'Which one of us would be the villain in a film?'],
      ['Wer von uns lügt am besten?', 'Chi di noi è più bravo a mentire?', 'Which one of us is the best liar?'],
      ['Wer von uns singt am schlechtesten?', 'Chi di noi canta peggio?', 'Which one of us is the worst singer?'],
      ['Wer von uns wäre im Film der Held?', 'Chi di noi sarebbe l’eroe in un film?', 'Which one of us would be the hero in a film?'],
      ['Wer von uns macht aus allem ein Drama?', 'Chi di noi fa un dramma di tutto?', 'Which one of us makes a drama out of everything?'],
    ],
    friends: [
      ['Wer von uns gibt die besten Ratschläge?', 'Chi di noi dà i consigli migliori?', 'Which one of us gives the best advice?'],
      ['Wer von uns vergisst jeden Geburtstag?', 'Chi di noi dimentica tutti i compleanni?', 'Which one of us forgets every birthday?'],
      ['Wer von uns würde Ihnen beim Umzug helfen?', 'Chi di noi la aiuterebbe con un trasloco?', 'Which one of us would help you move house?'],
      ['Wer von uns ist der Lustigste?', 'Chi di noi è il più divertente?', 'Which one of us is the funniest?'],
      ['Wem von uns würden Sie Ihre Schlüssel anvertrauen?', 'A chi di noi affiderebbe le sue chiavi?', 'Which one of us would you trust with your keys?'],
      ['Wer von uns ist am schwersten wach zu bekommen?', 'Chi di noi è più difficile da svegliare?', 'Which one of us is the hardest to wake up?'],
    ],
  },
  wisdom: {
    food: [
      ['Was muss man hier unbedingt gegessen haben?', 'Che cosa bisogna assolutamente mangiare da queste parti?', 'What do you absolutely have to eat around here?'],
      ['Was ist das Geheimnis eines guten Kaffees?', 'Qual è il segreto di un buon caffè?', 'What is the secret of good coffee?'],
      ['Welches Gericht erinnert Sie an Ihre Kindheit?', 'Quale piatto le ricorda l’infanzia?', 'Which dish reminds you of your childhood?'],
      ['Was darf man bei Tisch niemals tun?', 'Che cosa non si deve mai fare a tavola?', 'What should you never do at the table?'],
      ['Was sollte jeder Mensch kochen können?', 'Che cosa dovrebbero saper cucinare tutti?', 'What should everyone be able to cook?'],
    ],
    italy: [
      ['Was war das Mutigste, das Sie je getan haben?', 'Qual è la cosa più coraggiosa che ha mai fatto?', 'What is the bravest thing you have ever done?'],
      ['Welches Abenteuer würden Sie sofort noch einmal erleben?', 'Quale avventura rivivrebbe subito?', 'Which adventure would you relive right away?'],
      ['Wovor sollte man im Leben keine Angst haben?', 'Di che cosa non bisogna avere paura nella vita?', 'What should you not be afraid of in life?'],
      ['Was ist hier in der Gegend Ihr Lieblingsort?', 'Qual è il suo posto preferito da queste parti?', 'What is your favourite place around here?'],
      ['Was kennen hier nur die Einheimischen?', 'Che cosa conoscono qui solo le persone del posto?', 'What do only the locals know about here?'],
    ],
    party: [
      ['Mit wem würden Sie gern eine Nacht durchtanzen?', 'Con chi le piacerebbe ballare tutta la notte?', 'Who would you love to dance the night away with?'],
      ['Was war die beste Party Ihres Lebens?', 'Qual è stata la festa più bella della sua vita?', 'What was the best party of your life?'],
      ['Zu welchem Lied muss einfach jeder tanzen?', 'Quale canzone fa ballare proprio tutti?', 'Which song gets absolutely everyone dancing?'],
      ['Was macht eine richtig gute Party aus?', 'Che cosa rende una festa davvero bella?', 'What makes a really good party?'],
      ['Worauf sollten wir heute anstoßen?', 'A che cosa dovremmo brindare oggi?', 'What should we drink to today?'],
    ],
    show: [
      ['Welchen Film muss man gesehen haben?', 'Quale film bisogna aver visto nella vita?', 'Which film does everyone have to see?'],
      ['Welchen Titel hätte der Film über Ihr Leben?', 'Che titolo avrebbe il film della sua vita?', 'What would the film about your life be called?'],
      ['Welches Lied macht Ihnen immer gute Laune?', 'Quale canzone la mette sempre di buon umore?', 'Which song always puts you in a good mood?'],
      ['Wen würden Sie gern einmal treffen?', 'Chi le piacerebbe incontrare un giorno?', 'Who would you love to meet one day?'],
      ['Wie überwindet man Lampenfieber?', 'Come si supera la paura del palcoscenico?', 'How do you overcome stage fright?'],
    ],
    friends: [
      ['Wie hält eine Freundschaft ein Leben lang?', 'Come si fa a far durare un’amicizia tutta la vita?', 'How do you make a friendship last a lifetime?'],
      ['Wie verträgt man sich nach einem Streit?', 'Come si fa pace dopo un litigio?', 'How do you make up after an argument?'],
      ['Was sollte man mit Freunden einmal erlebt haben?', 'Quale esperienza bisogna fare almeno una volta con gli amici?', 'What should you experience with friends at least once?'],
      ['Wie haben Sie Ihren besten Freund kennengelernt?', 'Come ha conosciuto il suo migliore amico?', 'How did you meet your best friend?'],
      ['Was darf man unter Freunden niemals tun?', 'Che cosa non si deve mai fare tra amici?', 'What should you never do to a friend?'],
    ],
  },
};

/** Die Fragen einer Sidequest zu einem Thema. */
export const questsFor = (topic: QuestTopic, theme: ThemeId): readonly Quest[] =>
  theme === 'mix'
    ? SIDEQUESTS.find((g) => g.id === topic)!.quests
    : THEMED[topic][theme].map(([text, it, en], i) => ({ id: `${topic}-${theme}-${i + 1}`, text, it, en }));
