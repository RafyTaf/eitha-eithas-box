const { uid, pick, chance, clean, randInt } = require('./util');
const Dialogue = require('./dialogue');
const { runResults } = require('./results');
const GAMES = require('./games');

const KNOWN = { carly: '#ff2fa6', emily: '#33d6ff', sophie: '#ffc93c' };
const GENERIC = [
  { key: 'g1', color: '#a35bff' }, { key: 'g2', color: '#7dff5a' }, { key: 'g3', color: '#ff8a2a' },
  { key: 'g4', color: '#ff4d6d' }, { key: 'g5', color: '#2affc5' }, { key: 'g6', color: '#f4f4ff' },
  { key: 'g7', color: '#ffd84d' }, { key: 'g8', color: '#4d7dff' },
];
const ALIASES = { carly: 'carly', carls: 'carly', car: 'carly', emily: 'emily', em: 'emily', emmy: 'emily', em1ly: 'emily', sophie: 'sophie', soph: 'sophie', sophi: 'sophie' };
const MAX_PLAYERS = 8;
const MIN_PLAYERS = Number(process.env.MIN_PLAYERS || 3);

class Room {
  constructor(io, code, joinBase) {
    this.io = io; this.code = code; this.joinBase = joinBase;
    this.T = Number(process.env.TIME_SCALE || 1);
    this.hostToken = uid(16);
    this.players = [];
    this.scene = 'lobby';
    this.game = null; this.gameId = null; this.lastGameId = null;
    this.dialogue = new Dialogue(this);
    this.used = {};
    this.wins = {};
    this._slobber = {};
    this.created = Date.now(); this.lastActivity = Date.now();
    this._flushT = null;
    this.toyCooldown = 0;
    this.ambientT = setInterval(() => this.ambient(), 4500 * Math.max(this.T, 0.2));
    this.greeted = false;
    this.images = new Map();
  }
  get joinUrl() { return this.joinBase + '/?room=' + this.code; }
  player(id) { return this.players.find((p) => p.id === id); }
  vipId() { const v = this.players.find((p) => p.vip && p.connected) || this.players.find((p) => p.connected) || this.players[0]; return v ? v.id : null; }
  activePlayers() { return this.players.filter((p) => !p.spectator); }

