// Zeichnung des Fingerabdrucks, für den Startbildschirm und (über scripts/make-icon.js) für das Startbild.
export const PRINT = { width: 120, height: 150, stroke: 5 };

const X = 60;
const Y = 64;
/** Unteres Ende einer Rille im Abstand r von der Mitte, entlang einer Ellipse. */
const end = (r: number) => 74 + 70 * Math.sqrt(Math.max(0, 1 - (r / 58) ** 2));
const n = (v: number) => v.toFixed(1);
/** Bogen von links nach rechts. `left` und `right` verkürzen die Enden, damit es nicht wie eine Zielscheibe aussieht. */
const ridge = (r: number, left: number, right: number) =>
  `M${n(X - r)} ${n(end(r) - left)}V${Y}A${r} ${n(r * 1.12)} 0 0 1 ${X + r} ${Y}V${n(end(r) - right)}`;

/** Rillen von innen nach außen, dazu kurze Stücke in den Lücken. */
export const RIDGES: readonly string[] = [
  ridge(19, 30, 0),
  ridge(29, 0, 34),
  ridge(39, 26, 8),
  ridge(49, 14, 22),
  `M${X - 19} ${n(end(19) - 19)}V${n(end(19))}`,
  `M${X + 29} ${n(end(29) - 23)}V${n(end(29) - 2)}`,
  `M${X - 39} ${n(end(39) - 15)}V${n(end(39) - 2)}`,
];
/** Die innerste Rille ist der rote Faden. */
export const THREAD = `M${X - 9} 118V${Y}A9 10 0 0 1 ${X + 9} ${Y}V104C${X + 9} 122 ${X + 2} 130 ${X} 143`;
