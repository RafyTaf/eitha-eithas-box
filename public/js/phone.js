// Phone controller
(function () {
  const { avatarSrc, esc, fmt } = EE;
  if (EE.guardBanner) EE.guardBanner();
  try { window.__guard && window.__guard.stage('phone-scripts'); } catch (e) {}
  const socket = io({ transports: ['websocket', 'polling'] });
  const root = document.getElementById('root');
  const qs = new URLSearchParams(location.search);
  const st = { view: null, joined: false, code: (qs.get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4), token: null, sig: null, offset: 0, wake: null, sendT: 0 };
  const last = JSON.parse(localStorage.getItem('eitha:last') || '{}');
  if (!st.code && last.code) st.code = last.code;
  st.token = st.code ? localStorage.getItem('eitha:tok:' + st.code) : null;
  window.EEP = st;
  const SNARK = ['Locked in. Nithin is already judging it.', 'Submitted. No take-backs, babe.', 'Done. Now stare at your friends suspiciously.', 'That\'s your answer? Bold.', 'Locked. Potato sniffed it and walked away.', 'Sent. Your therapist will hear about this.', 'In. Now pretend you\'re confident.'];
  const MOODX = { lose: 'lose', win: 'win', shock: 'shock', smug: 'smug', laugh: 'laugh' };
  const now = () => Date.now() + st.offset;
  function h(html) { const d = document.createElement('div'); d.innerHTML = html; return d; }
  function send(d) { const s = st.view && st.view.screen; socket.emit('player:input', { ...d, k: s ? s.key : null }); }
  function vib(p) { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) {} }
  function me() { return (st.view && st.view.me) || {}; }
  function bigAva(expr) { const m = me(); return '<div class="bigava"><img src="' + avatarSrc(m.key, EE.isKnown(m.key) ? expr || 'neutral' : 'neutral', 220) + '" alt=""></div>'; }
  function miniAva(p) { return '<span class="oa" style="--pc:' + p.color + '"><img src="' + avatarSrc(p.key, 'neutral', 62) + '" alt=""></span>'; }
  function P(id) { return ((st.view && st.view.players) || []).find((p) => p.id === id); }
  // ---------- join ----------
  function joinForm(err) {
    st.joined = false; st.sig = 'join';
    document.body.dataset.game = '';
    root.innerHTML = '<div class="join"><div class="logo">EITHA EITHA\'S<b>BOX</b></div><div class="trio"><img src="/assets/characters/carly/smug.s.webp"><img src="/assets/characters/emily/laugh.s.webp"><img src="/assets/characters/sophie/neutral.s.webp"></div>' +
      '<input class="code" id="jcode" type="text" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters" value="' + esc(st.code) + '">' +
      '<input id="jname" type="text" maxlength="14" placeholder="Your name" autocomplete="off" value="' + esc(last.name || '') + '">' +
      '<button class="btn" id="jbtn" data-submit>JOIN THE CHAOS</button><div class="err">' + esc(err || '') + '</div><div class="small">Carly, Emily and Sophie: type your name and your cartoon finds you. Everyone else gets a weird mascot.</div></div>';
    const go = () => { const code = document.getElementById('jcode').value.toUpperCase().replace(/[^A-Z]/g, ''); const name = document.getElementById('jname').value.trim(); if (code.length !== 4) return joinForm('The room code is 4 letters. On the TV.'); if (!name) return joinForm('Type a name, genius.'); st.code = code; doJoin(name); };
    document.getElementById('jbtn').onclick = go;
    document.getElementById('jname').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }
  function doJoin(name) {
    socket.emit('player:join', { code: st.code, name, token: st.token }, (r) => {
      if (!r || !r.ok) { if (st.token) { localStorage.removeItem('eitha:tok:' + st.code); st.token = null; } return joinForm((r && r.error) || 'Could not join.'); }
      st.token = r.token; st.joined = true; st.sig = null;
      localStorage.setItem('eitha:tok:' + r.code, r.token);
      localStorage.setItem('eitha:last', JSON.stringify({ code: r.code, name: name || last.name }));
      if (name) last.name = name;
      keepAwake();
      if (st.view) render();
    });
  }
  async function keepAwake() { try { if (document.documentElement.classList.contains('safe')) return; if ('wakeLock' in navigator && !st.wake) { st.wake = await navigator.wakeLock.request('screen'); st.wake.addEventListener('release', () => (st.wake = null)); } } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && st.joined) keepAwake(); });
  // ---------- frame ----------
  function frame() {
    root.innerHTML = '<div class="hdr"><div class="me"><img alt=""></div><div><div class="nm"></div><div class="sc"></div></div><div class="rc"><small>ROOM</small><span></span></div></div><div class="main" id="main"></div>';
  }
  function header() {
    const v = st.view; const m = v.me;
    const hd = root.querySelector('.hdr'); if (!hd) return;
    hd.style.setProperty('--pc', m.color);
    hd.querySelector('.me').style.setProperty('--pc', m.color);
    const img = hd.querySelector('.me img'); const src = avatarSrc(m.key, 'neutral', 54); if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    hd.querySelector('.nm').innerHTML = esc(m.name) + (m.vip ? '<span class="vipb">VIP</span>' : '');
    hd.querySelector('.sc').textContent = m.score != null ? fmt(m.score, v.unit) : (m.wins ? '🏆 ' + m.wins + ' win' + (m.wins > 1 ? 's' : '') : 'READY');
    hd.querySelector('.rc span').textContent = v.code;
  }
  // ---------- render ----------
  function sigOf(v) {
    const s = v.screen || {};
    let x = s.key + '|' + (s.submitted ? 1 : 0) + '|' + (s.stage || '') + '|' + (s.curse || '');
    if (s.type === 'lobby') x += '|' + s.vip + s.count;
    if (s.type === 'bid') x += '|' + s.bid + '|' + s.leader + '|' + s.cash;
    if (s.type === 'wait' || s.type === 'result') x += '|' + s.title + s.text;
    return x;
  }
  function render() {
    const v = st.view; if (!v || !st.joined) return;
    if (!root.querySelector('#main')) { frame(); st.sig = null; }
    document.body.dataset.game = v.gameId || '';
    header();
    slobber(v.slobber);
    const sig = sigOf(v);
    if (sig === st.sig) return;
    const keyChanged = !st.sig || st.sig.split('|')[0] !== sig.split('|')[0];
    st.sig = sig;
    const s = v.screen || { type: 'wait', title: 'HOLD ON', text: '' };
    const main = document.getElementById('main');
    main.dataset.type = s.type; main.dataset.key = s.key; main.dataset.submitted = s.submitted ? '1' : '';
    document.body.className = s.curse ? 'curse-' + s.curse : '';
    document.querySelectorAll('.fog').forEach((f) => f.remove());
    if (s.curse === 'fog') document.body.appendChild(h('<div class="fog"></div>').firstChild);
    clearInterval(st.loop); cancelAnimationFrame(st.raf);
    main.innerHTML = '';
    const LIVE = { tap: 1, bid: 1, arrows: 1, reaction: 1, fetch: 1 };
    let el;
    if (s.submitted && !LIVE[s.type]) el = locked(s);
    else el = (SCREENS[s.type] || SCREENS.wait)(s, v);
    if (s.curse) main.appendChild(h('<div class="cursebar">🌀 YOU\'VE BEEN CURSED: ' + ({ fog: 'FOG OF HELL', shuffle: 'BUTTER FINGERS', upside: 'UPSIDE DOWN' }[s.curse] || s.curse.toUpperCase()) + '</div>').firstChild);
    if (s.deadline && s.duration && !s.submitted) { const t = h('<div class="timer"><i></i></div>').firstChild; main.appendChild(t); const upd = () => { const left = Math.max(0, s.deadline - now()); t.firstChild.style.width = (left / s.duration) * 100 + '%'; t.classList.toggle('low', left / s.duration < 0.2); }; upd(); st.loop = setInterval(upd, 250); }
    main.appendChild(el);
    if (keyChanged) { vib(30); window.scrollTo(0, 0); }
  }
  function locked(s) { return h('<div class="waitbox">' + bigAva('smug') + '<div class="locked">LOCKED IN ✓</div><div class="snark">' + esc(SNARK[(s.key || '').charCodeAt(0) % SNARK.length]) + '</div><div class="small">Look at the TV.</div></div>'); }
  // ---------- helpers ----------
  function textBox(ph, max, val) { return '<textarea maxlength="' + (max || 120) + '" placeholder="' + esc(ph || '') + '">' + esc(val || '') + '</textarea><div class="count">0/' + (max || 120) + '</div>'; }
  function wireCount(el) { el.querySelectorAll('textarea,input[type=text]').forEach((t) => { const c = t.nextElementSibling; const u = () => { if (c && c.classList.contains('count')) c.textContent = t.value.length + '/' + t.maxLength; }; t.addEventListener('input', u); u(); }); }
  function optHtml(o, i, s) {
    const p = o.pid ? P(o.pid) : null;
    return '<button class="opt" data-opt="' + esc(o.id) + '" style="' + (s && s.curse === 'shuffle' ? '--wob:' + ((i % 2 ? 1 : -1) * (2 + i)) + 'deg' : '') + '">' + (p ? miniAva(p) : o.icon ? '<span class="oi">' + esc(o.icon) + '</span>' : '') + '<span class="ol">' + esc(o.label) + (o.risk ? '<span class="risk ' + o.risk + '">' + o.risk.toUpperCase() + '</span>' : '') + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span><span class="ok">✓</span></button>';
  }
  function shuffled(arr, s) { if (!s || s.curse !== 'shuffle') return arr; const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function head(s) { return (s.title ? '<div class="title">' + esc(s.title) + '</div>' : '') + (s.word ? '<div class="wordchip">YOUR WORD: <b>' + esc(s.word) + '</b>' + (s.undercover ? ' 🕵️‍♀️ (you\'re undercover)' : '') + '</div>' : '') + (s.prompt ? '<div class="prompt">' + esc(s.prompt) + '</div>' : ''); }
  // ---------- screens ----------
  const SCREENS = {};
  SCREENS.lobby = (s) => {
    const m = me();
    const el = h('<div class="waitbox">' + bigAva('smug') + '<div class="title">YOU\'RE IN, ' + esc(m.name.toUpperCase()) + '</div><div class="prompt">' + (s.vip ? (s.count >= s.min ? 'You\'re the VIP. Start when everyone\'s here.' : 'You\'re the VIP. Waiting for ' + (s.min - s.count) + ' more.') : 'Waiting for the VIP to start. Look pretty.') + '</div></div>' +
      (s.vip ? '<button class="btn gold" data-act="start" ' + (s.count >= s.min ? '' : 'disabled') + '>START THE GAME ▶</button>' : '') +
      '<div class="toys"><button class="toy" data-toy="pet"><span>🐾</span>PET POTATO</button><button class="toy" data-toy="poke"><span>👉📺</span>POKE NITHIN</button></div><div class="small">' + s.count + ' player' + (s.count === 1 ? '' : 's') + ' in the room</div>');
    el.querySelectorAll('[data-toy]').forEach((b) => (b.onclick = () => { send({ t: 'toy', toy: b.dataset.toy }); vib(20); }));
    const sb = el.querySelector('[data-act=start]'); if (sb) sb.onclick = () => send({ t: 'start' });
    return el;
  };
  SCREENS.menu = (s) => {
    const el = h('<div class="title">PICK A GAME</div><div class="prompt">You\'re the VIP. Choose wisely. Or don\'t.</div><div class="opts">' + s.games.map((g) => '<button class="opt" data-opt="' + g.id + '" style="border-color:' + g.color + '"><span class="oi">' + ({ guilty: '⚖️', hell: '🔥', money: '💸', sell: '💩', under: '🕵️‍♀️', heist: '💎' }[g.id]) + '</span><span class="ol">' + esc(g.title) + '<small>' + esc(g.tagline) + ' · ' + esc(g.time) + '</small></span></button>').join('') + '</div><button class="btn ghost" data-act="back">BACK TO LOBBY</button>');
    el.querySelectorAll('[data-opt]').forEach((b) => (b.onclick = () => { send({ t: 'pick', game: b.dataset.opt }); vib(40); }));
    el.querySelector('[data-act=back]').onclick = () => send({ t: 'back' });
    return el;
  };
  SCREENS.wait = (s) => h('<div class="waitbox">' + bigAva(MOODX[s.mood] || 'neutral') + '<div class="title">' + esc(s.title || 'HOLD ON') + '</div><div class="prompt">' + esc(s.text || '') + '</div></div>');
  SCREENS.secret = (s) => {
    const el = h('<div class="title">TOP SECRET</div><div class="prompt">Hide your screen. Tap the card.</div><div class="secret" style="--rc:' + (s.color || 'var(--a)') + '"><div class="inner"><div class="face front"><div class="q">?</div><div class="role">TAP TO REVEAL</div></div><div class="face back"><div class="role">' + esc(s.role || '') + '</div><div class="st">' + esc(s.title || '') + '</div>' + (s.word ? '<div class="sw">' + esc(s.word.toUpperCase()) + '</div>' : '') + '<div class="sx">' + esc(s.text || '') + '</div></div></div></div><button class="btn" data-submit disabled>' + esc(s.button || 'GOT IT') + '</button>');
    const card = el.querySelector('.secret'); const b = el.querySelector('[data-submit]');
    card.onclick = () => { card.classList.add('flip'); b.disabled = false; vib(30); };
    b.onclick = () => send({ ok: 1 });
    return el;
  };
  SCREENS.text = (s) => {
    const el = h(head(s) + textBox(s.placeholder, s.max) + (s.suggestions ? '<div class="sugs">' + s.suggestions.map((x) => '<button class="sug">' + esc(x) + '</button>').join('') + '</div>' : '') + '<div class="warn"></div><button class="btn" data-submit>SUBMIT</button>');
    wireCount(el);
    const ta = el.querySelector('textarea'); const w = el.querySelector('.warn');
    el.querySelectorAll('.sug').forEach((b) => (b.onclick = () => { ta.value = b.textContent; ta.dispatchEvent(new Event('input')); }));
    el.querySelector('[data-submit]').onclick = () => {
      const t = ta.value.trim(); if (!t) { w.textContent = 'Write something. Anything. Please.'; return; }
      if (s.banned && s.banned.some((b) => b && t.toLowerCase().includes(String(b).toLowerCase()))) { w.textContent = 'You can\'t say your word, genius.'; return; }
      send({ text: t });
    };
    return el;
  };
  SCREENS.evidence = (s) => {
    let sel = null;
    const el = h(head(s) + '<div class="evcards">' + s.cards.map((c, i) => '<div class="ev" data-i="' + i + '" style="--r:' + [-1.5, 1, -0.5][i % 3] + 'deg">' + esc(c) + '</div>').join('') + '</div>' + textBox(s.placeholder, s.max) + '<div class="warn"></div><button class="btn" data-submit>SUBMIT EVIDENCE</button>');
    wireCount(el);
    el.querySelectorAll('.ev').forEach((c) => (c.onclick = () => { el.querySelectorAll('.ev').forEach((x) => x.classList.remove('sel')); c.classList.add('sel'); sel = Number(c.dataset.i); }));
    el.querySelector('[data-submit]').onclick = () => { const t = el.querySelector('textarea').value.trim(); if (sel == null) return (el.querySelector('.warn').textContent = 'Pick a card first.'); if (!t) return (el.querySelector('.warn').textContent = 'Explain what it proves.'); send({ choice: sel, text: t }); };
    return el;
  };
  SCREENS.choiceText = (s) => {
    let sel = null;
    const el = h(head(s) + '<div class="opts grid">' + s.options.map((o, i) => optHtml(o, i, s)).join('') + '</div>' + textBox(s.placeholder, s.max) + '<div class="warn"></div><button class="btn" data-submit>SUBMIT</button>');
    wireCount(el);
    el.querySelectorAll('[data-opt]').forEach((b) => (b.onclick = () => { el.querySelectorAll('[data-opt]').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = b.dataset.opt; }));
    el.querySelector('[data-submit]').onclick = () => { const t = el.querySelector('textarea').value.trim(); if (!sel) return (el.querySelector('.warn').textContent = 'Pick a side.'); if (!t) return (el.querySelector('.warn').textContent = 'Write your testimony.'); send({ choice: sel, text: t }); };
    return el;
  };
  SCREENS.choice = (s) => {
    const opts = shuffled(s.options, s);
    const el = h(head(s) + '<div class="opts' + (opts.length === 4 && !opts.some((o) => o.sub || o.pid) && opts.every((o) => o.label.length < 26) ? ' grid' : '') + '">' + opts.map((o, i) => optHtml(o, i, s)).join('') + '</div>');
    el.querySelectorAll('[data-opt]').forEach((b) => (b.onclick = () => { b.classList.add('sel'); vib(30); send({ choice: b.dataset.opt }); }));
    return el;
  };
  SCREENS.multiText = (s) => {
    const el = h(head(s) + s.fields.map((f) => '<div class="field" data-f="' + esc(f.id) + '"><label>' + esc(f.label) + '</label>' + textBox(f.placeholder, f.max) + '</div>').join('') + '<div class="warn"></div><button class="btn" data-submit>SUBMIT</button>');
    wireCount(el);
    el.querySelector('[data-submit]').onclick = () => { const out = {}; let ok = true; el.querySelectorAll('.field').forEach((f) => { const t = f.querySelector('textarea').value.trim(); out[f.dataset.f] = t; if (!t) ok = false; }); if (!ok) return (el.querySelector('.warn').textContent = 'Fill in everything.'); send(out); };
    return el;
  };
  SCREENS.multiVote = (s) => {
    const picks = new Set(); const max = s.max || 2;
    const el = h(head(s) + '<div class="opts">' + s.options.map((o, i) => optHtml(o, i, s)).join('') + '</div><button class="btn" data-submit>VOTE (0/' + max + ')</button>');
    const b = el.querySelector('[data-submit]');
    el.querySelectorAll('[data-opt]').forEach((o) => (o.onclick = () => { const id = o.dataset.opt; if (picks.has(id)) { picks.delete(id); o.classList.remove('sel'); } else if (picks.size < max) { picks.add(id); o.classList.add('sel'); } b.textContent = 'VOTE (' + picks.size + '/' + max + ')'; vib(15); }));
    b.onclick = () => send({ picks: Array.from(picks) });
    return el;
  };
  SCREENS.twoPick = (s) => {
    const sel = {};
    const el = h(head(s) + s.groups.map((g) => '<div class="field" data-g="' + esc(g.id) + '"><label>' + esc(g.label) + '</label><div class="opts">' + g.options.map((o, i) => optHtml(o, i, s)).join('') + '</div></div>').join('') + '<div class="warn"></div><button class="btn" data-submit>CONFIRM</button>');
    el.querySelectorAll('[data-g]').forEach((g) => g.querySelectorAll('[data-opt]').forEach((o) => (o.onclick = () => { g.querySelectorAll('[data-opt]').forEach((x) => x.classList.remove('sel')); o.classList.add('sel'); sel[g.dataset.g] = o.dataset.opt; })));
    el.querySelector('[data-submit]').onclick = () => { if (s.groups.some((g) => !sel[g.id])) return (el.querySelector('.warn').textContent = 'Pick one from each.'); send(sel); };
    return el;
  };
  SCREENS.allocOne = (s) => {
    let sel = null; const max = Math.max(0, s.max || 0); const step = s.step || 50;
    const el = h(head(s) + '<div class="opts">' + s.options.map((o, i) => optHtml(o, i, s)).join('') + '</div><div class="amt">' + fmt(Math.round(max / 2 / step) * step, '$') + '</div><input type="range" min="0" max="' + max + '" step="' + step + '" value="' + Math.round(max / 2 / step) * step + '"><div class="small">Your cash: ' + fmt(max, '$') + '</div><div class="warn"></div><button class="btn" data-submit>INVEST</button>');
    const r = el.querySelector('input'); const a = el.querySelector('.amt');
    r.oninput = () => (a.textContent = fmt(Number(r.value), '$'));
    el.querySelectorAll('[data-opt]').forEach((b) => (b.onclick = () => { el.querySelectorAll('[data-opt]').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = b.dataset.opt; }));
    el.querySelector('[data-submit]').onclick = () => { if (sel == null) return (el.querySelector('.warn').textContent = 'Pick an investment.'); send({ choice: sel, amount: Number(r.value) }); };
    return el;
  };
  SCREENS.alloc = (s) => {
    const a = {}; s.targets.forEach((t) => (a[t.id] = 0)); const step = s.step || 500;
    const el = h(head(s) + '<div class="remain"></div><div class="opts">' + s.targets.map((t) => { const p = t.pid ? P(t.pid) : null; return '<div class="arow" data-t="' + esc(t.id) + '" style="--pc:' + (p ? p.color : '') + '">' + (t.logo ? '<img class="lg" src="' + esc(t.logo) + '">' : '<div class="lg"></div>') + '<div class="an">' + esc(t.label) + '<small>' + esc(t.sub || '') + '</small></div><div class="stepper"><button data-d="-1">−</button><b>$0</b><button data-d="1">+</button></div></div>'; }).join('') + '</div><button class="btn" data-submit>INVEST</button>');
    const rem = el.querySelector('.remain');
    const upd = () => { const used = Object.values(a).reduce((x, y) => x + y, 0); rem.textContent = 'LEFT TO INVEST: ' + fmt(s.total - used, '$'); el.querySelectorAll('.arow').forEach((r) => (r.querySelector('b').textContent = fmt(a[r.dataset.t], '$'))); };
    el.querySelectorAll('.arow').forEach((r) => r.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { const used = Object.values(a).reduce((x, y) => x + y, 0); const d = Number(b.dataset.d) * step; const id = r.dataset.t; if (d > 0 && used + d > s.total) return; a[id] = Math.max(0, a[id] + d); upd(); vib(10); })));
    upd();
    el.querySelector('[data-submit]').onclick = () => send({ alloc: a });
    return el;
  };
  SCREENS.draw = (s) => {
    const COLORS = ['#12001f', '#ff2fa6', '#33d6ff', '#ffc93c', '#3dff8b', '#ff3b3b', '#8a2be2', '#ff8a1a', '#8b5a2b', '#ffffff'];
    const SIZES = [4, 10, 20, 36];
    const el = h(head(s) + (s.sub ? '<div class="small">"' + esc(s.sub) + '"</div>' : '') + '<div class="drawwrap"><canvas width="600" height="600"></canvas><div class="pal">' + COLORS.map((c, i) => '<button class="sw' + (i === 0 ? ' sel' : '') + '" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div><div class="sizes">' + SIZES.map((z, i) => '<button class="sz' + (i === 1 ? ' sel' : '') + '" data-z="' + z + '"><i style="width:' + Math.min(30, z) + 'px;height:' + Math.min(30, z) + 'px"></i></button>').join('') + '</div><div class="tools"><button class="btn ghost" data-undo>↶ UNDO</button><button class="btn ghost" data-clear>🗑 CLEAR</button></div></div><button class="btn" data-submit>SUBMIT LOGO</button>');
    const cv = el.querySelector('canvas'); const cx = cv.getContext('2d');
    let color = COLORS[0], size = 10; const strokes = []; let cur = null;
    const redraw = () => { cx.fillStyle = '#fff'; cx.fillRect(0, 0, 600, 600); for (const st2 of strokes) { cx.strokeStyle = st2.c; cx.lineWidth = st2.z; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.beginPath(); st2.p.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); if (st2.p.length === 1) cx.lineTo(st2.p[0][0] + 0.1, st2.p[0][1]); cx.stroke(); } };
    redraw();
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 600, ((e.clientY - r.top) / r.height) * 600]; };
    cv.addEventListener('pointerdown', (e) => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} cur = { c: color, z: size, p: [pt(e)] }; strokes.push(cur); redraw(); });
    cv.addEventListener('pointermove', (e) => { if (!cur) return; cur.p.push(pt(e)); redraw(); });
    const end = () => (cur = null); cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    el.querySelectorAll('.sw').forEach((b) => (b.onclick = () => { el.querySelectorAll('.sw').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); color = b.dataset.c; }));
    el.querySelectorAll('.sz').forEach((b) => (b.onclick = () => { el.querySelectorAll('.sz').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); size = Number(b.dataset.z); }));
    el.querySelector('[data-undo]').onclick = () => { strokes.pop(); redraw(); };
    el.querySelector('[data-clear]').onclick = () => { strokes.length = 0; redraw(); };
    el.querySelector('[data-submit]').onclick = () => { const o = document.createElement('canvas'); o.width = o.height = 320; o.getContext('2d').drawImage(cv, 0, 0, 320, 320); send({ image: o.toDataURL('image/png') }); };
    window.__drawStrokes = strokes; window.__drawRedraw = redraw;
    return el;
  };
  SCREENS.tap = (s) => {
    let n = 0;
    const el = h(head(s) + '<div class="tapn">0</div><button class="tapbtn" data-tap>TAP!</button>');
    const b = el.querySelector('[data-tap]'); const c = el.querySelector('.tapn');
    let pend = null;
    const flush = () => { pend = null; send({ t: 'tap', n }); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); n++; c.textContent = n; vib(8); if (!pend) pend = setTimeout(flush, 60); });
    return el;
  };
  SCREENS.memory = (s) => {
    const seq = []; const ICON = { fire: '🔥', skull: '💀', eye: '👁️', horn: '😈' };
    const runes = shuffled(s.runes, s);
    const el = h(head(s) + '<div class="seq"></div><div class="runes">' + runes.map((r) => '<button class="rune" data-r="' + r.id + '" style="--rc:' + r.color + '">' + ICON[r.id] + '</button>').join('') + '</div><button class="btn ghost" data-undo>↶ UNDO</button>');
    const sq = el.querySelector('.seq');
    const upd = () => { sq.innerHTML = Array.from({ length: s.len }, (_, i) => '<span>' + (seq[i] ? ICON[seq[i]] : '') + '</span>').join(''); };
    upd();
    el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { if (seq.length >= s.len) return; seq.push(b.dataset.r); upd(); vib(15); if (seq.length === s.len) setTimeout(() => send({ seq }), 250); }));
    el.querySelector('[data-undo]').onclick = () => { seq.pop(); upd(); };
    return el;
  };
  SCREENS.reaction = (s) => {
    const go = s.stage === 'go';
    const el = h('<div class="title">' + esc(go ? 'NOW!' : s.title || 'WAIT FOR IT...') + '</div>' + (s.text ? '<div class="prompt">' + esc(s.text) + '</div>' : '') + '<button class="react ' + (go ? 'go' : 'wait') + '" data-tap>' + (s.submitted ? '<span>✓</span>LOCKED' : go ? '<span>' + (s.type === 'fetch' ? '🎾' : '😱') + '</span>TAP!!!' : '<span>✋</span>WAIT...<br><small style="font-size:16px">Too early and you burn</small>') + '</button>');
    const b = el.querySelector('[data-tap]');
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (b.dataset.done) return; b.dataset.done = 1; send({ tap: 1 }); vib(40); });
    return el;
  };
  SCREENS.fetch = SCREENS.reaction;
  SCREENS.bid = (s, v) => {
    const m = me(); const lead = s.leader === m.id; const lp = s.leader ? P(s.leader) : null;
    const el = h('<div class="title">' + esc(s.title) + '</div><div class="lotbox"><div class="li">' + esc(s.lot.icon) + '</div><div class="ln">' + esc(s.lot.name) + '</div><div class="ld">' + esc(s.lot.desc) + '</div></div><div class="bidnow"><div><span>CURRENT BID</span><br><b>' + fmt(s.bid, '$') + '</b></div><div style="text-align:right"><span>' + (lp ? esc(lp.name) + ' leads' : 'No bids') + '</span><br><span>YOUR CASH ' + fmt(s.cash, '$') + '</span></div></div><div class="timebar"><i></i></div>' +
      (lead ? '<div class="leading">YOU\'RE WINNING. FOR NOW.</div>' : '') +
      '<div class="bidbtns">' + s.inc.map((i) => { const amt = Math.max(25, s.bid + i); return '<button class="btn" data-amt="' + amt + '" ' + (lead || amt > s.cash ? 'disabled' : '') + '>+' + i + '<br><small style="font-size:12px">' + fmt(amt, '$') + '</small></button>'; }).join('') + '</div><button class="btn gold" data-allin ' + (lead || s.cash <= s.bid || s.cash < 25 ? 'disabled' : '') + '>ALL IN (' + fmt(s.cash, '$') + ')</button>');
    el.querySelectorAll('[data-amt]').forEach((b) => (b.onclick = () => { send({ t: 'bid', amount: Number(b.dataset.amt) }); vib(25); }));
    el.querySelector('[data-allin]').onclick = () => { send({ t: 'bid', allIn: true }); vib([30, 30, 60]); };
    const bar = el.querySelector('.timebar i');
    const tick = () => { const left = Math.max(0, s.ends - now()); bar.style.width = Math.min(100, (left / (14000 * ((v && v.T) || window.EEP.T || 1))) * 100) + '%'; };
    tick(); setTimeout(() => { clearInterval(st.loop); st.loop = setInterval(tick, 150); }, 0);
    return el;
  };
  SCREENS.keypad = (s) => {
    const ans = []; let i = 0; let buf = '';
    const el = h(head(s) + (s.timeBonus ? '<div class="hint">' + esc(s.timeBonus) + '</div>' : '') + '<div class="chip">CODE <span class="ci">1</span>/' + s.puzzles.length + '</div><div class="pz"></div><div class="display"></div><div class="keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => '<button data-k="' + k + '">' + k + '</button>').join('') + '<button class="del" data-k="del">⌫</button><button data-k="0">0</button><button class="go" data-k="ok">OK</button></div>');
    const pz = el.querySelector('.pz'), d = el.querySelector('.display'), ci = el.querySelector('.ci');
    const upd = () => { pz.textContent = s.puzzles[i]; d.textContent = buf || '_'; ci.textContent = i + 1; };
    upd();
    el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = b.dataset.k; vib(8); if (k === 'del') buf = buf.slice(0, -1); else if (k === 'ok') { ans.push(buf); buf = ''; i++; if (i >= s.puzzles.length) return send({ answers: ans }); } else if (buf.length < 6) buf += k; upd(); }));
    return el;
  };
  SCREENS.timing = (s) => {
    const zw = (s.zone || 0.16) * 100; let hits = 0, tries = 0, zoneL = 20 + Math.random() * (60 - zw);
    const el = h(head(s) + '<div class="track"><div class="zone"></div><div class="mk"></div></div><div class="hits">' + '<i></i>'.repeat(5) + '</div><button class="tapbtn" data-tap style="width:220px;height:220px;font-size:32px">GO!</button>');
    const zone = el.querySelector('.zone'), mk = el.querySelector('.mk'), dots = el.querySelectorAll('.hits i');
    const place = () => { zone.style.left = zoneL + '%'; zone.style.width = zw + '%'; };
    place();
    const t0 = performance.now(); let pos = 0;
    const loop = (t) => { const ph = ((t - t0) / 1000) * 0.9 * (s.speed || 1); pos = (Math.sin(ph * Math.PI) * 0.5 + 0.5) * 100; mk.style.left = pos + '%'; st.raf = requestAnimationFrame(loop); };
    st.raf = requestAnimationFrame(loop);
    el.querySelector('[data-tap]').addEventListener('pointerdown', (e) => { e.preventDefault(); if (tries >= 5) return; const ok = pos >= zoneL && pos <= zoneL + zw; dots[tries].className = ok ? 'h' : 'm'; tries++; if (ok) hits++; vib(ok ? 20 : [40, 30, 40]); zoneL = 10 + Math.random() * (80 - zw); place(); if (tries >= 5) setTimeout(() => send({ hits, attempts: tries }), 300); });
    window.__timing = () => ({ pos, zoneL, zw });
    return el;
  };
  SCREENS.guard = (s) => {
    const picks = []; let i = 0;
    const el = h(head(s) + '<div class="chip">LINE <span class="gi">1</span>/' + s.lines.length + '</div><div class="says"></div><div class="hint"></div><div class="opts"></div>');
    const upd = () => { const L = s.lines[i]; el.querySelector('.gi').textContent = i + 1; el.querySelector('.says').textContent = 'GUARD: "' + L.says + '"'; el.querySelector('.hint').textContent = 'Hint: ' + L.hint; const o = el.querySelector('.opts'); o.innerHTML = L.options.map((x, j) => optHtml(x, j, s)).join(''); o.querySelectorAll('[data-opt]').forEach((b) => (b.onclick = () => { picks.push(b.dataset.opt); i++; vib(15); if (i >= s.lines.length) send({ picks }); else upd(); })); };
    upd();
    return el;
  };
  SCREENS.loot = (s) => {
    const picks = {}; const max = s.max || 2;
    const el = h(head(s) + '<div class="opts">' + s.items.map((it) => '<div class="litem" data-i="' + esc(it.id) + '"><span class="li">' + esc(it.icon) + '</span><div class="ln">' + esc(it.label) + '<b>' + fmt(it.value, '$') + '</b></div><div class="lbtns"><button class="bag" data-m="bag">BAG</button><button class="pocket" data-m="pocket">POCKET</button></div></div>').join('') + '</div><div class="remain">0/' + max + ' GRABBED</div><button class="btn" data-submit>GRAB & GO</button>');
    const rem = el.querySelector('.remain');
    el.querySelectorAll('.litem').forEach((r) => r.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const id = r.dataset.i, m = b.dataset.m; if (picks[id] === m) delete picks[id]; else { if (!picks[id] && Object.keys(picks).length >= max) return; picks[id] = m; } r.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', picks[id] === x.dataset.m)); rem.textContent = Object.keys(picks).length + '/' + max + ' GRABBED'; vib(10); })));
    el.querySelector('[data-submit]').onclick = () => send({ picks });
    return el;
  };
  SCREENS.arrows = (s) => {
    const A = ['u', 'd', 'l', 'r']; const G = { u: '⬆️', d: '⬇️', l: '⬅️', r: '➡️' };
    let n = 0; let want = A[Math.floor(Math.random() * 4)];
    const el = h(head(s) + '<div class="arrowbig"></div><div class="progress"><i></i></div><div class="remain"></div><div class="arrowpad">' + A.map((a) => '<button class="' + a + '" data-a="' + a + '">' + G[a] + '</button>').join('') + '</div>');
    const big = el.querySelector('.arrowbig'), pr = el.querySelector('.progress i'), rem = el.querySelector('.remain');
    const upd = () => { big.textContent = n >= s.need ? '🚐' : G[want]; pr.style.width = Math.min(100, (n / s.need) * 100) + '%'; rem.textContent = n >= s.need ? 'YOU MADE IT TO THE VAN!' : n + ' / ' + s.need; };
    upd();
    el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (n >= s.need) return; if (b.dataset.a === want) { n++; b.classList.add('flash'); send({ t: 'arrow', n }); vib(10); let nx; do nx = A[Math.floor(Math.random() * 4)]; while (nx === want && Math.random() < 0.6); want = nx; } else { b.classList.add('bad'); vib([50, 30, 50]); } setTimeout(() => b.classList.remove('flash', 'bad'), 150); upd(); }));
    window.__arrowWant = () => want;
    return el;
  };
  SCREENS.result = (s) => {
    const ord = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]);
    return h('<div class="waitbox">' + bigAva(s.mood || 'neutral') + '<div class="rank">' + ord(s.rank) + '<small>OUT OF ' + s.total + '</small></div><div class="title">' + fmt(s.score, s.unit) + '</div><div class="prompt">' + (s.rank === 1 ? 'You won. Nithin still hates you.' : s.rank === s.total ? 'Dead last. Iconic, honestly.' : 'Mid. The most forgettable outcome.') + '</div>' + (s.final ? '<div class="small">The VIP is deciding what happens next.</div>' : '<div class="small">Watch the TV for your roast.</div>') + '</div>');
  };
  // ---------- slobber ----------
  let slob = null;
  function slobber(on) {
    if (!on) { if (slob) { slob.remove(); document.getElementById('slobTxt') && document.getElementById('slobTxt').remove(); slob = null; } return; }
    if (slob) return;
    vib([80, 40, 80]);
    slob = document.createElement('canvas'); slob.id = 'slob'; slob.width = innerWidth; slob.height = innerHeight; document.body.appendChild(slob);
    const t = document.createElement('div'); t.id = 'slobTxt'; t.textContent = 'POTATO LICKED YOUR PHONE. WIPE IT!'; document.body.appendChild(t);
    const c = slob.getContext('2d'); const W = slob.width, H2 = slob.height;
    c.fillStyle = 'rgba(205,235,250,.93)'; c.fillRect(0, 0, W, H2);
    for (let i = 0; i < 60; i++) { const g = c.createRadialGradient(Math.random() * W, Math.random() * H2, 2, Math.random() * W, Math.random() * H2, 40 + Math.random() * 90); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(160,210,240,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H2); }
    c.font = '60px serif'; for (let i = 0; i < 8; i++) c.fillText('🐾', Math.random() * (W - 60), 60 + Math.random() * (H2 - 60));
    c.globalCompositeOperation = 'destination-out';
    let moves = 0;
    const rub = (e) => { c.beginPath(); c.arc(e.clientX, e.clientY, 46, 0, Math.PI * 2); c.fill(); if (++moves % 12 === 0) check(); };
    const check = () => { const d = c.getImageData(0, 0, W, H2).data; let clear = 0, tot = 0; for (let i = 3; i < d.length; i += 4 * 97) { tot++; if (d[i] < 40) clear++; } if (clear / tot > 0.62) { send({ t: 'wiped' }); slobber(false); } };
    slob.addEventListener('pointermove', rub); slob.addEventListener('pointerdown', rub);
  }
  // ---------- socket ----------
  socket.on('connect', () => { document.querySelector('.off') && document.querySelector('.off').classList.remove('on'); if (st.token && st.code) doJoin(''); else if (!st.joined) joinForm(); });
  socket.on('disconnect', () => { let o = document.querySelector('.off'); if (!o) { o = h('<div class="off">RECONNECTING...</div>').firstChild; document.body.appendChild(o); } o.classList.add('on'); });
  socket.on('view', (v) => { st.offset = v.now - Date.now(); st.view = v; render(); });
  socket.on('fx', (e) => { if (e.type === 'score' && st.view && e.id === st.view.me.id) { const d = h('<div class="ptoast ' + (e.delta >= 0 ? 'plus' : 'minus') + '">' + (e.delta >= 0 ? '+' : '−') + esc(fmt(Math.abs(e.delta), e.unit)) + (e.reason ? '<small>' + esc(e.reason) + '</small>' : '') + '</div>').firstChild; document.body.appendChild(d); setTimeout(() => d.remove(), 2500); vib(e.delta >= 0 ? 30 : [60, 40, 60]); } });
  if (!st.token) joinForm();
})();
