const Game = require('./base');
const C = require('../content/undercover');
const { pick, shuffle, chance, drawUnique, clean } = require('../util');
const { potatoEvent } = require('../potato');

class Undercover extends Game {
  static id = 'under';
  async run() {
    await this.intro({ title: 'UNDERCOVER BITCH', tagline: 'One of you is lying. Find her.', cat: 'underIntro', rules: ['Everyone gets a secret word. Two of you share it.', 'The Undercover Bitch gets a DIFFERENT word. She knows it. You don\'t.', 'Give clues, interrogate, accuse. Then the dramatic reveal.'] });
    const order = shuffle(this.ids);
    const rounds = Math.min(order.length, 4);
    for (let r = 0; r < rounds; r++) { this.round = r + 1; await this.roundOf(r, rounds, order[r]); if (r < rounds - 1 && chance(0.5)) await potatoEvent(this, { kinds: ['steal', 'bonus', 'fetch', 'argue', 'slobber'] }); }
  }
  async roundOf(r, total, U) {
    const pair = drawUnique(this.room.used, 'pairs', C.pairs);
    const flip = chance(0.5);
    const civWord = flip ? pair[1] : pair[0];
    const undWord = flip ? pair[0] : pair[1];
    const civs = this.ids.filter((id) => id !== U);
    const clues = {}; const history = [];
    const base = { n: r + 1, total };
    // secret reveal
    this.setView({ phase: 'secret', ...base });
    this.room.fx('sfx', { name: 'spy' });
    await this.sayText('Round ' + (r + 1) + '. Check your phones. Cover them. Somebody here is a lying little rat.', { mood: 'evil', nowait: true });
    await this.collect({ duration: 15, hurry: false, screen: (id) => (id === U
      ? { type: 'secret', role: 'UNDERCOVER BITCH', title: 'YOU ARE UNDERCOVER', text: 'Your word: ' + undWord.toUpperCase() + '. The others have a SIMILAR but different word. Blend in. Don\'t get caught.', word: undWord, color: '#ff2fa6', button: 'I WAS BORN TO LIE' }
      : { type: 'secret', role: 'CIVILIAN', title: 'YOUR SECRET WORD', text: 'Your word: ' + civWord.toUpperCase() + '. One player has a different word. Find the Undercover Bitch.', word: civWord, color: '#33d6ff', button: 'TRUST NO ONE' }) });
    const wordOf = (id) => (id === U ? undWord : civWord);
    const hint = (id) => ({ word: wordOf(id), undercover: id === U });
    // clue round 1
    const clueRound = async (n) => {
      this.setView({ phase: 'clue', ...base, clueN: n, history });
      const res = await this.collect({ duration: 35, screen: (id) => ({ type: 'text', title: 'CLUE ' + n, prompt: 'Give a short clue about your word (' + wordOf(id).toUpperCase() + '). Too obvious and the rat copies you. Too vague and you look guilty.', placeholder: 'One or two words', max: 28, ...hint(id), banned: [wordOf(id)] }), fallback: () => ({ text: '' }) });
      const out = {};
      for (const id of this.ids) {
        let t = clean(res[id] && res[id].text, 28);
        if (t && t.toLowerCase().includes(wordOf(id).toLowerCase())) { t = '[REDACTED - said the word, idiot]'; this.stat(id, 'fails'); }
        out[id] = t || '...nothing. Suspicious.';
        if (!res[id] || res[id]._timeout || !res[id].text) this.stat(id, 'timeouts', 0);
      }
      history.push({ kind: 'clue', n, clues: out });
      this.setView({ phase: 'clueShow', ...base, clueN: n, clues: out, history });
      this.waitAll('CLUES', 'Look at the TV. Who\'s full of it?', { mood: 'spy' });
      this.room.fx('sfx', { name: 'card' });
      await this.wait(1500 + this.ids.length * 900);
      await this.say('underLines');
      await this.wait(1500);
    };
    await clueRound(1);
    // interrogation: ring
    const ring = shuffle(this.ids);
    const asks = {}; for (let i = 0; i < ring.length; i++) asks[ring[i]] = ring[(i + 1) % ring.length];
    this.setView({ phase: 'interrogate', ...base, asks, history });
    await this.say('underLines');
    const qres = await this.collect({ duration: 35, screen: (id) => ({ type: 'text', title: 'INTERROGATE', prompt: 'Ask ' + this.name(asks[id]) + ' a question about her word. Make her sweat.', placeholder: pick(C.questionIdeas), suggestions: shuffle(C.questionIdeas).slice(0, 3), max: 90, ...hint(id) }), fallback: () => ({ text: '' }) });
    const qs = {}; for (const id of this.ids) qs[id] = clean(qres[id] && qres[id].text, 90) || pick(C.questionIdeas);
    const askerOf = (id) => this.ids.find((x) => asks[x] === id);
    this.setView({ phase: 'answer', ...base, asks, qs, history });
    const ares = await this.collect({ duration: 35, screen: (id) => ({ type: 'text', title: 'YOU\'RE BEING INTERROGATED', prompt: this.name(askerOf(id)) + ' asks: "' + qs[askerOf(id)] + '"', placeholder: 'Answer without exposing yourself...', max: 90, ...hint(id) }), fallback: () => ({ text: '' }) });
    const qa = this.ids.map((id) => ({ from: askerOf(id), to: id, q: qs[askerOf(id)], a: clean(ares[id] && ares[id].text, 90) || '*panics silently*' }));
    history.push({ kind: 'qa', qa });
    this.setView({ phase: 'qaShow', ...base, qa, step: 0, history });
    this.waitAll('INTERROGATION', 'Answers are on the TV. Read her body language.', { mood: 'spy' });
    for (let i = 1; i <= qa.length; i++) { this.patch({ step: i }); this.room.fx('sfx', { name: 'card' }); await this.wait(4200); }
    await this.say('underLines');
    await clueRound(2);
    // accusation
    this.setView({ phase: 'accuse', ...base, history });
    this.room.fx('sfx', { name: 'tension' });
    await this.sayText('Time to accuse. Who is the Undercover Bitch? If you\'re the rat, frame somebody.', { mood: 'evil', nowait: true });
    const vres = await this.collect({ duration: 30, screen: (id) => ({ type: 'choice', title: 'ACCUSE', prompt: id === U ? 'Frame someone. Vote for whoever you want blamed.' : 'Who is the Undercover Bitch?', options: this.others(id).map((o) => ({ id: o, label: this.name(o), pid: o })), ...hint(id) }), fallback: (id) => ({ choice: pick(this.others(id)) }) });
    const tally = {}; for (const id of this.ids) tally[id] = 0;
    const votes = {};
    for (const id of this.ids) { const c = vres[id] && vres[id].choice; if (c && c !== id && tally[c] != null) { tally[c]++; votes[id] = c; } }
    const max = Math.max(...Object.values(tally));
    const tied = this.ids.filter((id) => tally[id] === max);
    const accused = pick(tied);
    this.setView({ phase: 'reveal', ...base, stage: 'votes', votes, tally, accused, tie: tied.length > 1, history });
    this.waitAll('THE REVEAL', 'Look at the TV. Somebody is about to get exposed.', { mood: 'shock' });
    this.room.fx('sfx', { name: 'drumroll' });
    await this.wait(3500);
    if (tied.length > 1) await this.sayText('It\'s a tie. So I\'m picking ' + this.name(accused) + '. Because I can.', { mood: 'evil' });
    this.patch({ stage: 'accused' });
    await this.sayText(this.name(accused) + ', step into the light.', { mood: 'evil' });
    await this.wait(1500);
    const caught = accused === U;
    this.patch({ stage: 'truth', caught, U, civWord, undWord });
    this.room.fx('sfx', { name: caught ? 'busted' : 'sting' });
    this.room.fx('confetti', { small: true });
    let lastChance = null;
    if (caught) {
      this.stat(U, 'caught'); this.fact(U, 'got caught being the Undercover Bitch');
      await this.say('underCaught', { name: this.name(U) });
      // last chance: guess the civilian word
      const decoys = shuffle(C.pairs.filter((p) => p !== pair).map((p) => pick(p))).slice(0, 2);
      const opts = shuffle([civWord, ...decoys, undWord + ' (your own word, dummy)']).map((w) => ({ id: w, label: w }));
      this.patch({ stage: 'lastChance' });
      await this.sayText(this.name(U) + ', one last chance. Guess their word and you steal the round.', { mood: 'smug', nowait: true });
      const g = await this.collect({ ids: [U], duration: 20, hurry: false, screen: { type: 'choice', title: 'LAST CHANCE', prompt: 'What was everyone else\'s word?', options: opts }, fallback: () => ({ choice: null }) });
      lastChance = g[U] && g[U].choice === civWord;
      this.patch({ stage: 'lastResult', lastChance, guess: g[U] && g[U].choice });
      this.room.fx('sfx', { name: lastChance ? 'boom' : 'wrong' });
      if (lastChance) { this.add(U, 500, 'Guessed the word'); this.stat(U, 'lies'); await this.sayText('She guessed it. ' + civWord + '. Snake behavior. I hate that it worked.', { mood: 'shock' }); }
      else { for (const id of civs) if (votes[id] === U) this.add(id, 300, 'Caught the rat'); for (const id of civs) this.add(id, 150, 'Civilians win'); await this.sayText('Wrong! The word was ' + civWord + '. Back in your cage, rat.', { mood: 'laugh' }); }
    } else {
      this.add(U, 800, 'Got away with it'); this.stat(U, 'lies'); this.stat(U, 'betrayals');
      this.fact(U, 'lied to everyone\'s faces as the Undercover Bitch and got away with it');
      this.stat(accused, 'fails');
      this.fact(accused, 'got wrongly accused by her own friends');
      await this.say('underWrongAccused', { name: this.name(accused) });
      await this.say('underEscaped', { name: this.name(U) });
    }
    for (const id of civs) { if (votes[id] === U) this.add(id, 200, 'Voted right'); else this.stat(id, 'fails'); }
    if (votes[U] && !caught) this.stat(U, 'delusion');
    this.setView({ phase: 'roundEnd', ...base, standings: this.standings(), U, civWord, undWord, caught, lastChance });
    await this.stateRoast();
    await this.wait(2500);
  }
}
module.exports = Undercover;
