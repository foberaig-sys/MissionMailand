// Läuft in der Kartenseite (WebView): interaktive Karte mit Weg, Zielen und Standort.
import type { Map as MapLibre, Marker as MapMarker, StyleSpecification } from 'maplibre-gl';

import type { Coord, Segment } from '../race';
import type { FromPage, Marker, ToPage } from './messages';
import { makeVideo } from './video';

declare const maplibregl: typeof import('maplibre-gl');

// OpenFreeMap: OpenStreetMap-Karte ohne Schlüssel und Konto, Nutzung auch in Videos erlaubt, Quellenangabe Pflicht.
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const MILAN: Coord = [9.19, 45.4642];
const RED = '#C4261D';

const blank: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#ECE9E2' } }],
};

let resolveStyle: (style: StyleSpecification) => void;
/** Kartenstil, sobald er geladen ist. Ohne Netz wird es alle 8 Sekunden neu versucht. */
export const mapStyle = new Promise<StyleSpecification>((resolve) => (resolveStyle = resolve));
async function loadStyle() {
  try {
    const response = await fetch(STYLE_URL);
    if (!response.ok) throw new Error(String(response.status));
    resolveStyle(await response.json());
  } catch {
    setTimeout(loadStyle, 8_000);
  }
}

export function post(message: FromPage) {
  const text = JSON.stringify(message);
  const native = (window as any).ReactNativeWebView;
  if (native) native.postMessage(text);
  else window.parent.postMessage(text, '*');
}

let map: MapLibre;
let following = false;
/** Ausschnitt zeigt alles und wird bei Größenänderungen nachgezogen, bis jemand die Karte bewegt. */
let fitted = false;
let state: Extract<ToPage, { type: 'show' }> = { type: 'show', markers: [], route: [], me: null };
let shown: { key: string; marker: MapMarker }[] = [];

const lines = (gap: boolean) => ({
  type: 'FeatureCollection' as const,
  features: state.route
    .filter((s: Segment) => s.gap === gap && s.coords.length > 1)
    .map((s: Segment) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: s.coords } })),
});
const dot = () => ({
  type: 'FeatureCollection' as const,
  features: state.me ? [{ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: state.me.coord } }] : [],
});

function draw() {
  if (!map.getSource('me')) return;
  (map.getSource('route') as any).setData(lines(false));
  (map.getSource('gaps') as any).setData(lines(true));
  (map.getSource('me') as any).setData(dot());
}

function addLayers() {
  if (map.getSource('me')) return;
  map.addSource('route', { type: 'geojson', data: lines(false) });
  map.addSource('gaps', { type: 'geojson', data: lines(true) });
  map.addSource('me', { type: 'geojson', data: dot() });
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const;
  map.addLayer({ id: 'gaps', type: 'line', source: 'gaps', layout: { 'line-join': 'round' }, paint: { 'line-color': RED, 'line-width': 4, 'line-dasharray': [1.5, 1.5], 'line-opacity': 0.8 } });
  map.addLayer({ id: 'casing', type: 'line', source: 'route', layout: round, paint: { 'line-color': '#fff', 'line-width': 9 } });
  map.addLayer({ id: 'route', type: 'line', source: 'route', layout: round, paint: { 'line-color': RED, 'line-width': 5 } });
  map.addLayer({ id: 'halo', type: 'circle', source: 'me', paint: { 'circle-radius': 20, 'circle-color': '#0A7AFF', 'circle-opacity': 0.18 } });
  map.addLayer({ id: 'me', type: 'circle', source: 'me', paint: { 'circle-radius': 8, 'circle-color': '#0A7AFF', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } });
}

function markerElement({ label, tone }: Marker) {
  const element = document.createElement('div');
  element.className = `pin ${tone}`;
  const text = document.createElement('span');
  text.textContent = label;
  element.append(text, document.createElement('i'));
  return element;
}

function drawMarkers() {
  const keep = new Set(state.markers.map((m) => JSON.stringify(m)));
  shown = shown.filter(({ key, marker }) => keep.has(key) || void marker.remove());
  for (const m of state.markers) {
    const key = JSON.stringify(m);
    if (shown.some((s) => s.key === key)) continue;
    const marker = new maplibregl.Marker({ element: markerElement(m), anchor: 'bottom' }).setLngLat([m.lon, m.lat]).addTo(map);
    shown.push({ key, marker });
  }
}

function fit() {
  const coords: Coord[] = [...state.markers.map((m): Coord => [m.lon, m.lat]), ...state.route.flatMap((s) => s.coords)];
  if (state.me) coords.push(state.me.coord);
  if (!coords.length) return;
  const bounds = coords.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
  map.fitBounds(bounds, { padding: { top: 90, bottom: 60, left: 100, right: 100 }, maxZoom: 15.5, duration: 500 });
}

const follow = () => {
  if (state.me) map.easeTo({ center: state.me.coord, zoom: Math.max(map.getZoom(), 15), duration: 500 });
};

function receive(message: ToPage) {
  switch (message.type) {
    case 'show':
      state = message;
      draw();
      drawMarkers();
      if (following) follow();
      break;
    case 'fit':
      following = false;
      fitted = true;
      fit();
      break;
    case 'follow':
      following = true;
      fitted = false;
      follow();
      break;
    case 'video':
      makeVideo(message.data).catch((error: unknown) => post({ type: 'error', message: error instanceof Error ? error.message : String(error) }));
  }
}

try {
  map = new maplibregl.Map({
    container: 'map',
    style: blank,
    center: MILAN,
    zoom: 12,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(
    new maplibregl.AttributionControl({ compact: false, customAttribution: 'OpenFreeMap © OpenMapTiles · Daten von OpenStreetMap' }),
    'bottom-left',
  );
  map.on('style.load', () => {
    addLayers();
    draw();
  });
  map.on('dragstart', () => {
    if (following) post({ type: 'moved' });
    following = false;
    fitted = false;
  });
  map.on('zoomstart', (e) => {
    if (e.originalEvent) fitted = false;
  });
  map.on('resize', () => {
    if (fitted) fit();
  });
  map.on('click', (e) => post({ type: 'tap', lon: e.lngLat.lng, lat: e.lngLat.lat }));
  void loadStyle();
  void mapStyle.then((style) => {
    // Die Quellenangabe steht schon fest da, nicht doppelt anzeigen.
    for (const source of Object.values(style.sources)) if ('attribution' in source) source.attribution = '';
    map.setStyle(style, { diff: false });
  });
  (window as any).receive = receive;
  post({ type: 'ready' });
} catch (error) {
  post({ type: 'error', message: `Karte: ${error instanceof Error ? error.message : error}` });
}
