// Verifies the crash-loop guard levels (lite/safe/min), persistence across a simulated crash, and URL overrides.
// usage: URL=http://localhost:3120 node test/guard.js
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const URL = process.env.URL || 'http://localhost:3101'; const SH = '/workspace/eitha-shots/fix'; fs.mkdirSync(SH, { recursive: true });
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const TVUA = 'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 76.0.3809.146/6.0 TV Safari/537.36';
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const run = async (name, ua, vp, seed, qs, path = '/host') => {
    const ctx = await b.createBrowserContext(); const p = await ctx.newPage(); if (ua) await p.setUserAgent(ua); await p.setViewport(vp);
    await p.goto(URL + '/healthz'); if (seed) await p.evaluate((s) => localStorage.setItem('eitha:g', JSON.stringify(s)), seed);
    await p.goto(URL + path + (qs || '') , { waitUntil: 'load' }); await new Promise((r) => setTimeout(r, 600));
    const cls = await p.evaluate(() => document.documentElement.className); const g = await p.evaluate(() => window.__guard && { level: window.__guard.level, crashes: window.__guard.crashes, stage: window.__guard.lastCrashStage });
    const banner = await p.evaluate(() => !!document.getElementById('guardBanner')); const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('eitha:g') || '{}'));
    console.log(name, '=>', JSON.stringify(cls), JSON.stringify(g), 'banner=' + banner, 'stage=' + stored.s); return { p, ctx, cls, g, banner, stored };
  };
  const D = { width: 1920, height: 1080 }, M = { width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 3 };
  let r = await run('desktop fresh', null, D); ok(r.cls === '' && r.g.level === 0, 'desktop fresh = full quality'); ok(r.stored.run === 1 && r.stored.s !== 'head', 'boot written to localStorage, stages advance (' + r.stored.s + ')');
  r = await run('iphone fresh', IOS, M); ok(/lite/.test(r.cls) && !/safe/.test(r.cls), 'iPhone fresh = lite'); await r.p.screenshot({ path: SH + '/host_iphone_lite.png' });
  r = await run('tizen tv fresh', TVUA, D); ok(/lite/.test(r.cls), 'smart TV UA = lite');
  r = await run('desktop after 1 crash', null, D, { run: 1, rt: Date.now() - 3000, s: 'audio-init', c: 0 }); ok(/safe/.test(r.cls) && !/min/.test(r.cls) && r.banner && r.g.stage === 'audio-init', 'desktop crash #1 = safe + banner names stage');
  r = await run('desktop after 3 crashes', null, D, { run: 1, rt: Date.now() - 3000, s: 'x', c: 2 }); ok(/min/.test(r.cls), 'desktop crash #3 = min');
  r = await run('iphone after 1 crash', IOS, M, { run: 1, rt: Date.now() - 3000, s: 'scene:lobby', c: 0 }); ok(/safe/.test(r.cls), 'iPhone crash #1 = safe');
  r = await run('iphone after 2 crashes', IOS, M, { run: 1, rt: Date.now() - 3000, s: 'scene:lobby', c: 1 }); ok(/min/.test(r.cls), 'iPhone crash #2 = min'); await r.p.screenshot({ path: SH + '/host_iphone_min.png' });
  r = await run('sticky after clean reload', IOS, M, { run: 0, rt: Date.now() - 3000, l: 3, lt: Date.now() + 600000, c: 0 }); ok(/min/.test(r.cls), 'sticky level survives a clean reload');
  r = await run('?full=1 override', IOS, M, { run: 1, rt: Date.now() - 3000, c: 3 }, '?full=1'); ok(r.cls === '', '?full=1 forces full quality');
  r = await run('?safe=1', null, D, null, '?safe=1'); ok(/safe/.test(r.cls), '?safe=1 forces safe');
  r = await run('?safe=2', null, D, null, '?safe=2'); ok(/min/.test(r.cls), '?safe=2 forces min');
  r = await run('?lite=1', null, D, null, '?lite=1'); ok(/lite/.test(r.cls), '?lite=1 forces lite');
  r = await run('phone page after crash', IOS, { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }, { run: 1, rt: Date.now() - 3000, c: 0 }, '', '/'); ok(/safe/.test(r.cls), 'phone page guard works too');
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
