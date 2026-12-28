// Baut die Kartenseite (MapLibre und Videoerstellung) zu einer einzigen HTML-Datei als TypeScript-Modul.
// Nach Änderungen in src/race/page ausführen: npm run build:map
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(root + path, 'utf8');

const { outputFiles } = await build({
  entryPoints: [root + 'src/race/page/map.ts'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'safari16.4',
  legalComments: 'none',
});
const script = (code) => `<script>${code.replaceAll('</script', '<\\/script').replace(/\/\/# sourceMappingURL.*/g, '')}</script>`;

const css = `
html,body{margin:0;height:100%;overflow:hidden;background:#ECE9E2;-webkit-user-select:none;user-select:none}
#map{position:fixed;inset:0}
#video-map,#video{display:none}
.video #map{visibility:hidden}
/* Die Karte muss im sichtbaren Bereich liegen, damit sie gezeichnet wird. Darüber liegt die Vorschau. */
.video #video-map{display:block;position:fixed;top:0;left:0;width:540px;height:960px}
.video #video{display:block;position:fixed;inset:0;margin:auto;max-width:100%;max-height:100%;z-index:2;background:#1D1608;box-shadow:0 0 0 100vmax #1D1608}
.maplibregl-ctrl-attrib{font:11px -apple-system,system-ui,sans-serif!important}
.pin{display:flex;flex-direction:column;align-items:center;pointer-events:none}
.pin span{max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:6px 12px;border-radius:16px;font:700 15px -apple-system,system-ui,sans-serif;box-shadow:0 2px 8px #0004}
.pin i{width:16px;height:16px;margin-top:4px;border-radius:50%;border:4px solid #fff;box-shadow:0 1px 5px #0006;transform:translateY(12px)}
.pin.target span,.pin.target i{background:#C4261D;color:#fff}
.pin.start span,.pin.start i{background:#F7C51E;color:#1D1608}
.pin.done span,.pin.done i{background:#1D1608;color:#fff}
.pin svg{width:46px;height:46px;overflow:visible;filter:drop-shadow(0 1px 3px #0006);transform:translateY(3px)}
/* Der Mast steht auf dem Ort, nicht die Mitte der Flagge. */
.pin.finish svg{transform:translate(14px,3px)}
.pin.finish span{background:#C4261D;color:#fff;margin-bottom:2px}
.pin.active span,.pin.active i{background:#C4261D;color:#fff}
.pin.active svg,.pin.active span{animation:pulse 1.2s ease-in-out infinite alternate}
@keyframes pulse{to{scale:1.12}}
@media (prefers-reduced-motion:reduce){.pin.active *{animation:none!important}}`;

const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>${read('node_modules/maplibre-gl/dist/maplibre-gl.css')}${css}</style></head>
<body><div id="map"></div><div id="video-map"></div><canvas id="video"></canvas>
${script(read('node_modules/maplibre-gl/dist/maplibre-gl.js'))}
${script(outputFiles[0].text)}
</body></html>`;

writeFileSync(
  root + 'src/race/page/html.generated.ts',
  `// Erzeugt mit „npm run build:map“. Nicht von Hand ändern.
// Enthält MapLibre GL JS (BSD-3-Clause) und Mediabunny (MPL-2.0).
export const MAP_PAGE: string = ${JSON.stringify(html)};\n`,
);
console.log(`Kartenseite: ${(html.length / 1024).toFixed(0)} kB`);