  // ---------- joining ----------
  join(socket, { name, token }) {
    this.lastActivity = Date.now();
    let p = token ? this.players.find((x) => x.token === token) : null;
    if (p) {
      p.socketId = socket.id; p.connected = true;
      socket.join(this.code + ':players');
      this.fx('sfx', { name: 'rejoin' });
      this.update();
      if (this.game) this.game.onDisconnect();
      return { ok: true, player: p };
    }
    name = clean(name, 14).replace(/[^\p{L}\p{N} '.-]/gu, '');
    if (!name) return { ok: false, error: 'Type a name, genius.' };
    if (this.players.length >= MAX_PLAYERS) return { ok: false, error: 'Room is full (8 max). Go cry.' };
    if (this.players.some((x) => x.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: 'Someone already took that name.' };
    const norm = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const alias = ALIASES[norm];
    let key, color;
    if (alias && !this.players.some((x) => x.key === alias)) { key = alias; color = KNOWN[alias]; }
    else { const g = GENERIC.find((g) => !this.players.some((x) => x.key === g.key)) || GENERIC[0]; key = g.key; color = g.color; }
    p = { id: uid(6), token: uid(16), name, key, color, connected: true, socketId: socket.id, vip: !this.players.some((x) => x.vip), spectator: !!this.game, joinedAt: Date.now() };
    this.players.push(p);
    socket.join(this.code + ':players');
    this.fx('join', { id: p.id });
    this.fx('sfx', { name: 'join' });
    if (this.scene === 'lobby') this.dialogue.say('join', { name: p.name }, { priority: 0 });
    this.update();
    return { ok: true, player: p };
  }
  disconnect(socketId) {
    const p = this.players.find((x) => x.socketId === socketId);
    if (!p) return;
    p.connected = false;
    if (this.scene === 'lobby' && !this.game) {
      // in lobby, drop players that leave for good after a grace period
      setTimeout(() => {
        if (!p.connected && this.scene === 'lobby') {
          this.players = this.players.filter((x) => x !== p);
          if (p.vip && this.players[0]) this.players[0].vip = true;
          this.update();
        }
      }, 45000);
    }
    if (p.vip) { const next = this.players.find((x) => x.connected && x !== p); if (next) { p.vip = false; next.vip = true; } }
    if (this.game) this.game.onDisconnect();
    this.update();
  }
  slobber(id, ms) { this._slobber[id] = Date.now() + ms; this.update(); setTimeout(() => this.update(), ms + 50); }
  sessionWin(id) { this.wins[id] = (this.wins[id] || 0) + 1; }

  // ---------- views ----------
  publicPlayers() {
    const g = this.game;
    return this.players.map((p) => ({ id: p.id, name: p.name, key: p.key, color: p.color, connected: p.connected, vip: p.vip, spectator: g ? !g.ids.includes(p.id) : false, score: g && g.score[p.id] != null ? g.score[p.id] : null, wins: this.wins[p.id] || 0 }));
  }
  hostView() {
    return { scene: this.scene, code: this.code, joinUrl: this.joinUrl, players: this.publicPlayers(), gameId: this.gameId, lastGameId: this.lastGameId, games: GAMES.meta, view: this.game ? this.game.view : null, unit: this.game ? this.game.unit : 'pts', bowl: this.game ? this.game.potatoBowl : 0, now: Date.now(), minPlayers: MIN_PLAYERS, T: this.T || 1 };
  }
  phoneView(p) {
    let screen;
    const g = this.game;
    if (g && g.phones[p.id]) screen = g.phones[p.id];
    else if (g) screen = { key: 'spectate', type: 'wait', title: 'NEXT GAME', text: 'A game is already running. You\'re in the next one. Heckle from the couch.' };
    else if (this.scene === 'menu') screen = p.vip ? { key: 'menu', type: 'menu', games: GAMES.meta } : { key: 'menuwait', type: 'wait', title: 'PICKING A GAME', text: this.vipName() + ' is picking the game. Blame her.', mood: 'smug' };
    else screen = { key: 'lobby', type: 'lobby', vip: p.vip, count: this.players.filter((x) => x.connected).length, min: MIN_PLAYERS };
    return { scene: this.scene, code: this.code, me: { id: p.id, name: p.name, key: p.key, color: p.color, vip: p.vip, score: g && g.score[p.id] != null ? g.score[p.id] : null, wins: this.wins[p.id] || 0 }, gameId: this.gameId, unit: g ? g.unit : 'pts', screen, slobber: (this._slobber[p.id] || 0) > Date.now(), players: this.publicPlayers(), now: Date.now(), T: this.T || 1 };
  }
  vipName() { const v = this.player(this.vipId()); return v ? v.name : 'The VIP'; }
  update() {
    if (this._flushT) return;
    this._flushT = setTimeout(() => { this._flushT = null; this.flush(); }, 25);
  }
  flush() {
    this.io.to(this.code + ':host').emit('view', this.hostView());
    for (const p of this.players) if (p.connected && p.socketId) this.io.to(p.socketId).emit('view', this.phoneView(p));
  }
  fx(type, data = {}) { this.io.to(this.code + ':host').emit('fx', { type, ...data, t: Date.now() }); if (type === 'score') { const p = this.player(data.id); if (p && p.socketId) this.io.to(p.socketId).emit('fx', { type, ...data }); } }

  // ---------- flow ----------
  async startGame(gameId) {
    const G = GAMES.byId[gameId];
    if (!G) return;
    if (this.game) { this.game.abort(); this.game = null; }
    for (const p of this.players) p.spectator = !p.connected;
    let ids = this.players.filter((p) => p.connected).map((p) => p.id);
    if (ids.length < Math.min(MIN_PLAYERS, 2)) return;
    const game = new G(this, ids);
    this.game = game; this.gameId = gameId; this.lastGameId = gameId; this.scene = 'game';
    this.fx('music', { track: gameId });
    this.fx('transition', { to: gameId });
    this.update();
    let next = 'menu';
    try {
      await game.wait(1400);
      await game.run();
      next = await runResults(this, game);
    } catch (e) {
      if (!(e && e.abort)) { console.error('[game error]', gameId, e); next = 'menu'; }
      else return; // aborted elsewhere; caller handles navigation
    }
    if (this.game !== game) return;
    game.abort();
    this.game = null;
    if (next === 'rematch') return this.startGame(gameId);
    if (next === 'lobby') this.toLobby(); else this.toMenu();
  }
  toMenu() {
    if (this.game) { this.game.abort(); this.game = null; }
    this.scene = 'menu'; this.gameId = null;
    this.fx('music', { track: 'menu' }); this.fx('transition', { to: 'menu' });
    this.dialogue.say('menu', {}, { priority: 0 });
    this.update();
  }
  toLobby() {
    if (this.game) { this.game.abort(); this.game = null; }
    this.scene = 'lobby'; this.gameId = null;
    this.fx('music', { track: 'lobby' }); this.fx('transition', { to: 'lobby' });
    this.update();
  }

  // ---------- inputs ----------
  input(p, data) {
    this.lastActivity = Date.now();
    if (!data || typeof data !== 'object') return;
    if (data.t === 'wiped') { this._slobber[p.id] = 0; this.update(); return; }
    if (data.t === 'toy') return this.toy(p, data.toy);
    if (!this.game) {
      if (this.scene === 'lobby' && data.t === 'start' && p.vip) return this.tryStart();
      if (this.scene === 'menu' && data.t === 'pick' && p.vip) return this.startGame(data.game);
      if (this.scene === 'menu' && data.t === 'back' && p.vip) return this.toLobby();
      return;
    }
    this.game.input(p.id, data);
  }
  hostAction(a) {
    this.lastActivity = Date.now();
    if (!a) return;
    if (a.t === 'start' && this.scene === 'lobby') return this.tryStart(true);
    if (a.t === 'pick' && this.scene === 'menu') return this.startGame(a.game);
    if (a.t === 'quit') return this.toMenu();
    if (a.t === 'lobby') return this.toLobby();
    if (a.t === 'end' && this.game) return this.game.hostInput({ choice: a.choice });
    if (a.t === 'greet' && !this.greeted) { this.greeted = true; this.dialogue.say('welcome', {}, {}); }
  }
  tryStart(fromHost) {
    const n = this.players.filter((p) => p.connected).length;
    if (n < MIN_PLAYERS) { this.dialogue.say(null, {}, { text: 'I need at least ' + MIN_PLAYERS + ' players. Go find more friends. Oh wait, you don\'t have any.', mood: 'angry' }); return; }
    this.toMenu();
  }
  toy(p, toy) {
    const now = Date.now();
    if (now < this.toyCooldown) return;
    this.toyCooldown = now + 2500;
    if (toy === 'pet') { this.fx('potato', { action: 'wag' }); this.fx('sfx', { name: 'bark' }); this.fx('toast', { text: p.name + ' pet Potato', id: p.id }); }
    else if (toy === 'poke' && now > this.dialogue.busyUntil) { this.fx('nithin', { action: 'poked' }); this.dialogue.say(pick([p.key, 'generic', 'daniella']).replace(/^g\d$/, 'generic'), {}, { priority: 0 }); }
  }
  // Random chatter to keep the room alive during long typing phases and in the lobby
  ambient() {
    const now = Date.now();
    if (now < this.dialogue.busyUntil + 2500 * this.T) return;
    const g = this.game;
    if (g && g.collecting && !g.view.quiet) {
      if (!chance(0.28)) return;
      const r = Math.random();
      if (r < 0.55) this.dialogue.ambient(g.ids.map((id) => g.name(id)));
      else if (r < 0.75) this.dialogue.stateLine(g.stateVars());
      else if (r < 0.88) { this.fx('potato', { action: 'interrupt' }); this.dialogue.argue(); }
      else { this.fx('potato', { action: 'bark' }); this.dialogue.potato('interrupt'); setTimeout(() => this.dialogue.say('potatoInterrupt'), 2600 * this.T); }
    } else if (!g && this.scene === 'lobby' && this.greeted && chance(0.12) && now - this.lastActivity > 15000) {
      this.dialogue.say(chance(0.6) ? 'lobbyIdle' : 'daniella', {}, { priority: 0 });
    }
  }
  destroy() { clearInterval(this.ambientT); if (this.game) this.game.abort(); }
}
module.exports = Room;
