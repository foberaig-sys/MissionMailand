// Vorrat der Mini-Games je Thema. „Bunter Mix“ zieht aus allen Themen.
import type { ThemeId } from '../game/themes';

export type Themed = Exclude<ThemeId, 'mix'>;
type Pool<T> = Record<Themed, readonly T[]>;

/** Begriffe für Imposter und Stirnraten. */
export const TERMS: Pool<string> = {
  food: ['Pizza', 'Tiramisu', 'Espresso', 'Spaghetti', 'Gelato', 'Parmesan', 'Olivenöl', 'Panettone', 'Lasagne', 'Risotto', 'Mozzarella', 'Croissant', 'Knoblauch', 'Kellner', 'Speisekarte', 'Trinkgeld', 'Gabel', 'Kochtopf', 'Wiener Schnitzel', 'Kaiserschmarrn', 'Popcorn', 'Wassermelone', 'Ketchup', 'Sushi', 'Döner', 'Zahnstocher', 'Frühstücksbuffet', 'Zitrone', 'Pfannkuchen', 'Honig', 'Kühlschrank', 'Serviette', 'Pommes', 'Strohhalm', 'Käsefondue', 'Kaugummi'],
  italy: ['Dschungel', 'Schatzkarte', 'Vulkan', 'Fallschirm', 'Kompass', 'Geheimagent', 'U-Boot', 'Wüste', 'Höhle', 'Rettungsring', 'Bergsteiger', 'Hängebrücke', 'Achterbahn', 'Safari', 'Flaschenpost', 'Einsame Insel', 'Ritter', 'Wasserfall', 'Heißluftballon', 'Detektiv', 'Falltür', 'Banküberfall', 'Labyrinth', 'Rakete', 'Hai', 'Tresor', 'Taschenlampe', 'Gladiator', 'Fingerabdruck', 'Lawine', 'Rucksack', 'Surfbrett', 'Ninja', 'Geheimgang', 'Kanu', 'Bungee-Sprung'],
  party: ['Feuerwerk', 'Countdown', 'Sekt', 'Konfetti', 'Diskokugel', 'Karaoke', 'DJ', 'Glücksschwein', 'Seifenblasen', 'Luftballon', 'Tanzfläche', 'Kater', 'Türsteher', 'Garderobe', 'Partyhut', 'Wunderkerze', 'Stopptanz', 'Flaschendrehen', 'Polonaise', 'Geburtstagstorte', 'Einladung', 'Eiswürfel', 'Playlist', 'Nachbar', 'Morgengrauen', 'Hochzeit', 'Kostüm', 'Limbo', 'Trinkspruch', 'Afterparty', 'Kalender', 'Taxi', 'Lautsprecher', 'Kleeblatt', 'Geschenk', 'Cocktail'],
  show: ['James Bond', 'Titanic', 'Harry Potter', 'Spider-Man', 'Oscar', 'Roter Teppich', 'Zauberer', 'Clown', 'Regisseur', 'Stuntman', 'Vampir', 'König der Löwen', 'Darth Vader', 'Mikrofon', 'Vorhang', 'Souffleuse', 'Popstar', 'Ballett', 'Sherlock Holmes', 'Dinosaurier', 'Zombie', 'Shrek', 'Batman', 'Nachrichtensprecher', 'Kinokarte', 'Werbepause', 'Fernbedienung', 'Bösewicht', 'Geige', 'Schlagzeug', 'Pirat', 'Astronaut', 'Meerjungfrau', 'Autogramm', 'Superheld', 'Zirkus'],
  friends: ['Klassenfahrt', 'Gruppenchat', 'Selfie', 'Lagerfeuer', 'Zelt', 'Umzug', 'Spieleabend', 'Schulbank', 'Geheimnis', 'Tagebuch', 'Roadtrip', 'Schnarchen', 'Spitzname', 'Trauzeuge', 'Fahrrad', 'Schneeballschlacht', 'Kissenschlacht', 'Erster Kuss', 'Umarmung', 'Fotoalbum', 'Wecker', 'Ausrede', 'Insiderwitz', 'Freundschaftsarmband', 'Mitbewohner', 'Schwimmbad', 'Sandburg', 'Skiurlaub', 'Hund', 'Ladekabel', 'Verspätung', 'Streit', 'Versteckspiel', 'Baumhaus', 'Postkarte', 'Gänsehaut'],
};

