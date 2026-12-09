const Game = require('./base');
const C = require('../content/heist');
const { pick, shuffle, chance, drawUnique, clean, fmtMoney, rand } = require('../util');
const { potatoEvent } = require('../potato');

class Heist extends Game {
  static id = 'heist';
  constructor(room, ids) { super(room, ids); this.unit = '$'; }
  async run() {
    const sc = drawUnique(this.room.used, 'heists', C.scenarios);
    this.sc = sc;
    await this.intro({ title: "POTATO'S HEIST", tagline: sc.target, cat: 'heistIntro', rules: ['Potato is the mastermind. You are the expendable humans.', 'Every choice you make changes the next stage.', 'Secret objectives. Secret betrayals. One getaway van.'] });
    // ---------- 1. briefing ----------
    const roles = {}; const order = shuffle(this.ids);
    order.forEach((id, i) => { roles[id] = C.roles[i % C.roles.length]; });
    const objs = shuffle(C.objectives); const obj = {}; order.forEach((id, i) => { obj[id] = objs[i % objs.length]; });
    this.roles = roles; this.obj = obj;
    this.setView({ phase: 'briefing', sc: { target: sc.target, city: sc.city, intro: sc.intro, guard: sc.guard, id: sc.id }, roles: Object.fromEntries(this.ids.map((id) => [id, roles[id].name])) });
    this.room.fx('potato', { action: 'sneak' });
    await this.potatoSays('interrupt', { nowait: true });
    await this.wait(2500);
    await this.sayText('Potato\'s target: ' + sc.target + ', in ' + sc.city + '. ' + sc.intro, { mood: 'smug' });
    await this.collect({ duration: 18, hurry: false, screen: (id) => ({ type: 'secret', role: roles[id].name.toUpperCase(), title: 'YOUR ROLE', text: roles[id].text + '  SECRET OBJECTIVE: ' + obj[id].text + ' (worth $400)', color: '#ffc93c', button: 'I\'M IN, POTATO' }) });
    // ---------- 2. plan ----------
    this.setView({ phase: 'plan', approaches: C.approaches });
    const pv = await this.collect({ duration: 22, screen: { type: 'choice', title: 'THE PLAN', prompt: 'How are we doing this? Majority wins.', options: C.approaches }, fallback: () => ({ choice: pick(C.approaches).id }) });
    const tally = { stealth: 0, loud: 0, charm: 0 };
    for (const r of Object.values(pv)) if (r && tally[r.choice] != null) tally[r.choice]++;
    const max = Math.max(...Object.values(tally));
    const approach = pick(Object.keys(tally).filter((k) => tally[k] === max));
    this.approach = approach;
    this.alarm = approach === 'loud' ? 1 : 0;
    const apr = C.approaches.find((a) => a.id === approach);
    this.setView({ phase: 'planResult', approach: apr, tally, alarm: this.alarm });
    this.room.fx('sfx', { name: 'sting' });
    await this.sayText('The crew chose ' + apr.label + '. ' + apr.sub, { mood: approach === 'loud' ? 'yell' : 'smug' });
    // ---------- 3. security ----------
    const T = this.T;
    const puzzles = shuffle(C.puzzles).slice(0, 3);
    const guardLines = shuffle(C.guardLines).slice(0, 3);
    const zone = approach === 'loud' ? 0.12 : approach === 'stealth' ? 0.16 : 0.2;
    const secScreen = (id) => {
      const r = roles[id].id;
      if (r === 'hacker' || r === 'driver') return { type: 'keypad', title: r === 'hacker' ? 'CRACK THE CODES' : 'PLOT THE ROUTE', prompt: 'Solve all 3 codes. Type the missing number.', puzzles: puzzles.map((p) => p.q), timeBonus: approach === 'charm' ? 'HARD MODE: Disguises make your fingers sweaty.' : '' };
      if (r === 'muscle' || r === 'lookout') return { type: 'timing', title: r === 'muscle' ? 'THE LASER GRID' : 'CAMERA SWEEP', prompt: 'Tap when the marker is inside the gold zone. You need 3 hits out of 5.', zone, speed: approach === 'loud' ? 1.35 : 1 };
      return { type: 'guard', title: 'TALK TO THE GUARD', prompt: 'The guard is ' + sc.guard + '. Read the hint, pick the best line.', lines: guardLines.map((g) => ({ says: g.says, hint: g.hint, options: shuffle(g.options.map((o, i) => ({ id: String(i), label: o[0] }))) })) };
    };
    this.setView({ phase: 'security', alarm: this.alarm, approach: apr, roles: Object.fromEntries(this.ids.map((id) => [id, roles[id].name])), status: {} });
    await this.sayText('Security systems ahead. Everyone has a job. Don\'t screw it up. You will.', { mood: 'evil', nowait: true });
    const sec = await this.collect({ duration: approach === 'charm' ? 40 : 48, screen: secScreen, fallback: () => ({ fail: true }) });
    const status = {};
    for (const id of this.ids) {
      const r = roles[id].id; const d = sec[id] || {};
      let ok = false, detail = '';
      if (d.fail) { ok = false; detail = 'Froze like a deer'; }
      else if (r === 'hacker' || r === 'driver') { const ans = Array.isArray(d.answers) ? d.answers : []; const right = puzzles.filter((p, i) => String(ans[i] || '').trim() === p.a).length; ok = right >= (approach === 'charm' ? 3 : 2); detail = right + '/3 codes cracked'; }
      else if (r === 'muscle' || r === 'lookout') { const hits = Math.min(5, Math.max(0, Number(d.hits) || 0)); ok = hits >= 3; detail = hits + '/5 clean moves'; }
      else { const picks = Array.isArray(d.picks) ? d.picks : []; let pts = 0; guardLines.forEach((g, i) => { const o = g.options[Number(picks[i])]; if (o) pts += o[1]; }); ok = pts >= (approach === 'charm' ? 3 : 4); detail = 'Smooth-talk score ' + pts + '/6'; }
      status[id] = { ok, detail };
      if (ok) this.add(id, 150, 'Bypassed security'); else { this.alarm++; this.stat(id, 'fails'); this.fact(id, 'tripped the alarm during ' + sc.target + ' heist'); }
    }
    this.alarm = Math.min(5, this.alarm);
    this.setView({ phase: 'securityResult', alarm: this.alarm, status, roles: Object.fromEntries(this.ids.map((id) => [id, roles[id].name])) });
    this.room.fx('sfx', { name: Object.values(status).some((s) => !s.ok) ? 'alarm' : 'correct' });
    await this.wait(2500);
    const failer = this.ids.find((id) => !status[id].ok);
    if (failer) await this.say('heistAlarm', { name: this.name(failer) }); else await this.sayText('Everyone got through. I\'m genuinely shocked. Potato must have done it all.', { mood: 'shock' });
    if (chance(0.5)) await potatoEvent(this, { kinds: ['bonus', 'argue', 'fetch'] });
    // ---------- 4. loot ----------
    const mul = approach === 'loud' ? 1.3 : 1;
    const loot = sc.loot.map((l, i) => ({ ...l, i, value: Math.round(l.value * mul) }));
    this.setView({ phase: 'loot', loot, alarm: this.alarm });
    await this.sayText('The treasure room. Grab two items. Bag them for the crew, or pocket them for yourself. Nobody will know. Except Potato. Potato knows everything.', { mood: 'evil', nowait: true });
    const lr = await this.collect({ duration: 30, screen: { type: 'loot', title: 'GRAB THE LOOT', prompt: 'Pick up to 2 items. BAG = shared with crew. POCKET = secretly yours.', items: loot.map((l) => ({ id: String(l.i), label: l.name, icon: l.icon, value: l.value })), max: 2 }, fallback: () => ({ picks: {} }) });
    const claims = {};
    for (const id of this.ids) { const p = (lr[id] && lr[id].picks) || {}; Object.entries(p).slice(0, 2).forEach(([k, mode]) => { const i = Number(k); if (loot[i] && (mode === 'bag' || mode === 'pocket')) (claims[i] = claims[i] || []).push({ id, mode }); }); }
    const owner = {}; // item index -> {id, mode}
    const duels = [];
    for (const [i, cl] of Object.entries(claims)) { if (cl.length === 1) owner[i] = cl[0]; else duels.push({ i: Number(i), cl }); }
    // ---------- tug-of-war duels ----------
    for (const d of duels.slice(0, 2)) {
      const it = loot[d.i];
      const who = d.cl.map((c) => c.id);
      const taps = {}; for (const id of who) taps[id] = 0;
      this.setView({ phase: 'duel', item: it, who, taps });
      this.room.fx('sfx', { name: 'countdown' });
      await this.sayText((who.length === 2 ? who.map((id) => this.name(id)).join(' and ') + ' both grabbed ' : who.slice(0, -1).map((id) => this.name(id)).join(', ') + ' and ' + this.name(who[who.length - 1]) + ' all grabbed ') + it.name + '. Tug of war! Mash!', { mood: 'yell' });
      const start = Date.now();
      this.live = (id, x) => { if (x.t !== 'tap' || !(id in taps)) return; const cap = Math.ceil(((Date.now() - start) / 1000 / T + 0.5) * 18); taps[id] = Math.min(Math.max(taps[id], Number(x.n) || 0), cap); this.patch({ taps: { ...taps } }); };
      await this.collect({ duration: 7, hurry: false, isDone: () => false, onInput: () => ({ final: false }), screen: (id) => (who.includes(id) ? { type: 'tap', title: 'TUG OF WAR', prompt: 'MASH to rip ' + it.name + ' out of her hands!' } : { type: 'wait', title: 'CATFIGHT', text: 'Two of your friends are fighting over ' + it.name + '. Enjoy it.' }) });
      this.live = null;
      const w = who.slice().sort((a, b) => taps[b] - taps[a])[0];
      owner[d.i] = d.cl.find((c) => c.id === w);
      this.patch({ winner: w });
      for (const id of who) if (id !== w) this.stat(id, 'fails');
      await this.sayText(this.name(w) + ' wins ' + it.name + '. Violence works.', { mood: 'laugh' });
    }
    for (const d of duels.slice(2)) owner[d.i] = pick(d.cl);
    const pocket = {}; const bag = [];
    for (const [i, o] of Object.entries(owner)) { if (o.mode === 'pocket') { (pocket[o.id] = pocket[o.id] || []).push(loot[i]); this.stat(o.id, 'betrayals'); } else bag.push({ ...loot[i], by: o.id }); }
    this.setView({ phase: 'lootResult', bag, bagTotal: bag.reduce((s, l) => s + l.value, 0), counts: Object.fromEntries(this.ids.map((id) => [id, (pocket[id] || []).length])) });
    await this.sayText('The crew bag has ' + fmtMoney(bag.reduce((s, l) => s + l.value, 0)) + ' in it. And some of you are suspiciously lumpy. I\'m not saying anything. I\'m just a TV.', { mood: 'smug' });
    // ---------- 5. betrayal ----------
    this.setView({ phase: 'betrayal', alarm: this.alarm });
    this.room.fx('sfx', { name: 'tension' });
    const br = await this.collect({ duration: 25, screen: (id) => ({ type: 'choice', title: 'ONE LAST DECISION', prompt: 'Before the getaway. Secretly.', options: [{ id: 'loyal', label: 'STAY LOYAL', sub: 'Boring. Honorable. Boring.' }].concat(this.others(id).map((o) => ({ id: 'rat:' + o, label: 'RAT OUT ' + this.name(o).toUpperCase(), sub: 'Her escape gets harder. If she\'s caught, you get a cut.', pid: o }))).concat([{ id: 'bribe', label: 'BRIBE POTATO ($150)', sub: 'Potato drives faster. For you.' }]) }), fallback: () => ({ choice: 'loyal' }) });
    const ratted = {}; const rats = {}; const bribed = {};
    for (const id of this.ids) {
      const c = (br[id] && br[id].choice) || 'loyal';
      if (c.startsWith('rat:')) { const t = c.slice(4); if (this.ids.includes(t) && t !== id) { ratted[t] = (ratted[t] || 0) + 1; rats[id] = t; this.stat(id, 'betrayals'); } }
      else if (c === 'bribe') { bribed[id] = true; this.add(id, -150, 'Bribed Potato'); this.stat(id, 'potatoLove'); }
    }
    // ---------- 6. getaway ----------
    const need = {};
    for (const id of this.ids) need[id] = Math.max(6, 10 + this.alarm * 2 + (ratted[id] || 0) * 4 - (bribed[id] ? 5 : 0) - (approach === 'stealth' ? 2 : 0));
    const prog = {}; for (const id of this.ids) prog[id] = 0;
    this.setView({ phase: 'getaway', need, prog, alarm: this.alarm, stage: 'ready' });
    this.room.fx('sfx', { name: 'siren' });
    this.room.fx('potato', { action: 'drive' });
    await this.sayText('GO GO GO! Get to the van! Potato is driving, which is terrifying!', { mood: 'yell' });
    this.patch({ stage: 'go' });
    const gs = Date.now();
    this.live = (id, x) => { if (x.t !== 'arrow' || !(id in prog)) return; const cap = Math.ceil(((Date.now() - gs) / 1000 / T + 0.5) * 6); prog[id] = Math.min(Math.max(prog[id], Number(x.n) || 0), cap, need[id]); this.patch({ prog: { ...prog } }); };
    await this.collect({ duration: 16, hurry: false, isDone: () => this.ids.every((id) => prog[id] >= need[id] || !this.connected(id)), onInput: (id, x) => ({ final: false }), screen: (id) => ({ type: 'arrows', title: 'THE GETAWAY', prompt: 'Hit the arrows as they appear! You need ' + need[id] + '.', need: need[id] }) });
    this.live = null;
    const escaped = {}; for (const id of this.ids) escaped[id] = prog[id] >= need[id];
    this.setView({ phase: 'escape', prog, need, escaped });
    this.room.fx('sfx', { name: 'siren' });
    await this.wait(1500);
    for (const id of this.ids) { if (!escaped[id]) { this.stat(id, 'caught'); this.stat(id, 'fails'); this.fact(id, 'got arrested during Potato\'s heist'); await this.say('heistCaught', { name: this.name(id) }); } }
    if (this.ids.every((id) => escaped[id])) await this.sayText('Everybody made it into the van. Potato is speeding. Potato does not have a license.', { mood: 'shock' });
    // ---------- 7. payout ----------
    const free = this.ids.filter((id) => escaped[id]);
    const bagTotal = bag.reduce((s, l) => s + l.value, 0);
    const share = free.length ? Math.round(bagTotal / free.length) : 0;
    const take = {}; for (const id of this.ids) take[id] = 0;
    const rows = [];
    for (const id of this.ids) {
      const pk = pocket[id] || [];
      const pv = pk.reduce((s, l) => s + l.value, 0);
      const row = { id, share: escaped[id] ? share : 0, pocket: escaped[id] ? pv : 0, pocketItems: pk.map((l) => l.name), escaped: escaped[id], rat: rats[id] || null, bribed: !!bribed[id], ratCut: 0 };
      rows.push(row);
    }
    for (const id of this.ids) { const t = rats[id]; if (t && !escaped[t]) { const victimRow = rows.find((r) => r.id === t); const cut = Math.round(((pocket[t] || []).reduce((s, l) => s + l.value, 0) + share) * 0.25) + 100; rows.find((r) => r.id === id).ratCut = cut; this.fact(id, 'ratted out ' + this.name(t) + ' and got paid for it'); } }
    for (const r of rows) { take[r.id] = r.share + r.pocket + r.ratCut; }
    // objectives
    const topItem = loot.slice().sort((a, b) => b.value - a.value)[0];
    const topOwner = Object.entries(owner).find(([i]) => Number(i) === topItem.i);
    const objDone = {};
    for (const id of this.ids) {
      const o = obj[id].id; let ok = false;
      if (o === 'most') ok = this.ids.every((x) => take[id] >= take[x]);
      else if (o === 'pocket') ok = (pocket[id] || []).length > 0;
      else if (o === 'rat') ok = !!rats[id];
      else if (o === 'loyal') ok = !rats[id] && !(pocket[id] || []).length;
      else if (o === 'caught') ok = this.others(id).some((x) => !escaped[x]);
      else if (o === 'allfree') ok = this.ids.every((x) => escaped[x]);
      else if (o === 'grabtop') ok = !!(topOwner && topOwner[1].id === id);
      else if (o === 'bribe') ok = !!bribed[id];
      objDone[id] = ok;
    }
    this.setView({ phase: 'payout', rows, bagTotal, share, step: 0, obj: Object.fromEntries(this.ids.map((id) => [id, obj[id].text])), objDone, revealObj: false });
    this.waitAll('THE PAYOUT', 'Potato is splitting the loot. Look at the TV.', { mood: 'money' });
    this.room.fx('sfx', { name: 'cash' });
    await this.wait(1500);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      this.patch({ step: i + 1 });
      this.room.fx('sfx', { name: r.escaped ? 'cash' : 'wrong' });
      if (take[r.id]) this.add(r.id, take[r.id], 'Heist payout');
      if (r.pocket) await this.sayText(this.name(r.id) + ' pocketed ' + r.pocketItems.join(' and ') + '. Thief. Within a thief. Inception.', { mood: 'shock' });
      else if (r.ratCut) await this.say('betrayal', { name: this.name(r.id) });
      else await this.wait(1600);
    }
    this.patch({ revealObj: true });
    this.room.fx('sfx', { name: 'reveal' });
    await this.sayText('And now, the secret objectives.', { mood: 'evil' });
    for (const id of this.ids) { if (objDone[id]) { this.add(id, 400, 'Secret objective'); this.stat(id, 'delusion'); } }
    await this.wait(3500);
    const potatoCut = Math.round(bagTotal * 0.1);
    await this.potatoSays('steal');
    await this.sayText('Potato kept ' + fmtMoney(potatoCut) + ' as a finder\'s fee. She\'s buying a bed she won\'t sleep in.', { mood: 'disgust' });
  }
}
module.exports = Heist;
