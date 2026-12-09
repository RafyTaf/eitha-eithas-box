const Game = require('./base');
const C = require('../content/money');
const { pick, shuffle, chance, drawUnique, clean, rand, fmtMoney } = require('../util');
const { potatoEvent } = require('../potato');

class Money extends Game {
  static id = 'money';
  constructor(room, ids) { super(room, ids); this.unit = '$'; for (const id of this.ids) this.score[id] = 1000; this.inv = {}; this.loans = {}; for (const id of this.ids) this.inv[id] = []; }
  fmtDetail(v) { return fmtMoney(v) + ' set on fire'; }
  vs() { return { inv: Object.fromEntries(this.ids.map((id) => [id, this.inv[id].map((i) => ({ name: i.name, icon: i.icon, price: i.price }))])), loans: this.loans }; }
  async run() {
    await this.intro({ title: 'FINANCIALLY IRRESPONSIBLE', tagline: 'Fake money. Real betrayal.', cat: 'moneyIntro', rules: ['Everyone starts with $1,000.', 'Bid on ridiculous items. Their real value is a SECRET until the end.', 'Invest, form alliances, betray. Richest net worth wins.'] });
    const plan = ['auction', 'invest', 'auction', 'alliance', 'auction', 'mega', 'final'];
    for (let r = 0; r < plan.length; r++) {
      this.round = r + 1;
      const t = plan[r];
      this.setView({ phase: 'roundCard', n: r + 1, total: plan.length, kind: t, ...this.vs() });
      this.room.fx('sfx', { name: 'cash' });
      await this.wait(2600);
      if (t === 'auction') await this.auction([drawUnique(this.room.used, 'items', C.items)]);
      else if (t === 'mega') await this.auction(drawUnique(this.room.used, 'items', C.items, 2), true);
      else if (t === 'invest') await this.invest(false);
      else if (t === 'final') await this.invest(true);
      else if (t === 'alliance') await this.alliance();
      if (r === 2 || r === 5) await potatoEvent(this, { kinds: ['steal', 'bonus', 'fetch', 'argue', 'steal'] });
    }
    await this.repo();
    await this.appraisal();
  }
  async auction(items, mega) {
    const lot = { name: items.map((i) => i.name).join(' + '), icon: items.map((i) => i.icon).join(''), desc: mega ? 'MEGA BUNDLE: two items, one terrible decision.' : items[0].desc, items };
    let bid = 0, leader = null; const history = [];
    const T = this.T;
    const start = Date.now();
    let ends = start + 14000 * T;
    const hardEnd = start + 40000 * T;
    this.setView({ phase: 'auction', lot: { name: lot.name, icon: lot.icon, desc: lot.desc, mega: !!mega }, bid, leader, ends, history, ...this.vs() });
    await this.say(mega ? 'surprise' : 'moneyLines', {}, { nowait: true });
    const screen = (id) => ({ type: 'bid', title: mega ? 'MEGA AUCTION' : 'AUCTION', lot: { name: lot.name, icon: lot.icon, desc: lot.desc }, bid, leader, cash: this.score[id], inc: [25, 100, 250], ends });
    const p = this.collect({ duration: 42, hurry: false, screen, isDone: () => false,
      onInput: (id, d) => {
        if (d.t !== 'bid') return false;
        const cash = this.score[id];
        let amt = Math.round(Number(d.amount) || 0);
        if (d.allIn) amt = cash;
        if (amt <= bid || amt > cash || amt < 25 || id === leader) return false;
        bid = amt; leader = id; history.unshift({ id, amt });
        ends = Math.min(hardEnd, Math.max(ends, Date.now() + 5000 * T));
        for (const pid of this.ids) if (this.phones[pid]) Object.assign(this.phones[pid], { bid, leader, ends, cash: this.score[pid] });
        this.patch({ bid, leader, ends, history: history.slice(0, 6) });
        this.room.fx('sfx', { name: 'bid' });
        if (d.allIn) this.stat(id, 'delusion');
        return { final: false };
      } });
    const c = this.collecting;
    (async () => { while (c && this.collecting === c) { await this.wait(150); if (Date.now() >= ends) { c.finish(); break; } } })().catch(() => {});
    await p;
    if (!leader) {
      this.patch({ stage: 'nobids', sold: null });
      await this.say('moneyNoBids');
      return;
    }
    this.add(leader, -bid, 'Bought ' + lot.name);
    const share = Math.round(bid / items.length);
    for (const it of items) this.inv[leader].push({ ...it, price: share });
    this.stat(leader, 'buys');
    this.patch({ stage: 'sold', sold: { id: leader, bid }, ...this.vs() });
    this.room.fx('sfx', { name: 'gavel' });
    await this.sayText('SOLD to ' + this.name(leader) + ' for ' + fmtMoney(bid) + '. For ' + lot.name + '. Let that sink in.', { mood: 'shock' });
    if (bid >= 500 || bid >= this.score[leader] + bid - 50) await this.say('overbid', { name: this.name(leader) });
  }
  async invest(final) {
    const safe = shuffle(C.investments.filter((i) => i.risk === 'safe'));
    const risky = shuffle(C.investments.filter((i) => i.risk === 'risky'));
    const degen = shuffle(C.investments.filter((i) => i.risk === 'degen'));
    const used = this.room.used.inv || (this.room.used.inv = new Set());
    const take = (arr) => { const x = arr.find((i) => !used.has(i.name)) || arr[0]; used.add(x.name); return x; };
    const opts = [take(safe), take(risky), take(degen)];
    this.setView({ phase: 'invest', final, opts, stage: 'choose', ...this.vs() });
    await this.sayText(final ? 'Final market. Go all in. Ruin yourselves. I want to watch.' : 'Investment time. Pick one. Put your money where your bad decisions are.', { mood: 'evil' });
    const res = await this.collect({ duration: 30, screen: (id) => ({ type: 'allocOne', title: final ? 'THE FINAL MARKET' : 'INVEST', prompt: 'Pick ONE investment and how much to put in.', options: opts.map((o, i) => ({ id: String(i), label: o.name, sub: o.desc, risk: o.risk, icon: o.icon })), max: Math.max(0, this.score[id]), step: 50 }), fallback: () => ({ choice: null, amount: 0 }) });
    const rolls = opts.map((o) => { const tbl = C.riskTable[o.risk]; let r = Math.random(); for (const [mul, p] of tbl) { if ((r -= p) <= 0) return mul; } return tbl[tbl.length - 1][0]; });
    const news = rolls.map((mul) => (mul >= 1.8 ? pick(C.boomNews) : mul < 0.7 ? pick(C.bustNews) : pick(C.mehNews)));
    const stakes = {};
    for (const id of this.ids) {
      const r = res[id];
      const i = r && r.choice != null ? Number(r.choice) : -1;
      const amt = Math.max(0, Math.min(this.score[id], Math.round(Number(r && r.amount) || 0)));
      if (i >= 0 && i < 3 && amt > 0) stakes[id] = { i, amt };
    }
    this.patch({ stage: 'reveal', rolls, news, stakes, shown: -1 });
    for (let i = 0; i < 3; i++) {
      this.patch({ shown: i });
      this.room.fx('sfx', { name: rolls[i] >= 1.5 ? 'boom' : rolls[i] < 0.7 ? 'crash' : 'meh' });
      await this.wait(2200);
      const inv = Object.entries(stakes).filter(([, s]) => s.i === i);
      for (const [id, s] of inv) {
        const delta = Math.round(s.amt * rolls[i] - s.amt);
        this.add(id, delta, opts[i].name);
        if (delta < 0) { this.stat(id, 'wasted', -delta); this.stat(id, 'fails'); this.fact(id, 'lost ' + fmtMoney(-delta) + ' investing in ' + opts[i].name); }
        else if (delta > 0) this.fact(id, 'made ' + fmtMoney(delta) + ' on ' + opts[i].name + ' by pure dumb luck');
      }
      if (inv.length) await this.say(rolls[i] >= 1.5 ? 'moneyBoom' : rolls[i] < 0.7 ? 'moneyBust' : 'moneyLines');
      else await this.wait(800);
    }
    for (const id of this.ids) if (this.score[id] < 150) { await this.say('broke', { name: this.name(id) }); break; }
  }
  async alliance() {
    this.setView({ phase: 'alliance', stage: 'propose', ...this.vs() });
    await this.sayText('Alliance time. Secretly pick a partner. If you both pick each other, you share a pot. Then you decide if you trust her. You shouldn\'t.', { mood: 'evil' });
    const pr = await this.collect({ duration: 25, screen: (id) => ({ type: 'choice', title: 'PROPOSE AN ALLIANCE', prompt: 'Who do you want as a partner? It only works if she picks you too.', options: this.others(id).map((o) => ({ id: o, label: this.name(o), pid: o })).concat([{ id: 'solo', label: 'GO SOLO', sub: 'Trust no one' }]) }), fallback: () => ({ choice: 'solo' }) });
    const picks = Object.fromEntries(this.ids.map((id) => [id, pr[id] && pr[id].choice]));
    const pairs = []; const paired = new Set();
    for (const a of shuffle(this.ids)) { const b = picks[a]; if (b && b !== 'solo' && !paired.has(a) && !paired.has(b) && picks[b] === a) { pairs.push([a, b]); paired.add(a); paired.add(b); } }
    const solo = this.ids.filter((id) => !paired.has(id));
    const unrequited = this.ids.filter((id) => picks[id] && picks[id] !== 'solo' && !paired.has(id));
    this.patch({ stage: 'pairs', pairs, solo, picks, unrequited });
    this.room.fx('sfx', { name: pairs.length ? 'sting' : 'wrong' });
    if (pairs.length) await this.sayText(pairs.map(([a, b]) => this.name(a) + ' and ' + this.name(b)).join(', and ') + ' formed an alliance. How touching. Let\'s see how long it lasts.', { mood: 'smug' });
    else await this.sayText('No alliances. Nobody in this room trusts anybody. Honestly? Smart.', { mood: 'laugh' });
    if (unrequited.length) { const u = unrequited[0]; this.stat(u, 'delusion'); await this.sayText(this.name(u) + ' picked ' + this.name(picks[u]) + ' and got rejected. In front of everyone. Delicious.', { mood: 'laugh' }); }
    const POT = 400;
    const res = await this.collect({ duration: 25, screen: (id) => {
      if (paired.has(id)) { const partner = pairs.find((p) => p.includes(id)).find((x) => x !== id); return { type: 'choice', title: 'SPLIT OR STEAL', prompt: 'There is ' + fmtMoney(POT) + ' between you and ' + this.name(partner) + '. Both split: $200 each. One steals: the thief takes it all. Both steal: Potato eats it.', options: [{ id: 'split', label: 'SPLIT', sub: 'Be a good friend' }, { id: 'steal', label: 'STEAL', sub: 'Be yourself' }] }; }
      const groups = [{ id: 'loan', label: 'THE LOAN SHARK', options: [{ id: 'yes', label: 'TAKE $300 NOW', sub: 'Pay back $450 at the end' }, { id: 'no', label: 'NO THANKS', sub: 'Be responsible, for once' }] }];
      if (pairs.length) groups.push({ id: 'bet', label: 'BET ON THEM ($200)', options: [{ id: 'split', label: 'THEY BOTH SPLIT' }, { id: 'betray', label: 'SOMEONE STEALS' }] });
      return { type: 'twoPick', title: 'MEANWHILE...', prompt: 'A loan shark slides into your DMs.', groups };
    }, fallback: (id) => (paired.has(id) ? { choice: 'split' } : { loan: 'no', bet: 'split' }) });
    const outcomes = [];
    for (const [a, b] of pairs) {
      const ca = (res[a] && res[a].choice) || 'split', cb = (res[b] && res[b].choice) || 'split';
      let o;
      if (ca === 'split' && cb === 'split') { o = 'split'; this.add(a, 200, 'Alliance split'); this.add(b, 200, 'Alliance split'); }
      else if (ca === 'steal' && cb === 'steal') { o = 'both'; this.potatoBowl += POT; this.stat(a, 'betrayals'); this.stat(b, 'betrayals'); this.fact(a, 'tried to rob ' + this.name(b) + ' and both got robbed by a dog'); }
      else { const thief = ca === 'steal' ? a : b, victim = thief === a ? b : a; o = 'steal'; this.add(thief, POT, 'Betrayed ' + this.name(victim)); this.stat(thief, 'betrayals'); this.stat(victim, 'fails'); this.fact(thief, 'betrayed ' + this.name(victim) + ' for ' + fmtMoney(POT)); this.fact(victim, 'trusted ' + this.name(thief) + '. Big mistake.'); }
      outcomes.push({ a, b, ca, cb, o });
    }
    for (const id of solo) {
      const r = res[id] || {};
      if (r.loan === 'yes') { this.add(id, 300, 'Loan shark'); this.loans[id] = (this.loans[id] || 0) + 450; this.stat(id, 'wasted', 150); this.stat(id, 'delusion'); }
      if (pairs.length && r.bet) { const anyBetray = outcomes.some((o) => o.o !== 'split'); if ((r.bet === 'betray') === anyBetray) this.add(id, 200, 'Called it'); }
    }
    this.patch({ stage: 'reveal', outcomes, ...this.vs() });
    this.room.fx('sfx', { name: 'drumroll' });
    await this.wait(2800);
    for (const o of outcomes) {
      this.room.fx('sfx', { name: o.o === 'split' ? 'correct' : 'sting' });
      if (o.o === 'split') await this.say('trusted', { name: this.name(o.a) });
      else if (o.o === 'steal') await this.say('betrayal', { name: this.name(o.ca === 'steal' ? o.a : o.b) });
      else await this.sayText('You both stole. Potato ate the money. This is the most honest you two have ever been.', { mood: 'laugh' });
    }
    await this.wait(1000);
  }
  async repo() {
    const holders = this.ids.filter((id) => this.inv[id].length);
    if (!holders.length || chance(0.35)) return;
    const victim = holders.sort((a, b) => this.inv[b].length - this.inv[a].length)[0];
    const idx = Math.floor(Math.random() * this.inv[victim].length);
    const item = this.inv[victim][idx];
    this.setView({ phase: 'potato', potato: { kind: 'repo', target: victim, item: { name: item.name, icon: item.icon } }, ...this.vs() });
    this.room.fx('potato', { action: 'sneak', target: victim });
    await this.potatoSays('steal');
    this.inv[victim].splice(idx, 1);
    this.stat(victim, 'robbed');
    this.fact(victim, 'had ' + item.name + ' repossessed by a dog');
    await this.sayText('Potato repossessed ' + this.name(victim) + '\'s ' + item.name + '. She buried it in the yard. Its value is gone forever.', { mood: 'laugh' });
  }
  async appraisal() {
    this.setView({ phase: 'appraisal', rows: this.ids.map((id) => ({ id, items: this.inv[id].map((i) => ({ name: i.name, icon: i.icon, price: i.price })) })), cur: null, revealed: {}, ...this.vs() });
    this.waitAll('THE APPRAISAL', 'Your items are being appraised. Pray they\'re not haunted.', { mood: 'money' });
    await this.sayText('Appraisal time. Let\'s find out what all your crap is actually worth.', { mood: 'smug' });
    const revealed = {};
    for (const id of this.ids) {
      for (let k = 0; k < this.inv[id].length; k++) {
        const it = this.inv[id][k];
        revealed[id + ':' + k] = { value: it.value, note: it.note };
        this.patch({ cur: id + ':' + k, revealed: { ...revealed } });
        this.room.fx('sfx', { name: it.value > it.price ? 'boom' : 'crash' });
        await this.wait(1300);
        this.add(id, it.value, it.name + ' appraised');
        if (it.value < it.price) { this.stat(id, 'wasted', it.price - it.value); this.fact(id, 'paid ' + fmtMoney(it.price) + ' for ' + it.name + ', which was worth ' + fmtMoney(it.value)); }
        else this.fact(id, 'flipped ' + it.name + ' for a profit, which is the only smart thing she did all year');
        if (it.value < 0 || it.value - it.price > 600) await this.sayText(it.name + ': ' + fmtMoney(it.value) + '. ' + it.note, { mood: it.value < 0 ? 'laugh' : 'shock' });
        else await this.wait(1600);
      }
      if (this.loans[id]) { this.add(id, -this.loans[id], 'Loan shark collected'); await this.sayText('The loan shark is here for ' + this.name(id) + '. ' + fmtMoney(this.loans[id]) + '. He brought a bat.', { mood: 'laugh' }); }
    }
    this.patch({ cur: null, done: true });
    const broke = this.ids.filter((id) => this.score[id] < 300);
    if (broke.length) await this.say('broke', { name: this.name(broke[0]) });
    await this.wait(1500);
  }
}
module.exports = Money;
