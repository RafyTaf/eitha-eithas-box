// Shared helpers for TV and phones
(function (g) {
  const KNOWN = { carly: 1, emily: 1, sophie: 1 };
  const EXPRS = ['neutral', 'laugh', 'smug', 'shock', 'lose', 'win'];
  // w = CSS px the image is displayed at (width). Picks the smallest variant that is still >= ~2x sharp.
  // On the TV page in lite mode the 1920x1080 stage is scaled down hard on phones, so pick the tier from the size actually shown on screen (SC = stage scale).
  let SC = 1;
  function setScale(k) { SC = document.documentElement.classList.contains('lite') && k < 1 ? Math.max(0.3, k * (window.devicePixelRatio || 1) / 2) : 1; }
  function tier(w) { w = w * SC; return w && w <= 90 ? '.s' : w && w <= 190 ? '.m' : ''; }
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
  // Small notice after a crash-recovery: tells the owner which safety level is active and how to get full quality back.
  function guardBanner() {
    const G = window.__guard; if (!G || !G.level) return;
    const names = { 1: 'lite', 2: 'safe mode', 3: 'minimal mode' };
    const add = () => {
      const b = document.createElement('div'); b.id = 'guardBanner';
      b.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;background:rgba(0,0,0,.78);color:#fff;font:12px/1.3 system-ui,sans-serif;padding:6px 10px;border-radius:8px;max-width:70vw;opacity:.85';
      b.innerHTML = 'The page crashed' + (G.lastCrashStage ? ' (at: ' + esc(G.lastCrashStage) + ')' : '') + ' so ' + (names[G.level] || 'safe mode') + ' is on. <a href="?full=1" style="color:#ffc93c">Try full quality</a> <span id="gbx" style="cursor:pointer;margin-left:6px">✕</span>';
      document.body.appendChild(b); b.querySelector('#gbx').onclick = () => b.remove(); setTimeout(() => b.remove(), 30000);
    };
    if (G.crashes > 0 || G.level >= 2) { if (document.body) add(); else document.addEventListener('DOMContentLoaded', add); }
  }
  g.EE = { setScale, guardBanner, avatarSrc, esc, money, fmt, preload, KNOWN, GAME_NAMES, isKnown: (k) => !!KNOWN[k] };
})(window);
