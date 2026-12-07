const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const PUB = '/home/claude/site/public';
const docs = [];
for (const col of fs.readdirSync('/home/claude/export')) {
  const d = path.join('/home/claude/export', col); if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d)) docs.push({ collection: col, id: f.replace(/\.json$/, ''), data: JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) });
}
const srv = http.createServer((req, res) => {
  let p = req.url.split('?')[0]; if (p === '/') p = '/index.html';
  const f = path.join(PUB, p);
  if (fs.existsSync(f)) { res.setHeader('content-type', p.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8'); res.end(fs.readFileSync(f)); }
  else { res.statusCode = 404; res.end('nf'); }
}).listen(8766);
(async () => {
  const b = await chromium.launch(); const errs = [];
  async function page(nosession) {
    const pg = await b.newPage({ viewport: { width: 1380, height: 900 } });
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.route('**/supabase.min.js', r => r.fulfill({ contentType: 'application/javascript', body: `window.__DOCS__=${JSON.stringify(docs)};window.__NOSESSION__=${nosession};` + fs.readFileSync('/home/claude/site/test/fake_supabase.js', 'utf8') }));
    await pg.route('**/leaflet.min.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync('/home/claude/preview/node_modules/leaflet/dist/leaflet.js') }));
    await pg.route('**/fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
    await pg.goto('http://localhost:8766/'); await pg.waitForTimeout(1200);
    return pg;
  }
  // 1. gate
  let pg = await page(true);
  await pg.screenshot({ path: '/home/claude/site/test/01_gate.png' });
  await pg.fill('#gateEmail', 'diego@wearekosmos.it'); await pg.click('#gateBtn'); await pg.waitForTimeout(300);
  console.log('gate msg:', await pg.textContent('#gateMsg'));
  await pg.close();
  // 2. logged in
  pg = await page(false);
  console.log('status:', await pg.textContent('#status'), '| who:', await pg.textContent('#who'));
  console.log('nav:', (await pg.$$eval('#nav a span:first-of-type', a => a.map(x => x.textContent))).join(', '));
  await pg.screenshot({ path: '/home/claude/site/test/02_home.png' });
  await pg.goto('http://localhost:8766/#partner'); await pg.waitForTimeout(500);
  console.log('installers rows:', await pg.$$eval('tbody tr', t => t.length));
  await pg.goto('http://localhost:8766/#utenti'); await pg.waitForTimeout(500);
  await pg.fill('#uMail', 'alessio@example.it'); await pg.click('#uForm button'); await pg.waitForTimeout(400);
  console.log('users:', await pg.$$eval('.users .u b', b => b.map(x => x.textContent)));
  await pg.screenshot({ path: '/home/claude/site/test/03_users.png' });
  // write test: new task
  await pg.goto('http://localhost:8766/#task'); await pg.waitForTimeout(500);
  await pg.fill('#qa', 'Test task'); await pg.press('#qa', 'Enter'); await pg.waitForTimeout(600);
  console.log('task added:', (await pg.textContent('main')).includes('Test task'));
  await pg.goto('http://localhost:8766/#map'); await pg.waitForTimeout(2500);
  await pg.screenshot({ path: '/home/claude/site/test/04_map.png' });
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
