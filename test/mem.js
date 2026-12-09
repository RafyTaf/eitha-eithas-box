
// Measure page weight, requests, JS heap, DOM nodes in iPhone emulation. usage: URL=... node test/mem.js
const puppeteer = require('puppeteer-core');
const U = process.env.URL || 'http://localhost:3000'; const sl = (m) => new Promise((r) => setTimeout(r, m));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--enable-precise-memory-info'] });
  async function probe(label, path, vp, joinName) {
    const ctx = await b.createBrowserContext(); const p = await ctx.newPage();
    await p.emulate({ viewport: vp, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1' });
    const reqs = []; let navs = 0; const errs = [];
    p.on('response', async (r) => { const h = r.headers(); reqs.push({ url: r.url().replace(U, ''), type: r.request().resourceType(), bytes: Number(h['content-length'] || 0) }); });
    p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs++; });
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(U + path, { waitUntil: 'networkidle2' });
    if (joinName) { await p.waitForSelector('#jname'); await p.type('#jname', joinName); await p.click('#jbtn'); }
    await sl(6000);
    const dec = await p.evaluate(async () => { const urls = Array.from(new Set(performance.getEntriesByType('resource').filter((e) => /\.(webp|png|jpe?g)(\?|$)/.test(e.name)).map((e) => e.name))); let px = 0; const big = []; await Promise.all(urls.map((u) => new Promise((res) => { const i = new Image(); i.onload = () => { px += i.naturalWidth * i.naturalHeight; big.push([i.naturalWidth * i.naturalHeight * 4 / 1e6, u.split('/').slice(-3).join('/'), i.naturalWidth + 'x' + i.naturalHeight]); res(); }; i.onerror = res; i.src = u; }))); big.sort((a, b) => b[0] - a[0]); return { files: urls.length, decodedMB: Math.round(px * 4 / 1e5) / 10, top: big.slice(0, 3).map((b) => b[2] + ' ' + b[1]) }; });
    const imgs = await p.evaluate(() => Array.from(performance.getEntriesByType('resource')).filter((e) => /\.(webp|png|jpe?g|svg)/.test(e.name)).length);
    const imgPix = await p.evaluate(() => { let px = 0, n = 0; document.querySelectorAll('img').forEach((i) => { if (i.complete && i.naturalWidth) { px += i.naturalWidth * i.naturalHeight; n++; } }); return { n, mb: Math.round(px * 4 / 1e6) }; });
    const cdp = await p.createCDPSession(); await cdp.send('Performance.enable'); const m = (await cdp.send('Performance.getMetrics')).metrics; const g = (k) => (m.find((x) => x.name === k) || {}).value;
    const layers = await p.evaluate(() => document.querySelectorAll('*').length);
    const bytes = reqs.reduce((s, r) => s + r.bytes, 0);
    const byType = {}; reqs.forEach((r) => { byType[r.type] = (byType[r.type] || 0) + r.bytes; });
    console.log(JSON.stringify({ label, requests: reqs.length, KB: Math.round(bytes / 1024), byTypeKB: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, Math.round(v / 1024)])), decoded: dec, imageRequests: reqs.filter((r) => r.type === 'image').length, domImgs: imgPix, heapMB: Math.round(g('JSHeapUsedSize') / 1e6), domNodes: layers, navigations: navs, errors: errs.slice(0, 5) }));
    return { p, ctx };
  }
  const iphone = { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
  const tvDesktop = { width: 1920, height: 1080 };
  const tvPhone = { width: 844, height: 390, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
  const h = await probe('HOST on iPhone (landscape)', '/host?nofs', tvPhone);
  const code = await h.p.evaluate(() => window.EEH && window.EEH.s && window.EEH.s.code);
  await probe('PHONE join page', '/?room=' + (code || 'ABCD'), iphone);
  await probe('PHONE after join', '/?room=' + (code || 'ABCD'), iphone, 'Carly');
  await b.close();
})();
