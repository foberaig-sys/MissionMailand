// Jederzeit spielbar, unabhängig vom Tag und ohne Punkte. `it` und `en` sind die Sätze zum Vorzeigen oder Vorlesen.
import type { SFSymbol } from 'sf-symbols-typescript';

import type { ThemeId, Topic } from './themes';

type QuestTopic = Extract<Topic, 'who' | 'wisdom'>;

/** `id` wird gespeichert: bestehende Werte nicht umbenennen. */
export type Quest = { id: string; text: string; it: string; en: string };

export const SIDEQUESTS: readonly { id: QuestTopic; title: string; symbol: SFSymbol; how: string; /** Das Thema „Gemischt“. */ quests: readonly Quest[] }[] = [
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
      ['Wer von uns ist am besten angezogen?', 'Chi di noi è vestito meglio?', 'Which one of us is the best dressed?'],
      ['Wer von uns könnte in Mailand als Model arbeiten?', 'Chi di noi potrebbe fare il modello a Milano?', 'Which one of us could work as a model in Milan?'],
      ['Wer von uns spielt am besten Fußball?', 'Chi di noi gioca meglio a calcio?', 'Which one of us is the best at football?'],
      ['Wer von uns redet am meisten mit den Händen?', 'Chi di noi parla di più con le mani?', 'Which one of us talks with their hands the most?'],
      ['Wer von uns sollte in Mailand auf keinen Fall Auto fahren?', 'Chi di noi non dovrebbe assolutamente guidare a Milano?', 'Which one of us should definitely not drive in Milan?'],
      ['Wer von uns sieht am meisten nach Tourist aus?', 'Chi di noi sembra più turista?', 'Which one of us looks the most like a tourist?'],
    ],
    party: [
      ['Wer von uns schläft zu Silvester vor Mitternacht ein?', 'Chi di noi si addormenta prima di mezzanotte a Capodanno?', 'Which one of us falls asleep before midnight on New Year’s Eve?'],
      ['Wer von uns ist als Erster auf der Tanzfläche?', 'Chi di noi è il primo a scendere in pista?', 'Which one of us is first on the dance floor?'],
      ['Wer von uns geht als Letzter nach Hause?', 'Chi di noi torna a casa per ultimo?', 'Which one of us goes home last?'],
      ['Wer von uns hält seine guten Vorsätze ein?', 'Chi di noi mantiene i buoni propositi?', 'Which one of us keeps their New Year’s resolutions?'],
      ['Wer von uns hat nächstes Jahr am meisten Glück?', 'Chi di noi sarà più fortunato l’anno prossimo?', 'Which one of us will be the luckiest next year?'],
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
      ['Was muss man in Mailand unbedingt gegessen haben?', 'Che cosa bisogna assolutamente mangiare a Milano?', 'What do you absolutely have to eat in Milan?'],
      ['Was ist das Geheimnis eines guten Kaffees?', 'Qual è il segreto di un buon caffè?', 'What is the secret of good coffee?'],
      ['Welches Gericht erinnert Sie an Ihre Kindheit?', 'Quale piatto le ricorda l’infanzia?', 'Which dish reminds you of your childhood?'],
      ['Wann darf man in Italien keinen Cappuccino trinken?', 'Quando non si deve bere il cappuccino in Italia?', 'When should you never drink cappuccino in Italy?'],
      ['Was sollte jeder Mensch kochen können?', 'Che cosa dovrebbero saper cucinare tutti?', 'What should everyone be able to cook?'],
    ],
    italy: [
      ['Welches italienische Wort sollten wir unbedingt lernen?', 'Quale parola italiana dovremmo assolutamente imparare?', 'Which Italian word should we definitely learn?'],
      ['Welche Handbewegung muss man in Italien kennen?', 'Quale gesto bisogna conoscere in Italia?', 'Which hand gesture do you need to know in Italy?'],
      ['Was sollte man in Mailand nie anziehen?', 'Che cosa non si dovrebbe mai indossare a Milano?', 'What should you never wear in Milan?'],
      ['Was ist Ihr Lieblingsort in dieser Stadt?', 'Qual è il suo posto preferito in questa città?', 'What is your favourite place in this city?'],
      ['Was machen Touristen immer falsch?', 'Che cosa sbagliano sempre i turisti?', 'What do tourists always get wrong?'],
    ],
    party: [
      ['Was bringt in Italien zu Silvester Glück?', 'Che cosa porta fortuna a Capodanno in Italia?', 'What brings good luck on New Year’s Eve in Italy?'],
      ['Was war Ihr schönstes Silvester?', 'Qual è stato il suo Capodanno più bello?', 'What was your best New Year’s Eve?'],
      ['Welchen guten Vorsatz sollte jeder haben?', 'Quale buon proposito dovrebbero avere tutti?', 'Which New Year’s resolution should everyone make?'],
      ['Was macht eine richtig gute Party aus?', 'Che cosa rende una festa davvero bella?', 'What makes a really good party?'],
      ['Was sollte man im alten Jahr zurücklassen?', 'Che cosa bisognerebbe lasciare nell’anno vecchio?', 'What should you leave behind in the old year?'],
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
