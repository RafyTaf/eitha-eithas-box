// Shared helpers for TV and phones
(function (g) {
  const KNOWN = { carly: 1, emily: 1, sophie: 1 };
  const EXPRS = ['neutral', 'laugh', 'smug', 'shock', 'lose', 'win'];
  // w = CSS px the image is displayed at (width). Picks the smallest variant that is still >= ~2x sharp.
  function tier(w) { return w && w <= 90 ? '.s' : w && w <= 190 ? '.m' : ''; }
  function avatarSrc(key, expr, w) {
    expr = EXPRS.includes(expr) ? expr : 'neutral';
    if (KNOWN[key]) return '/assets/characters/' + key + '/' + expr + tier(w) + '.webp';
    return '/assets/characters/generic/' + (key || 'g1') + tier(w) + '.webp';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function money(n) { n = Math.round(n || 0); return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US'); }
  function fmt(n, unit) { return unit === '$' ? money(n) : Math.round(n || 0).toLocaleString('en-US'); }
  // Lazy: only warm the cache for people actually in the room, and only when the browser is idle. Never in safe mode.
  function preload(players) {
    if (document.documentElement.classList.contains('safe')) return;
    const urls = [];
    (players || []).forEach((p) => { if (KNOWN[p.key]) EXPRS.forEach((e) => urls.push(avatarSrc(p.key, e, 150))); else urls.push(avatarSrc(p.key, 'neutral', 150)); });
    const go = () => urls.forEach((u) => { const i = new Image(); i.decoding = 'async'; i.src = u; });
    (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(go);
  }
  const GAME_NAMES = { guilty: 'Guilty as Fuck', hell: "Nithin's House of Hell", money: 'Financially Irresponsible', sell: 'Sell Me This Shit', under: 'Undercover Bitch', heist: "Potato's Heist" };
  g.EE = { avatarSrc, esc, money, fmt, preload, KNOWN, GAME_NAMES, isKnown: (k) => !!KNOWN[k] };
})(window);
