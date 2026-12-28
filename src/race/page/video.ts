// Läuft in der Kartenseite: rechnet das Video Bild für Bild und gibt es als MP4 zurück.
import type { Map as MapLibre } from 'maplibre-gl';
import { BufferTarget, canEncodeVideo, CanvasSource, Mp4OutputFormat, Output } from 'mediabunny';

import type { Coord, Segment } from '../race';
import { mapStyle, post } from './map';
import type { VideoData } from './messages';

declare const maplibregl: typeof import('maplibre-gl');

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const INTRO = 1.5;
const LEG = 4.2;
const HOLD = 1.8;
const OUTRO = 4.5;
const RED = '#C4261D';
const FONT = '-apple-system, system-ui, sans-serif';

type Vertex = { x: number; y: number; at: number; gap: boolean };
type Point = { x: number; y: number };

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

// Web-Mercator, 0 bis 1. Darin sind Strecken am Bildschirm gerade.
const project = ([lon, lat]: Coord): Point => ({
  x: (lon + 180) / 360,
  y: (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2,
});
const unproject = ({ x, y }: Point): Coord => [x * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI];

/** Eckpunkte eines Abschnitts mit ihrem Anteil am Weg (0 bis 1). */
function vertices(segments: Segment[]): Vertex[] {
  const list: Vertex[] = [];
  let length = 0;
  for (const segment of segments) {
    segment.coords.forEach((coord, i) => {
      const point = project(coord);
      const last = list[list.length - 1];
      if (last) length += Math.hypot(point.x - last.x, point.y - last.y);
      if (i > 0 || !last) list.push({ ...point, at: length, gap: i > 0 && segment.gap });
    });
  }
  return list.map((v) => ({ ...v, at: length ? v.at / length : 1 }));
}

function positionAt(path: Vertex[], f: number): Point {
  const i = path.findIndex((v) => v.at >= f);
  if (i <= 0) return path[i === 0 ? 0 : path.length - 1];
  const [a, b] = [path[i - 1], path[i]];
  const t = b.at > a.at ? (f - a.at) / (b.at - a.at) : 1;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export async function makeVideo(data: VideoData) {
  const codec = data.codec ?? 'avc';
  if (typeof VideoEncoder === 'undefined' || !(await canEncodeVideo(codec, { width: WIDTH, height: HEIGHT }))) {
    throw new Error('Dieses Gerät kann hier kein MP4-Video erzeugen.');
  }
  const style = await Promise.race([mapStyle, new Promise<null>((r) => setTimeout(() => r(null), 12_000))]);
  if (!style) throw new Error('Die Karte lässt sich nicht laden. Für das Video braucht ihr Internet.');

  document.body.classList.add('video');
  const container = document.getElementById('video-map')!;
  container.replaceChildren();
  const map: MapLibre = new maplibregl.Map({
    container,
    style,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    pixelRatio: WIDTH / container.clientWidth,
    canvasContextAttributes: { preserveDrawingBuffer: true },
  });
  const canvas = document.getElementById('video') as HTMLCanvasElement;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  try {
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
    const source = new CanvasSource(canvas, { codec, bitrate: 6_000_000, keyFrameInterval: 2 });
    output.addVideoTrack(source, { frameRate: FPS });
    await output.start();
    await render(map, canvas, data, async (frame, count) => {
      await source.add(frame / FPS, 1 / FPS);
      if (frame % 6 === 0) post({ type: 'progress', value: frame / count });
    });
    await output.finalize();
    send(new Uint8Array(output.target.buffer!));
  } finally {
    map.remove();
    document.body.classList.remove('video');
  }
}

function send(bytes: Uint8Array) {
  // Durch 3 teilbar, damit sich die Base64-Stücke aneinanderhängen lassen.
  const size = 3 * 131_072;
  for (let i = 0; i < bytes.length; i += size) {
    const part = bytes.subarray(i, i + size);
    let text = '';
    for (let j = 0; j < part.length; j += 8_192) text += String.fromCharCode(...part.subarray(j, j + 8_192));
    post({ type: 'chunk', data: btoa(text) });
  }
  post({ type: 'done' });
}

async function render(map: MapLibre, canvas: HTMLCanvasElement, data: VideoData, onFrame: (frame: number, count: number) => Promise<void>) {
  const ctx = canvas.getContext('2d')!;
  const paths = data.stops.map((s) => vertices(s.segments));
  const start = project(data.start.coord);
  const stops = data.stops.map((s) => project(s.coord));

  const all = [start, ...stops, ...paths.flat()].map(unproject);
  const bounds = all.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(all[0], all[0]));
  const w = map.getContainer().clientWidth;
  const overview = map.cameraForBounds(bounds, { padding: { top: w * 0.36, bottom: w * 0.66, left: w * 0.12, right: w * 0.12 }, maxZoom: 16 })!;
  const wide = { ...project(maplibregl.LngLat.convert(overview.center!).toArray() as Coord), zoom: overview.zoom! };
  const near = clamp(wide.zoom + 1.6, 12, 16);

  const count = Math.round((INTRO + data.stops.length * (LEG + HOLD) + OUTRO) * FPS);
  const outroFrom = count / FPS - OUTRO;
  const camera = { ...start };
  let patience = 6_000;

  /** Wartet, bis alle Kartenteile da sind. Bei schlechtem Netz geht es nach kurzer Zeit trotzdem weiter. */
  const settled = () =>
    new Promise<void>((resolve) => {
      const done = (late: boolean) => {
        clearTimeout(timer);
        map.off('idle', onIdle);
        patience = late ? Math.max(400, patience / 2) : 6_000;
        resolve();
      };
      const onIdle = () => done(false);
      const timer = setTimeout(() => done(true), patience);
      map.on('idle', onIdle);
      map.triggerRepaint();
    });

  for (let frame = 0; frame < count; frame++) {
    const t = frame / FPS;
    // Wo ist das Team gerade?
    const inLegs = clamp(t - INTRO, 0, data.stops.length * (LEG + HOLD) - 1e-6);
    const leg = Math.floor(inLegs / (LEG + HOLD));
    const inLeg = inLegs - leg * (LEG + HOLD);
    const f = t < INTRO ? 0 : ease(clamp(inLeg / LEG));
    const head = positionAt(paths[leg], f);
    camera.x += (head.x - camera.x) * 0.12;
    camera.y += (head.y - camera.y) * 0.12;
    const out = ease(clamp((t - outroFrom) / 1.8));
    const center = unproject({ x: camera.x + (wide.x - camera.x) * out, y: camera.y + (wide.y - camera.y) * out });
    map.jumpTo({ center, zoom: near + (wide.zoom - near) * out });
    await settled();

    ctx.drawImage(map.getCanvas(), 0, 0, WIDTH, HEIGHT);
    const scale = WIDTH / w;
    const toScreen = (p: Point) => {
      const s = map.project(unproject(p));
      return { x: s.x * scale, y: s.y * scale };
    };
    paths.forEach((path, i) => i <= leg && drawPath(ctx, path, i < leg ? 1 : f, toScreen));

    const arrived = t < INTRO ? 0 : leg + (inLeg >= LEG ? 1 : 0);
    drawStop(ctx, toScreen(start), 'S', RED);
    stops.forEach((stop, i) => i < arrived && (data.stops[i].guide ? drawStop(ctx, toScreen(stop), String(i + 1), '#1D1608') : drawStop(ctx, toScreen(stop), 'Z', RED)));
    if (out === 0) drawHead(ctx, toScreen(head));

    drawTop(ctx, data.team);
    if (t < INTRO) drawCard(ctx, 'Start', data.start.name, '', clamp(t / 0.3));
    else if (t < outroFrom && inLeg >= LEG) {
      const stop = data.stops[leg];
      drawCard(ctx, `${stop.guide ? `Station ${leg + 1}` : 'Ziel'} · ${stop.time}`, stop.name, stop.guide ? `Führung: ${stop.guide}` : '', clamp((inLeg - LEG) / 0.25));
    } else if (t >= outroFrom) drawCard(ctx, data.team, data.total, 'Gesamtzeit ohne Aufnahmen', clamp((t - outroFrom - 1) / 0.4), true);
    drawAttribution(ctx);
    await onFrame(frame, count);
  }
}

function drawPath(ctx: CanvasRenderingContext2D, path: Vertex[], until: number, toScreen: (p: Point) => Point) {
  const end = positionAt(path, until);
  const visible = [...path.filter((v) => v.at < until), { ...end, at: until, gap: path.find((v) => v.at >= until)?.gap ?? false }];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Zusammenhängende Stücke gleicher Art auf einmal zeichnen, sonst brechen die Strichmuster ab.
  let i = 1;
  while (i < visible.length) {
    const { gap } = visible[i];
    const points = [toScreen(visible[i - 1])];
    for (; i < visible.length && visible[i].gap === gap; i++) points.push(toScreen(visible[i]));
    const trace = (color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      points.forEach((p, n) => (n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    };
    if (!gap) trace('#fff', 24);
    ctx.setLineDash(gap ? [6, 26] : []);
    trace(RED, 13);
    ctx.setLineDash([]);
  }
}

function disc(ctx: CanvasRenderingContext2D, p: Point, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, 7);
  ctx.fill();
}

function drawStop(ctx: CanvasRenderingContext2D, p: Point, label: string, color: string) {
  disc(ctx, p, 40, '#fff');
  disc(ctx, p, 33, color);
  text(ctx, label, p.x, p.y + 14, 40, '#fff', 'center');
}

function drawHead(ctx: CanvasRenderingContext2D, p: Point) {
  disc(ctx, p, 28, '#fff');
  disc(ctx, p, 20, '#F7C51E');
}

/** Einzeiliger Text, der bei Überlänge kleiner wird. */
function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', weight = 700, maxWidth = WIDTH - 200) {
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  const width = ctx.measureText(value).width;
  if (width > maxWidth) ctx.font = `${weight} ${(size * maxWidth) / width}px ${FONT}`;
  ctx.fillText(value, x, y);
}

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 48);
  ctx.fill();
}

