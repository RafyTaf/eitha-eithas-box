// End-of-game experience: tally, Potato surprise bonus, podium roasts, awards ceremony, next-step choice.
const { pick, chance, shuffle } = require('./util');

const AWARD_DEFS = [
  { id: 'unhinged', title: 'Most Unhinged Answer', icon: 'unhinged', fromBest: true,
    lines: ['{name} wins Most Unhinged Answer. Somebody check her search history.', '{name}, that answer should be studied by scientists. And the police.'] },
  { id: 'delusion', title: 'Main Character Delusion Award', icon: 'crown', stat: ['delusion', 'firsts'], detail: (v, s) => s === 'firsts' ? 'Locked in first ' + v + ' times. Confidence of a winner, results of a loser.' : 'Delusion level: ' + v,
    lines: ['{name} gets the Main Character Delusion Award. Babe, the camera is not on you.', '{name}, you act like this is your movie. It is a straight-to-DVD disaster.'] },
  { id: 'liability', title: 'Biggest Fucking Liability', icon: 'bomb', stat: ['fails', 'timeouts'], detail: (v, s) => s === 'timeouts' ? 'Ran out of time ' + v + ' times' : v + ' epic failures',
    lines: ['{name}, Biggest Fucking Liability. If you were a bridge, you would collapse.', '{name} is officially the Biggest Fucking Liability. Never bring her to a heist. Or a brunch.'] },
  { id: 'backstab', title: 'Biggest Backstabber', icon: 'knife', stat: ['betrayals'], detail: (v) => v + ' acts of betrayal',
    lines: ['{name} wins Biggest Backstabber. Sleep with one eye open, ladies.', '{name}, Biggest Backstabber. Judas called. He wants tips.'] },
  { id: 'money', title: 'Financially Irresponsible Idiot', icon: 'money', stat: ['wasted'], detail: (v, s, g) => g.fmtDetail ? g.fmtDetail(v) : 'Wasted ' + v,
    lines: ['{name}, Financially Irresponsible Idiot. Your credit score just left the chat.', '{name} wins Financially Irresponsible Idiot. Put her on an allowance.'] },
  { id: 'potato', title: "Potato's Favorite Human", icon: 'paw', stat: ['potatoLove'], randomFallback: true, detail: (v) => v ? 'Spoiled by Potato ' + v + ' times' : 'Potato just likes her smell',
    lines: ["{name} is Potato's Favorite Human. The dog has awful taste.", "Potato's Favorite Human is {name}. Probably because she smells like cheese."] },
  { id: 'least', title: "Nithin's Least Favorite Player", icon: 'tv', winner: true, detail: () => 'Winning is annoying. Stop it.',
    lines: ["And Nithin's Least Favorite Player is {name}. You won, and I hate you for it.", "{name}, Nithin's Least Favorite Player. Winning doesn't make you likable. It makes you a target."] },
];

function computeAwards(game) {
  const out = [];
  const ids = game.ids;
  for (const def of AWARD_DEFS) {
    if (def.fromBest) {
      const cands = ids.filter((id) => game.best[id]).sort((a, b) => game.best[b].votes - game.best[a].votes);
      if (cands.length && game.best[cands[0]].votes > 0) out.push({ id: def.id, title: def.title, icon: def.icon, pid: cands[0], detail: '"' + game.best[cands[0]].text + '"', line: pick(def.lines) });
      continue;
    }
    if (def.winner) { const s = game.standings(); out.push({ id: def.id, title: def.title, icon: def.icon, pid: s[0].id, detail: def.detail(), line: pick(def.lines) }); continue; }
    let found = null;
    for (const s of def.stat) {
      const cands = ids.filter((id) => (game.stats[id][s] || 0) > 0).sort((a, b) => (game.stats[b][s] || 0) - (game.stats[a][s] || 0) || (Math.random() - 0.5));
      if (cands.length) { found = { pid: cands[0], v: game.stats[cands[0]][s], s }; break; }
    }
    if (!found && def.randomFallback) found = { pid: pick(ids), v: 0, s: def.stat[0] };
    if (found) out.push({ id: def.id, title: def.title, icon: def.icon, pid: found.pid, detail: def.detail(found.v, found.s, game), line: pick(def.lines) });
  }
  // keep ceremony tight: up to 6, Nithin's Least Favorite last
  const least = out.find((a) => a.id === 'least');
  let rest = out.filter((a) => a.id !== 'least');
  if (rest.length > 5) rest = shuffle(rest).slice(0, 5);
  const order = ['unhinged', 'delusion', 'liability', 'backstab', 'money', 'potato'];
  rest.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return least ? rest.concat([least]) : rest;
}