/** Stichworte für ...BOOM: Jede Antwort zählt nur einmal. */
export const PROMPTS: Pool<string> = {
  food: ['Pizzabeläge', 'Nudelsorten', 'Eissorten', 'Dinge in einem Kühlschrank', 'Käsesorten', 'Obst mit Kernen', 'Getränke ohne Alkohol', 'Was man mit den Händen isst', 'Gewürze', 'Süßigkeiten', 'Was es zum Frühstück gibt', 'Küchengeräte', 'Gerichte aus Österreich', 'Gemüse, das grün ist'],
  italy: ['Superkräfte', 'Tiere, vor denen man davonläuft', 'Was man auf eine einsame Insel mitnimmt', 'Länder', 'Automarken', 'Mutproben', 'Flüsse und Seen', 'Was in einen Rucksack gehört', 'Sportarten', 'Verkehrsmittel', 'Was man unter Wasser findet', 'Verstecke in einer Wohnung', 'Ausreden, wenn man erwischt wird', 'Gefährliche Berufe'],
  party: ['Partylieder', 'Cocktails', 'Glücksbringer', 'Dinge, die auf keiner Party fehlen dürfen', 'Tänze', 'Ausreden, um früher zu gehen', 'Was glitzert', 'Anlässe zum Feiern', 'Was laut ist', 'Kostüme', 'Dinge, die man um Mitternacht tut', 'Bands', 'Partyspiele', 'Was man am nächsten Morgen bereut'],
  show: ['Filme', 'Serien', 'Superhelden', 'Schauspieler', 'Sänger oder Sängerinnen', 'Disney-Figuren', 'Musikinstrumente', 'Berühmte Bösewichte', 'Zeichentrickfiguren', 'Filme mit Tieren', 'Musicals', 'Was es im Kino gibt', 'Fernsehshows', 'Berufe beim Film'],
  friends: ['Spitznamen', 'Komplimente', 'Was man mit Freunden unternimmt', 'Schulfächer', 'Brettspiele', 'Eigenschaften guter Freunde', 'Ausreden fürs Zuspätkommen', 'Dinge, die jemand von euch immer dabeihat', 'Hobbys', 'Was man im Urlaub vergisst', 'Kinderspiele', 'Haustiere', 'Gründe zu lachen', 'Was ihr gemeinsam erlebt habt'],
};

/** Gegensätze für Skala. */
export const SCALES: Pool<readonly [left: string, right: string]> = {
  food: [['ungesund', 'gesund'], ['schmeckt nach nichts', 'Geschmacksexplosion'], ['Snack', 'Festmahl'], ['billig', 'teuer'], ['kalt essen', 'heiß essen'], ['leicht zu kochen', 'schwer zu kochen'], ['mild', 'scharf'], ['nur für Kinder', 'nur für Erwachsene'], ['gehört nie auf Pizza', 'gehört immer auf Pizza'], ['isst man elegant', 'isst man schlampig']],
  italy: [['feig', 'mutig'], ['ungefährlich', 'lebensgefährlich'], ['langsam', 'schnell'], ['kinderleicht', 'unmöglich'], ['leise', 'laut'], ['völlig nutzlos', 'überlebenswichtig'], ['erlaubt', 'streng verboten'], ['nah', 'weit weg'], ['Spaziergang', 'Abenteuer'], ['nie wieder', 'jederzeit wieder']],
  party: [['langweilig', 'wild'], ['bringt Pech', 'bringt Glück'], ['früh am Abend', 'spät in der Nacht'], ['peinlich', 'cool'], ['mit den Eltern', 'nur mit Freunden'], ['schlechte Idee', 'geniale Idee'], ['Einschlafmusik', 'Tanzmusik'], ['nüchtern lustig', 'nur spät nachts lustig'], ['normaler Dienstag', 'Party des Jahres'], ['vergisst man sofort', 'vergisst man nie']],
  show: [['schlechter Film', 'Meisterwerk'], ['Bösewicht', 'Held'], ['traurig', 'lustig'], ['unbekannt', 'weltberühmt'], ['überschätzt', 'unterschätzt'], ['unrealistisch', 'realistisch'], ['harmlos', 'gruselig'], ['untalentiert', 'talentiert'], ['für daheim', 'für die große Leinwand'], ['Flüstern', 'Schreien']],
  friends: [['unwichtig', 'wichtig'], ['verzeihlich', 'unverzeihlich'], ['macht man allein', 'macht man nur gemeinsam'], ['nervig', 'liebenswert'], ['unhöflich', 'höflich'], ['kleine Notlüge', 'großer Verrat'], ['schlechtes Geschenk', 'perfektes Geschenk'], ['entspannt', 'stressig'], ['erzählt man jedem', 'nimmt man mit ins Grab'], ['passt zu keinem von uns', 'passt zu uns allen']],
};

