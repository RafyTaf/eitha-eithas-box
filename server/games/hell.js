const Game = require('./base');
const C = require('../content/hell');
const { pick, shuffle, chance, drawUnique, clean, rand, randInt } = require('../util');
const { potatoEvent } = require('../potato');

class Hell extends Game {
  static id = 'hell';
  async run() {
    this.souls = {}; this.curses = {}; this.hexed = {};
    for (const id of this.ids) { this.souls[id] = 3; this.curses[id] = null; }
    await this.intro({ title: "NITHIN'S HOUSE OF HELL", tagline: 'Survive the rooms. Keep your souls.', cat: 'hellIntro', rules: ['Every room is a challenge. Last place loses a soul.', 'Lose a soul? Earn it back in the Punishment Room.', 'Win a room and you get to sabotage someone.'] });
    let plan = shuffle(['trivia', 'tap', 'memory', 'reaction', 'hotseat', 'trivia']);
    for (let i = 1; i < plan.length; i++) if (plan[i] === plan[i - 1]) { const j = (i + 2) % plan.length; [plan[i], plan[j]] = [plan[j], plan[i]]; }
    plan.push('final');
    for (let r = 0; r < plan.length; r++) {
      this.round = r + 1;
      await this.room_(plan[r], r, plan.length);
      if (r === 2 || (r === 4 && chance(0.6))) await potatoEvent(this, { kinds: ['fetch', 'steal', 'bonus', 'slobber', 'argue'] });
    }
    for (const id of this.ids) { if (this.souls[id] > 0) this.add(id, this.souls[id] * 250, this.souls[id] + ' souls left'); this.fact(id, 'escaped hell with ' + this.souls[id] + ' soul' + (this.souls[id] === 1 ? '' : 's') + ' left'); }
    this.setView({ phase: 'exit', souls: this.souls, standings: this.standings() });
    await this.sayText('You survived my house. Barely. Your souls are now worth 250 points each.', { mood: 'disgust' });
    await this.wait(2500);
  }
  vs() { return { souls: this.souls, curses: this.curses, hexed: this.hexed }; }
  curseOf(id) { return this.curses[id]; }
  async room_(type, idx, total) {
    const meta = C.rooms[type];
    this.setView({ phase: 'door', room: { type, ...meta, n: idx + 1, total }, ...this.vs() });
    this.waitAll(meta.name, meta.rule, { mood: 'hell' });
    this.room.fx('sfx', { name: 'door' });
    await this.say('hellRoom');
    await this.wait(1800);
    let pts = {};
    for (const id of this.ids) pts[id] = 0;
    let forcedLoser = null;
    if (type === 'trivia' || type === 'final') pts = await this.trivia(type === 'final' ? 5 : 3, type === 'final');
    else if (type === 'tap') pts = await this.tapRace();
    else if (type === 'memory') pts = await this.memory();
    else if (type === 'reaction') pts = await this.reaction();
    else if (type === 'hotseat') { const r = await this.hotseat(); pts = r.pts; forcedLoser = r.loser; }
    // apply hex & damnation, then score
    for (const id of this.ids) {
      let p = pts[id] || 0;
      if (this.hexed[id]) p = Math.round(p / 2);
      if (this.souls[id] <= 0) p = Math.round(p / 2);
      pts[id] = p;
      if (p) this.add(id, p, meta.name);
    }
    this.hexed = {}; for (const id of this.ids) this.curses[id] = null;
    const sorted = this.ids.slice().sort((a, b) => pts[b] - pts[a]);
    const winner = sorted[0];
    const minPts = pts[sorted[sorted.length - 1]];
    const lowest = sorted.filter((id) => pts[id] === minPts);
    const loser = forcedLoser || pick(lowest);
    this.setView({ phase: 'roomResult', room: { type, ...meta, n: idx + 1, total }, pts, winner, loser, tie: !forcedLoser && lowest.length > 1, ...this.vs() });
    this.room.fx('sfx', { name: 'soul' });
    await this.wait(1200);
    if (!forcedLoser && lowest.length > 1) await this.sayText('A tie for last. I picked ' + this.name(loser) + ' because I hate her the most right now.', { mood: 'evil' });
    this.souls[loser] = Math.max(0, this.souls[loser] - 1);
    this.stat(loser, 'fails');
    this.patch({ souls: { ...this.souls }, lost: true });
    if (this.souls[loser] === 0) { await this.say('hellDamned', { name: this.name(loser) }); this.fact(loser, 'got damned in my house of hell'); }
    else await this.say('hellLostSoul', { name: this.name(loser) });
    // sabotage card for the room winner (not after the final room)
    if (type !== 'final' && pts[winner] > 0) await this.sabotage(winner);
    // punishment room / redemption
    await this.punish(loser, type === 'final');
  }
  // ---------------- challenges ----------------
  async trivia(n, final) {
    const pts = {}; for (const id of this.ids) pts[id] = 0;
    const qs = final ? drawUnique(this.room.used, 'hellTrivia', C.trivia, n) : drawUnique(this.room.used, 'hellTrivia', C.trivia, n);
    const dur = final ? 10 : 14;
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      const order = shuffle([0, 1, 2, 3]);
      const opts = order.map((oi) => ({ id: String(oi), label: q.o[oi] }));
      this.setView({ phase: 'trivia', q: q.q, options: opts, i: i + 1, n: qs.length, final, ...this.vs() });
      this.room.fx('sfx', { name: 'question' });
      const start = Date.now();
      const res = await this.collect({ duration: dur, hurry: false, screen: (id) => ({ type: 'choice', title: (final ? 'NINTH CIRCLE ' : 'QUESTION ') + (i + 1) + '/' + qs.length, prompt: q.q, options: opts, curse: this.curseOf(id), quick: true }),
        onInput: (id, d, r) => { if (id in r) return false; r[id] = { choice: d.choice, t: Date.now() - start }; } });
      const right = []; const wrong = [];
      for (const id of this.ids) {
        const r = res[id];
        if (r && String(r.choice) === String(q.a)) { const frac = Math.max(0, 1 - r.t / (dur * 1000 * this.T)); const p = Math.round((300 + 200 * frac) * (final ? 2 : 1)); pts[id] += p; right.push(id); }
        else { wrong.push(id); if (r && r.choice != null) this.stat(id, 'fails'); }
      }
      this.patch({ reveal: String(q.a), right, wrong, answers: Object.fromEntries(this.ids.map((id) => [id, res[id] && res[id].choice != null ? String(res[id].choice) : null])) });
      this.room.fx('sfx', { name: right.length ? 'correct' : 'wrong' });
      if (!right.length) await this.sayText('Nobody got it. The answer was ' + q.o[q.a] + '. I\'m embarrassed for your schools.', { mood: 'laugh' });
      else if (wrong.length === 1 && this.ids.length > 1) await this.say('lostRound', { name: this.name(wrong[0]) });
      else await this.wait(2600);
    }
    return pts;
  }
  async tapRace() {
    const taps = {}; for (const id of this.ids) taps[id] = 0;
    this.setView({ phase: 'tap', taps, stage: 'ready', ...this.vs() });
    this.allPhones((id) => ({ type: 'wait', title: 'GET READY', text: 'Thumb on the button. Mash when it says GO.', mood: 'hell' }));
    this.room.fx('sfx', { name: 'countdown' });
    await this.wait(3200);
    this.patch({ stage: 'go' });
    const start = Date.now();
    const last = {};
    this.live = (id, d) => {
      if (d.t !== 'tap' || !(id in taps)) return;
      const now = Date.now(); const n = Math.max(0, Math.floor(Number(d.n) || 0));
      const maxAllowed = Math.ceil(((now - start) / 1000 / this.T + 0.5) * 18); // cap ~18 taps/sec
      taps[id] = Math.min(Math.max(taps[id], n), maxAllowed);
      if (!last[id] || now - last[id] > 120) { last[id] = now; this.patch({ taps: { ...taps } }); }
    };
    await this.collect({ duration: 10, hurry: false, screen: (id) => ({ type: 'tap', title: 'CLIMB!', prompt: 'MASH TO ESCAPE THE LAVA', curse: this.curseOf(id) }), isDone: () => false, onInput: () => ({ final: false }) });
    this.live = null;
    this.patch({ taps: { ...taps }, stage: 'done' });
    const pts = {}; for (const id of this.ids) pts[id] = taps[id] * 6;
    const top = this.ids.slice().sort((a, b) => taps[b] - taps[a])[0];
    await this.sayText(this.name(top) + ' tapped ' + taps[top] + ' times. Somebody get that thumb a cigarette.', { mood: 'disgust' });
    return pts;
  }
  async memory() {
    const pts = {}; for (const id of this.ids) pts[id] = 0;
    for (const len of [5, 7]) {
      const seq = Array.from({ length: len }, () => pick(C.runes).id);
      this.setView({ phase: 'memory', seq, show: -1, len, runes: C.runes, stage: 'watch', ...this.vs() });
      this.waitAll('WATCH THE TV', 'Memorize the runes. ' + len + ' of them. Don\'t blink.', { mood: 'hell' });
      await this.wait(1500);
      for (let i = 0; i < len; i++) { this.patch({ show: i }); this.room.fx('sfx', { name: 'rune' + C.runes.findIndex((r) => r.id === seq[i]) }); await this.wait(850); this.patch({ show: -1 }); await this.wait(200); }
      this.patch({ stage: 'input' });
      const start = Date.now();
      const res = await this.collect({ duration: 20, hurry: false, screen: (id) => ({ type: 'memory', title: 'REPEAT THE RUNES', prompt: 'Tap all ' + len + ' in order.', len, runes: C.runes, curse: this.curseOf(id) }),
        onInput: (id, d, r) => { if (id in r) return false; r[id] = { seq: Array.isArray(d.seq) ? d.seq.slice(0, len) : [], t: Date.now() - start }; } });
      const scored = {};
      for (const id of this.ids) {
        const s = (res[id] && res[id].seq) || [];
        let ok = 0; while (ok < len && s[ok] === seq[ok]) ok++;
        let p = ok * 60 + (ok === len ? 200 + Math.round(150 * Math.max(0, 1 - res[id].t / (20000 * this.T))) : 0);
        if (ok < len) this.stat(id, 'fails');
        pts[id] += p; scored[id] = ok;
      }
      this.patch({ stage: 'reveal', scored });
      this.room.fx('sfx', { name: 'reveal' });
      await this.wait(3500);
    }
    return pts;
  }
  async reaction() {
    const pts = {}; for (const id of this.ids) pts[id] = 0;
    const times = {}; for (const id of this.ids) times[id] = [];
    for (let r = 0; r < 3; r++) {
      this.setView({ phase: 'reaction', stage: 'wait', r: r + 1, times, ...this.vs() });
      let goTime = 0;
      const p = this.collect({ duration: 9, hurry: false, screen: (id) => ({ type: 'reaction', stage: 'wait', title: 'WAIT FOR IT...', curse: this.curseOf(id) }),
        onInput: (id, d, res) => { if (id in res) return false; res[id] = goTime ? { ms: Date.now() - goTime } : { early: true }; } });
      this.wait(rand(1800, 4800)).then(() => { goTime = Date.now(); for (const id of this.ids) if (this.phones[id] && this.phones[id].type === 'reaction') this.phones[id].stage = 'go'; this.patch({ stage: 'go' }); this.room.fx('sfx', { name: 'scream' }); }).catch(() => {});
      const res = await p;
      for (const id of this.ids) {
        const x = res[id];
        let ms = x && x.ms != null ? x.ms / this.T : x && x.early ? 'early' : 'none';
        times[id].push(ms);
        if (typeof ms === 'number') pts[id] += Math.max(0, Math.round((1400 - ms) / 3));
        else this.stat(id, 'fails');
      }
      this.patch({ stage: 'result', times: JSON.parse(JSON.stringify(times)) });
      await this.wait(2600);
    }
    return pts;
  }
  async hotseat() {
    const prompt = drawUnique(this.room.used, 'hotseat', C.hotSeat);
    this.setView({ phase: 'hotseat', prompt, stage: 'vote', ...this.vs() });
    await this.sayText(prompt, { mood: 'evil' });
    const res = await this.collect({ duration: 20, screen: (id) => ({ type: 'choice', title: 'THE HOT SEAT', prompt, options: this.others(id).map((o) => ({ id: o, label: this.name(o), pid: o })), curse: this.curseOf(id) }), fallback: (id) => ({ choice: pick(this.others(id)), _random: true }) });
    const tally = {}; for (const id of this.ids) tally[id] = 0;
    for (const [id, r] of Object.entries(res)) if (r && tally[r.choice] != null && r.choice !== id) tally[r.choice]++;
    const max = Math.max(...Object.values(tally));
    const loser = pick(this.ids.filter((id) => tally[id] === max));
    const pts = {}; for (const id of this.ids) pts[id] = res[id] && res[id].choice === loser ? 200 : 50;
    pts[loser] = 0;
    this.stat(loser, 'delusion');
    this.fact(loser, 'was voted most likely to ' + prompt.replace(/^Who is most likely to /, '').replace(/\?$/, '').toLowerCase());
    this.patch({ stage: 'reveal', tally, loser, votes: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v && v.choice])) });
    this.room.fx('sfx', { name: 'sting' });
    await this.sayText('The people have spoken. ' + this.name(loser) + ' is most likely to ' + prompt.replace(/^Who is most likely to /, '').replace(/\?$/, '') + '. Nobody is surprised.', { mood: 'laugh' });
    return { pts, loser };
  }
  async sabotage(winner) {
    const cards = shuffle(C.sabotageCards).slice(0, 3);
    this.setView({ phase: 'sabotage', winner, cards, ...this.vs() });
    this.allPhones((id) => (id === winner ? null : { type: 'wait', title: 'PRAY', text: this.name(winner) + ' won the room and is choosing who to sabotage. Make eye contact. Beg.', mood: 'shock' }));
    await this.sayText(this.name(winner) + ' won the room. Your reward: you get to ruin someone\'s life.', { mood: 'evil', nowait: true });
    const res = await this.collect({ ids: [winner], duration: 22, hurry: false, screen: { type: 'twoPick', title: 'SABOTAGE CARD', prompt: 'Pick a card and a victim.', groups: [{ id: 'card', label: 'CARD', options: cards.map((c) => ({ id: c.id, label: c.name, sub: c.text })) }, { id: 'target', label: 'VICTIM', options: this.others(winner).map((o) => ({ id: o, label: this.name(o), pid: o })) }] }, fallback: () => ({ card: cards[0].id, target: pick(this.others(winner)) }) });
    const r = res[winner] || {};
    const card = cards.find((c) => c.id === r.card) || cards[0];
    const target = this.others(winner).includes(r.target) ? r.target : pick(this.others(winner));
    this.stat(winner, 'betrayals');
    this.fact(winner, 'hit ' + this.name(target) + ' with ' + card.name);
    if (card.id === 'tax') { const amt = Math.min(150, Math.max(0, this.score[target])); this.add(target, -amt, 'Soul Tax'); this.add(winner, amt, 'Soul Tax'); }
    else if (card.id === 'hex') this.hexed[target] = true;
    else this.curses[target] = card.id;
    this.patch({ chosen: { card, target } });
    this.room.fx('sfx', { name: 'curse' });
    this.room.fx('nithin', { action: 'cackle' });
    await this.say('sabotager', { name: this.name(winner) });
    await this.say('sabotaged', { name: this.name(target) });
  }
  async punish(loser, isFinal) {
    const kind = pick(['confession', 'deal', 'atone']);
    this.setView({ phase: 'punish', loser, kind, stage: 'intro', ...this.vs() });
    this.room.fx('sfx', { name: 'chains' });
    await this.say('hellPunish');
    let redeemed = false;
    if (kind === 'confession') {
      const prompt = drawUnique(this.room.used, 'confess', C.confessions);
      this.patch({ stage: 'write', prompt });
      const fan = {}; for (const id of this.others(loser)) fan[id] = 0;
      this.live = (id, d) => { if (d.t === 'tap' && id in fan) fan[id] = Math.min(Math.max(fan[id], Number(d.n) || 0), 400); };
      const res = await this.collect({ duration: 40, screen: (id) => (id === loser ? { type: 'text', title: 'CONFESS, SINNER', prompt: prompt + ' Make it good and they might forgive you.', placeholder: 'I confess...', max: 140 } : { type: 'tap', title: 'FAN THE FLAMES', prompt: 'While she confesses, mash to fan the hellfire. Every tap is a point.' }), isDone: (r) => loser in r, fallback: () => ({ text: '' }), onInput: (id, d, r) => { if (id !== loser) return { final: false }; if (id in r) return false; r[id] = d; } });
      this.live = null;
      for (const [id, n] of Object.entries(fan)) if (n) this.add(id, Math.min(150, Math.round(n)), 'Fanned the flames');
      const text = clean(res[loser] && res[loser].text, 140) || '*refuses to confess, like a coward*';
      this.patch({ stage: 'judge', confession: text });
      await this.sayText(this.name(loser) + ' confesses: ' + text, { mood: 'smug' });
      const v = await this.collect({ ids: this.others(loser), duration: 15, screen: { type: 'choice', title: 'JUDGE HER', prompt: '"' + text + '"', options: [{ id: 'forgive', label: 'FORGIVE', sub: 'She gets her soul back' }, { id: 'damn', label: 'DAMN HER', sub: 'Let her burn' }] }, fallback: () => ({ choice: 'damn' }) });
      const f = Object.values(v).filter((x) => x && x.choice === 'forgive').length;
      redeemed = text.indexOf('*refuses') !== 0 && f >= Math.ceil(this.others(loser).length / 2);
      for (const [id, x] of Object.entries(v)) if (x && x.choice === 'damn') this.stat(id, 'betrayals');
      this.bestLine(loser, text, f);
      if (f) this.stat(loser, 'laughs', f);
      this.patch({ stage: 'verdict', forgive: f, redeemed });
    } else if (kind === 'deal') {
      const q = drawUnique(this.room.used, 'hard', C.hard);
      const order = shuffle([0, 1, 2, 3]);
      const opts = order.map((oi) => ({ id: String(oi), label: q.o[oi] }));
      this.patch({ stage: 'deal', q: q.q, options: opts });
      await this.sayText('Devil\'s Deal. Answer this right and your soul comes back. Get it wrong and I take 150 points too.', { mood: 'evil' });
      const bets = {};
      const res = await this.collect({ duration: 15, hurry: false, screen: (id) => (id === loser ? { type: 'choice', title: "DEVIL'S DEAL", prompt: q.q, options: opts } : { type: 'choice', title: 'BET ON HER', prompt: 'Will ' + this.name(loser) + ' get it right? Right bet = 100 pts.', options: [{ id: 'yes', label: 'SHE\'S GOT THIS' }, { id: 'no', label: 'SHE\'S DOOMED' }] }), fallback: () => ({ choice: null }) });
      redeemed = res[loser] && String(res[loser].choice) === String(q.a);
      if (!redeemed) this.add(loser, -150, 'Devil\'s Deal');
      for (const id of this.others(loser)) { const b = res[id] && res[id].choice; if (b && (b === 'yes') === !!redeemed) this.add(id, 100, 'Good bet'); }
      this.patch({ stage: 'verdict', reveal: String(q.a), redeemed, answer: res[loser] && res[loser].choice });
    } else {
      const target = 42;
      this.patch({ stage: 'atone', target, count: 0 });
      let count = 0; const start = Date.now();
      this.live = (id, d) => { if (id === loser && d.t === 'tap') { const max = Math.ceil(((Date.now() - start) / 1000 / this.T + 0.5) * 18); count = Math.min(Math.max(count, Number(d.n) || 0), max); this.patch({ count }); } };
      await this.collect({ duration: 7, hurry: false, screen: (id) => (id === loser ? { type: 'tap', title: 'TAPS OF ATONEMENT', prompt: 'Tap ' + target + ' times in 7 seconds to earn your soul back!' } : { type: 'wait', title: 'WATCH HER BEG', text: this.name(loser) + ' is tapping for her soul. Cheer. Or boo.' }), isDone: () => false, onInput: () => ({ final: false }) });
      this.live = null;
      redeemed = count >= target;
      this.patch({ stage: 'verdict', redeemed, count });
    }
    this.room.fx('sfx', { name: redeemed ? 'redeem' : 'wrong' });
    if (redeemed && !isFinal) { this.souls[loser] = Math.min(3, this.souls[loser] + 1); this.patch({ souls: { ...this.souls } }); await this.say('hellRedeemed', { name: this.name(loser) }); }
    else if (redeemed && isFinal) { this.add(loser, 250, 'Redeemed at the end'); this.souls[loser] = Math.min(3, this.souls[loser] + 1); this.patch({ souls: { ...this.souls } }); await this.say('hellRedeemed', { name: this.name(loser) }); }
    else { this.stat(loser, 'fails'); await this.sayText('No redemption for ' + this.name(loser) + '. Stay down there. It suits you.', { mood: 'laugh' }); }
    await this.wait(1200);
  }
}
module.exports = Hell;
