/* Arma manual-tablon.pdf a partir de manual/manual.html y manual/capturas.
   Uso, desde la carpeta del repo: node manual/armar.js (necesita Playwright con Chromium) */
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] }), p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, 'manual.html'), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  // Avisa si algo se pasa del borde de abajo de su página
  const pasan = await p.evaluate(() => [...document.querySelectorAll('.pg')].map((s, i) => { const pie = s.querySelector('.pie'); if (!pie) return 0;
    const lim = pie.getBoundingClientRect().top, fin = Math.max(...[...s.children].filter(x => x !== pie).map(x => x.getBoundingClientRect().bottom)); return fin > lim ? `página ${i}: ${Math.round(fin - lim)} px` : 0; }).filter(Boolean));
  if (pasan.length) console.warn('Se pasan de la página: ' + pasan.join(', '));
  await p.pdf({ path: path.join(__dirname, '..', 'manual-tablon.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close();
})();
