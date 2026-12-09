// Headless end-to-end test: 1 TV + N phones through games, back to menu. Screenshots to SHOTS dir.
// usage: URL=http://localhost:3101 node test/e2e.js [N=3] [games=all] [shotsDir]
const puppeteer = require('puppeteer-core');
const fs = require('fs'); const path = require('path');
const URL = process.env.URL || 'http://localhost:3101';
const N = Number(process.argv[2] || 3);
const GAMES = (process.argv[3] && process.argv[3] !== 'all' ? process.argv[3] : 'guilty,hell,money,sell,under,heist').split(',');
const SHOTS = process.argv[4] || '/workspace/eitha-shots/e2e-' + N + 'p';
const NAMES = ['Carly', 'Emily', 'Sophie', 'Daniella', 'Maya', 'Jess', 'Rina', 'Tasha'];
const BOT = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage'] });
  const watch = (p, label) => { p.on('pageerror', (e) => errors.push(label + ' pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(label + ' console: ' + m.text()); }); };
  const { webkit, devices } = require('/workspace/eitha-logs/pw/node_modules/playwright-core');
  const L = '/workspace/eitha-logs/debs/root/usr/lib/x86_64-linux-gnu';
  const wb = await webkit.launch({ env: { ...process.env, LD_LIBRARY_PATH: L, GIO_MODULE_DIR: L + '/gio/modules', GIO_EXTRA_MODULES: L + '/gio/modules' } });
  const DEV = process.env.TVDEV || 'desktop';
  const wctx = await wb.newContext(DEV === 'desktop' ? { viewport: { width: 1920, height: 1080 } } : { ...devices[DEV.replace(' landscape', '')], ...(DEV.includes('landscape') ? { viewport: { width: 844, height: 390 } } : {}) });
  const tv = await wctx.newPage();
  tv.on('crash', () => { console.log('!!! TV PAGE CRASH'); errors.push('TV CRASH'); });
  tv.on('pageerror', (e) => errors.push('TV pageerror: ' + e.message)); tv.on('console', (m) => { if (m.type() === 'error') errors.push('TV console: ' + m.text()); });
  let navs = 0; tv.on('framenavigated', (f) => { if (f === tv.mainFrame()) navs++; }); setInterval(() => { if (navs > 1) console.log('TV navigations', navs); }, 30000);
  await tv.goto(URL + '/host?nofs' + (process.env.TVQ || ''), { waitUntil: 'load' });
  console.log('TV html class:', await tv.evaluate(() => document.documentElement.className));
  await sleep(500); await tv.click('#splash');
  let code = null; for (let i = 0; i < 50 && !(code && /^[A-Z]{4}$/.test(code)); i++) { await sleep(200); code = await tv.$eval('#roomtag .code', (e) => e.textContent).catch(() => null); }
  console.log('room', code);
  const phones = [];
  for (let i = 0; i < N; i++) {
    const ctx = await browser.createBrowserContext(); const p = await ctx.newPage(); watch(p, NAMES[i]);
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await p.goto(URL + '/?room=' + code, { waitUntil: 'networkidle2' });
    await p.waitForSelector('#jname', { timeout: 15000 }); await p.type('#jname', NAMES[i]); await p.click('#jbtn');
    await sleep(400); await p.addScriptTag({ content: BOT }); await p.evaluate((t) => (window.__think = t), Number(process.env.THINK || 900));
    phones.push(p);
  }
  const vip = phones[0];
  if (process.env.SAMPLE) {
    const sess = []; for (const [n, pg] of [['TV', tv], ['P1', phones[0]]]) { const c = await pg.createCDPSession(); await c.send('Performance.enable'); sess.push([n, c]); }
    const out = []; setInterval(async () => { for (const [n, c] of sess) { try { const m = (await c.send('Performance.getMetrics')).metrics; const g = (k) => (m.find((x) => x.name === k) || {}).value; out.push(n + ' t=' + Math.round(process.uptime()) + 's heap=' + Math.round(g('JSHeapUsedSize') / 1e6) + 'MB nodes=' + g('Nodes') + ' listeners=' + g('JSEventListeners') + ' docs=' + g('Documents')); } catch (e) {} } fs.writeFileSync(process.env.SAMPLE, out.join('\n')); }, 5000);
  }
  const shot = async (page, name) => { try { await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } catch (e) { errors.push('shot ' + name + ' ' + e.message); } };
  await sleep(1500); await shot(tv, '00_lobby'); await shot(phones[1], '00_phone_lobby');
  const tvState = () => tv.evaluate(() => { const s = window.EEH.s; return s ? { scene: s.scene, game: s.gameId, phase: s.view && s.view.phase, key: s.view && s.view.key, kind: s.view && s.view.potato && s.view.potato.kind } : {}; });
  // reconnect test once: reload phone 2 mid-lobby
  await phones[2 % N].reload({ waitUntil: 'networkidle2' }); await sleep(800); await phones[2 % N].addScriptTag({ content: BOT }); await phones[2 % N].evaluate((t) => (window.__think = t), Number(process.env.THINK || 900));
  const rejoined = await phones[2 % N].evaluate(() => !!(window.EEP && window.EEP.joined));
  console.log('reconnect after reload:', rejoined); if (!rejoined) errors.push('reconnect failed');
  await vip.evaluate(() => (window.__wantStart = true));
  const seenTV = new Set(); const shotLog = {}; const seenPhone = new Set(); const report = [];
  for (let gi = 0; gi < GAMES.length; gi++) {
    const g = GAMES[gi]; const t0 = Date.now();
    for (let i = 0; i < 100; i++) { const s = await tvState(); if (s.scene === 'menu') break; await sleep(200); }
    await sleep(gi === 0 ? 2200 : 600); if (gi === 0) { await shot(tv, '01_menu'); await shot(vip, '01_phone_menu'); }
    await vip.evaluate((g) => { window.__nextGame = g; window.__finalChoice = 'menu'; }, g);
    if (gi === GAMES.length - 1) await vip.evaluate(() => (window.__finalChoice = 'lobby'));
    let started = false, phases = new Set(), done = false;
    while (Date.now() - t0 < 20 * 60 * 1000) {
      const s = await tvState();
      if (s.scene === 'game' && s.game === g) started = true;
      if (started && (s.scene === 'game' || s.scene === 'results')) {
        const tag = g + '_' + (s.phase === 'potato' ? 'potato-' + s.kind : s.phase);
        phases.add(s.phase);
        const ls = shotLog[tag] || { n: 0, t: 0 };
        if (ls.n < 4 && Date.now() - ls.t > 2500) {
          await sleep(Number(process.env.SHOT_DELAY || 700));
          const s2 = await tvState();
          if (s2.phase === s.phase && s2.scene === s.scene) { await shot(tv, tag); shotLog[tag] = { n: ls.n + 1, t: Date.now() }; seenTV.add(tag); }
        }
        for (let i = 0; i < phones.length; i++) {
          const t = await phones[i].evaluate(() => { const m = document.getElementById('main'); return m ? m.dataset.type : null; });
          const pt = g + '_' + t;
          if (t && !seenPhone.has(pt) && t !== 'wait') { seenPhone.add(pt); await sleep(150); await shot(phones[i], 'phone_' + pt + '_' + NAMES[i]); }
        }
      }
      if (started && (s.scene === 'menu' || s.scene === 'lobby')) { done = true; break; }
      await sleep(120);
    }
    const line = g + ': ' + (done ? 'OK' : 'TIMEOUT') + ' in ' + Math.round((Date.now() - t0) / 1000) + 's, phases=' + Array.from(phases).join(',');
    console.log(line); report.push(line);
    if (!done) break;
  }
  const end = await tvState(); console.log('final scene', end.scene);
  fs.writeFileSync(path.join(SHOTS, 'report.txt'), report.join('\n') + '\nfinal scene: ' + end.scene + '\nerrors:\n' + errors.join('\n'));
  console.log('ERRORS', errors.length); errors.slice(0, 30).forEach((e) => console.log('  ' + e));
  await browser.close(); await wb.close();
  process.exit(report.every((l) => l.includes(': OK')) && end.scene === 'lobby' && !errors.length ? 0 : 1);
})().catch((e) => { console.error('E2E CRASH', e); process.exit(2); });
