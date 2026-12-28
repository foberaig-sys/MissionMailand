import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import type { TrackPoint } from './race';

const TASK = 'mission-mailand-race';

type Listener = (points: TrackPoint[]) => void;
let listener: Listener = () => undefined;

const toPoint = ({ timestamp, coords }: Location.LocationObject): TrackPoint => [
  Math.round(timestamp),
  coords.latitude,
  coords.longitude,
  coords.accuracy ?? Infinity,
];

// Muss beim Laden der App definiert sein: iOS ruft die Aufgabe auch auf, wenn die App im Hintergrund läuft.
TaskManager.defineTask<{ locations?: Location.LocationObject[] }>(TASK, async ({ data }) => {
  if (data?.locations?.length) listener(data.locations.map(toPoint));
});

export const onPoints = (next: Listener) => {
  listener = next;
};

/** Zeichnet auch bei gesperrtem Handy weiter. Dafür genügt „Beim Verwenden der App“. */
export async function startTracking() {
  await Location.startLocationUpdatesAsync(TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    distanceInterval: 5,
    activityType: Location.ActivityType.OtherNavigation,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
  });
}

export async function stopTracking() {
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
}
