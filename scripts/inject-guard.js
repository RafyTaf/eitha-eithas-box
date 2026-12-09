// Inlines scripts/guard.src.js into public/host.html and public/index.html between <!--guard--> markers.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'guard.src.js'), 'utf8').replace(/\n/g, '');
for (const f of ['host.html', 'index.html']) {
  const p = path.join(__dirname, '..', 'public', f); let h = fs.readFileSync(p, 'utf8');
  const block = '<!--guard--><script>/* crash-loop guard + lite/safe/min levels. Source: scripts/guard.src.js */' + src + '</script><!--/guard-->';
  if (h.includes('<!--guard-->')) h = h.replace(/<!--guard-->[\s\S]*?<!--\/guard-->/, () => block);
  else h = h.replace(/<script>\/\* crash-loop guard[\s\S]*?<\/script>/, () => block);
  fs.writeFileSync(p, h); console.log('injected into', f, h.includes('<!--guard-->'));
}
