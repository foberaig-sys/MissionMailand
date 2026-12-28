// Nur für die Entwicklungsvorschau im Browser: zeichnet auf, solange die Seite offen ist.
import type { TrackPoint } from './race';

let listener: (points: TrackPoint[]) => void = () => undefined;
let watch: number | null = null;

export const onPoints = (next: typeof listener) => {
  listener = next;
};

export async function startTracking() {
  await stopTracking();
  watch = navigator.geolocation.watchPosition(
    ({ timestamp, coords }) => listener([[Math.round(timestamp), coords.latitude, coords.longitude, coords.accuracy]]),
    () => undefined,
    { enableHighAccuracy: true },
  );
}

export async function stopTracking() {
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null;
}
