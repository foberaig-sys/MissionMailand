import type { Place } from './race';

/** Sucht Orte über OpenStreetMap (Nominatim), bevorzugt rund um Mailand. Fragt nur auf Knopfdruck, nie beim Tippen. */
export async function searchPlaces(text: string): Promise<(Place & { detail: string })[]> {
  const query = new URLSearchParams({ q: text.trim(), format: 'jsonv2', limit: '6', 'accept-language': 'it', viewbox: '9.04,45.54,9.28,45.39' });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${query}`);
  if (!response.ok) throw new Error(String(response.status));
  const list = (await response.json()) as { name?: string; display_name: string; lat: string; lon: string }[];
  return list.map(({ name, display_name, lat, lon }) => {
    const [first, ...rest] = display_name.split(', ');
    return { name: (name || first).slice(0, 60), detail: rest.slice(0, 3).join(', '), lat: Number(lat), lon: Number(lon) };
  });
}