/** Kuriose, aber wahre Antworten für Bluff. */
export const FACTS: Pool<{ question: string; answer: string }> = {
  food: [
    { question: 'Nach wem ist der Cappuccino benannt?', answer: 'Nach den Kapuzinermönchen' },
    { question: 'Als was wurde Ketchup in den USA um 1830 verkauft?', answer: 'Als Medizin' },
    { question: 'Was ist eine Banane, botanisch gesehen?', answer: 'Eine Beere' },
    { question: 'Was heißt „Tiramisu“ wörtlich?', answer: 'Zieh mich hoch' },
    { question: 'Was heißt „Vermicelli“ wörtlich?', answer: 'Würmchen' },
    { question: 'In welchem Land wurde die Pizza Hawaii erfunden?', answer: 'Kanada' },
    { question: 'Was heißt „Biscotti“ wörtlich?', answer: 'Zweimal gebacken' },
    { question: 'Was heißt „Linguine“ wörtlich?', answer: 'Kleine Zungen' },
  ],
  italy: [
    { question: 'Wie lange dauerte der kürzeste Krieg der Geschichte ungefähr?', answer: '40 Minuten' },
    { question: 'Wonach riecht Mondstaub laut den Astronauten?', answer: 'Nach Schießpulver' },
    { question: 'Wer waren 1783 die ersten Passagiere eines Heißluftballons?', answer: 'Ein Schaf, eine Ente und ein Hahn' },
    { question: 'Welche Farbe hat die Blackbox im Flugzeug?', answer: 'Orange' },
    { question: 'Was ist das Nationaltier Schottlands?', answer: 'Das Einhorn' },
    { question: 'Wie viele Herzen hat ein Oktopus?', answer: 'Drei' },
    { question: 'Welches Kinderspiel war bis 1920 olympisch?', answer: 'Tauziehen' },
    { question: 'Welche Form hat der Kot von Wombats?', answer: 'Würfel' },
  ],
  party: [
    { question: 'Was brach 1518 in Straßburg aus?', answer: 'Eine Tanzwut' },
    { question: 'Was werfen Dänen zu Silvester traditionell gegen die Türen ihrer Freunde?', answer: 'Altes Geschirr' },
    { question: 'Was heißt „Karaoke“ wörtlich?', answer: 'Leeres Orchester' },
    { question: 'Womit wird man in Dänemark überschüttet, wenn man mit 25 noch ledig ist?', answer: 'Mit Zimt' },
    { question: 'Welche Weltmeisterschaft findet jedes Jahr im finnischen Sonkajärvi statt?', answer: 'Die im Frauentragen' },
    { question: 'Was trägt man in Kolumbien zu Silvester um den Häuserblock, um viel zu reisen?', answer: 'Einen leeren Koffer' },
    { question: 'Was isst man in Spanien um Mitternacht zu jedem Glockenschlag?', answer: 'Eine Weintraube' },
    { question: 'Für wen wird im thailändischen Lopburi jedes Jahr ein Festmahl aufgebaut?', answer: 'Für die Affen' },
  ],
  show: [
    { question: 'Woraus bestanden die Oscars während des Zweiten Weltkriegs?', answer: 'Aus bemaltem Gips' },
    { question: 'Was diente in Hitchcocks „Psycho“ als Blut?', answer: 'Schokoladensirup' },
    { question: 'Welches Tier steckt unter anderem im Brüllen des T-Rex in „Jurassic Park“?', answer: 'Ein Elefantenbaby' },
    { question: 'Womit macht man beim Film traditionell das Geräusch von Pferdehufen?', answer: 'Mit Kokosnussschalen' },
    { question: 'Wohin wünscht man sich im italienischen Theater vor dem Auftritt?', answer: 'Ins Maul des Wolfs' },
    { question: 'Welche Farbe bringt auf italienischen Bühnen Unglück?', answer: 'Violett' },
    { question: 'Welchen Namen darf man im englischen Theater nie laut sagen?', answer: 'Macbeth' },
    { question: 'Was war der erste vollständig am Computer animierte Kinofilm?', answer: 'Toy Story' },
  ],
  friends: [
    { question: 'Was tun Seeotter beim Schlafen manchmal, um sich nicht zu verlieren?', answer: 'Sie halten sich an den Pfoten' },
    { question: 'Was schenken manche Pinguine ihrer Auserwählten?', answer: 'Einen Kieselstein' },
    { question: 'Was haben laut Forschern auch Kühe?', answer: 'Beste Freundinnen' },
    { question: 'Welches Haustier darf man in der Schweiz nicht allein halten?', answer: 'Meerschweinchen' },
    { question: 'Was teilt man laut Wortherkunft mit einem „Kumpan“?', answer: 'Das Brot' },
    { question: 'Wie viele enge Freunde hat ein Mensch laut dem Forscher Robin Dunbar?', answer: 'Etwa fünf' },
    { question: 'Wie heißt eine Gruppe Flamingos auf Englisch?', answer: 'Flamboyance' },
    { question: 'An welchem Tag ist der Internationale Tag der Freundschaft?', answer: 'Am 30. Juli' },
  ],
};

