// Audio engine: procedural music (Web Audio), synthesized SFX, Nithin voice files with lip-sync analyser.
// All music and SFX are generated in code at runtime (no third-party audio files, no licensing needed).
(function (g) {
  let ctx = null, master, musicBus, sfxBus, voiceBus, musicDuck, analyser, comp;
  const settings = Object.assign({ music: 0.55, sfx: 0.8, voice: 1, muteNithin: false }, JSON.parse(localStorage.getItem('eitha:audio') || '{}'));
  function save() { localStorage.setItem('eitha:audio', JSON.stringify(settings)); apply(); }
  function apply() { if (!ctx) return; musicBus.gain.value = settings.music * 0.5; sfxBus.gain.value = settings.sfx; voiceBus.gain.value = settings.muteNithin ? 0 : settings.voice; }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp); comp.connect(ctx.destination);
    musicDuck = ctx.createGain(); musicDuck.connect(master);
    musicBus = ctx.createGain(); musicBus.connect(musicDuck);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    voiceBus = ctx.createGain(); voiceBus.connect(master);
    analyser = ctx.createAnalyser(); analyser.fftSize = 512; voiceBus.connect(analyser);
    noiseBuf = makeNoise();
    apply();
  }
  let noiseBuf;
  function makeNoise() { const b = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // ---------- primitive voices ----------
  function osc(type, freq, t, dur, vol, dest, opts = {}) {
    const o = ctx.createOscillator(); const gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slide), t + (opts.slideT || dur));
    if (opts.detune) o.detune.value = opts.detune;
    const a = opts.a || 0.005, r = opts.r || 0.08;
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + a);
    gn.gain.setValueAtTime(vol, t + Math.max(a, dur - r)); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opts.filter) { const f = ctx.createBiquadFilter(); f.type = opts.filter.type || 'lowpass'; f.frequency.setValueAtTime(opts.filter.f, t); if (opts.filter.to) f.frequency.exponentialRampToValueAtTime(opts.filter.to, t + dur); f.Q.value = opts.filter.q || 1; o.connect(f); node = f; }
    node.connect(gn); gn.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, vol, dest, f = { type: 'highpass', f: 6000 }, opts = {}) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = f.type; fl.frequency.setValueAtTime(f.f, t); if (f.to) fl.frequency.exponentialRampToValueAtTime(f.to, t + dur); fl.Q.value = f.q || 0.8;
    const gn = ctx.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(gn); gn.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const kick = (t, d, v = 0.9) => osc('sine', 150, t, 0.32, v, d, { slide: 42, slideT: 0.12, r: 0.2 });
  const snare = (t, d, v = 0.4) => { noise(t, 0.18, v, d, { type: 'bandpass', f: 1800, q: 0.7 }); osc('triangle', 220, t, 0.1, v * 0.5, d, { slide: 140 }); };
  const clap = (t, d, v = 0.35) => { for (let i = 0; i < 3; i++) noise(t + i * 0.012, 0.12, v, d, { type: 'bandpass', f: 1200, q: 1.2 }); };
  const hat = (t, d, v = 0.12, open) => noise(t, open ? 0.22 : 0.05, v, d, { type: 'highpass', f: 8000 });
  // ---------- music ----------
  const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], blues: [0, 3, 5, 6, 7, 10, 12] };
  // Each track: bpm, root midi, scale, prog (scale degrees), drum pattern strings (16 steps), bass rhythm, arp, lead wave
  const TRACKS = {
    lobby: { bpm: 118, root: 45, scale: 'minor', prog: [0, 5, 3, 4], k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', bass: 'x.xxx.x.x.xxx.x.', arp: [0, 2, 4, 7], wave: 'sawtooth', pad: true, swing: 0 },
    menu: { bpm: 124, root: 48, scale: 'dorian', prog: [0, 3, 4, 3], k: 'x...x...x...x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', bass: 'x..x..x.x..x..x.', arp: [0, 4, 7, 9], wave: 'square', pad: true },
    guilty: { bpm: 92, root: 41, scale: 'harm', prog: [0, 5, 3, 4], k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', bass: 'x...x...x...x.x.', arp: [0, 2, 4, 6], wave: 'square', pad: true, harpsi: true },
    hell: { bpm: 140, root: 40, scale: 'phryg', prog: [0, 1, 0, 6], k: 'x.x...x.x.x...x.', s: '....x.......x..x', h: 'x.xxx.xxx.xxx.xx', bass: 'xxx.xxx.xxx.x.x.', arp: [0, 1, 4, 7], wave: 'sawtooth', pad: true, dist: true },
    money: { bpm: 108, root: 43, scale: 'dorian', prog: [0, 3, 1, 4], k: 'x..x..x...x..x..', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', bass: 'x..xx.x..xx.x.x.', arp: [0, 2, 4, 6], wave: 'triangle', pad: true, swing: 0.12 },
    sell: { bpm: 128, root: 50, scale: 'major', prog: [0, 4, 5, 3], k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', bass: 'x.x.x.x.x.x.x.x.', arp: [0, 2, 4, 7], wave: 'square', pad: true },
    under: { bpm: 100, root: 45, scale: 'harm', prog: [0, 0, 5, 4], k: 'x.....x.x.......', s: '....x.......x...', h: 'x...x...x...x...', bass: 'x..x.x..x..x.x..', arp: [0, 2, 3, 6], wave: 'triangle', pad: true, surf: true },
    heist: { bpm: 168, root: 42, scale: 'minor', prog: [0, 5, 6, 4], k: 'x.........x.....', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', bass: 'x.xx..x.x.xx..x.', arp: [0, 3, 4, 7], wave: 'sawtooth', pad: true },
    results: { bpm: 120, root: 48, scale: 'major', prog: [0, 3, 4, 4], k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', bass: 'x.x.x.x.x.x.x.x.', arp: [0, 2, 4, 7], wave: 'square', pad: true, brass: true },
  };
  let cur = null, nextT = 0, step = 0, timer = null, musicGain = null;
  function note(tr, deg, oct = 0) { const sc = SCALES[tr.scale]; const n = sc.length; const o = Math.floor(deg / n); const d = ((deg % n) + n) % n; return tr.root + sc[d] + 12 * (o + oct); }
  function schedStep(tr, t) {
    const s = step % 16, bar = Math.floor(step / 16), chord = tr.prog[bar % tr.prog.length];
    const sp = 60 / tr.bpm / 4; const dest = musicGain;
    if (tr.k[s] === 'x') kick(t, dest, 0.8);
    if (tr.s[s] === 'x') (tr.harpsi ? clap : snare)(t, dest, 0.28);
    if (tr.h[s] === 'x') hat(t, dest, 0.06, s % 8 === 6);
    if (tr.bass[s] === 'x') osc(tr.dist ? 'square' : 'sawtooth', mtof(note(tr, chord, 0) - 12), t, sp * 1.6, 0.16, dest, { filter: { f: tr.dist ? 900 : 600, to: 200, q: 6 }, r: 0.05 });
    if (s % 2 === 0) { const a = tr.arp[(step / 2) % tr.arp.length]; osc(tr.wave, mtof(note(tr, chord + a, 1)), t, sp * (tr.surf ? 1.8 : 1.1), tr.harpsi ? 0.05 : 0.035, dest, { filter: { f: 3200, q: 1 }, detune: tr.surf ? 8 : 0 }); }
    if (tr.pad && s === 0) for (const d of [0, 2, 4]) { osc('sawtooth', mtof(note(tr, chord + d, 0)), t, sp * 16, 0.022, dest, { a: 0.4, r: 0.6, detune: -7, filter: { f: 1400, q: 0.5 } }); osc('sawtooth', mtof(note(tr, chord + d, 0)), t, sp * 16, 0.022, dest, { a: 0.4, r: 0.6, detune: 7, filter: { f: 1400, q: 0.5 } }); }
    if (tr.brass && (s === 0 || s === 6 || s === 10)) for (const d of [0, 2, 4]) osc('sawtooth', mtof(note(tr, chord + d, 1)), t, sp * 2.5, 0.025, dest, { a: 0.03, filter: { f: 2500, q: 1 } });
    step++;
  }
  function tick() {
    if (!cur) return;
    const tr = TRACKS[cur];
    const sp = 60 / tr.bpm / 4;
    while (nextT < ctx.currentTime + 0.15) {
      const sw = tr.swing && step % 2 === 1 ? sp * tr.swing : 0;
      schedStep(tr, nextT + sw);
      nextT += sp;
    }
  }
  function music(name) {
    if (!ctx) { pendingMusic = name; return; }
    if (!TRACKS[name]) name = 'lobby';
    if (cur === name) return;
    const old = musicGain;
    if (old) { old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25); setTimeout(() => old.disconnect(), 1500); }
    musicGain = ctx.createGain(); musicGain.gain.value = 0.0001; musicGain.connect(musicBus);
    musicGain.gain.setTargetAtTime(1, ctx.currentTime + 0.1, 0.4);
    cur = name; step = 0; nextT = ctx.currentTime + 0.12;
    if (!timer) timer = setInterval(tick, 40);
  }
  let pendingMusic = null;
  function duck(on) { if (!ctx) return; musicDuck.gain.setTargetAtTime(on ? 0.35 : 1, ctx.currentTime, 0.15); }
  // ---------- SFX ----------
  const S = {};
  const D = () => sfxBus;
  S.whoosh = (t) => noise(t, 0.6, 0.35, D(), { type: 'bandpass', f: 300, to: 4000, q: 1.5 });
  S.lock = (t) => { osc('square', 660, t, 0.08, 0.15, D()); osc('square', 990, t + 0.07, 0.12, 0.15, D()); };
  S.join = (t) => [523, 659, 784, 1046].forEach((f, i) => osc('triangle', f, t + i * 0.07, 0.18, 0.2, D()));
  S.rejoin = (t) => [784, 1046].forEach((f, i) => osc('triangle', f, t + i * 0.08, 0.15, 0.15, D()));
  S.gavel = (t) => { osc('sine', 180, t, 0.25, 0.9, D(), { slide: 60 }); noise(t, 0.12, 0.6, D(), { type: 'lowpass', f: 1500 }); osc('sine', 160, t + 0.32, 0.25, 0.7, D(), { slide: 55 }); noise(t + 0.32, 0.1, 0.5, D(), { type: 'lowpass', f: 1500 }); };
  S.card = (t) => noise(t, 0.15, 0.3, D(), { type: 'bandpass', f: 2500, to: 800, q: 1 });
  S.sting = (t) => { [0, 3, 7].forEach((s) => osc('sawtooth', mtof(57 + s), t, 0.9, 0.08, D(), { filter: { f: 2500, to: 500 } })); kick(t, D(), 0.6); };
  S.drumroll = (t) => { for (let i = 0; i < 28; i++) snare(t + i * 0.06, D(), 0.08 + i * 0.006); kick(t + 1.75, D(), 1); noise(t + 1.75, 0.8, 0.3, D(), { type: 'highpass', f: 5000 }); };
  S.fanfare = (t) => { [60, 64, 67, 72, 67, 72].forEach((m, i) => [0, 4, 7].forEach((s) => osc('sawtooth', mtof(m + s), t + i * 0.13, i === 5 ? 1.0 : 0.14, 0.05, D(), { filter: { f: 3000 } }))); };
  S.award = (t) => { [72, 76, 79, 84].forEach((m, i) => osc('triangle', mtof(m), t + i * 0.06, 0.4, 0.15, D())); noise(t, 0.5, 0.1, D(), { type: 'highpass', f: 7000 }); };
  S.cash = (t) => { osc('square', 1318, t, 0.06, 0.15, D()); osc('square', 1760, t + 0.06, 0.25, 0.15, D()); noise(t, 0.08, 0.2, D(), { type: 'highpass', f: 4000 }); };
  S.bid = (t) => osc('square', 880, t, 0.07, 0.15, D(), { slide: 1320 });
  S.boom = (t) => { [60, 64, 67, 72].forEach((m, i) => osc('square', mtof(m), t + i * 0.08, 0.2, 0.12, D())); };
  S.crash = (t) => { osc('sawtooth', 400, t, 0.9, 0.18, D(), { slide: 60, filter: { f: 2000, to: 200 } }); noise(t, 0.6, 0.2, D(), { type: 'lowpass', f: 1200, to: 200 }); };
  S.meh = (t) => { osc('triangle', 440, t, 0.25, 0.15, D()); osc('triangle', 415, t + 0.25, 0.35, 0.15, D()); };
  S.correct = (t) => { osc('triangle', 880, t, 0.1, 0.2, D()); osc('triangle', 1320, t + 0.1, 0.25, 0.2, D()); };
  S.wrong = (t) => { osc('sawtooth', 160, t, 0.45, 0.2, D(), { filter: { f: 800 } }); osc('sawtooth', 150, t, 0.45, 0.2, D(), { detune: 30, filter: { f: 800 } }); };
  S.door = (t) => { osc('sawtooth', 90, t, 1.4, 0.15, D(), { slide: 60, filter: { f: 500, q: 8 } }); noise(t, 1.2, 0.2, D(), { type: 'bandpass', f: 400, to: 150, q: 3 }); };
  S.question = (t) => [0, 4, 7].forEach((s, i) => osc('square', mtof(64 + s), t + i * 0.05, 0.12, 0.08, D()));
  S.countdown = (t) => { for (let i = 0; i < 3; i++) osc('square', 660, t + i * 0.9, 0.15, 0.2, D()); osc('square', 1320, t + 2.7, 0.5, 0.25, D()); };
  S.tick = (t) => osc('square', 1500, t, 0.03, 0.08, D());
  [0, 1, 2, 3].forEach((i) => { S['rune' + i] = (t) => osc('triangle', mtof([60, 64, 67, 71][i]), t, 0.5, 0.25, D(), { r: 0.3 }); });
  S.scream = (t) => { noise(t, 0.7, 0.5, D(), { type: 'bandpass', f: 1500, to: 3000, q: 4 }); osc('sawtooth', 600, t, 0.6, 0.15, D(), { slide: 1400 }); };
  S.soul = (t) => osc('sine', 900, t, 1.0, 0.2, D(), { slide: 200, filter: { f: 2000 } });
  S.curse = (t) => [0, 1, 6].forEach((s) => osc('sawtooth', mtof(50 + s), t, 1.1, 0.07, D(), { filter: { f: 1200, to: 300 } }));
  S.chains = (t) => { for (let i = 0; i < 6; i++) noise(t + i * 0.08, 0.06, 0.3, D(), { type: 'bandpass', f: 3500 + Math.random() * 2000, q: 8 }); };
  S.redeem = (t) => [67, 71, 74, 79].forEach((m, i) => osc('sine', mtof(m), t + i * 0.1, 0.5, 0.18, D()));
  S.reveal = (t) => { noise(t, 0.4, 0.2, D(), { type: 'bandpass', f: 600, to: 5000, q: 1 }); osc('triangle', 880, t + 0.35, 0.4, 0.2, D()); };
  S.spy = (t) => [0, 3, 7, 6].forEach((s, i) => osc('triangle', mtof(52 + s), t + i * 0.18, 0.2, 0.2, D()));
  S.busted = (t) => { S.sting(t); S.siren(t + 0.2, 0.6); };
  S.tension = (t) => { for (let i = 0; i < 8; i++) osc('sine', 55, t + i * 0.5, 0.4, 0.3, D(), { slide: 45 }); };
  S.twist = (t) => { osc('sawtooth', 200, t, 0.6, 0.12, D(), { slide: 1600, filter: { f: 3000 } }); S.sting(t + 0.5); };
  S.objection = (t) => { osc('square', 300, t, 0.35, 0.2, D(), { slide: 500 }); noise(t, 0.2, 0.2, D()); };
  S.spotlight = (t) => { osc('sine', 60, t, 0.5, 0.6, D(), { slide: 40 }); noise(t, 0.3, 0.2, D(), { type: 'lowpass', f: 800 }); };
  S.siren = (t, len = 2) => { const o = ctx.createOscillator(); const gn = ctx.createGain(); o.type = 'square'; for (let i = 0; i < len * 2; i++) { o.frequency.setValueAtTime(700, t + i * 0.5); o.frequency.linearRampToValueAtTime(1000, t + i * 0.5 + 0.25); o.frequency.linearRampToValueAtTime(700, t + i * 0.5 + 0.5); } gn.gain.value = 0.05; o.connect(gn); gn.connect(D()); o.start(t); o.stop(t + len); };
  S.alarm = (t) => { for (let i = 0; i < 4; i++) osc('square', 880, t + i * 0.3, 0.15, 0.12, D()); };
  S.throw = (t) => noise(t, 0.35, 0.3, D(), { type: 'bandpass', f: 800, to: 3000, q: 2 });
  S.bark = (t) => { for (const [dt, f] of [[0, 520], [0.22, 600]]) { osc('sawtooth', f, t + dt, 0.13, 0.25, D(), { slide: f * 0.55, filter: { type: 'bandpass', f: 900, q: 2 } }); noise(t + dt, 0.1, 0.35, D(), { type: 'bandpass', f: 1200, q: 1.5 }); } };
  S.potatoAlert = (t) => { S.bark(t); [76, 79, 83].forEach((m, i) => osc('triangle', mtof(m), t + 0.45 + i * 0.07, 0.15, 0.12, D())); };
  S.pop = (t) => osc('sine', 600, t, 0.12, 0.3, D(), { slide: 1500 });
  S.score = (t) => osc('triangle', 1046, t, 0.12, 0.12, D(), { slide: 1568 });
  S.lose = (t) => osc('triangle', 500, t, 0.3, 0.12, D(), { slide: 250 });
  S.poke = (t) => osc('square', 200, t, 0.1, 0.15, D(), { slide: 90 });
  function sfx(name) { if (!ctx || !S[name]) return; try { S[name](ctx.currentTime + 0.01); } catch (e) { console.warn(e); } }
  // ---------- voice ----------
  let curVoice = null;
  function playVoice(url, onEnd) {
    if (!ctx) return false;
    try {
      const a = new Audio(url); a.crossOrigin = 'anonymous';
      const src = ctx.createMediaElementSource(a); src.connect(voiceBus);
      curVoice = a; duck(true);
      const done = () => { if (curVoice === a) curVoice = null; duck(false); onEnd && onEnd(); };
      a.onended = done; a.onerror = () => { done(); };
      a.play().catch(() => done());
      return a;
    } catch (e) { return false; }
  }
  const buf = new Uint8Array(256);
  function level() { if (!analyser || !curVoice) return 0; analyser.getByteTimeDomainData(buf); let m = 0; for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128)); return Math.min(1, m / 60); }
  g.Audio2 = { init, music, sfx, playVoice, level, duck, settings, save, get ready() { return !!ctx; }, flushPending: () => { if (pendingMusic) { const p = pendingMusic; pendingMusic = null; music(p); } } };
})(window);
