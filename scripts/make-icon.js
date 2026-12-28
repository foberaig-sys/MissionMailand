// Erzeugt App-Symbol und Startbild aus src/ui/logo.ts. Braucht Playwright: node --import tsx scripts/make-icon.js
const { chromium } = require('playwright');
const path = require('path');
const { LOGO, LOGO_BODY, LOGO_DOT, LOGO_THREAD } = require('../src/ui/logo.ts');

/** `red` fehlt: Das Startbild zeigt das Zeichen noch ohne Faden, genau wie der Startbildschirm. */
const mark = (ink, red) => `
  ${LOGO_BODY.map((d) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${LOGO.width}" stroke-miterlimit="20"/>`).join('')}
  ${red ? `<path d="${LOGO_THREAD}" fill="none" stroke="${red}" stroke-width="${LOGO.thread}" stroke-linejoin="round"/>` : ''}
  <circle cx="${LOGO_DOT.x}" cy="${LOGO_DOT.y}" r="${LOGO_DOT.r}" fill="${red ?? ink}"/>`;

const FILES = [
  { file: 'icon.png', back: '#FFFFFF', ink: '#000000', red: LOGO.red },
  { file: 'icon-dark.png', back: '#000000', ink: '#FFFFFF', red: LOGO.red },
  { file: 'icon-tinted.png', back: '#000000', ink: '#FFFFFF', red: '#808080' },
  { file: 'splash.png', ink: '#000000' },
  { file: 'splash-dark.png', ink: '#FFFFFF' },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  for (const { file, back, ink, red } of FILES) {
    // Im App-Symbol bleibt rundherum Luft, im Startbild füllt das Zeichen die ganze Fläche.
    const box = back ? '-22 -26 164 164' : `0 0 ${LOGO.size} ${LOGO.size}`;
    await page.setContent(`<style>body{margin:0;background:${back ?? 'transparent'}}svg{display:block}</style><svg width="1024" height="1024" viewBox="${box}">${mark(ink, red)}</svg>`);
    await page.screenshot({ path: path.join(__dirname, '../assets', file), omitBackground: !back });
  }
  await browser.close();
})();