/** Letzter Finger: was die ausgeloste Person tun muss. */
export const DARES: Pool<string> = {
  food: ['Du zahlst die nächste Runde Kaffee.', 'Du bestellst beim nächsten Essen für alle.', 'Du suchst das nächste Lokal aus.', 'Du holst allen etwas Süßes.', 'Du gibst jemandem deinen nächsten ersten Bissen ab.', 'Du beschreibst dein letztes Essen wie ein Sternekoch.', 'Du räumst nach dem nächsten Essen für alle auf.', 'Du lässt dir dein nächstes Getränk von den anderen aussuchen.'],
  italy: ['Du fragst jemanden nach dem Weg zu einem Ort, den es nicht gibt.', 'Du schleichst zehn Meter wie ein Geheimagent.', 'Du lässt dich eine Minute lang mit geschlossenen Augen führen.', 'Du redest eine Minute lang nur mit den Händen.', 'Du nimmst die nächste Mutprobe an, die der Gruppe einfällt.', 'Du flüsterst bis zum nächsten Spiel.', 'Du hältst eine Rede über das Nächste, das ihr seht.', 'Du gehst bis zum nächsten Spiel nur rückwärts.'],
  party: ['Du bringst den nächsten Trinkspruch aus.', 'Du tanzt 20 Sekunden ohne Musik.', 'Du bestimmst das nächste Lied und singst mit.', 'Du startest einen Countdown für irgendetwas.', 'Du forderst jemanden zum Tanzduell heraus.', 'Du zeigst deinen besten Tanzschritt.', 'Du holst dir drei High-Fives von Leuten, die nicht damit rechnen.', 'Du stößt mit jedem einzeln an, auch mit Wasser.'],
  show: ['Du spielst eine Filmszene, bis jemand sie errät.', 'Du sprichst eine Minute wie ein Nachrichtensprecher.', 'Du hältst eine Oscar-Dankesrede.', 'Du machst die Stimme einer Person aus der Gruppe nach.', 'Du singst den Refrain deines Lieblingslieds.', 'Du bewegst dich 30 Sekunden in Zeitlupe.', 'Du stellst dich so vor, als wärst du weltberühmt.', 'Du kommentierst die nächste Minute wie ein Sportreporter.'],
  friends: ['Du machst jedem ein ehrliches Kompliment.', 'Du verrätst etwas, das noch niemand hier weiß.', 'Du beantwortest eine Frage der Gruppe ehrlich.', 'Du trägst eine Stunde die Tasche einer anderen Person.', 'Du erzählst deine peinlichste Geschichte.', 'Du machst das nächste Gruppenfoto und suchst die Pose aus.', 'Du zeigst das letzte Foto auf deinem Handy.', 'Du bekommst bis zum Abend einen neuen Spitznamen.'],
};
