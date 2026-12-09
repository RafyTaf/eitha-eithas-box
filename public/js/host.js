// TV host core
(function () {
  const { avatarSrc, esc, fmt } = EE;
  const stg = (x) => { try { window.__guard && window.__guard.stage(x); } catch (e) {} };
  stg('scripts-loaded'); if (EE.guardBanner) EE.guardBanner();
  const app = document.getElementById('app');
  const stage = document.getElementById('stage');
  const socket = io({ transports: ['websocket', 'polling'] });
  const S = { s: null, offset: 0, lastKey: null, lastHtml: '', sk: null, seen: new Set(), started: false, bg: null, theme: null, T: 1, music: null };
  window.EEH = S;
  // ---------- scale ----------
  function fit() { const k = Math.min(innerWidth / 1920, innerHeight / 1080); app.style.transform = 'scale(' + k + ')'; if (EE.setScale) EE.setScale(k); }
  addEventListener('resize', fit); fit();
  // ---------- characters ----------
  const nWrap = document.getElementById('nithinWrap');
  const N = Chars.Nithin(document.getElementById('nithin'));
  const PT = Chars.Potato(document.getElementById('potato'));
  const NPOS = {
    lobby: { x: 40, y: 300, w: 500 }, menu: { x: 30, y: 560, w: 330 }, left: { x: 20, y: 590, w: 300 }, right: { x: 1600, y: 590, w: 300 },
    judge: { x: 800, y: 6, w: 320 }, center: { x: 700, y: 250, w: 520 }, corner: { x: 20, y: 660, w: 240 }, top: { x: 30, y: 170, w: 300 }, podium: { x: 30, y: 300, w: 380 }, bigleft: { x: 40, y: 330, w: 440 },
  };
  const PPOS = { home: { x: 1650, y: 735, w: 220 }, left: { x: 300, y: 760, w: 190 }, lobby: { x: 1530, y: 868, w: 200 }, menu: { x: 1660, y: 740, w: 230 }, podium: { x: 1570, y: 640, w: 300 }, low: { x: 1650, y: 820, w: 200 } };
  let nPos = NPOS.lobby, nPosName = 'lobby';
  function placeNithin(name) {
    if (name === 'hidden') { nWrap.classList.add('hidden'); return; }
    nWrap.classList.remove('hidden');
    const p = typeof name === 'object' ? name : NPOS[name] || NPOS.left;
    nPos = p; nPosName = name;
    nWrap.style.setProperty('--nx', p.x + 'px'); nWrap.style.setProperty('--ny', p.y + 'px'); nWrap.style.setProperty('--nw', p.w + 'px');
    if (bubble.classList.contains('on')) positionBubble();
  }
  function placePotato(name, pose) { if (name === 'hidden') return PT.setHome('hidden'); PT.setHome(typeof name === 'object' ? name : PPOS[name] || PPOS.home, pose); }
  // ---------- speech ----------
  const bubble = document.getElementById('bubble');
  const pbub = document.getElementById('pbubble');
  const queue = []; let speaking = false;
  function positionBubble() {
    const p = nPos; const lob = nPosName === 'lobby' || nPosName === 'podium' || !!p.above; bubble.style.maxWidth = lob ? (nPosName === 'lobby' ? '440px' : '520px') : ''; bubble.classList.toggle('lob', lob);
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    const right = p.x + p.w / 2 > 960;
    let x = right ? p.x + p.w * 0.12 - bw : p.x + p.w * 0.9;
    let y = Math.min(955, p.y + p.w * 0.8) - bh;
    if (nPosName === 'judge') { y = p.y + p.w * 0.55; x = p.x + p.w * 0.95; bubble.classList.add('tail-t'); } else bubble.classList.remove('tail-t');
    if (lob) { x = 24; y = p.y - bh - 4; }
    x = Math.max(20, Math.min(1900 - bw, x)); y = Math.max(20, Math.min(1060 - bh, y));
    bubble.classList.toggle('tail-r', right && nPosName !== 'judge');
    bubble.style.left = x + 'px'; bubble.style.top = y + 'px';
    bubble.style.setProperty('--bo', right ? '100% 100%' : '0% 100%');
  }
  function positionPBubble() {
    const p = PT.pos; const bw = pbub.offsetWidth, bh = pbub.offsetHeight;
    const right = p.x + p.w / 2 > 960;
    let x = right ? p.x - bw + p.w * 0.2 : p.x + p.w * 0.8; let y = p.y + p.w * 0.1 - bh;
    x = Math.max(20, Math.min(1900 - bw, x)); y = Math.max(20, Math.min(1060 - bh, y));
    pbub.classList.toggle('tail-r', right);
    pbub.style.left = x + 'px'; pbub.style.top = y + 'px';
  }
  function words(t) { return esc(t).split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : '<span class="w">' + w + '</span>')).join(''); }
  function onSay(e) {
    e.at = Date.now();
    if (e.priority === 0 && (speaking || queue.length)) { if (queue.length >= 1) return; }
    while (queue.length > 4) { const i = queue.findIndex((q) => q.priority < 2); if (i < 0) break; queue.splice(i, 1); }
    queue.push(e); pump();
  }
  function pump() {
    if (speaking) return;
    let e;
    while ((e = queue.shift())) { if (Date.now() - e.at < 15000 || e.priority === 2) break; }
    if (!e) return;
    speaking = true;
    const T = S.T || 1;
    const dur = Math.max(700, (e.dur || 2500) * T);
    let done = false; let endT;
    const finish = () => { if (done) return; done = true; clearTimeout(endT); bubble.classList.remove('on'); pbub.classList.remove('on'); N.talk(false); setTimeout(() => { speaking = false; pump(); }, 260 * Math.max(T, 0.3)); };
    if (e.speaker === 'potato') {
      pbub.querySelector('.txt').innerHTML = '<span class="bark">' + esc(e.text) + '</span>' + (e.sub ? '<span class="tr">' + esc(e.sub) + '</span>' : '');
      pbub.classList.add('on'); positionPBubble(); requestAnimationFrame(positionPBubble);
      PT.speak(dur); Audio2.sfx('bark');
      if (N.mood !== 'disgust') N.setMood('disgust');
      endT = setTimeout(finish, dur);
      return;
    }
    const nostro = /nostrovia|na zdorovie|nostro/i.test(e.text) && e.text.length < 60;
    bubble.className = 'bubble' + (e.mood === 'yell' ? ' yell' : '') + (nostro ? ' nostro' : '');
    bubble.querySelector('.txt').innerHTML = words(e.text);
    bubble.classList.add('on'); positionBubble(); requestAnimationFrame(positionBubble);
    N.setMood(e.mood || 'smug'); N.talk(true);
    if (nostro) { N.action('nostrovia'); confetti(80); Audio2.sfx('award'); }
    const ws = Array.from(bubble.querySelectorAll('.w'));
    const reveal = Math.max(300, dur * 0.65);
    ws.forEach((w, i) => setTimeout(() => w.classList.add('s'), (i / Math.max(1, ws.length)) * reveal));
    let usedAudio = false;
    if (e.audio && !Audio2.settings.muteNithin && Audio2.ready && T >= 0.5) {
      const a = Audio2.playVoice(e.audio, () => setTimeout(finish, 250));
      if (a) { usedAudio = true; endT = setTimeout(finish, Math.max(dur, 15000)); }
    }
    if (!usedAudio) endT = setTimeout(finish, dur);
  }
  // ---------- helpers for scenes ----------
  const H = {
    P(id) { return (S.s && S.s.players.find((p) => p.id === id)) || { id, name: '???', key: 'g1', color: '#999' }; },
    name(id) { return esc(H.P(id).name); },
    color(id) { return H.P(id).color; },
    ava(id, o = {}) {
      const p = H.P(id); const expr = o.expr || H.expr(id);
      const known = EE.isKnown(p.key);
      const cls = ['ava', known ? 'known' : 'generic', expr, o.full ? 'full' : '', o.dim ? 'dim' : '', o.cls || ''].join(' ');
      return '<div class="' + cls + '" style="--pc:' + p.color + ';' + (o.size ? '--s:' + o.size + 'px;' : '') + (o.style || '') + '"' + (o.k ? ' data-k="' + o.k + '"' : '') + '>' +
        '<div class="face"><img decoding="async" src="' + avatarSrc(p.key, expr, (o.size || 150) * (o.full ? 1 : 1.18)) + '" alt=""></div>' + (o.noname ? '' : '<div class="nm">' + esc(p.name) + '</div>') +
        (o.badge != null ? '<div class="badge">' + o.badge + '</div>' : '') + (o.check ? '<div class="check">✓</div>' : '') + '</div>';
    },
    expr(id) {
      const s = S.s; if (!s) return 'neutral';
      const ids = H.ids(); if (ids.length < 2) return 'neutral';
      const sc = ids.map((x) => H.P(x).score || 0); const me = H.P(id).score || 0;
      if (me === Math.max(...sc) && me > Math.min(...sc)) return 'smug';
      if (me === Math.min(...sc) && me < Math.max(...sc)) return 'lose';
      return 'neutral';
    },
    ids() { return S.s ? S.s.players.filter((p) => !p.spectator && p.score != null).map((p) => p.id) : []; },
    fmt(n) { return fmt(n, S.s && S.s.unit); },
    esc,
    unit() { return S.s && S.s.unit; },
    title(k, t, cls) { const L = String(t).replace(/<[^>]*>/g, '').length; return '<div class="chip-title ' + (L > 30 ? 'xl ' : L > 21 ? 'l ' : '') + (cls || '') + '" data-k="title-' + esc(t) + '"><div class="k">' + k + '</div><div class="t">' + t + '</div></div>'; },
    stamp(t, color, cls) { return '<div class="stamp ' + (cls || '') + '" style="--sc:' + color + '">' + t + '</div>'; },
    submitted(id) { const v = S.s && S.s.view; return !!(v && v.submitted && v.submitted.includes(id)); },
    waiting(id) { const v = S.s && S.s.view; return !!(v && v.waitingOn && v.waitingOn.includes(id) && !(v.submitted || []).includes(id)); },
    rot(i) { return [-3, 2.5, -1.5, 3, -2, 1.5, -2.5, 2][i % 8]; },
    now() { return Date.now() + S.offset; },
  };
  window.H = H;
  // ---------- strip ----------
  const strip = document.getElementById('strip');
  const chips = {};
  const shown = {};
  let chipExtra = null;
  function renderStrip(show) {
    strip.classList.toggle('hide', !show);
    const s = S.s; if (!s) return;
    const ids = H.ids();
    strip.classList.toggle('compact', ids.length > 4);
    for (const id of Object.keys(chips)) if (!ids.includes(id)) { chips[id].remove(); delete chips[id]; }
    const sc = ids.map((id) => H.P(id).score || 0); const max = Math.max(...sc);
    ids.forEach((id, i) => {
      const p = H.P(id);
      let el = chips[id];
      if (!el) { el = document.createElement('div'); el.className = 'pchip'; el.innerHTML = '<div class="avaSlot"></div><div class="info"><div class="n"></div><div class="s"></div></div><div class="xtra"></div>'; strip.appendChild(el); chips[id] = el; shown[id] = p.score || 0; }
      if (strip.children[i] !== el) strip.insertBefore(el, strip.children[i]);
      el.style.setProperty('--pc', p.color);
      const expr = el._tempExpr || H.expr(id);
      if (el._expr !== expr || el._key !== p.key) { el.querySelector('.avaSlot').innerHTML = H.ava(id, { noname: true, expr }); el._expr = expr; el._key = p.key; }
      el.querySelector('.n').textContent = p.name;
      animateScore(el.querySelector('.s'), id, p.score || 0);
      const xh = chipExtra ? chipExtra(id) || '' : ''; const xe = el.querySelector('.xtra'); if (xe._h !== xh) { xe.innerHTML = xh; xe._h = xh; }
      el.classList.toggle('done', H.submitted(id));
      el.classList.toggle('waiting', H.waiting(id));
      el.classList.toggle('off', !p.connected);
      let cr = el.querySelector('.crown');
      const lead = (p.score || 0) === max && ids.length > 1 && sc.filter((x) => x === max).length === 1 && max > 0;
      if (lead && !cr) { cr = document.createElement('div'); cr.className = 'crown'; cr.textContent = '👑'; el.appendChild(cr); } else if (!lead && cr) cr.remove();
    });
  }
  function animateScore(el, id, target) {
    const from = shown[id] == null ? target : shown[id];
    if (from === target) { el.textContent = H.fmt(target); return; }
    shown[id] = target;
    const t0 = performance.now(); const d = 900;
    const step = (t) => { const k = Math.min(1, (t - t0) / d); const v = Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))); el.textContent = H.fmt(v); if (k < 1 && shown[id] === target) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // ---------- timer ----------
  const timer = document.getElementById('timer'); const tfg = timer.querySelector('.fg'); const tsp = timer.querySelector('span');
  const CIRC = 2 * Math.PI * 54; tfg.style.strokeDasharray = CIRC;
  let lastSec = null;
  setInterval(() => {
    const v = S.s && S.s.view;
    if (!v || !v.deadline || S.s.scene === 'lobby') { timer.classList.add('hide'); lastSec = null; return; }
    const left = Math.max(0, v.deadline - H.now()); const tot = v.duration || 1;
    if (tot > 600000) { timer.classList.add('hide'); return; }
    timer.classList.remove('hide');
    const sec = Math.ceil(left / 1000 / 1);
    const realSec = Math.ceil(left / 1000 / (S.T || 1));
    tsp.textContent = realSec;
    tfg.style.strokeDashoffset = CIRC * (1 - left / tot);
    timer.classList.toggle('urgent', realSec <= 5);
    if (realSec <= 5 && realSec > 0 && realSec !== lastSec) Audio2.sfx('tick');
    lastSec = realSec;
  }, 200);
  // ---------- confetti ----------
  const RC = document.documentElement.classList; const cv = document.getElementById('confetti'); const cx = cv.getContext('2d'); const CS = RC.contains('lite') ? 0.5 : 1; cv.width = 1920 * CS; cv.height = 1080 * CS; cx.scale(CS, CS); // lite: half-res canvas (CSS size unchanged)
  let parts = []; let running = false;
  const CC = ['#ff2fa6', '#33d6ff', '#ffc93c', '#c64bff', '#3dff8b', '#ffffff'];
  function confetti(n = 200, opts = {}) {
    if (RC.contains('min')) return;
    for (let i = 0; i < n; i++) parts.push({ x: opts.x != null ? opts.x : Math.random() * 1920, y: opts.y != null ? opts.y : -20 - Math.random() * 300, vx: (Math.random() - 0.5) * (opts.x != null ? 26 : 6), vy: opts.y != null ? -Math.random() * 22 - 6 : Math.random() * 4 + 2, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 10 + Math.random() * 12, h: 6 + Math.random() * 8, c: CC[i % CC.length], life: 0 });
    if (!running) { running = true; requestAnimationFrame(tickC); }
  }
  function tickC() {
    cx.clearRect(0, 0, 1920, 1080);
    parts = parts.filter((p) => p.y < 1140 && p.life < 600);
    for (const p of parts) { p.life++; p.vy += 0.22; p.vx *= 0.99; p.x += p.vx + Math.sin(p.life / 12) * 1.2; p.y += p.vy; p.r += p.vr; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life / 8))); cx.restore(); }
    if (parts.length) requestAnimationFrame(tickC); else { running = false; cx.clearRect(0, 0, 1920, 1080); }
  }
  window.confetti = confetti;
  // ---------- pops / toasts ----------
  const pops = document.getElementById('pops');
  function scorePop(e) {
    const el = chips[e.id]; let x = 960, y = 760;
    if (el && !strip.classList.contains('hide')) { const r = el.getBoundingClientRect(); const a = app.getBoundingClientRect(); const k = a.width / 1920; x = (r.left - a.left + r.width / 2) / k; y = (r.top - a.top) / k - 60; }
    else { const t = stage.querySelector('[data-pid="' + e.id + '"]'); if (t) { const r = t.getBoundingClientRect(); const a = app.getBoundingClientRect(); const k = a.width / 1920; x = (r.left - a.left + r.width / 2) / k; y = (r.top - a.top) / k; } }
    const d = document.createElement('div'); d.className = 'pop ' + (e.delta >= 0 ? 'plus' : 'minus');
    d.innerHTML = (e.delta >= 0 ? '+' : '−') + esc(fmt(Math.abs(e.delta), e.unit)) + (e.reason ? '<small>' + esc(e.reason) + '</small>' : '');
    d.style.left = x + 'px'; d.style.top = y + 'px'; pops.appendChild(d); setTimeout(() => d.remove(), 2300);
    Audio2.sfx(e.delta >= 0 ? 'score' : 'lose');
    if (el) { el._tempExpr = e.delta >= 0 ? 'laugh' : 'shock'; renderStrip(!strip.classList.contains('hide')); clearTimeout(el._et); el._et = setTimeout(() => { el._tempExpr = null; renderStrip(!strip.classList.contains('hide')); }, 2200); }
  }
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.getElementById('toasts').appendChild(d); setTimeout(() => d.remove(), 3200); }
  function flash() { const d = document.createElement('div'); d.className = 'flash'; document.getElementById('fxLayer').appendChild(d); setTimeout(() => d.remove(), 600); }
  function shake() { stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); }
  window.FX = { flash, shake, confetti, toast };
  // ---------- background / theme ----------
  const BG = { lobby: 'lobby', menu: 'lobby', guilty: 'guilty', hell: 'hell', money: 'money', sell: 'sell', under: 'under', heist: 'heist', results: 'results' };
  function setBg(name) {
    if (S.bg === name) return; S.bg = name; if (RC.contains('min')) return;
    const host = document.getElementById('bg');
    const old = host.querySelector('.bg-img:not(.old)');
    const d = document.createElement('div'); d.className = 'bg-img old'; d.style.backgroundImage = 'url(/assets/bg/' + name + '.webp)';
    host.insertBefore(d, host.querySelector('.bg-tint'));
    requestAnimationFrame(() => requestAnimationFrame(() => d.classList.remove('old')));
    if (old) { old.classList.add('old'); setTimeout(() => old.remove(), 1200); }
  }
  (function particles() { const p = document.querySelector('#bg .particles'); const root = document.documentElement.classList; for (let i = 0, n = root.contains('safe') ? 0 : root.contains('lite') ? 8 : 40; i < n; i++) { const e = document.createElement('i'); e.style.left = Math.random() * 100 + '%'; e.style.animationDuration = 8 + Math.random() * 12 + 's'; e.style.animationDelay = -Math.random() * 20 + 's'; p.appendChild(e); } })();
  // ---------- render ----------
  function render() {
    const s = S.s; if (!s) return;
    const v = s.view || {};
    const results = s.scene === 'results' || v.results;
    const theme = results ? 'results' : s.scene === 'game' ? s.gameId : s.scene;
    app.dataset.game = s.scene === 'game' || results ? s.gameId || '' : '';
    app.dataset.scene = results ? 'results' : s.scene;
    setBg(BG[theme] || 'lobby');
    if (!S.music && S.started) { S.music = true; Audio2.music(results ? 'results' : s.scene === 'game' ? s.gameId : s.scene === 'menu' ? 'menu' : 'lobby'); }
    let rid, key;
    if (s.scene === 'lobby') { rid = 'lobby'; key = 'lobby'; }
    else if (s.scene === 'menu') { rid = 'menu'; key = 'menu'; }
    else { rid = (Scenes[s.gameId + '.' + v.phase] ? s.gameId + '.' : '') + v.phase; key = v.key || rid; }
    if (S.lastStg !== rid) { S.lastStg = rid; stg('scene:' + rid); }
    const fn = Scenes[rid] || Scenes.fallback;
    let out;
    try { out = fn(v, s, H); } catch (e) { console.error('render', rid, e); out = { html: '<div class="scene"><div class="big-q" style="position:absolute;top:400px;width:100%">' + esc(rid) + '</div></div>' }; }
    const html = '<div class="scene sc-' + rid.replace('.', '-') + ' ' + (out.cls || '') + '">' + out.html + '</div>';
    const same = key === S.lastKey;
    if (same && out.update && out.sk != null && out.sk === S.sk) { out.update(stage.firstElementChild, v, s); }
    else if (!(same && html === S.lastHtml)) {
      if (!same) S.seen = new Set();
      stage.innerHTML = html;
      stage.querySelectorAll('[data-k]').forEach((el) => { if (S.seen.has(el.dataset.k)) el.classList.add('noanim'); else S.seen.add(el.dataset.k); });
      if (out.after) try { out.after(stage.firstElementChild, v, s); } catch (e) { console.error(e); }
      S.lastHtml = html;
    }
    if (!same && out.enter) try { out.enter(v, s); } catch (e) { console.error(e); }
    S.lastKey = key; S.sk = out.sk;
    placeNithin(out.nithin || 'left');
    if (out.potato !== undefined) placePotato(out.potato, out.potatoPose); else placePotato('home');
    chipExtra = out.chip || null;
    renderStrip(out.strip !== false && (s.scene === 'game'));
    document.getElementById('roomtag').classList.toggle('hide', s.scene === 'lobby' || out.roomtag === false);
    PT.bowl(s.bowl || 0);
  }
  // ---------- socket ----------
  const saved = JSON.parse(sessionStorage.getItem('eitha:host') || '{}');
  function hello() {
    socket.emit('host:hello', { code: saved.code, token: saved.token }, (r) => {
      saved.code = r.code; saved.token = r.token; sessionStorage.setItem('eitha:host', JSON.stringify(saved));
      document.querySelector('#roomtag .code').textContent = r.code;
      document.querySelector('#roomtag img').src = '/qr.svg?room=' + r.code;
      if (S.started) socket.emit('host:action', { t: 'greet' });
    });
  }
  socket.on('connect', hello);
  let warmKey = '';
  socket.on('view', (s) => { S.offset = s.now - Date.now(); S.s = s; S.T = s.T || 1; const wk = (s.players || []).map((p) => p.key).join(','); if (wk !== warmKey) { warmKey = wk; EE.preload(s.players); } render(); });
  socket.on('fx', (e) => {
    switch (e.type) {
      case 'say': onSay(e); break;
      case 'sfx': Audio2.sfx(e.name); if (e.name === 'gavel' || e.name === 'busted' || e.name === 'crash') shake(); if (e.name === 'reveal' || e.name === 'twist') flash(); break;
      case 'music': S.music = true; Audio2.music(e.track); break;
      case 'transition': transition(e.to); break;
      case 'score': scorePop(e); break;
      case 'confetti': confetti(e.big ? 420 : 140); break;
      case 'toast': toast(e.text); break;
      case 'join': confetti(40); break;
      case 'nithin': N.action(e.action); break;
      case 'potato': potatoAction(e); break;
    }
  });
  function potatoAction(e) {
    const a = e.action;
    if (a === 'bark') PT.bark();
    else if (a === 'wag') PT.wag();
    else if (a === 'run' || a === 'fetch' || a === 'lick') PT.run();
    else if (a === 'sneak') PT.sneak();
    else if (a === 'drive') PT.drive();
    else if (a === 'interrupt') PT.interrupt(nPos);
    else if (a === 'steal') { const el = chips[e.target]; let x = 900; if (el) { const r = el.getBoundingClientRect(); const ar = app.getBoundingClientRect(); x = (r.left - ar.left) / (ar.width / 1920) + 60; } PT.steal(x); }
    Audio2.sfx(a === 'steal' || a === 'sneak' ? 'spy' : 'bark');
  }
  const TNAMES = { menu: 'PICK YOUR POISON', lobby: 'THE LOBBY', guilty: 'GUILTY AS FUCK', hell: 'HOUSE OF HELL', money: 'FINANCIALLY IRRESPONSIBLE', sell: 'SELL ME THIS SHIT', under: 'UNDERCOVER BITCH', heist: "POTATO'S HEIST" };
  function transition(to) {
    const w = document.getElementById('wipe'); w.querySelector('span').textContent = TNAMES[to] || '';
    w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); Audio2.sfx('whoosh');
  }
  // ---------- clicks ----------
  stage.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const a = { t: b.dataset.act }; if (b.dataset.game) a.game = b.dataset.game; if (b.dataset.choice) a.choice = b.dataset.choice;
    socket.emit('host:action', a); Audio2.sfx('lock');
  });
  document.getElementById('nithin').addEventListener('click', () => { N.action('poked'); Audio2.sfx('poke'); });
  document.getElementById('potato').addEventListener('click', () => PT.bark());
  // ---------- settings ----------
  const set = document.getElementById('settings');
  document.getElementById('gear').addEventListener('click', () => set.classList.toggle('open'));
  for (const k of ['music', 'sfx', 'voice']) { const r = set.querySelector('[name=' + k + ']'); r.value = Audio2.settings[k] * 100; r.addEventListener('input', () => { Audio2.settings[k] = r.value / 100; Audio2.save(); }); }
  const mt = set.querySelector('#muteN'); mt.classList.toggle('on', Audio2.settings.muteNithin);
  mt.addEventListener('click', () => { Audio2.settings.muteNithin = !Audio2.settings.muteNithin; mt.classList.toggle('on', Audio2.settings.muteNithin); Audio2.save(); });
  set.querySelector('#fsBtn').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); });
  set.querySelector('#quitBtn').addEventListener('click', () => { socket.emit('host:action', { t: 'quit' }); set.classList.remove('open'); });
  set.querySelector('#lobbyBtn').addEventListener('click', () => { socket.emit('host:action', { t: 'lobby' }); set.classList.remove('open'); });
  addEventListener('keydown', (e) => { if (e.key === 'm') { mt.click(); } if (e.key === 'f') set.querySelector('#fsBtn').click(); });
  // ---------- splash ----------
  const splash = document.getElementById('splash');
  function start(ev) {
    if (ev && ev.type === 'keydown' && /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target && ev.target.tagName) || '')) return;
    if (S.started) return; S.started = true; stg('splash-tap');
    try { socket.emit('host:action', { t: 'greet' }); } catch (e) {}
    stg('audio-init');
    if (!RC.contains('min')) { try { Audio2.init(); Audio2.flushPending(); } catch (e) { console.warn('audio init failed', e); } }
    stg('audio-done');
    try { // iPhone Safari has no element fullscreen: it can throw, so never let it block advancing
      if (!new URLSearchParams(location.search).has('nofs') && document.documentElement.requestFullscreen) { const pr = document.documentElement.requestFullscreen(); if (pr && pr.catch) pr.catch(() => {}); }
    } catch (e) {}
    splash.classList.add('gone');
    try { splash.style.display = 'none'; } catch (e) {} // belt and braces: safe mode disables animations, so hide it directly too
    S.music = false;
    try { render(); } catch (e) { console.warn('render after start', e); }
    stg('started');
  }
  // Any input starts: pointerup / touchend / click / keydown. start() is idempotent, so duplicates are harmless.
  ['pointerup', 'touchend', 'click'].forEach((t) => splash.addEventListener(t, start)); // splash only: never intercepts touches on settings/gear later
  addEventListener('keydown', start);
  // Visible button (a real <button>, so iOS always treats the tap as a click on an interactive element) and touch-friendly wording.
  try {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'splashBtn'; btn.textContent = 'TAP TO START';
    const press = splash.querySelector('.press');
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (press) { press.textContent = touch ? 'TAP OR PRESS ANY KEY' : 'CLICK OR PRESS ANY KEY'; splash.insertBefore(btn, press.nextSibling); }
    else splash.appendChild(btn);
    btn.addEventListener('click', start);
  } catch (e) {}
  if (!document.documentElement.classList.contains('safe')) (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => ['sit', 'bark', 'run', 'sneaky', 'wag', 'smug'].forEach((n) => { const i = new Image(); i.decoding = 'async'; i.src = '/assets/characters/potato/' + n + (document.documentElement.classList.contains('lite') ? '.m' : '') + '.webp'; }));
})();
