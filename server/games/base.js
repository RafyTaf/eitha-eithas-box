const { uid, pick, chance, shuffle, randInt } = require('../util');
class Abort extends Error { constructor() { super('aborted'); this.abort = true; } }

class Game {
  constructor(room, ids) {
    this.room = room;
    this.T = room.T;
    this.ids = ids.slice();
    this.score = {}; this.stats = {}; this.facts = {}; this.best = {};
    for (const id of this.ids) { this.score[id] = 0; this.stats[id] = {}; this.facts[id] = []; }
    this.view = { phase: 'intro', key: uid() };
    this.phones = {};
    this.aborted = false;
    this._waiters = new Set();
    this.collecting = null;
    this.live = null;
    this.unit = 'pts';
    this.round = 0;
    this.potatoBowl = 0;
  }
  get id() { return this.constructor.id; }
  P(id) { return this.room.player(id); }
  name(id) { const p = this.P(id); return p ? p.name : '???'; }
  others(id) { return this.ids.filter((x) => x !== id); }
  connected(id) { const p = this.P(id); return !!(p && p.connected); }

  // ---- view helpers ----
  setView(v) { this.view = { key: uid(), ...v }; this.room.update(); }
  patch(p) { Object.assign(this.view, p); this.room.update(); }
  phone(id, s) { this.phones[id] = { key: uid(), ...s }; this.room.update(); }
  allPhones(fn) { for (const id of this.ids) { const s = fn(id); if (s) this.phones[id] = { key: uid(), ...s }; } this.room.update(); }
  waitAll(title, text, extra = {}) { this.allPhones(() => ({ type: 'wait', title, text, ...extra })); }

  // ---- timing ----
  wait(ms) {
    return new Promise((resolve, reject) => {
      if (this.aborted) return reject(new Abort());
      const w = { reject };
      w.t = setTimeout(() => { this._waiters.delete(w); resolve(); }, Math.max(0, ms * this.T));
      this._waiters.add(w);
    });
  }
  abort() {
    this.aborted = true;
    for (const w of this._waiters) { clearTimeout(w.t); w.reject(new Abort()); }
    this._waiters.clear();
    this.live = null;
    this.collecting = null;
  }
  check() { if (this.aborted) throw new Abort(); }

