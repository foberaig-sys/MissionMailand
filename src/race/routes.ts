// Feste Orte von „The Race“. Achtung, Spoiler: Vor dem Start zeigt die App davon nur den Startpunkt.
import type { Place } from './race';

export type Route = { start: Place; /** Drei Stationen, zuletzt der Zielort. */ targets: readonly Place[] };

const START: Place = { name: 'Piazza del Duomo', lat: 45.4637188, lon: 9.1906043 };
const FINISH: Place = { name: 'Santa Maria delle Grazie', lat: 45.465963, lon: 9.1709621 };

/** Team A und Team B. */
export const ROUTES: readonly [Route, Route] = [
  {
    start: START,
    targets: [
      { name: 'Teatro alla Scala', lat: 45.4674021, lon: 9.1895512 },
      { name: 'Castello Sforzesco', lat: 45.4704762, lon: 9.1793325 },
      { name: 'Ago, Filo e Nodo', lat: 45.4681148, lon: 9.1771182 },
      FINISH,
    ],
  },
  {
    start: START,
    targets: [
      { name: 'Colonne di San Lorenzo', lat: 45.4582267, lon: 9.1818469 },
      { name: 'Basilica di Sant’Ambrogio', lat: 45.462292, lon: 9.1755604 },
      { name: 'Museo Leonardo da Vinci', lat: 45.4628869, lon: 9.1706523 },
      FINISH,
    ],
  },
];

/** Stand der Uhr beim Start, je Team. Negativ = Zeitvorteil als Ausgleich für die unterschiedlich langen Wege. */
export const START_OFFSET_MS: readonly [number, number] = [0, -2 * 60_000];

/** Erfundene Orte fürs Ausprobieren, damit die echten Ziele geheim bleiben. */
export const TEST_ROUTE: Route = {
  start: { name: 'Teststart', lat: 45.4842, lon: 9.2044 },
  targets: [
    { name: 'Teststation 1', lat: 45.4905, lon: 9.1962 },
    { name: 'Teststation 2', lat: 45.4968, lon: 9.2075 },
    { name: 'Teststation 3', lat: 45.4893, lon: 9.2183 },
    { name: 'Testziel', lat: 45.4811, lon: 9.2151 },
  ],
};
