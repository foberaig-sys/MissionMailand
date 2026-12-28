// Erzeugt App-Icon und Startbild. Braucht Playwright: node --import tsx scripts/make-icon.js
const { chromium } = require('playwright');
const path = require('path');
const { PRINT, RIDGES, THREAD } = require('../src/ui/print.ts');

const tram = `
  <path d="M512 150V96M400 96H624" stroke="#1D1608" stroke-width="26" stroke-linecap="round"/>
  <path d="M330 850 270 930M694 850 754 930" stroke="#1D1608" stroke-width="30" stroke-linecap="round"/>
  <path d="M300 250Q300 150 420 150H604Q724 150 724 250V790Q724 850 664 850H360Q300 850 300 790Z" fill="#FFFAF0" stroke="#1D1608" stroke-width="28"/>
  <path d="M314 560H710V790Q710 836 664 836H360Q314 836 314 790Z" fill="#B8201A"/>
  <rect x="352" y="282" width="320" height="224" rx="26" fill="#1D1608"/>
  <path d="M512 282V506" stroke="#FFFAF0" stroke-width="18"/>
  <rect x="420" y="196" width="184" height="50" rx="14" fill="#1D1608"/>
  <circle cx="512" cy="690" r="74" fill="#F7C51E" stroke="#1D1608" stroke-width="22"/>
  <text x="512" y="726" font-family="Arial" font-weight="900" font-size="100" text-anchor="middle" fill="#1D1608">?</text>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  const css = '<style>body{margin:0;background:transparent}svg{display:block}</style>';
  {
    const [background, scale] = ['#F7C51E', 0.92];
    const back = `<rect width="1024" height="1024" fill="${background}"/>`;
    await page.setContent(`${css}
      <svg width="1024" height="1024" fill="none">${back}<g transform="translate(512 512) scale(${scale}) translate(-512 -512)">${tram}</g></svg>`);
    await page.screenshot({ path: path.join(__dirname, '../assets/icon.png') });
  }
  // Startbild: derselbe blasse Abdruck wie auf dem Startbildschirm, damit der Übergang nicht auffällt.
  for (const [file, ink, thread] of [['splash.png', '#000000', '#C4261D'], ['splash-dark.png', '#FFFFFF', '#FF6B5E']]) {
    await page.setContent(`${css}<svg width="1024" height="1024" viewBox="${(PRINT.width - PRINT.height) / 2} 0 ${PRINT.height} ${PRINT.height}" fill="none" stroke-width="${PRINT.stroke}" stroke-linecap="round" opacity="0.22">
      ${RIDGES.map((d) => `<path d="${d}" stroke="${ink}"/>`).join('')}<path d="${THREAD}" stroke="${thread}"/></svg>`);
    await page.screenshot({ path: path.join(__dirname, '../assets', file), omitBackground: true });
  }
  await browser.close();
})();
