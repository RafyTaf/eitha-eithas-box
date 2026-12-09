// Potato's gameplay events: steal, bonus, slobber sabotage, fetch challenge, interrupt-arguments.
const { pick, chance, rand, shuffle } = require('./util');

async function potatoEvent(game, opts = {}) {
  const kinds = opts.kinds || ['steal', 'bonus', 'slobber', 'fetch', 'argue', 'steal', 'fetch'];
  let kind = opts.kind || pick(kinds);
  const savedView = game.view; const savedPhones = { ...game.phones };
  const unitAmt = game.unit === '$' ? 150 : 200;
  const st = game.standings();
  if (kind === 'steal' && (!st.length || st[0].score <= 0)) kind = 'bonus';
  game.room.fx('sfx', { name: 'potatoAlert' });
  if (kind === 'steal') {
    const victim = st[0].id;
    const amt = Math.max(unitAmt, Math.round((st[0].score * 0.15) / 10) * 10);
    const toLast = st.length > 1 && chance(0.5) ? st[st.length - 1].id : null;
    game.setView({ phase: 'potato', potato: { kind: 'steal', target: victim, amount: amt, to: toLast }, unit: game.unit });
    game.phone(victim, { type: 'wait', title: 'ROBBED!', text: 'Potato just stole ' + game.fmt(amt) + ' from you. She has no regrets.', mood: 'lose' });
    game.room.fx('potato', { action: 'steal', target: victim });
    await game.potatoSays('steal', { action: 'sneak' });
    game.add(victim, -amt, 'Potato stole it');
    game.stat(victim, 'robbed');
    if (toLast) { game.add(toLast, amt, 'Potato\'s charity'); game.stat(toLast, 'potatoLove'); }
    else game.potatoBowl += amt;
    game.patch({ done: true });
    await game.say('potatoSteal', { name: game.name(victim) });
  } else if (kind === 'bonus') {
    const pool = st.slice().reverse();
    const target = pool[Math.floor(Math.pow(Math.random(), 1.6) * pool.length)].id;
    const amt = unitAmt + Math.round(rand(0, 2)) * 50;
    game.setView({ phase: 'potato', potato: { kind: 'bonus', target, amount: amt }, unit: game.unit });
    game.room.fx('potato', { action: 'run', target });
    await game.potatoSays('bonus', { action: 'wag' });
    game.add(target, amt, 'Potato bonus');
    game.stat(target, 'potatoLove');
    game.patch({ done: true });
    await game.say('potatoBonus', { name: game.name(target) });
  } else if (kind === 'slobber') {
    const target = pick(game.ids);
    game.setView({ phase: 'potato', potato: { kind: 'slobber', target } });
    game.room.slobber(target, 9000);
    game.room.fx('potato', { action: 'lick', target });
    await game.potatoSays('sabotage', { action: 'bark' });
    game.stat(target, 'slobbered');
    await game.say('sabotaged', { name: game.name(target) });
  } else if (kind === 'fetch') {
    await fetchChallenge(game);
  } else {
    // interrupt + argue
    game.setView({ phase: 'potato', potato: { kind: 'argue' } });
    game.room.fx('potato', { action: 'interrupt' });
    if (chance(0.5)) { await game.argue(); }
    else { await game.potatoSays('interrupt'); await game.say('potatoInterrupt'); }
  }
  await game.wait(600);
  game.view = { ...savedView, key: savedView.key + 'r' };
  game.phones = savedPhones;
  game.room.update();
}

async function fetchChallenge(game) {
  game.setView({ phase: 'potato', potato: { kind: 'fetch', stage: 'ready' } });
  game.room.fx('potato', { action: 'fetch' });
  await game.potatoSays('fetch', { action: 'wag' });
  let goTime = 0;
  const delay = rand(1800, 4200);
  const p = game.collect({
    screen: { type: 'fetch', stage: 'wait', title: 'FETCH!', text: 'Tap the ball the SECOND Potato throws it. Not before.' },
    duration: 9, hurry: false,
    onInput: (id, data, res) => {
      if (id in res) return false;
      if (!goTime) { res[id] = { early: true }; return; }
      res[id] = { t: Date.now() - goTime };
    },
  });
  game.wait(delay).then(() => {
    goTime = Date.now();
    for (const id of game.ids) if (game.phones[id] && game.phones[id].type === 'fetch') game.phones[id].stage = 'go';
    game.patch({ potato: { kind: 'fetch', stage: 'go' } });
    game.room.fx('sfx', { name: 'throw' });
  }).catch(() => {});
  const res = await p;
  const valid = Object.entries(res).filter(([, r]) => r && !r.early && r.t != null).sort((a, b) => a[1].t - b[1].t);
  const early = Object.entries(res).filter(([, r]) => r && r.early).map(([id]) => id);
  const winner = valid[0] && valid[0][0];
  game.patch({ potato: { kind: 'fetch', stage: 'done', winner, early, time: valid[0] && valid[0][1].t } });
  if (winner) { game.add(winner, game.unit === '$' ? 200 : 250, 'Won fetch'); game.stat(winner, 'potatoLove'); }
  for (const id of early) { game.add(id, game.unit === '$' ? -50 : -100, 'Jumped the gun'); game.stat(id, 'fails'); }
  game.room.fx('potato', { action: 'run' });
  if (winner) await game.say('fetchWin', { name: game.name(winner) });
  if (early.length) await game.say('fetchFail', { name: game.name(early[0]) });
  if (!winner && !early.length) await game.sayText('Nobody caught the ball. Potato is ashamed of all of you.');
}

module.exports = { potatoEvent, fetchChallenge };
