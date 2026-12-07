// Offline UI test: node src/test/run.js  (from repo root). Uses playwright + a fake supabase-js.
// Optional real data: /home/claude/export/<collection>/<id>.json
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '../..'); const OUT = '/tmp/desk-test'; fs.mkdirSync(OUT, { recursive: true });
const docs = [];
const EXP = '/home/claude/export';
if (fs.existsSync(EXP)) for (const col of fs.readdirSync(EXP)) {
  const d = path.join(EXP, col); if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d)) docs.push({ collection: col, id: f.replace(/\.json$/, ''), data: JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) });
}
if (!docs.length) {
  docs.push({ collection: 'installers', id: 'i1', data: { name: 'Solent Air', town: 'Southampton', postcodes: 'SO15, SO16', status: 'contattato', fit_score: 4 } });
  docs.push({ collection: 'tasks', id: 't1', data: { title: 'Chiamare 3PL', status: 'da fare', due: '2026-12-10' } });
  docs.push({ collection: 'competitors', id: 'c1', data: { name: 'BOXT', threat: 4 } });
}
const srv = http.createServer((req, res) => {
  let p = req.url.split('?')[0]; if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (fs.existsSync(f)) { res.setHeader('content-type', p.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8'); res.end(fs.readFileSync(f)); }
  else { res.statusCode = 404; res.end('nf'); }
}).listen(8766);
const LEAFLET = require.resolve('leaflet/dist/leaflet.js', { paths: ['/tmp/lf/node_modules'] });
(async () => {
  const b = await chromium.launch(); const errs = [];
  async function page(opts) {
    const pg = await b.newPage({ viewport: { width: 1380, height: 900 } });
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await pg.route('**/supabase.min.js', r => r.fulfill({ contentType: 'application/javascript', body: `window.__DOCS__=${JSON.stringify(docs)};window.__NOSESSION__=${!!opts.nosession};window.__ME__=${JSON.stringify(opts.me || null)};` + fs.readFileSync(path.join(__dirname, 'fake_supabase.js'), 'utf8') }));
    await pg.route('**/leaflet*.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(LEAFLET) }));
    await pg.route(/^https:\/\/(?!localhost).*\.(png|css)(\?.*)?$/, r => r.fulfill({ status: 200, body: '' }));
    await pg.route('**/fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
    await pg.goto('http://localhost:8766/' + (opts.hash || '')); await pg.waitForTimeout(1200);
    return pg;
  }
  const nav = pg => pg.$$eval('#nav a span:first-of-type', a => a.map(x => x.textContent).join(', '));
  // admin
  let pg = await page({});
  console.log('ADMIN nav:', await nav(pg));
  await pg.goto('http://localhost:8766/#utenti'); await pg.waitForTimeout(500);
  await pg.fill('#uMail', 'mario@example.it'); await pg.selectOption('#uRole', 'viewer');
  await pg.click('#uTabs [data-all="0"]');
  for (const t of ['home', 'map', 'task']) await pg.check(`#uTabs input[value="${t}"]`);
  await pg.click('#uForm button[type=submit]'); await pg.waitForTimeout(400);
  console.log('set_user args:', JSON.stringify(await pg.evaluate(() => window.__LASTSET__)));
  console.log('rows:', await pg.$$eval('.users .u', r => r.map(x => x.innerText.replace(/\s+/g, ' ')).join(' | ')));
  await pg.click('[data-ed="mario@example.it"]'); await pg.waitForTimeout(300);
  console.log('edit checked:', await pg.$$eval('#uTabs input:checked', c => c.map(x => x.value).join(',')));
  await pg.screenshot({ path: OUT + '/users.png', fullPage: true });
  for (const z of [7, 9, 10]) {
    await pg.evaluate(z => localStorage.setItem('mapview', JSON.stringify({ center: [50.9152, -1.439], zoom: z })), z);
    await pg.goto('http://localhost:8766/#map'); await pg.reload(); await pg.waitForTimeout(3500);
    console.log('labels@z' + z + ':', await pg.$$eval('.citylbl', l => l.length));
    const box = await (await pg.$('#leaf')).boundingBox(); await pg.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await pg.mouse.move(box.x + box.width / 2 + 2, box.y + box.height / 2 + 1); await pg.waitForTimeout(400);
    console.log('  tooltip:', await pg.$$eval('.covtip', t => t.map(x => x.innerText.replace(/\s+/g, ' ')).join(' / ')));
    await pg.screenshot({ path: OUT + `/map_z${z}.png` });
  }
  await pg.close();
  // restricted viewer
  pg = await page({ me: { email: 'mario@example.it', role: 'viewer', tabs: ['home', 'map', 'task'] }, hash: '#competitor' });
  console.log('VIEWER nav:', await nav(pg), '| landed on:', await pg.$eval('#nav a[aria-current]', a => a.textContent));
  console.log('viewer nav counts:', await pg.$$eval('#nav a', a => a.map(x => x.innerText.replace(/\\s+/g, ' ')).join(' | ')));
  console.log('viewer home cards:', await pg.$$eval('main .card h2, main a.kpi .l', h => h.map(x => x.textContent.trim()).join(' | ')));
  await pg.screenshot({ path: OUT + '/viewer_home.png', fullPage: true });
  await pg.close();
  pg = await page({ me: { email: 'x@example.it', role: 'editor', tabs: ['competitor'] } });
  console.log('EDITOR(competitor only) nav:', await nav(pg), '| landed on:', await pg.$eval('#nav a[aria-current]', a => a.textContent));
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
