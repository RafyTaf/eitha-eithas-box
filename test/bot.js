
(function(){
  window.__acted = {}; window.__nextGame = null; window.__finalChoice = 'menu'; window.__wantStart = false;
  const LINES = ['She did it for the plot','I was busy crying in a Wendys','Respectfully, no','Ask my lawyer, Potato','Because I am that girl','It was a cry for help','Zero regrets, some bruises','Allegedly','My horoscope said so','I plead hot','Spicy but legal','Vibes were immaculate','I blame Daniella','That is between me and God','Big if true','It smelled like money'];
  const rnd = (a) => a[Math.floor(Math.random()*a.length)];
  const ev = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true }));
  const tapEl = (el) => { const r = el.getBoundingClientRect(); ev(el, 'pointerdown', r.left + r.width/2, r.top + r.height/2); ev(el, 'pointerup', r.left + r.width/2, r.top + r.height/2); };
  const fill = (ta, banned) => { let t = rnd(LINES); if (banned && banned.some(b => t.toLowerCase().includes(String(b).toLowerCase()))) t = 'pass'; ta.value = t.slice(0, ta.maxLength || 100); ta.dispatchEvent(new Event('input')); };
  window.__bot = function () {
    const m = document.getElementById('main'); if (!m) return;
    const type = m.dataset.type, key = m.dataset.key, sub = m.dataset.submitted;
    const s = window.EEP.view && window.EEP.view.screen; if (!s) return;
    const once = () => { if (window.__acted[key]) return false; window.__acted[key] = 1; return true; };
    const q = (x) => m.querySelector(x), qa = (x) => Array.from(m.querySelectorAll(x));
    const submit = () => { const b = q('[data-submit]'); b && b.click(); };
    if (type === 'lobby') { const b = q('[data-act=start]'); if (b && !b.disabled && window.__wantStart) { window.__wantStart = false; b.click(); } return; }
    if (type === 'menu') { if (window.__nextGame) { const b = q('[data-opt="' + window.__nextGame + '"]'); if (b) { window.__nextGame = null; b.click(); } } return; }
    if (sub) return;
    window.__seen = window.__seen || {}; if (!window.__seen[key]) window.__seen[key] = Date.now();
    if (Date.now() - window.__seen[key] < (window.__think || 0)) return;
    switch (type) {
      case 'secret': if (once()) { q('.secret').click(); setTimeout(submit, 200); } break;
      case 'text': if (once()) { fill(q('textarea'), s.banned); submit(); } break;
      case 'evidence': if (once()) { rnd(qa('.ev')).click(); fill(q('textarea')); submit(); } break;
      case 'choiceText': if (once()) { rnd(qa('[data-opt]')).click(); fill(q('textarea')); submit(); } break;
      case 'choice': if (once()) { if (s.title === 'WHAT NOW?') { const b = q('[data-opt="' + window.__finalChoice + '"]'); b && b.click(); } else rnd(qa('[data-opt]')).click(); } break;
      case 'multiText': if (once()) { qa('textarea').forEach((t) => fill(t)); submit(); } break;
      case 'multiVote': if (once()) { const o = qa('[data-opt]').sort(() => Math.random() - .5).slice(0, 2); o.forEach((x) => x.click()); submit(); } break;
      case 'twoPick': if (once()) { qa('[data-g]').forEach((g) => rnd(Array.from(g.querySelectorAll('[data-opt]'))).click()); submit(); } break;
      case 'allocOne': if (once()) { rnd(qa('[data-opt]')).click(); const r = q('input[type=range]'); r.value = Math.round(Number(r.max) * Math.random() / 50) * 50; r.dispatchEvent(new Event('input')); submit(); } break;
      case 'alloc': if (once()) { const ps = qa('[data-d="1"]'); for (let i = 0; i < 40; i++) rnd(ps).click(); submit(); } break;
      case 'draw': if (once()) { const cv = q('canvas'); const r = cv.getBoundingClientRect(); const sws = qa('.sw');
          for (let k = 0; k < 5; k++) { rnd(sws).click(); rnd(qa('.sz')).click(); let x = r.left + Math.random() * r.width, y = r.top + Math.random() * r.height; ev(cv, 'pointerdown', x, y); for (let i = 0; i < 25; i++) { x += (Math.random() - .5) * 40 + Math.cos(i / 3) * 12; y += (Math.random() - .5) * 40 + Math.sin(i / 3) * 12; ev(cv, 'pointermove', x, y); } ev(cv, 'pointerup', x, y); }
          setTimeout(submit, 300); } break;
      case 'tap': { const b = q('[data-tap]'); if (b) for (let i = 0; i < 3; i++) ev(b, 'pointerdown', 10, 10); } break;
      case 'memory': if (once()) { const rs = qa('[data-r]'); for (let i = 0; i < s.len; i++) rnd(rs).click(); } break;
      case 'reaction': case 'fetch': { const b = q('[data-tap]'); if (b && !b.dataset.done) { if (s.stage === 'go' || Math.random() < 0.01) ev(b, 'pointerdown', 10, 10); } } break;
      case 'bid': { if (Math.random() < 0.18) { const bs = qa('[data-amt]:not([disabled])'); if (bs.length) rnd(bs).click(); else if (Math.random() < 0.05) { const a = q('[data-allin]:not([disabled])'); a && a.click(); } } } break;
      case 'keypad': if (once()) { const keys = qa('[data-k]'); const k = (x) => keys.find((b) => b.dataset.k === x).click(); (s.puzzles || []).forEach(() => { k(String(Math.floor(Math.random() * 10))); k(String(Math.floor(Math.random() * 10))); k('ok'); }); } break;
      case 'timing': { const t = window.__timing && window.__timing(); const b = q('[data-tap]'); if (t && b && t.pos >= t.zoneL && t.pos <= t.zoneL + t.zw && Math.random() < 0.6) ev(b, 'pointerdown', 10, 10); else if (Math.random() < 0.03 && b) ev(b, 'pointerdown', 10, 10); } break;
      case 'guard': { const o = qa('[data-opt]'); if (o.length && Math.random() < 0.5) rnd(o).click(); } break;
      case 'loot': if (once()) { const it = qa('.litem').sort(() => Math.random() - .5).slice(0, 2); it.forEach((r) => rnd(Array.from(r.querySelectorAll('[data-m]'))).click()); submit(); } break;
      case 'arrows': { const w = window.__arrowWant && window.__arrowWant(); const b = w && q('[data-a="' + w + '"]'); if (b) { ev(b, 'pointerdown', 10, 10); } } break;
    }
  };
  setInterval(() => { try { window.__bot(); } catch (e) { console.error('bot', e.message); } }, 220);
})();
