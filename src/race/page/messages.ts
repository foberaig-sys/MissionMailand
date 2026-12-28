// Nachrichten zwischen App und Kartenseite.
import type { Coord, Segment } from '../race';

export type Marker = { lon: number; lat: number; label: string; tone: 'start' | 'finish' | 'target' | 'done'; /** Wird gerade bearbeitet. */ active?: boolean };

/** Profilbild als Daten-URL; ohne Bild erscheint der Anfangsbuchstabe auf der Farbe. */
export type Face = { initial: string; color: string; image?: string };

export type VideoData = {
  /** Die Personen des Teams. */
  faces: Face[];
  team: string;
  total: string;
  /** Steht unter der Gesamtzeit. */
  totalNote: string;
  start: { name: string; coord: Coord };
  stops: { name: string; time: string; /** Fehlt am Zielort, dort wird nichts aufgenommen. `face` zählt in `faces`. */ guide?: { name: string; face: number }; coord: Coord; segments: Segment[] }[];
  /** Nur für Tests ohne H.264. */
  codec?: 'avc' | 'vp9';
};

export type ToPage =
  | { type: 'show'; markers: Marker[]; route: Segment[]; me: { coord: Coord; accuracy: number } | null }
  /** Zeigt alle Markierungen und den Weg. */
  | { type: 'fit' }
  /** Folgt dem eigenen Standort. */
  | { type: 'follow' }
  /** Tippen auf die Karte wählt einen Ort. */
  | { type: 'pick' }
  | { type: 'show-place'; coord: Coord }
  | { type: 'video'; data: VideoData };

export type FromPage =
  | { type: 'ready' }
  /** Karte von Hand verschoben, folgt nicht mehr. */
  | { type: 'moved' }
  /** Angetippter Ort. Der Name kommt von der Karte und ist oft leer. */
  | { type: 'picked'; coord: Coord; name: string }
  | { type: 'progress'; value: number }
  /** MP4 in Base64-Stücken, die sich direkt aneinanderhängen lassen. */
  | { type: 'chunk'; data: string }
  | { type: 'done' }
  | { type: 'error'; message: string };