function drawTop(ctx: CanvasRenderingContext2D, team: string) {
  panel(ctx, 60, 110, WIDTH - 120, 150, '#F7C51E');
  text(ctx, 'THE RACE', 110, 168, 32, '#1D1608');
  text(ctx, team, 110, 228, 54, '#1D1608');
}

function drawCard(ctx: CanvasRenderingContext2D, eyebrow: string, title: string, detail: string, alpha: number, big = false) {
  const height = big ? 370 : detail ? 290 : 220;
  const y = HEIGHT - 190 - height;
  ctx.globalAlpha = alpha;
  panel(ctx, 60, y, WIDTH - 120, height, '#1D1608');
  text(ctx, eyebrow, 110, y + 80, 42, '#F7C51E');
  text(ctx, title, 110, y + (big ? 220 : 155), big ? 140 : 66, '#fff');
  if (detail) text(ctx, detail, 110, y + height - 55, 42, '#fff', 'left', 500);
  ctx.globalAlpha = 1;
}

function drawAttribution(ctx: CanvasRenderingContext2D) {
  const value = 'OpenFreeMap © OpenMapTiles · Daten von OpenStreetMap';
  ctx.font = `500 28px ${FONT}`;
  const width = ctx.measureText(value).width + 40;
  ctx.fillStyle = '#ffffffd9';
  ctx.fillRect(WIDTH - width, HEIGHT - 54, width, 54);
  text(ctx, value, WIDTH - 20, HEIGHT - 18, 28, '#1D1608', 'right', 500);
}
