import { distanceM, type Place } from './race';

export type FoundPlace = Place & { detail: string };

/**
 * Adresssuche über OpenStreetMap (Nominatim). Sucht nur auf Knopfdruck: Vorschläge beim Tippen erlauben die
 * Nutzungsbedingungen nicht. Übertragen wird nur der Suchtext.
 */
export async function searchPlaces(text: string): Promise<FoundPlace[]> {
  const params = new URLSearchParams({
    q: text,
    format: 'jsonv2',
    limit: '12',
    'accept-language': 'de',
    // Großraum Mailand bevorzugen, andere Orte bleiben findbar.
    viewbox: '8.9,45.65,9.45,45.3',
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  if (!response.ok) throw new Error(`Suche: ${response.status}`);
  const results: { display_name: string; name?: string; lat: string; lon: string }[] = await response.json();
  const places = results.map((r) => ({ name: r.name || r.display_name.split(',')[0], detail: r.display_name, lat: Number(r.lat), lon: Number(r.lon) }));
  // Lange Straßen und Plätze stehen in OpenStreetMap in mehreren Stücken. Eines davon genügt.
  return places.filter((p, i) => places.findIndex((q) => q.name === p.name && distanceM(p, q) < 500) === i).slice(0, 6);
}
