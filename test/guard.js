
// Verifies lite mode on iPhone UA, and that 3 rapid loads in one tab flip to safe mode. Screenshots to /workspace/eitha-shots/fix/
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const U = process.env.URL || 'http://localhost:3110'; const sl = (m) => new Promise((r) => setTimeout(r, m));
(async () => {
  fs.mkdirSync('/workspace/eitha-shots/fix', { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
  const p = await b.newPage(); await p.emulate({ viewport: { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, userAgent: UA });
  const cls = () => p.evaluate(() => document.documentElement.className);
  await p.goto(U + '/host?nofs', { waitUntil: 'networkidle2' }); console.log('load1 classes:', await cls());
  await sl(1500); await p.click('#splash').catch(() => {}); await sl(2500); await p.screenshot({ path: '/workspace/eitha-shots/fix/host_lite_iphone.png' });
  await p.reload({ waitUntil: 'networkidle2' }); console.log('load2 classes:', await cls());
  await p.reload({ waitUntil: 'networkidle2' }); console.log('load3 classes (expect safe):', await cls());
  await sl(1500); await p.screenshot({ path: '/workspace/eitha-shots/fix/host_safe_iphone.png' });
  const q = await b.newPage(); await q.emulate({ viewport: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, userAgent: UA });
  await q.goto(U + '/?room=ABCD', { waitUntil: 'networkidle2' }); await sl(800); console.log('phone classes:', await q.evaluate(() => document.documentElement.className)); await q.screenshot({ path: '/workspace/eitha-shots/fix/phone_join_lite.png' });
  await b.close();
})();
