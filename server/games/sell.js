const Game = require('./base');
const C = require('../content/sell');
const { pick, shuffle, chance, drawUnique, clean, fmtMoney, uid } = require('../util');
const { potatoEvent } = require('../potato');

class Sell extends Game {
  static id = 'sell';
  constructor(room, ids) { super(room, ids); this.unit = '$'; }
  fmtDetail(v) { return fmtMoney(v) + ' lost on terrible startups'; }
  saveImage(data) {
    if (typeof data !== 'string' || !data.startsWith('data:image/') || data.length > 900000) return null;
    const m = data.match(/^data:(image\/(png|jpeg|webp));base64,(.+)$/);
    if (!m) return null;
    const id = uid(10);
    this.room.images.set(id, { type: m[1], buf: Buffer.from(m[3], 'base64') });
    return '/img/' + this.room.code + '/' + id;
  }
  async run() {
    await this.intro({ title: 'SELL ME THIS SHIT', tagline: 'The Shit Tank', cat: 'sellIntro', rules: ['Invent a useless product. Draw its logo. Write the slogan.', 'Pitch it to Nithin, the world\'s most judgmental investor.', 'Invest fake millions in each other. Get rich or get sued.'] });
    for (let r = 0; r < 2; r++) { this.round = r + 1; await this.roundOf(r); if (r === 0) await potatoEvent(this, { kinds: ['steal', 'bonus', 'fetch', 'argue', 'slobber'] }); }
  }
  async roundOf(r) {
    const budget = r === 0 ? 10000 : 20000;
    this.setView({ phase: 'roundCard', n: r + 1, budget });
    this.room.fx('sfx', { name: 'sting' });
    await this.sayText(r === 0 ? 'Round one. Invent something. Anything. Lower the bar for humanity.' : 'Round two. Double the money, double the shame.', { mood: 'smug' });
    // 1) pick a prompt
    const deal = {}; for (const id of this.ids) deal[id] = drawUnique(this.room.used, 'sellPrompts', C.prompts, 2);
    this.setView({ phase: 'prompt', n: r + 1 });
    const pr = await this.collect({ duration: 20, screen: (id) => ({ type: 'choice', title: 'YOUR MARKET', prompt: 'Pick the customer you want to scam.', options: deal[id].map((p, i) => ({ id: String(i), label: p })) }), fallback: () => ({ choice: '0' }) });
    const prompts = {}; for (const id of this.ids) prompts[id] = deal[id][Number(pr[id] && pr[id].choice) === 1 ? 1 : 0];
    // 2) invent
    this.setView({ phase: 'invent', n: r + 1 });
    const inv = await this.collect({ duration: 50, screen: (id) => ({ type: 'multiText', title: 'INVENT IT', prompt: prompts[id], fields: [{ id: 'name', label: 'PRODUCT NAME', placeholder: 'The Ex-Blocker 3000', max: 32 }, { id: 'slogan', label: 'SLOGAN', placeholder: 'Because therapy is expensive.', max: 80 }] }), fallback: () => ({ name: '', slogan: '' }) });
    const prod = {};
    for (const id of this.ids) prod[id] = { founder: id, prompt: prompts[id], name: clean(inv[id] && inv[id].name, 32) || 'Untitled Garbage', slogan: clean(inv[id] && inv[id].slogan, 80) || 'Buy it. Or don\'t. We\'re not your mom.', logo: null };
    // 3) draw
    this.setView({ phase: 'draw', n: r + 1 });
    await this.sayText('Now draw your logo. On your phone. With your finger. Like a professional.', { mood: 'bored', nowait: true });
    const dr = await this.collect({ duration: 80, screen: (id) => ({ type: 'draw', title: 'DRAW YOUR LOGO', prompt: prod[id].name, sub: prod[id].slogan }), fallback: () => ({ image: null }) });
    for (const id of this.ids) prod[id].logo = this.saveImage(dr[id] && dr[id].image);
    // 4) Potato mixes up the paperwork
    if (this.ids.length >= 2 && chance(0.3)) {
      const [a, b] = shuffle(this.ids);
      const t = prod[a].logo; prod[a].logo = prod[b].logo; prod[b].logo = t;
      this.setView({ phase: 'potato', potato: { kind: 'swap', a, b } });
      this.room.fx('potato', { action: 'run' });
      await this.potatoSays('sabotage');
      await this.sayText('Potato mixed up the paperwork. ' + this.name(a) + ' and ' + this.name(b) + ' just swapped logos. Pitch what you\'ve got, ladies.', { mood: 'laugh' });
    }
    // 5) pitches
    const order = shuffle(this.ids);
    const reviews = {};
    for (const f of order) {
      const p = prod[f];
      const question = drawUnique(this.room.used, 'sellQ', require('../content/nithin').sellQuestion);
      const reviewPrompt = pick(C.reviewPrompts);
      this.setView({ phase: 'pitch', stage: 'show', product: p, founder: f, question: null });
      this.waitAll('PITCH TIME', this.name(f) + ' is pitching. Look at the TV and judge her.', { mood: 'smug' });
      this.room.fx('sfx', { name: 'spotlight' });
      await this.sayText('Presenting: ' + p.name + '. ' + p.slogan, { mood: 'bored' });
      await this.say('sellReact');
      this.patch({ stage: 'question', question });
      await this.sayText(this.name(f) + ', ' + question.charAt(0).toLowerCase() + question.slice(1), { mood: 'angry' });
      const res = await this.collect({ duration: 35, screen: (id) => (id === f ? { type: 'text', title: 'ANSWER THE INVESTOR', prompt: 'Nithin asks: ' + question, placeholder: 'Great question, sir...', max: 120 } : { type: 'text', title: 'HECKLE', prompt: reviewPrompt + ' "' + p.name + '"', placeholder: 'Zero stars...', max: 100 }), fallback: () => ({ text: '' }) });
      p.answer = clean(res[f] && res[f].text, 120) || '*nervous silence*';
      reviews[f] = this.others(f).map((id) => ({ id, text: clean(res[id] && res[id].text, 100) })).filter((x) => x.text);
      p.reviews = reviews[f];
      p.reviewPrompt = reviewPrompt;
      this.setView({ phase: 'pitch', stage: 'answers', product: p, founder: f, question });
      this.waitAll('THE TANK REACTS', 'Look at the TV.', { mood: 'smug' });
      this.room.fx('sfx', { name: 'card' });
      await this.wait(4200 + reviews[f].length * 1800);
      await this.say(chance(0.4) ? 'sellImOut' : 'sellReact');
    }
    // 6) invest
    const all = order.map((f) => prod[f]);
    this.setView({ phase: 'investing', products: all, budget });
    await this.sayText('Time to invest. You each have ' + fmtMoney(budget) + ' in fake money. You can\'t invest in yourself, you narcissists.', { mood: 'smug', nowait: true });
    const inv2 = await this.collect({ duration: 40, screen: (id) => ({ type: 'alloc', title: 'INVEST ' + fmtMoney(budget), prompt: 'Split your money between the other companies.', total: budget, step: 500, targets: this.others(id).map((o) => ({ id: o, label: prod[o].name, sub: this.name(o), logo: prod[o].logo, pid: o })) }), fallback: (id) => ({ alloc: Object.fromEntries(this.others(id).map((o) => [o, Math.floor(budget / this.others(id).length / 500) * 500])), _auto: true }) });
    const raised = {}; const stakes = {};
    for (const id of this.ids) raised[id] = 0;
    for (const id of this.ids) {
      const a = (inv2[id] && inv2[id].alloc) || {};
      let sum = 0; stakes[id] = {};
      for (const o of this.others(id)) { let v = Math.max(0, Math.round(Number(a[o]) || 0)); if (sum + v > budget) v = budget - sum; sum += v; if (v) { stakes[id][o] = v; raised[o] += v; } }
    }
    // Nithin invests (rarely) in the one he hates least
    let nithinIn = null;
    if (chance(0.55)) { nithinIn = pick(this.ids); raised[nithinIn] += 5000; }
    // 7) market outcomes
    const rank = this.ids.slice().sort((a, b) => raised[b] - raised[a]);
    const outcome = {};
    rank.forEach((id, i) => {
      const w = i === 0 ? [0.3, 0.3, 0.25, 0.1, 0.05] : i === rank.length - 1 ? [0.05, 0.15, 0.3, 0.3, 0.2] : [0.15, 0.25, 0.3, 0.2, 0.1];
      let x = Math.random(); let k = 0; while (k < 4 && (x -= w[k]) > 0) k++;
      outcome[id] = C.marketOutcomes[k];
    });
    this.setView({ phase: 'market', products: all, raised, stakes, nithinIn, outcome, shown: -1, budget });
    this.waitAll('THE MARKET', 'Your fake fortunes are being decided. Look at the TV.', { mood: 'money' });
    if (nithinIn) await this.sayText('I\'m in. For five thousand. On ' + prod[nithinIn].name + '. Don\'t make me regret it. You will.', { mood: 'disgust' });
    else await this.say('sellImOut');
    for (let i = 0; i < order.length; i++) {
      const f = order[i]; const o = outcome[f];
      this.patch({ shown: i });
      this.room.fx('sfx', { name: o.mul >= 1.5 ? 'boom' : o.mul < 0.5 ? 'crash' : 'meh' });
      await this.wait(1800);
      const founderGain = Math.round(raised[f] * o.mul * 0.4);
      this.add(f, founderGain, prod[f].name + ' ' + o.label);
      this.stat(f, 'laughs', Object.values(stakes).filter((s) => s[f]).length);
      this.bestLine(f, prod[f].name + ': ' + prod[f].slogan, Math.round(raised[f] / 1000));
      this.fact(f, 'founded ' + prod[f].name + ', which ' + o.text);
      for (const id of this.others(f)) {
        const st = stakes[id][f]; if (!st) continue;
        const d = Math.round(st * (o.mul - 1));
        if (d) this.add(id, d, 'Stake in ' + prod[f].name);
        if (d < 0) { this.stat(id, 'wasted', -d); if (o.mul === 0) this.stat(id, 'fails'); }
      }
      if (o.mul === 0) this.stat(f, 'fails');
      await this.sayText(prod[f].name + ' ' + o.text + '. ' + (o.mul >= 1.5 ? 'Disgusting.' : o.mul < 0.5 ? 'Beautiful. I love when dreams die.' : 'Meh.'), { mood: o.mul >= 1.5 ? 'shock' : 'laugh' });
    }
    this.setView({ phase: 'roundEnd', standings: this.standings(), n: r + 1 });
    await this.stateRoast();
    await this.wait(2200);
  }
}
module.exports = Sell;