async function runResults(room, game) {
  room.scene = 'results';
  const unit = game.unit;
  game.live = null;
  // 1) Tally
  game.setView({ phase: 'tally', results: true, standings: game.standings(), unit });
  game.waitAll('GAME OVER', 'Eyes on the TV for your public humiliation.', { mood: 'results' });
  room.fx('music', { track: 'results' });
  room.fx('sfx', { name: 'drumroll' });
  await game.say('resultsIntro');
  await game.wait(2200);
  // 2) Potato's surprise bonus
  {
    const s = game.standings();
    const pool = s.slice().reverse();
    const target = pool[Math.floor(Math.pow(Math.random(), 1.4) * pool.length)].id;
    const top = Math.max(0, s[0].score);
    const amount = Math.max(unit === '$' ? 250 : 300, Math.round((top * 0.12) / 50) * 50);
    game.setView({ phase: 'potatoBonus', results: true, target, amount, standings: s, unit });
    room.fx('potato', { action: 'run', target });
    await game.potatoSays('bonus', { action: 'wag' });
    game.add(target, amount, "Potato's surprise bonus");
    game.stat(target, 'potatoLove');
    game.patch({ standings: game.standings(), given: true });
    await game.say('potatoBonus', { name: game.name(target) });
    await game.wait(1200);
  }
  // 3) Podium
  const final = game.standings();
  final.forEach((r, i) => { r.rank = i > 0 && final[i - 1].score === r.score ? final[i - 1].rank : i + 1; });
  const winner = final[0].id;
  const roastCat = (i) => (i === 0 ? 'roastFirst' : i === final.length - 1 ? 'roastLast' : 'roastMiddle');
  game.setView({ phase: 'podium', results: true, standings: final, revealed: 0, unit, roasts: {} });
  game.allPhones((id) => { const r = final.find((x) => x.id === id); return { type: 'result', rank: r.rank, score: r.score, unit, total: final.length, mood: r.rank === 1 ? 'win' : r.rank === final.length ? 'lose' : 'shock' }; });
  await game.wait(800);
  const podiumCount = Math.min(3, final.length);
  // Reveal from last place to first. Off-podium players (4th+) are revealed together first.
  if (final.length > 3) {
    game.patch({ revealed: final.length - 3, offPodium: true });
    room.fx('sfx', { name: 'sting' });
    await game.say('roastLast', { name: final[final.length - 1].name });
  }
  for (let i = podiumCount - 1; i >= 0; i--) {
    game.patch({ revealed: final.length - i, spotlight: final[i].id });
    room.fx('sfx', { name: i === 0 ? 'fanfare' : 'sting' });
    if (i === 0) room.fx('confetti', { big: true });
    await game.wait(700);
    const cat = final.length > 3 && i === podiumCount - 1 ? 'roastMiddle' : roastCat(i);
    await game.say(cat, { name: final[i].name });
    const facts = game.facts[final[i].id] || [];
    if (facts.length && chance(0.85)) await game.say('roastFact', { name: final[i].name, fact: pick(facts) });
  }
  room.sessionWin(winner);
  await game.wait(1500);
  // 4) Awards
  const awards = computeAwards(game);
  game.setView({ phase: 'awards', results: true, awards, shown: 0, standings: final, unit });
  await game.say('awards');
  for (let i = 0; i < awards.length; i++) {
    game.patch({ shown: i + 1 });
    room.fx('sfx', { name: 'award' });
    await game.wait(900);
    await game.sayText(awards[i].line.split('{name}').join(game.name(awards[i].pid)), { mood: awards[i].id === 'least' ? 'disgust' : 'smug' });
    await game.wait(900);
  }
  // 5) Final menu
  const vip = room.vipId();
  game.setView({ phase: 'final', results: true, standings: final, awards, unit, gameId: game.id });
  game.allPhones((id) => { const r = final.find((x) => x.id === id); return { type: 'result', rank: r.rank, score: r.score, unit, total: final.length, mood: r.rank === 1 ? 'win' : 'lose', final: true }; });
  room.dialogue.say('endMenu', {}, {});
  const res = await game.collect({
    ids: vip ? [vip] : [], host: true, duration: 900, hurry: false,
    screen: { type: 'choice', title: 'WHAT NOW?', prompt: 'You are the VIP. Decide everyone\'s fate.', options: [
      { id: 'rematch', label: 'REMATCH', sub: 'Same game, fresh humiliation' },
      { id: 'menu', label: 'PICK ANOTHER GAME', sub: 'Six ways to lose' },
      { id: 'lobby', label: 'MAIN MENU', sub: 'Back to the lobby' },
    ] },
    fallback: () => ({ choice: 'menu' }),
    isDone: (r) => Object.keys(r).length > 0,
  });
  const choice = (res.__host && res.__host.choice) || (vip && res[vip] && res[vip].choice) || 'menu';
  return choice;
}

module.exports = { runResults, computeAwards };
