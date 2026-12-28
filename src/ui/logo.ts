// Zeichen der App: zwei verbundene M für „Mission Mailand“, zugleich die Spitzen des Doms, durchzogen vom roten Faden.
// Genutzt vom Startbildschirm und über scripts/make-icon.js von App-Symbol und Startbild.
export const LOGO = { size: 120, width: 11, thread: 3.2, red: '#E0322A' };
const LINE = 'M20 106V58L40 84L60 42L80 84L100 58V106';
/** Beide M und ihr gemeinsamer mittlerer Balken. */
export const LOGO_BODY: readonly string[] = [LINE, 'M60 106V42'];
/** Der rote Faden läuft in einem Zug durch beide M. */
export const LOGO_THREAD = LINE;
/** Die Madonnina auf der höchsten Spitze. */
export const LOGO_DOT = { x: 60, y: 8, r: 5.5 };
