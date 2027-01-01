# Mission Mailand – iOS-App

Partyspiel für eine Gruppenreise zu sechst nach Mailand: täglich eine Geheimmission auf dem Fahrschein,
ein geführter Ablauf über vier Tage, Punktestand und Regeln. Gebaut mit **Expo / React Native** (SDK 58).
Die App braucht kein Konto, und alle Daten bleiben auf dem jeweiligen iPhone. Internet brauchen nur die Kartenbilder
und das Video von „The Race“.

> Vorsicht, Spoiler: Alle Missionen stehen im Klartext in `src/game/content.ts`.

## Auf dem Mac bauen und aufs iPhone installieren

### Einmalig einrichten

1. **Xcode** (aktuelle Version) aus dem Mac App Store installieren, einmal öffnen und die iOS-Komponenten laden lassen.
2. In Xcode unter **Settings → Accounts** mit der Apple-ID des Developer-Kontos anmelden. Dann das Team wählen,
   **Manage Certificates → + → Apple Development**.
3. [Homebrew](https://brew.sh) installieren, danach im Terminal:

   ```bash
   brew install node cocoapods
   ```

4. Projekt holen:

   ```bash
   git clone -b claude/serene-clarke-xjla33 https://github.com/foberaig-sys/MissionMailand.git
   cd MissionMailand
   npm ci
   ```

`npm audit fix --force` hier nie ausführen: Das setzt Expo auf eine alte, unpassende Version zurück.
Rückgängig machen: `git restore package.json package-lock.json && npm ci`.

### iPhone installieren

1. iPhone per Kabel anschließen, entsperren und **Diesem Computer vertrauen** bestätigen.
2. Am iPhone **Einstellungen → Datenschutz & Sicherheit → Entwicklermodus** einschalten (startet neu).
   Der Punkt erscheint erst, wenn das iPhone einmal mit Xcode verbunden war.
3. Im Projektordner:

   ```bash
   npm run iphone
   ```

   iPhone auswählen, bei Nachfrage das Team wählen. Der erste Build dauert am längsten.

Die App läuft danach ohne Mac und ohne Kabel. Für jedes weitere iPhone die drei Schritte wiederholen.
Mit dem Developer-Konto bleibt sie bis zu ein Jahr gültig.

### Neue Version installieren

```bash
git pull
npm ci
rm -rf ios
npm run iphone
```

Namen, Punkte und PINs bleiben dabei erhalten.

### Im Simulator ansehen

```bash
npm run ios
```

### Verteilen über TestFlight (statt Kabel)

1. In [App Store Connect](https://appstoreconnect.apple.com) eine App mit der Bundle-ID
   `at.oberaigner.missionmailand` anlegen (die ID entsteht beim ersten Build).
2. `npx expo prebuild -p ios`, dann `xed ios`.
3. In Xcode als Ziel **Any iOS Device** wählen, **Product → Archive**, dann
   **Distribute App → TestFlight & App Store**.

Interne Tester (Personen im eigenen App-Store-Connect-Team) können sofort laden. Für externe Tester prüft
Apple den ersten Build, das kann Tage dauern.

## Wichtig beim Spielen

- Gespielt wird mit **einem gemeinsamen Handy**, das reihum geht. Handys gleichen sich nicht untereinander ab.
  Nur bei „The Race“ braucht jedes Team ein eigenes iPhone mit dieser App.
- Die Missionen hängen am Platz (Person 1 bis 6), nicht am Namen.
- Die Startseite „Fortschritt“ zeigt oben die aktuelle Quest und darunter alle Challenges. Bis 12 Uhr kommen zuerst offene Schritte vom Vorabend dran.
- **Testmodus:** Bis zum 30.12. um Mitternacht sind alle Tage offen und zeigen Testmissionen. Dann startet das
  echte Spiel von selbst und löscht Punkte, Fortschritt, Tausche und PINs aus dem Test. Namen, Farben, Themen und roter Faden bleiben.
- **PIN:** Beim ersten Öffnen legt jede Person 4 Ziffern fest. Nach 5 falschen Versuchen ist der Platz 1 Minute
  gesperrt. Gelöschte PINs stehen für alle sichtbar im Tab „Einstellungen“. Eine PIN gilt nur auf dem Handy, auf dem sie
  festgelegt wurde.
- **Quest bearbeiten:** Challenges lassen sich beliebig oft einplanen und durch Ziehen verschieben, auch in einen anderen Tag. Gespielt wird von
  oben nach unten. Nur das Finale gibt es einmal. Weitere Geheimmissionen am selben Tag zählen je 1 Punkt.
- **Farben:** Jede Person wählt in den Einstellungen eine von 15 Farben oder mischt über das Plus eine eigene, keine doppelt. Sie liegt hinter dem Profilbild und färbt die
  aktuelle Quest, wenn die Person dran ist. Schwarz (im dunklen Modus Weiß) heißt: alle zusammen.
  Ausgewählt wird sie auf der Seite der Person: Profilbild unter der Figur antippen, die Figur wechselt sofort mit.
- **In der Quest wischen:** Jede Person füllt mit ihrer Figur fast den ganzen Bildschirm. Links und rechts geht es zur nächsten, die
  Knöpfe am Fuß gelten für die Person, die gerade zu sehen ist (`src/ui/PlayerPager.tsx`).
- Missionen öffnen im echten Spiel jeden Tag um Mitternacht. Eine offene Mission verschwindet nach
  45 Sekunden sowie beim Verlassen der App.

## The Race

1. **Standardroute:** Start, Stationen und Zielort beider Teams stehen in `src/race/routes.ts`, ebenso der Startwert der Uhr
   (Team B beginnt bei −2:00). Vor dem Start verrät die App nur den Startpunkt.
2. **Einstellen:** Auf der Startseite „The Race“ antippen, dann „The Race öffnen“. Dort Teams, Route und Zeiten festlegen. Beim Start wählt jedes
   Handy Team A oder B.
   - **Eigene Orte:** Start, Ziel und 1 bis 8 Stationen je Team auf der Karte antippen oder suchen. Die Suche fragt OpenStreetMap (Nominatim).
   - **Zeiten:** Pause je Station und Startwert jeder Uhr in Schritten von 30 Sekunden.
   - Steht The Race mehrmals im roten Faden, hat jedes Rennen eigene Einstellungen. Auf dem Handy liegt immer nur ein Lauf; vor dem nächsten das Video sichern.
3. **Zweites iPhone:** App genauso installieren. „Einstellungen teilen“, den Text ans andere Handy schicken und dort einfügen.
4. **Ausprobieren:** „Mit simuliertem Weg testen“ spielt ein ganzes Rennen mit erfundenen Orten in etwa 2 Minuten, samt U-Bahn-Lücke und Video.
5. **Vertippt?** „Doch noch nicht da“ oder „Ankunft zurücknehmen“ löscht die letzte Ankunft. Die Uhr läuft weiter, als hätte niemand getippt.
6. **Beste Stadtführung:** Nach dem Rennen stimmen alle am gemeinsamen Handy geheim ab. Die beste bringt 1 Punkt, bei Gleichstand entscheidet das Los.

Der Weg wird auch bei gesperrtem iPhone aufgezeichnet; es genügt „Beim Verwenden der App“. Wer die App im
App-Umschalter wegwischt, stoppt die Aufzeichnung bis zum nächsten Öffnen. Die Uhr stimmt trotzdem.

Karte: [OpenFreeMap](https://openfreemap.org) mit Daten von OpenStreetMap.
Die Quellenangabe auf Karte und Video ist Pflicht und muss stehen bleiben.

## Avatare

Die Porträts liegen in `assets/avatars/`, die Ganzkörperfiguren in `assets/figures/`. Die App erkennt sie an den ersten zwei Buchstaben des Namens, zum Beispiel „Lu“ für
Lukas oder Luki. Passt kein Bild, erscheint der Anfangsbuchstabe. Zuordnung: `src/ui/avatars.ts`.
Fürs Video in The Race liegen die Porträts zusätzlich klein in `src/ui/faces.generated.ts` (240 px, PNG mit Transparenz als Daten-URL). Beide sind freigestellt, damit die gewählte Farbe dahinter erscheint. Wer ein Porträt tauscht, muss es dort ebenfalls erneuern.

## Entwicklung

```bash
npm test           # Spiellogik
npm run typecheck  # TypeScript
```

| Pfad | Inhalt |
|---|---|
| `src/game/content.ts` | Missionen, Reisetage, Punkte, Regeln, Standard für den roten Faden (`DEFAULT_PLAN`) |
| `src/game/plan.ts` | Ablauf: Schritte eines Tages, Überspringen, roten Faden ändern, Anleitung |
| `src/game/ballot.ts` | Auslosung des Tabuworts: schreiben, abstimmen, Los |
| `src/game/seed.ts` | Das Los eines Spiels: verteilt die Missionen in jedem Spiel anders |
| `src/game/themes.ts` | Themen: Missionen, Tabuwörter, Objekte, Führungen und Siegerehrungen je Thema |
| `src/game/sidequests.ts` | Fragen der Sidequests je Thema (Deutsch, Italienisch, Englisch) |
| `src/games/content.ts` | Begriffe und Fragen der Mini-Games je Thema |
| `src/games/wordCards.ts` | Begriffe und Extra-Regeln für Kopfkino, normal und ab 18 |
| `src/games/logic.ts` | Mini-Games: Namen, Farben, Anleitung und Regeln |
| `src/games/art.tsx`, `cards.tsx` | Zeichen der Mini-Games und Spielkarten |
| `src/games/ui.tsx` | Gerüst aller Mini-Games: Farbfläche, Ablage, Mitspieler, Übergabe |
| `scripts/make-sounds.js` | erzeugt die Geräusche in `assets/sounds` |
| `src/games/sound.ts`, `replay.ts` | Geräusche laden und zuverlässig von vorn abspielen |
| `src/games/*.tsx` | je ein Mini-Game |
| `src/ui/Intro.tsx` | Startbildschirm: Zeichen, Name und Wellen |
| `src/ui/logo.ts` | Zeichen der App, auch für App-Symbol und Startbild |
| `src/race/race.ts` | Regeln, Uhr und Weg von „The Race“ (reine Funktionen) |
| `src/race/routes.ts` | Standardroute und Startwert der Uhr |
| `src/race/art.ts` | Startbogen und Zielflagge für Karte, Video und App |
| `src/race/page/` | Karte und Video; nach Änderungen `npm run build:map` ausführen |
| `src/ui/avatars.ts` | Avatare der Spieler |
| `src/game/game.ts` | Spiellogik (reine Funktionen) |
| `src/store.tsx` | Zustand und Speichern |
| `src/app/` | Bildschirme (Expo Router) |
| `src/ui/` | Farben, Textstile, Bausteine, roter Faden |
| `scripts/make-icon.js` | erzeugt Icon und Startbild: `node --import tsx scripts/make-icon.js` |

`react-native-worklets`, `-reanimated` und `-gesture-handler` nutzt die App nicht selbst. Expo Router zieht sie
mit; sie stehen in `package.json`, damit npm die zu Expo SDK 58 passenden Versionen installiert.

`ios/` wird von Expo erzeugt und nicht eingecheckt; Einstellungen gehören in `app.json`.
