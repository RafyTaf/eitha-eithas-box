// Headless logic simulation: 1 host + N socket.io players play every game to the end.
// Usage: node test/sim.js [players=3] [games=all]   (server must be running with TIME_SCALE small)
const { io } = require('socket.io-client');
const URL = process.env.URL || 'http://localhost:3101';
const N = Number(process.argv[2] || 3);
const GAMES = (process.argv[3] || 'guilty,hell,money,sell,under,heist').split(',');
const NAMES = ['Carly', 'Emily', 'Sophie', 'Daniela', 'Bob', 'Zed', 'Kim', 'Lou'];
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const TINY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
let hostView = null; let errors = []; const seenPhases = {};
function log(...a) { console.log(new Date().toISOString().slice(11, 19), ...a); }
const host = io(URL, { transports: ['websocket'] });
host.on('view', (v) => { hostView = v; if (v.view) { const k = (v.gameId || '-') + ':' + v.view.phase; seenPhases[k] = (seenPhases[k] || 0) + 1; } });
let fxCount = 0; host.on('fx', () => fxCount++);
function respond(sock, v, state) {
  const s = v.screen; if (!s) return;
  if (state.key === s.key && !['bid', 'tap', 'arrows', 'fetch', 'reaction'].includes(s.type)) return;
  const fresh = state.key !== s.key; state.key = s.key;
  const send = (d, delay = 50 + Math.random() * 300) => setTimeout(() => sock.emit('player:input', { k: s.key, ...d }), delay);
  if (s.submitted) return;
  switch (s.type) {
    case 'lobby': if (s.vip && s.count >= N && fresh) send({ t: 'start' }, 300); break;
    case 'menu': if (fresh) send({ t: 'pick', game: state.nextGame() }, 300); break;
    case 'secret': if (fresh) send({ ok: true }); break;
    case 'text': if (fresh) send({ text: rnd(['my ex did it', 'potato', 'I plead the fifth', 'vibes', 'a large goose', 'gym']) + ' ' + Math.floor(Math.random() * 99) }); break;
    case 'evidence': if (fresh) send({ choice: Math.floor(Math.random() * 3), text: 'it proves she is chaos' }); break;
    case 'choiceText': if (fresh) send({ choice: rnd(s.options).id, text: 'I saw it all' }); break;
    case 'choice': if (fresh) send({ choice: rnd(s.options).id }); break;
    case 'multiText': if (fresh) { const d = {}; for (const f of s.fields) d[f.id] = 'answer ' + f.id; send(d); } break;
    case 'multiVote': if (fresh) send({ picks: s.options.slice(0, s.max).map((o) => o.id) }); break;
    case 'twoPick': if (fresh) { const d = {}; for (const g of s.groups) d[g.id] = rnd(g.options).id; send(d); } break;
    case 'draw': if (fresh) send({ image: TINY_PNG }); break;
    case 'allocOne': if (fresh) send({ choice: rnd(s.options).id, amount: Math.floor(s.max / 2 / 50) * 50 }); break;
    case 'alloc': if (fresh) { const d = {}; const each = Math.floor(s.total / s.targets.length / s.step) * s.step; for (const t of s.targets) d[t.id] = each; send({ alloc: d }); } break;
    case 'memory': if (fresh) send({ seq: Array.from({ length: s.len }, () => rnd(s.runes).id) }); break;
    case 'keypad': if (fresh) send({ answers: ['32', '15', '13'] }); break;
    case 'timing': if (fresh) send({ hits: Math.floor(Math.random() * 6), attempts: 5 }); break;
    case 'guard': if (fresh) send({ picks: s.lines.map((l) => rnd(l.options).id) }); break;
    case 'loot': if (fresh) { const p = {}; const a = s.items.slice().sort(() => Math.random() - 0.5).slice(0, 2); for (const it of a) p[it.id] = rnd(['bag', 'pocket']); send({ picks: p }); } break;
    case 'tap': if (fresh) { state.taps = 0; clearInterval(state.ti); state.ti = setInterval(() => { if (state.key !== s.key) return clearInterval(state.ti); state.taps += 1; sock.emit('player:input', { k: s.key, t: 'tap', n: state.taps }); }, 90); } break;
    case 'arrows': if (fresh) { state.ar = 0; clearInterval(state.ai); state.ai = setInterval(() => { if (state.key !== s.key) return clearInterval(state.ai); state.ar += 1; sock.emit('player:input', { k: s.key, t: 'arrow', n: state.ar }); }, 60); } break;
    case 'bid': if (Math.random() < 0.15 && s.leader !== v.me.id && s.cash > s.bid + 25) send({ t: 'bid', amount: s.bid + rnd(s.inc) }, 100); break;
    case 'fetch': case 'reaction': if (s.stage === 'go' && state.tapped !== s.key) { state.tapped = s.key; send({ t: 'go' }, 30 + Math.random() * 100); } else if (fresh && Math.random() < 0.1) send({ t: 'early' }, 10); break;
    case 'result': case 'wait': break;
    default: errors.push('unknown screen ' + s.type);
  }
}
host.emit('host:hello', {}, (r) => {
  log('room', r.code, r.joinUrl);
  let gi = 0; const nextGame = () => GAMES[Math.min(gi++, GAMES.length - 1)];
  const players = [];
  for (let i = 0; i < N; i++) {
    const sock = io(URL, { transports: ['websocket'] });
    const state = { nextGame };
    sock.on('view', (v) => { try { respond(sock, v, state); } catch (e) { errors.push(e.stack); } if (v.screen && v.screen.type === 'choice' && v.screen.title === 'WHAT NOW?' && state.key !== 'done' + gi) { state.key = 'done' + gi; } });
    sock.emit('player:join', { code: r.code, name: NAMES[i] }, (a) => { if (!a.ok) errors.push('join ' + a.error); });
    players.push(sock);
  }
  // Watch progress; when results final screen shows, VIP picks 'menu' -> menu -> next game
  let finished = 0; let lastScene = '';
  const t0 = Date.now();
  const iv = setInterval(() => {
    const v = hostView; if (!v) return;
    const sig = v.scene + ':' + (v.gameId || '') + ':' + (v.view && v.view.phase);
    if (sig !== lastScene) { lastScene = sig; log(sig, v.view && v.view.results ? JSON.stringify(v.view.standings && v.view.standings.map((s) => s.name + '=' + s.score)) : ''); }
    if (v.view && v.view.phase === 'final' && !v._handled) {
      v._handled = true; finished++;
      log('FINISHED', v.gameId, 'awards:', (v.view.awards || []).map((a) => a.title + '->' + (v.players.find((p) => p.id === a.pid) || {}).name).join(' | '));
      if (finished >= GAMES.length) { clearInterval(iv); report(); return; }
      host.emit('host:action', { t: 'end', choice: 'menu' });
    }
    if (Date.now() - t0 > 1000 * 60 * 25) { errors.push('timeout at ' + sig); clearInterval(iv); report(); }
  }, 100);
  function report() {
    log('fx events', fxCount, 'phases', Object.keys(seenPhases).length);
    console.log(Object.keys(seenPhases).sort().join(' '));
    if (errors.length) { console.log('ERRORS', errors.slice(0, 20)); process.exit(1); }
    console.log('SIM OK', finished, 'games');
    process.exit(0);
  }
});
