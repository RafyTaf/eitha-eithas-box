const Game = require('./base');
const C = require('../content/guilty');
const { pick, shuffle, chance, drawUnique, clean } = require('../util');
const { potatoEvent } = require('../potato');

class Guilty extends Game {
  static id = 'guilty';
  async run() {
    await this.intro({ title: 'GUILTY AS FUCK', tagline: 'The court of absolutely no law', cat: 'guiltyIntro', rules: ['One of you is accused of a ridiculous crime.', 'One prosecutes. One defends. Nobody is innocent.', 'Earn LAUGHS from the jury. Win the verdict.'] });
    const order = shuffle(this.ids);
    const cases = Math.min(order.length, 4);
    for (let c = 0; c < cases; c++) {
      this.round = c + 1;
      await this.runCase(c, cases, this.rotate(order, c));
      if (c < cases - 1 && chance(0.55)) await potatoEvent(this, { kinds: ['steal', 'bonus', 'fetch', 'argue'] });
    }
  }
  async runCase(c, total, rot) {
    const [A, P, D, ...W] = rot;
    const crime = drawUnique(this.room.used, 'crimes', C.crimes);
    const witness = drawUnique(this.room.used, 'witnesses', C.witnesses);
    const pCards = drawUnique(this.room.used, 'pev', C.prosecutionEvidence, 3);
    const dCards = drawUnique(this.room.used, 'dev', C.defenseExhibits, 3);
    const k = { n: c + 1, total, crime, A, P, D, W, witness };
    const lines = []; // jury material
    const addLine = (author, side, label, text) => { text = clean(text, 160); if (text) lines.push({ lid: 'l' + lines.length, author, side, label, text }); };
    // ---- charges ----
    this.setView({ phase: 'charges', case: k });
    this.room.fx('sfx', { name: 'gavel' });
    await this.sayText('The People versus ' + this.name(A) + '. The charge: ' + crime + '. How do you plead? Don\'t answer, I don\'t care.', { mood: 'yell' });
    await this.collect({
      duration: 14, hurry: false,
      screen: (id) => {
        if (id === A) return { type: 'secret', role: 'THE ACCUSED', title: 'YOU ARE ON TRIAL', text: 'You are accused of: ' + crime + '. ' + this.name(D) + ' is your lawyer. ' + this.name(P) + ' wants you locked up.', color: '#ff2fa6', button: 'I\'M INNOCENT, OBVIOUSLY' };
        if (id === P) return { type: 'secret', role: 'PROSECUTOR', title: 'PUT HER AWAY', text: 'Prove ' + this.name(A) + ' is guilty of: ' + crime + '. You have secret evidence coming.', color: '#ff4a3d', button: 'LET\'S RUIN HER' };
        if (id === D) return { type: 'secret', role: 'DEFENSE ATTORNEY', title: 'SAVE YOUR CLIENT', text: 'Get ' + this.name(A) + ' acquitted of: ' + crime + '. Your secret exhibits are coming.', color: '#33d6ff', button: 'OBJECTION! I MEAN, OKAY' };
        return { type: 'secret', role: 'SURPRISE WITNESS', title: 'YOU SAW EVERYTHING', text: 'You are a witness in the case against ' + this.name(A) + '. Pick a side when you testify. Lie freely.', color: '#ffc93c', button: 'I SWEAR TO TELL THE TRUTH-ISH' };
      },
    });
    // ---- prep ----
    const alibiPrompt = pick(C.alibiPrompts);
    this.setView({ phase: 'prep', case: k });
    const prep = await this.collect({
      duration: 70,
      screen: (id) => {
        if (id === P) return { type: 'evidence', title: 'SECRET EVIDENCE', prompt: 'Pick your best evidence, then explain what it PROVES.', cards: pCards, placeholder: 'This proves she...', max: 120 };
        if (id === D) return { type: 'evidence', title: 'SECRET EXHIBITS', prompt: 'Pick your best exhibit, then explain how it clears your client.', cards: dCards, placeholder: 'This proves she couldn\'t have...', max: 120 };
        if (id === A) return { type: 'text', title: 'YOUR ALIBI', prompt: alibiPrompt, placeholder: 'I was...', max: 120 };
        return { type: 'choiceText', title: 'YOUR TESTIMONY', prompt: 'Which side are you on? Then write what you "saw".', options: [{ id: 'P', label: 'PROSECUTION' }, { id: 'D', label: 'DEFENSE' }], placeholder: 'I saw her...', max: 120 };
      },
      fallback: (id) => (id === P ? { choice: 0, text: 'It proves she did it. Obviously.' } : id === D ? { choice: 0, text: 'It proves she was too lazy to do it.' } : id === A ? { text: 'I was at home. Alone. Crying.' } : { choice: 'P', text: 'I saw nothing, but she looks guilty.' }),
    });
    const ex = {
      alibi: clean(prep[A] && prep[A].text, 120) || 'I plead the fifth.',
      pros: { card: pCards[Math.max(0, Math.min(2, Number(prep[P] && prep[P].choice) || 0))], text: clean(prep[P] && prep[P].text, 120) },
      def: { card: dCards[Math.max(0, Math.min(2, Number(prep[D] && prep[D].choice) || 0))], text: clean(prep[D] && prep[D].text, 120) },
      wit: W.map((id) => ({ id, side: prep[id] && prep[id].choice === 'D' ? 'D' : 'P', text: clean(prep[id] && prep[id].text, 120) })),
    };
    addLine(A, 'D', 'Alibi', ex.alibi);
    addLine(P, 'P', 'Exhibit A: ' + ex.pros.card, ex.pros.text);
    addLine(D, 'D', 'Exhibit B: ' + ex.def.card, ex.def.text);
    for (const w of ex.wit) addLine(w.id, w.side, 'Witness statement', w.text);
    // ---- Potato tampers with evidence ----
    let tampered = null;
    if (chance(0.5)) {
      const side = chance(0.5) ? 'pros' : 'def';
      const item = pick(C.potatoTamper);
      tampered = { side, from: ex[side].card, to: item };
      ex[side].card = 'Potato replaced it with ' + item;
      this.setView({ phase: 'tamper', case: k, tampered });
      this.room.fx('potato', { action: 'sneak' });
      await this.potatoSays('interrupt', { nowait: true });
      await this.wait(3500);
      await this.say('potatoInterrupt');
      this.stat(side === 'pros' ? P : D, 'robbed');
    }
    // ---- presentation ----
    this.setView({ phase: 'present', case: k, ex, step: 0, tampered });
    this.waitAll('COURT IS IN SESSION', 'Eyes on the TV. Judge Nithin is judging. Hard.', { mood: 'smug' });
    await this.sayText(this.name(A) + ', the court will now hear your alibi.', { mood: 'bored' });
    this.patch({ step: 1 }); this.room.fx('sfx', { name: 'card' });
    await this.wait(4500);
    this.patch({ step: 2 }); this.room.fx('sfx', { name: 'card' });
    await this.say('guiltyLines');
    await this.wait(2500);
    this.patch({ step: 3 }); this.room.fx('sfx', { name: 'card' });
    await this.wait(4500);
    if (ex.wit.length) { this.patch({ step: 4 }); await this.wait(4000); }
    // ---- surprise witness ----
    const objPrompt = pick(C.objectionPrompts);
    this.setView({ phase: 'witness', case: k });
    this.room.fx('sfx', { name: 'sting' });
    await this.sayText('SURPRISE WITNESS! The court calls ' + witness + '!', { mood: 'shock' });
    const wres = await this.collect({
      duration: 50,
      screen: (id) => {
        if (id === P) return { type: 'text', title: 'WITNESS TESTIMONY', prompt: 'You coached ' + witness + '. Write what they testify AGAINST ' + this.name(A) + ':', placeholder: 'I saw her...', max: 120 };
        if (id === D) return { type: 'text', title: 'WITNESS TESTIMONY', prompt: 'You bribed ' + witness + '. Write what they say to SAVE ' + this.name(A) + ':', placeholder: 'She was with me...', max: 120 };
        if (id === A) return { type: 'text', title: 'OBJECTION!', prompt: objPrompt, placeholder: 'This witness is...', max: 100 };
        return { type: 'text', title: 'HECKLE THE WITNESS', prompt: 'Shout something at ' + witness + ' from the gallery:', placeholder: 'Liar!', max: 100 };
      },
      fallback: () => ({ text: '' }),
    });
    const testi = { P: clean(wres[P] && wres[P].text, 120) || 'I don\'t remember anything. I was drunk.', D: clean(wres[D] && wres[D].text, 120) || 'She is a saint. A dumb saint.', obj: clean(wres[A] && wres[A].text, 100), heckles: W.map((id) => ({ id, text: clean(wres[id] && wres[id].text, 100) })).filter((h) => h.text) };
    addLine(P, 'P', witness + ' (for the prosecution)', testi.P);
    addLine(D, 'D', witness + ' (for the defense)', testi.D);
    if (testi.obj) addLine(A, 'D', 'Objection', testi.obj);
    for (const h of testi.heckles) addLine(h.id, 'X', 'Heckle', h.text);
    this.setView({ phase: 'witnessShow', case: k, testi, step: 0 });
    this.waitAll('THE WITNESS SPEAKS', 'Watch the TV. Pretend to be shocked.');
    await this.wait(800);
    this.patch({ step: 1 }); this.room.fx('sfx', { name: 'card' }); await this.wait(5000);
    this.patch({ step: 2 }); this.room.fx('sfx', { name: 'card' }); await this.wait(5000);
    if (testi.obj) { this.patch({ step: 3 }); this.room.fx('sfx', { name: 'objection' }); await this.say('guiltyLines'); }
    await this.wait(1500);
    // ---- cross-examination ----
    this.setView({ phase: 'cross', case: k });
    await this.sayText('Cross-examination! Lawyers, write one question for ' + this.name(A) + '. Make it hurt.', { mood: 'evil' });
    const q = await this.collect({
      duration: 35,
      screen: (id) => {
        if (id === P || id === D) return { type: 'text', title: 'CROSS-EXAMINE', prompt: 'Write ONE question for ' + this.name(A) + '. ' + (id === P ? 'Trap her.' : 'Toss her a softball. Or don\'t.'), placeholder: 'Isn\'t it true that...', max: 110 };
        if (id === A) return { type: 'choice', title: 'ENTER YOUR PLEA', prompt: 'Choose your plea. It changes your payout.', options: C.pleas };
        return { type: 'choice', title: 'GALLERY BET', prompt: 'Bet on the verdict. Right = 200 pts.', options: [{ id: 'guilty', label: 'GUILTY' }, { id: 'innocent', label: 'NOT GUILTY' }] };
      },
      fallback: (id) => (id === A ? { choice: 'innocent' } : id === P || id === D ? { text: id === P ? 'Why are you like this?' : 'Are you, in fact, innocent?' } : { choice: 'guilty' }),
    });
    const qs = [{ from: P, text: clean(q[P] && q[P].text, 110) || 'Why are you like this?' }, { from: D, text: clean(q[D] && q[D].text, 110) || 'Are you innocent?' }];
    const plea = (q[A] && q[A].choice) || 'innocent';
    const bets = W.map((id) => ({ id, bet: (q[id] && q[id].choice) || 'guilty' }));
    if (plea === 'sexy') this.stat(A, 'delusion');
    // accused answers under pressure; lawyers write closing statements meanwhile
    this.setView({ phase: 'answer', case: k, qs, plea });
    this.room.fx('sfx', { name: 'tension' });
    const ans = await this.collect({
      duration: 50,
      screen: (id) => {
        if (id === A) return { type: 'multiText', title: 'ON THE STAND', prompt: 'Answer both questions. Fast. Under oath-ish.', fields: qs.map((x, i) => ({ id: 'a' + i, label: this.name(x.from) + ' asks: ' + x.text, placeholder: 'Answer...', max: 110 })) };
        if (id === P || id === D) return { type: 'text', title: 'CLOSING STATEMENT', prompt: 'One devastating closing line to the jury:', placeholder: id === P ? 'Ladies and gentlemen, she is clearly...' : 'If the thong doesn\'t fit...', max: 120 };
        return { type: 'wait', title: 'WATCH HER SWEAT', text: this.name(A) + ' is on the stand. Judge her silently.' };
      },
      fallback: (id) => (id === A ? { a0: '', a1: '' } : { text: '' }),
    });
    const answers = [clean(ans[A] && ans[A].a0, 110) || '*sweats in silence*', clean(ans[A] && ans[A].a1, 110) || '*stares at the floor*'];
    const closing = { P: clean(ans[P] && ans[P].text, 120), D: clean(ans[D] && ans[D].text, 120) };
    addLine(A, 'D', 'Answer to ' + this.name(P), answers[0]);
    addLine(A, 'D', 'Answer to ' + this.name(D), answers[1]);
    if (closing.P) addLine(P, 'P', 'Closing statement', closing.P);
    if (closing.D) addLine(D, 'D', 'Closing statement', closing.D);
    this.setView({ phase: 'crossShow', case: k, qs, answers, closing, step: 0, plea });
    this.waitAll('CROSS-EXAMINATION', 'The TV is showing her answers. Witness the carnage.');
    for (let s = 1; s <= 4; s++) { this.patch({ step: s }); this.room.fx('sfx', { name: 'card' }); await this.wait(s % 2 ? 3200 : 4200); if (s === 2 && chance(0.6)) await this.say('guiltyLines'); }
    // ---- plot twist ----
    const twist = drawUnique(this.room.used, 'twists', C.twists);
    this.setView({ phase: 'twist', case: k, twist });
    this.room.fx('sfx', { name: 'twist' });
    await this.say('surprise');
    await this.sayText(twist.title + '! ' + twist.text, { mood: 'evil' });
    // ---- jury laugh vote ----
    this.setView({ phase: 'jury', case: k, count: lines.length });
    const votes = await this.collect({
      duration: 40,
      screen: (id) => ({ type: 'multiVote', title: 'THE JURY', prompt: 'Pick up to 2 lines that made you laugh. You can\'t pick your own.', max: 2, options: lines.filter((l) => l.author !== id).map((l) => ({ id: l.lid, label: l.text, sub: l.label })) }),
      fallback: () => ({ picks: [] }),
    });
    const laughs = {}; for (const l of lines) laughs[l.lid] = 0;
    for (const [id, v] of Object.entries(votes)) for (const lid of (v && v.picks) || []) { const l = lines.find((x) => x.lid === lid); if (l && l.author !== id && laughs[lid] != null) laughs[lid]++; }
    const authorLaughs = {};
    for (const l of lines) {
      const n = laughs[l.lid];
      if (n) { authorLaughs[l.author] = (authorLaughs[l.author] || 0) + n; this.stat(l.author, 'laughs', n); this.bestLine(l.author, l.text, n); }
    }
    for (const [id, n] of Object.entries(authorLaughs)) this.add(id, n * 120, n + ' laughs');
    let pSide = lines.filter((l) => l.side === 'P').reduce((s, l) => s + laughs[l.lid], 0);
    let dSide = lines.filter((l) => l.side === 'D').reduce((s, l) => s + laughs[l.lid], 0);
    const fx = twist.fx;
    pSide = pSide * (fx.pMul || 1) + (fx.pAdd || 0);
    dSide = dSide * (fx.dMul || 1) + (fx.dAdd || 0);
    let guilty = pSide > dSide ? true : pSide < dSide ? false : chance(0.5);
    let reason = pSide === dSide ? 'It was a tie, so I decided based on vibes. Bad vibes.' : '';
    if (fx.coin) { guilty = chance(0.5); reason = 'I flipped a coin. I ate the Twix.'; }
    const top = lines.slice().sort((a, b) => laughs[b.lid] - laughs[a.lid]).slice(0, 3).filter((l) => laughs[l.lid] > 0).map((l) => ({ ...l, n: laughs[l.lid] }));
    // ---- verdict ----
    this.setView({ phase: 'verdict', case: k, stage: 'deliberate', pSide, dSide, top, twist });
    this.waitAll('THE VERDICT', 'Judge Nithin is deliberating. And by deliberating, I mean napping.');
    this.room.fx('sfx', { name: 'drumroll' });
    await this.wait(3600);
    this.patch({ stage: 'reveal', guilty, reason });
    this.room.fx('sfx', { name: 'gavel' });
    this.room.fx('confetti', { small: true });
    await this.say(guilty ? 'guiltyVerdictGuilty' : 'guiltyVerdictInnocent', { name: this.name(A) });
    if (reason) await this.sayText(reason, { mood: 'bored' });
    const mult = fx.double ? 2 : 1;
    if (fx.mistrial) { for (const id of [A, P, D]) this.add(id, 200, 'Mistrial sympathy'); }
    else if (guilty) {
      this.add(P, 500 * mult, 'Won the case'); this.fact(P, 'got ' + this.name(A) + ' convicted of ' + crime.toLowerCase());
      this.stat(D, 'fails'); this.stat(A, 'caught');
      this.fact(A, 'was found guilty of ' + crime.toLowerCase());
      if (plea === 'sexy') this.add(A, 300, 'Guilty, but sexy');
      if (fx.twin) this.add(A, 250, 'Evil twin did it');
    } else {
      this.add(D, 400 * mult, 'Won the case'); this.add(A, 400 * mult, 'Walked free');
      this.stat(P, 'fails'); this.stat(A, 'lies');
      this.fact(A, 'somehow got away with ' + crime.toLowerCase());
      if (plea === 'insane') this.add(A, 200, 'Insanity worked');
    }
    if (fx.contempt) { this.add(P, -100, 'Contempt of court'); this.add(D, -100, 'Contempt of court'); }
    for (const b of bets) { const right = (b.bet === 'guilty') === guilty; if (right) this.add(b.id, 200, 'Called the verdict'); else this.stat(b.id, 'fails'); }
    await this.wait(2000);
    this.setView({ phase: 'caseEnd', case: k, standings: this.standings(), guilty });
    await this.stateRoast();
    await this.wait(2500);
  }
}
module.exports = Guilty;
