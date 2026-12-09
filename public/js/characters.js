// Nithin (SVG retro TV host) + Potato (sprite co-host) controllers for the TV.
(function (g) {
  const SVG = '<svg viewBox="-40 -20 480 500" xmlns="http://www.w3.org/2000/svg">' +
  '<defs>' +
  '<linearGradient id="nCab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5cc0"/><stop offset=".55" stop-color="#c02aa8"/><stop offset="1" stop-color="#6a1590"/></linearGradient>' +
  '<radialGradient id="nScr" cx=".45" cy=".4" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".35" stop-color="var(--scr,#5ff2ff)"/><stop offset="1" stop-color="#062040"/></radialGradient>' +
  '<pattern id="nScan" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="3" fill="rgba(0,0,0,.16)"/></pattern>' +
  '<clipPath id="nClip"><rect x="92" y="102" width="196" height="176" rx="30"/></clipPath>' +
  '<clipPath id="eyeLc"><ellipse cx="155" cy="172" rx="25" ry="29"/></clipPath>' +
  '<clipPath id="eyeRc"><ellipse cx="225" cy="172" rx="25" ry="29"/></clipPath>' +
  '<linearGradient id="nMouth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a0022"/><stop offset="1" stop-color="#ff3d6e"/></linearGradient>' +
  '</defs>' +
  '<g class="body">' +
  // shadow
  '<ellipse cx="200" cy="452" rx="150" ry="16" fill="rgba(0,0,0,.35)"/>' +
  // antennas
  '<g class="ant"><path d="M172 78 L118 10" stroke="#1d0630" stroke-width="8" stroke-linecap="round"/><circle cx="118" cy="10" r="13" fill="#ffc93c" stroke="#1d0630" stroke-width="5"/><path d="M228 78 L292 4" stroke="#1d0630" stroke-width="8" stroke-linecap="round"/><circle cx="292" cy="4" r="13" fill="#33d6ff" stroke="#1d0630" stroke-width="5"/></g>' +
  // legs + shoes
  '<rect x="122" y="320" width="26" height="96" rx="11" fill="#2a0a3a"/><rect x="252" y="320" width="26" height="96" rx="11" fill="#2a0a3a"/>' +
  '<path d="M96 430 Q100 404 136 404 Q170 404 172 430 Z" fill="#ff2fa6" stroke="#1d0630" stroke-width="6" stroke-linejoin="round"/><path d="M228 430 Q230 404 264 404 Q300 404 304 430 Z" fill="#ff2fa6" stroke="#1d0630" stroke-width="6" stroke-linejoin="round"/>' +
  // arms
  '<g class="armL"><path d="M66 208 Q14 232 0 292" stroke="#2a0a3a" stroke-width="17" fill="none" stroke-linecap="round"/><g transform="translate(-2 300)"><circle r="27" fill="#fff" stroke="#1d0630" stroke-width="6"/><path d="M-14 -20 Q-20 -34 -8 -36 Q2 -36 2 -22" fill="#fff" stroke="#1d0630" stroke-width="5"/><path d="M-12 8 L10 8" stroke="#1d0630" stroke-width="4" stroke-linecap="round"/></g></g>' +
  '<g class="armR"><path d="M334 208 Q386 232 400 292" stroke="#2a0a3a" stroke-width="17" fill="none" stroke-linecap="round"/><g transform="translate(402 300)"><circle r="27" fill="#fff" stroke="#1d0630" stroke-width="6"/><path d="M14 -20 Q20 -34 8 -36 Q-2 -36 -2 -22" fill="#fff" stroke="#1d0630" stroke-width="5"/><path d="M-10 8 L12 8" stroke="#1d0630" stroke-width="4" stroke-linecap="round"/></g></g>' +
  // cabinet
  '<rect x="48" y="72" width="304" height="258" rx="48" fill="url(#nCab)" stroke="#1d0630" stroke-width="8"/>' +
  '<rect x="64" y="82" width="272" height="20" rx="10" fill="rgba(255,255,255,.28)"/>' +
  '<path d="M60 290 Q200 312 340 290 L340 300 Q340 322 304 322 L96 322 Q60 322 60 300 Z" fill="rgba(0,0,0,.22)"/>' +
  // bezel + screen
  '<rect x="76" y="90" width="228" height="204" rx="40" fill="#1d0630"/>' +
  '<rect class="screenGlow" x="92" y="102" width="196" height="176" rx="30" fill="url(#nScr)"/>' +
  '<g clip-path="url(#nClip)">' +
    '<rect class="static" x="80" y="90" width="230" height="200" fill="url(#nScan)"/>' +
    // blush
    '<ellipse class="blush" cx="128" cy="222" rx="16" ry="9" fill="#ff2fa6" opacity="0"/><ellipse class="blush" cx="252" cy="222" rx="16" ry="9" fill="#ff2fa6" opacity="0"/>' +
    // eyes
    '<g class="eyes">' +
      '<ellipse cx="155" cy="172" rx="25" ry="29" fill="#fff" stroke="#1d0630" stroke-width="5"/>' +
      '<ellipse cx="225" cy="172" rx="25" ry="29" fill="#fff" stroke="#1d0630" stroke-width="5"/>' +
      '<g clip-path="url(#eyeLc)"><circle class="pupil pL" cx="155" cy="174" r="11" fill="#1d0630"/><circle class="pupil pL" cx="159" cy="169" r="3.5" fill="#fff"/><rect class="lid lidL" x="125" y="140" width="60" height="0" fill="#16588a"/></g>' +
      '<g clip-path="url(#eyeRc)"><circle class="pupil pR" cx="225" cy="174" r="11" fill="#1d0630"/><circle class="pupil pR" cx="229" cy="169" r="3.5" fill="#fff"/><rect class="lid lidR" x="195" y="140" width="60" height="0" fill="#16588a"/></g>' +
      '<path class="lidLine lidLineL" d="" stroke="#1d0630" stroke-width="5" fill="none" stroke-linecap="round"/><path class="lidLine lidLineR" d="" stroke="#1d0630" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '</g>' +
    '<path class="browL" d="M133 130 L177 136" stroke="#1d0630" stroke-width="10" stroke-linecap="round" fill="none"/>' +
    '<path class="browR" d="M203 136 L247 130" stroke="#1d0630" stroke-width="10" stroke-linecap="round" fill="none"/>' +
    '<path class="mouthO" d="" fill="url(#nMouth)" stroke="#1d0630" stroke-width="5" stroke-linejoin="round"/>' +
    '<path class="teeth" d="" fill="#fff"/>' +
    '<path class="mouthL" d="" stroke="#1d0630" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    '<path d="M100 120 Q120 104 160 106" stroke="rgba(255,255,255,.45)" stroke-width="8" fill="none" stroke-linecap="round"/>' +
  '</g>' +
  // side controls
  '<circle cx="190" cy="0" r="0"/>' +
  '<g transform="translate(0 0)"><rect x="150" y="298" width="100" height="24" rx="7" fill="#ffc93c" stroke="#1d0630" stroke-width="4"/><text x="200" y="316" text-anchor="middle" font-family="Bungee" font-size="16" fill="#1d0630">NITHIN</text></g>' +
  '<circle cx="80" cy="310" r="0"/>' +
  '<g class="nstar"><text x="200" y="-30" text-anchor="middle" font-size="50">🥃</text></g>' +
  '</g></svg>';

  const MOODS = {
    smug: { lid: [0.42, 0.42], bl: [133, 116, 177, 128], br: [203, 138, 247, 136], scr: '#5ff2ff', pupil: [4, 2], closed: 'M156 236 Q190 246 224 222' },
    disgust: { lid: [0.3, 0.55], bl: [133, 126, 177, 140], br: [203, 124, 247, 114], scr: '#7dff9a', pupil: [-6, 3], closed: 'M156 238 Q168 228 180 238 Q192 248 204 238 Q214 230 224 236' },
    yell: { lid: [0, 0], bl: [133, 122, 177, 144], br: [203, 144, 247, 122], scr: '#ff5577', pupil: [0, 0], minOpen: 0.45, closed: 'M160 240 Q190 228 220 240' },
    angry: { lid: [0.22, 0.22], bl: [133, 122, 177, 142], br: [203, 142, 247, 122], scr: '#ff8a5a', pupil: [0, 2], closed: 'M160 242 Q190 226 220 242' },
    bored: { lid: [0.62, 0.62], bl: [133, 128, 177, 128], br: [203, 128, 247, 128], scr: '#8ab4ff', pupil: [0, 5], closed: 'M162 238 L218 238' },
    laugh: { lid: [1, 1], bl: [133, 120, 177, 116], br: [203, 116, 247, 120], scr: '#ffe36b', pupil: [0, 0], minOpen: 0.4, blush: 1, closed: 'M152 226 Q190 270 228 226' },
    evil: { lid: [0.36, 0.36], bl: [133, 120, 177, 142], br: [203, 142, 247, 120], scr: '#c77dff', pupil: [0, 3], closed: 'M148 222 Q190 262 232 222', teeth: 1 },
    shock: { lid: [0, 0], bl: [133, 114, 177, 106], br: [203, 106, 247, 114], scr: '#e8fbff', pupil: [0, 0], small: 1, minOpen: 0.25, oShape: 1, closed: 'M178 236 Q190 226 202 236 Q190 250 178 236' },
    bark: { lid: [0.3, 0.5], bl: [133, 126, 177, 140], br: [203, 124, 247, 116], scr: '#7dff9a', pupil: [-8, 0], closed: 'M160 240 Q175 232 190 240 Q205 248 220 238' },
  };
  MOODS.neutral = MOODS.smug;

  function Nithin(root) {
    root.innerHTML = SVG;
    const $ = (s) => root.querySelector(s);
    const $$ = (s) => Array.from(root.querySelectorAll(s));
    const el = { mo: $('.mouthO'), ml: $('.mouthL'), teeth: $('.teeth'), bl: $('.browL'), br: $('.browR'), lidL: $('.lidL'), lidR: $('.lidR'), llL: $('.lidLineL'), llR: $('.lidLineR'), pupils: $$('.pupil'), pL: $$('.pL'), pR: $$('.pR'), scr: $('.screenGlow'), blush: $$('.blush') };
    let mood = 'smug', talking = false, open = 0, target = 0, nextFlap = 0, blinkUntil = 0, nextBlink = performance.now() + 3000, look = [0, 0], nextLook = 0;
    let cur = { lid: [0.4, 0.4], bl: MOODS.smug.bl.slice(), br: MOODS.smug.br.slice() };
    function setMood(m) {
      m = MOODS[m] ? m : 'smug'; mood = m;
      root.className = root.className.replace(/\bm-\w+/g, '').trim() + ' m-' + m;
      root.style.setProperty('--scr', MOODS[m].scr);
      el.scr.style.setProperty('--scr', MOODS[m].scr);
      root.querySelector('#nScr stop:nth-child(2)').setAttribute('stop-color', MOODS[m].scr);
      el.blush.forEach((b) => b.setAttribute('opacity', MOODS[m].blush ? 0.6 : 0));
    }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function mouthPath(o) {
      const M = MOODS[mood];
      const cx = 190, y = 232;
      if (M.oShape) { const r = 10 + o * 18; return ['M' + (cx - r * .8) + ' ' + y + ' Q' + cx + ' ' + (y - r * 1.1) + ' ' + (cx + r * .8) + ' ' + y + ' Q' + cx + ' ' + (y + r * 1.6) + ' ' + (cx - r * .8) + ' ' + y + ' Z', '']; }
      const w = 30 + o * 10 + (mood === 'laugh' || mood === 'evil' ? 6 : 0);
      const h = 10 + o * 46;
      const skew = mood === 'smug' ? 8 : mood === 'disgust' ? -6 : 0;
      const top = mood === 'laugh' || mood === 'evil' ? y - 4 : y - 6 - o * 4;
      const d = 'M' + (cx - w) + ' ' + (y + skew * .5) + ' Q' + cx + ' ' + top + ' ' + (cx + w) + ' ' + (y - skew) + ' Q' + (cx + skew) + ' ' + (y + h * 1.5) + ' ' + (cx - w) + ' ' + (y + skew * .5) + ' Z';
      const tw = w * 0.72;
      const teeth = o > 0.22 || M.teeth ? 'M' + (cx - tw) + ' ' + (y - 1) + ' Q' + cx + ' ' + (top + 3) + ' ' + (cx + tw) + ' ' + (y - 1 - skew * .6) + ' L' + (cx + tw - 4) + ' ' + (y + 8) + ' Q' + cx + ' ' + (y + 6) + ' ' + (cx - tw + 4) + ' ' + (y + 8) + ' Z' : '';
      return [d, teeth];
    }
    function frame(t) {
      const M = MOODS[mood];
      // mouth target
      let lv = g.Audio2 && g.Audio2.level ? g.Audio2.level() : 0;
      if (talking) {
        if (lv > 0.02) target = Math.min(1, lv * 1.6);
        else if (t > nextFlap) { target = Math.random() < 0.18 ? 0.05 : 0.25 + Math.random() * 0.75; nextFlap = t + 70 + Math.random() * 90; }
      } else target = M.minOpen && (mood === 'laugh') ? 0.3 + 0.25 * Math.abs(Math.sin(t / 90)) : 0;
      open = lerp(open, target, 0.45);
      const o = Math.max(open, talking ? (M.minOpen || 0) * 0.6 : 0);
      if (o < 0.05 && !talking) { el.mo.setAttribute('d', ''); el.teeth.setAttribute('d', M.teeth ? '' : ''); el.ml.setAttribute('d', M.closed); }
      else { const [d, te] = mouthPath(o); el.mo.setAttribute('d', d); el.teeth.setAttribute('d', te); el.ml.setAttribute('d', ''); }
      // brows
      for (let i = 0; i < 4; i++) { cur.bl[i] = lerp(cur.bl[i], M.bl[i], 0.2); cur.br[i] = lerp(cur.br[i], M.br[i], 0.2); }
      const bounce = talking ? Math.sin(t / 80) * 2 : 0;
      el.bl.setAttribute('d', 'M' + cur.bl[0] + ' ' + (cur.bl[1] - bounce) + ' L' + cur.bl[2] + ' ' + (cur.bl[3] - bounce));
      el.br.setAttribute('d', 'M' + cur.br[0] + ' ' + (cur.br[1] - bounce) + ' L' + cur.br[2] + ' ' + (cur.br[3] - bounce));
      // lids + blink
      if (t > nextBlink && mood !== 'laugh') { blinkUntil = t + 130; nextBlink = t + 2500 + Math.random() * 4000; }
      const blink = t < blinkUntil;
      for (let i = 0; i < 2; i++) cur.lid[i] = lerp(cur.lid[i], blink ? 1 : M.lid[i], blink ? 0.7 : 0.25);
      const lidH = (v) => Math.max(0, v * 60);
      el.lidL.setAttribute('height', lidH(cur.lid[0])); el.lidR.setAttribute('height', lidH(cur.lid[1]));
      el.lidL.setAttribute('fill', M.scr === '#e8fbff' ? '#9fd8e8' : '#1d4f7a');
      el.lidR.setAttribute('fill', el.lidL.getAttribute('fill'));
      const ll = (cx, v) => v > 0.04 ? (mood === 'laugh' && !blink ? 'M' + (cx - 20) + ' 180 Q' + cx + ' 150 ' + (cx + 20) + ' 180' : 'M' + (cx - 24) + ' ' + (143 + v * 58) + ' L' + (cx + 24) + ' ' + (143 + v * 58)) : '';
      el.llL.setAttribute('d', ll(155, cur.lid[0])); el.llR.setAttribute('d', ll(225, cur.lid[1]));
      // pupils
      if (t > nextLook) { look = [(Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6]; nextLook = t + 900 + Math.random() * 2200; }
      const px = (M.pupil[0] + look[0]).toFixed(1), py = (M.pupil[1] + look[1]).toFixed(1);
      const sc = M.small ? ' scale(.6)' : '';
      el.pL.forEach((p) => { p.style.transformOrigin = '155px 172px'; p.style.transform = 'translate(' + px + 'px,' + py + 'px)' + sc; });
      el.pR.forEach((p) => { p.style.transformOrigin = '225px 172px'; p.style.transform = 'translate(' + px + 'px,' + py + 'px)' + sc; });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setMood('smug');
    return {
      setMood,
      talk(on) { talking = on; root.classList.toggle('talking', on); },
      action(a) {
        if (a === 'poked') { root.classList.remove('poked'); void root.offsetWidth; root.classList.add('poked'); setMood('angry'); setTimeout(() => root.classList.remove('poked'), 600); }
        if (a === 'cackle') { setMood('evil'); }
        if (a === 'nostrovia') { root.classList.add('nostrovia'); setTimeout(() => root.classList.remove('nostrovia'), 3500); }
      },
      get mood() { return mood; },
    };
  }

  // ---------------- Potato ----------------
  const POSES = ['sit', 'bark', 'run', 'sneaky', 'wag', 'smug'];
  function Potato(root) {
    const PSUF = document.documentElement.classList.contains('lite') ? '.m' : '';
    root.innerHTML = '<div class="speedlines"></div><img class="pimg" src="/assets/characters/potato/sit' + PSUF + '.webp" alt="Potato"><div class="bowl">BOWL</div>';
    const img = root.querySelector('.pimg');
    let home = { x: 1660, y: 730, w: 220 }; let busy = 0; let timers = [];
    const set = (p) => { if (p.x != null) root.style.setProperty('--px', p.x + 'px'); if (p.y != null) root.style.setProperty('--py', p.y + 'px'); if (p.w != null) root.style.setProperty('--pw', p.w + 'px'); pos = { ...pos, ...p }; };
    let pos = { ...home };
    const pose = (n) => { if (POSES.includes(n)) img.src = '/assets/characters/potato/' + n + PSUF + '.webp'; };
    const cls = (...c) => { root.className = c.filter(Boolean).join(' '); };
    const later = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    function rest() { busy = 0; cls('idle', homeHidden ? 'hidden' : ''); pose(restPose); set(home); }
    let homeHidden = false, restPose = 'sit';
    function teleport(p) { root.style.transition = 'none'; set(p); void root.offsetWidth; root.style.transition = ''; }
    const api = {
      get pos() { return pos; },
      setHome(h, poseName) {
        if (h === 'hidden') { homeHidden = true; if (!busy) cls('hidden'); return; }
        homeHidden = false; home = { ...home, ...h }; restPose = poseName || 'sit';
        if (!busy) { cls('idle'); pose(restPose); set(home); }
      },
      bark() { if (busy > 1) return; clear(); busy = 1; cls('bark'); pose('bark'); g.Audio2.sfx('bark'); later(1000, rest); },
      wag(ms = 2600) { if (busy > 1) return; clear(); busy = 1; cls('wag'); pose('wag'); later(ms, rest); },
      run(target) {
        clear(); busy = 2; pose('run');
        const fromLeft = Math.random() < 0.5;
        teleport({ x: fromLeft ? -320 : 2000, y: 760, w: 260 });
        cls('runner', fromLeft ? '' : 'flip');
        later(30, () => set({ x: fromLeft ? 2000 : -320 }));
        later(1700, () => { teleport({ x: home.x + (fromLeft ? 600 : -600), y: home.y, w: home.w }); cls('runner', fromLeft ? '' : 'flip'); later(30, () => set(home)); later(1700, rest); });
        g.Audio2.sfx('whoosh');
      },
      sneak() {
        clear(); busy = 2; pose('sneaky');
        teleport({ x: -300, y: 740, w: 240 }); cls('sneaker');
        later(40, () => set({ x: 2050 }));
        later(3400, () => { teleport({ ...home, x: 2050 }); cls('runner', 'flip'); pose('run'); later(30, () => set(home)); later(1700, rest); });
      },
      steal(x) {
        clear(); busy = 2; pose('sneaky'); cls('sneaker');
        set({ x: x - 120, y: 760, w: 240 });
        later(3300, () => { pose('smug'); cls('wag'); });
        later(4600, () => { pose('run'); cls('runner'); set({ x: 2050 }); });
        later(6400, () => { teleport({ ...home, x: 2050 }); cls('runner', 'flip'); later(30, () => set(home)); later(1700, rest); });
      },
      interrupt(n) {
        clear(); busy = 2; pose('run'); cls('runner', 'flip');
        set({ x: n.x + n.w * 0.9, y: n.y + n.w * 0.45, w: 230 });
        later(1700, () => { cls('bark'); pose('bark'); g.Audio2.sfx('bark'); });
        later(5200, () => { cls('runner'); pose('run'); set(home); later(1700, rest); });
      },
      center(p, poseName, c) { clear(); busy = 3; pose(poseName || 'wag'); cls(c || 'wag'); set(p); },
      release() { if (busy === 3) { busy = 0; rest(); } },
      speak(ms) { if (busy < 2) { cls('bark'); pose('bark'); later(Math.min(ms, 1200), () => { if (busy < 2) { cls(busy === 3 ? 'wag' : 'idle'); pose(busy === 3 ? 'wag' : restPose); } }); } },
      drive() { clear(); busy = 2; pose('run'); teleport({ x: -400, y: 700, w: 320 }); cls('runner'); root.style.transition = 'left .9s linear'; later(30, () => set({ x: 2100 })); later(1000, () => { root.style.transition = ''; teleport({ ...home, x: 2100 }); cls('runner', 'flip'); later(30, () => set(home)); later(1700, rest); }); g.Audio2.sfx('whoosh'); },
      bowl(n) { root.classList.toggle('showbowl', n > 0); },
    };
    rest();
    return api;
  }
  g.Chars = { Nithin, Potato };
})(window);