  // ---- dialogue ----
  async say(cat, vars = {}, opts = {}) {
    this.check();
    const d = this.room.dialogue.say(cat, vars, opts);
    if (!opts.nowait) await this.wait(d + (opts.pad || 250));
  }
  async sayText(text, opts = {}) { return this.say(null, {}, { ...opts, text }); }
  async potatoSays(kind, opts = {}) { this.room.fx('potato', { action: opts.action || 'bark' }); const d = this.room.dialogue.potato(kind, opts); if (!opts.nowait) await this.wait(d + 250); }
  async argue() { const d = this.room.dialogue.argue(); this.room.fx('potato', { action: 'bark' }); await this.wait(d + 300); }
  standings() {
    const arr = this.ids.map((id) => ({ id, name: this.name(id), score: this.score[id] }));
    arr.sort((a, b) => b.score - a.score);
    return arr;
  }
  stateVars() {
    const s = this.standings();
    const fmt = (n) => this.fmt(n);
    return { leader: s[0] && s[0].id, leaderName: s[0] && s[0].name, leaderScore: s[0] && fmt(s[0].score), last: s[s.length - 1] && s[s.length - 1].id, lastName: s[s.length - 1] && s[s.length - 1].name, lastScore: s[s.length - 1] && fmt(s[s.length - 1].score), round: this.round, players: this.ids.length };
  }
  fmt(n) { return this.unit === '$' ? (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US') : Math.round(n).toLocaleString('en-US') + ' pts'; }
  async stateRoast() { const d = this.room.dialogue.stateLine(this.stateVars()); if (d) await this.wait(d + 200); }

  // ---- scoring & stats ----
  add(id, n, reason) {
    if (!(id in this.score)) return;
    n = Math.round(n);
    if (!n) return;
    this.score[id] += n;
    this.room.fx('score', { id, delta: n, reason: reason || '', unit: this.unit });
    this.room.update();
  }
  stat(id, k, n = 1) { if (this.stats[id]) this.stats[id][k] = (this.stats[id][k] || 0) + n; }
  fact(id, text) { if (this.facts[id]) this.facts[id].push(text); }
  bestLine(id, text, votes) { if (!text) return; const b = this.best[id]; if (!b || votes > b.votes) this.best[id] = { text, votes }; }

  // ---- input collection ----
  // screen: object or fn(id) -> screen. Resolves {id: data}. Missing players get fallback(id) or null.
  collect({ ids = this.ids, screen, duration = 30, onInput, isDone, fallback, hurry = true, host = false }) {
    this.check();
    return new Promise((resolve, reject) => {
      const results = {}; const keys = {}; const T = this.T;
      const ms = duration * 1000 * T;
      const deadline = Date.now() + ms;
      for (const id of ids) {
        const s = typeof screen === 'function' ? screen(id) : screen;
        if (!s) continue;
        const key = uid();
        keys[id] = key;
        this.phones[id] = { key, deadline, duration: ms, ...s };
      }
      const targets = Object.keys(keys);
      this.view.deadline = deadline; this.view.duration = ms; this.view.submitted = []; this.view.waitingOn = targets;
      let done = false; let hurryTimer = null;
      const w = { reject: (e) => { done = true; clearTimeout(timer); clearTimeout(hurryTimer); reject(e); } };
      const finish = () => {
        if (done) return; done = true;
        clearTimeout(timer); clearTimeout(hurryTimer); this._waiters.delete(w);
        if (this.collecting === c) this.collecting = null;
        for (const id of targets) if (!(id in results)) { results[id] = fallback ? fallback(id) : null; results[id] && (results[id]._timeout = true); this.stat(id, 'timeouts'); }
        this.view.deadline = null; this.view.waitingOn = [];
        this.room.update();
        resolve(results);
      };
      const checkDone = () => {
        const required = targets.filter((t) => this.connected(t));
        if (isDone ? isDone(results, required) : required.every((t) => t in results)) finish();
      };
      const c = {
        keys, results, host, checkDone, finish,
        handle: (id, data) => {
          if (done) return;
          if (id === '__host') { if (host) { results.__host = data; finish(); } return; }
          if (!(id in keys) || data.k !== keys[id]) return;
          if (onInput) { const r = onInput(id, data, results); if (r === false) return; if (r && r.final === false) { this.room.update(); return; } }
          else { if (id in results) return; results[id] = data; }
          if (!this.view.submitted.includes(id)) {
            this.view.submitted.push(id);
            if (this.view.submitted.length === 1 && targets.length > 1) this.stat(id, 'firsts');
          }
          this.phones[id] = { ...this.phones[id], submitted: true };
          this.room.fx('sfx', { name: 'lock' });
          this.room.update();
          checkDone();
        },
      };
      this.collecting = c;
      this._waiters.add(w);
      const timer = setTimeout(finish, ms);
      if (hurry && duration >= 25 && chance(0.55)) {
        hurryTimer = setTimeout(() => {
          if (!done && Date.now() > this.room.dialogue.busyUntil) {
            const lag = targets.filter((t) => !(t in results));
            if (lag.length && lag.length < targets.length && chance(0.5)) this.room.dialogue.say('tooSlow', { name: this.name(pick(lag)) }, { priority: 0 });
            else this.room.dialogue.say('hurry', {}, { priority: 0 });
          }
        }, ms - 10000 * T);
      }
      this.room.update();
    });
  }
  input(id, data) {
    if (this.live) { try { this.live(id, data); } catch (e) { console.error(e); } }
    if (this.collecting) this.collecting.handle(id, data);
  }
  hostInput(data) { if (this.collecting && this.collecting.host) this.collecting.handle('__host', data); }
  onDisconnect() { if (this.collecting) this.collecting.checkDone(); }

  // ---- shared mini moments ----
  async intro({ title, tagline, cat, rules }) {
    this.setView({ phase: 'intro', title, tagline, rules });
    this.waitAll(title, 'Look at the TV. Prepare to be humiliated.', { mood: 'intro' });
    this.room.fx('sfx', { name: 'whoosh' });
    await this.wait(1200);
    await this.say(cat);
    await this.wait(2500);
  }
  // Fair rotation helper
  rotate(arr, n) { return arr.slice(n % arr.length).concat(arr.slice(0, n % arr.length)); }
}
Game.Abort = Abort;
module.exports = Game;
