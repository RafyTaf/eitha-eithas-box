// Shared helpers for TV and phones
(function (g) {
  const KNOWN = { carly: 1, emily: 1, sophie: 1 };
  const EXPRS = ['neutral', 'laugh', 'smug', 'shock', 'lose', 'win'];
  function avatarSrc(key, expr) {
    expr = EXPRS.includes(expr) ? expr : 'neutral';
    if (KNOWN[key]) return '/assets/characters/' + key + '/' + expr + '.webp';
    return '/assets/characters/generic/' + (key || 'g1') + '.webp';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function money(n) { n = Math.round(n || 0); return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US'); }
  function fmt(n, unit) { return unit === '$' ? money(n) : Math.round(n || 0).toLocaleString('en-US'); }
  function preload() { const urls = []; for (const k of Object.keys(KNOWN)) for (const e of EXPRS) urls.push(avatarSrc(k, e)); for (let i = 1; i <= 8; i++) urls.push(avatarSrc('g' + i)); for (const p of ['sit', 'bark', 'run', 'sneaky', 'wag', 'smug']) urls.push('/assets/characters/potato/' + p + '.webp'); urls.forEach((u) => { const i = new Image(); i.src = u; }); }
  const GAME_NAMES = { guilty: 'Guilty as Fuck', hell: "Nithin's House of Hell", money: 'Financially Irresponsible', sell: 'Sell Me This Shit', under: 'Undercover Bitch', heist: "Potato's Heist" };
  g.EE = { avatarSrc, esc, money, fmt, preload, KNOWN, GAME_NAMES, isKnown: (k) => !!KNOWN[k] };
})(window);
