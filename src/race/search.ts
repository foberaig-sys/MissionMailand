import type { Place } from './race';

export type FoundPlace = Place & { detail: string };

/**
 * Adresssuche über OpenStreetMap (Nominatim). Sucht nur auf Knopfdruck: Vorschläge beim Tippen erlauben die
 * Nutzungsbedingungen nicht. Übertragen wird nur der Suchtext.
 */
export async function searchPlaces(text: string): Promise<FoundPlace[]> {
  const params = new URLSearchParams({
    q: text,
    format: 'jsonv2',
    limit: '6',
    'accept-language': 'de',
    // Großraum Mailand bevorzugen, andere Orte bleiben findbar.
    viewbox: '8.9,45.65,9.45,45.3',
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  if (!response.ok) throw new Error(`Suche: ${response.status}`);
  const results: { display_name: string; name?: string; lat: string; lon: string }[] = await response.json();
  return results.map((r) => ({ name: r.name || r.display_name.split(',')[0], detail: r.display_name, lat: Number(r.lat), lon: Number(r.lon) }));
}
