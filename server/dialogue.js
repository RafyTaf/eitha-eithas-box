// Dialogue system: picks lines with session-wide non-repeat, fills templates, attaches pre-generated voice files.
const fs = require('fs');
const path = require('path');
const NITHIN = require('./content/nithin');
const POTATO = require('./content/potato');
const ARGUE = require('./content/argue');
const { pick, chance, shuffle } = require('./util');

const AUDIO_DIR = path.join(__dirname, '..', 'public', 'audio', 'nithin');
const KNOWN = ['carly', 'emily', 'sophie'];
let manifest = new Set();
function refreshManifest() {
  try { manifest = new Set(fs.readdirSync(AUDIO_DIR).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4))); } catch { manifest = new Set(); }
}
refreshManifest();
setInterval(refreshManifest, 30000).unref();

// Build the flat line table with stable ids
const LINES = {}; // id -> {id, cat, text}
const CATS = {};
for (const [cat, arr] of Object.entries(NITHIN)) {
  CATS[cat] = arr.map((text, i) => { const id = cat + '_' + i; LINES[id] = { id, cat, text }; return id; });
}

const MOODS = {
  generic: 'smug', carly: 'disgust', emily: 'disgust', sophie: 'disgust', daniella: 'smug', nostrovia: 'yell',
  welcome: 'smug', join: 'smug', lobbyIdle: 'bored', menu: 'smug', hurry: 'angry', allIn: 'bored', tooSlow: 'angry',
  lostRound: 'laugh', wonRound: 'disgust', leader: 'disgust', lastPlace: 'laugh', sabotaged: 'laugh', sabotager: 'evil',
  caughtLying: 'laugh', gotAway: 'shock', overbid: 'shock', broke: 'laugh', betrayal: 'evil', trusted: 'bored',
  potatoInterrupt: 'angry', potatoSteal: 'laugh', potatoBonus: 'disgust', fetchWin: 'bored', fetchFail: 'laugh',
  guiltyVerdictGuilty: 'yell', guiltyVerdictInnocent: 'disgust', resultsIntro: 'smug', roastFirst: 'disgust',
  roastMiddle: 'bored', roastLast: 'laugh', roastFact: 'smug', awards: 'smug', surprise: 'evil',
  hellLostSoul: 'evil', hellPunish: 'evil', hellRedeemed: 'disgust', hellDamned: 'evil',
  moneyBoom: 'shock', moneyBust: 'laugh', sellReact: 'disgust', sellImOut: 'disgust', underCaught: 'laugh',
  underEscaped: 'shock', heistAlarm: 'shock', heistCaught: 'laugh',
};

// Dynamic, state-aware lines (always speech bubbles; can't be pre-voiced)
const STATE_LINES = [
  (s) => s.last && s.leader && s.last !== s.leader && s.lastName + ' has ' + s.lastScore + '. ' + s.leaderName + ' has ' + s.leaderScore + '. That gap is a cry for help.',
  (s) => s.last && s.lastName + ', you are in last place with ' + s.lastScore + '. Potato has more, and she can\'t count.',
  (s) => s.leader && s.leaderName + ' is winning with ' + s.leaderScore + '. Somebody stop her. Please. For the culture.',
  (s) => s.leader && s.round && 'Round ' + s.round + ', and ' + s.leaderName + ' is still somehow in front. The bar is underground.',
  (s) => s.last && s.lastName + ', at ' + s.lastScore + ', you\'re not losing. You\'re a lifestyle brand for losing.',
  (s) => s.players >= 3 && 'There are ' + s.players + ' of you, and not one functioning brain between you.',
  (s) => s.leader && s.last && s.leaderName + ' versus ' + s.lastName + '. It\'s like watching a raccoon beat a possum. Nobody wins.',
];

class Dialogue {
  constructor(room) {
    this.room = room;
    this.used = {}; // cat -> Set(idx)
    this.busyUntil = 0;
    this.lastNostrovia = 0;
    this.argueUsed = new Set();
    this.stateUsed = new Set();
  }
  _drawId(cat) {
    const ids = CATS[cat];
    if (!ids || !ids.length) return null;
    const set = this.used[cat] || (this.used[cat] = new Set());
    let avail = ids.filter((id) => !set.has(id));
    if (!avail.length) { set.clear(); avail = ids.slice(); }
    const id = pick(avail);
    set.add(id);
    return id;
  }
  static durationFor(text) { return Math.min(9000, 900 + text.length * 62); }
  _audioFor(id, nameKey) {
    if (nameKey && manifest.has(id + '__' + nameKey)) return '/audio/nithin/' + id + '__' + nameKey + '.mp3';
    if (!nameKey && manifest.has(id)) return '/audio/nithin/' + id + '.mp3';
    return null;
  }
  // Fill a line. vars: {name, fact, ...}. Returns {text, audio}
  render(id, vars = {}) {
    const line = LINES[id];
    let text = line.text;
    const placeholders = (text.match(/\{(\w+)\}/g) || []).map((m) => m.slice(1, -1));
    for (const k of placeholders) text = text.split('{' + k + '}').join(vars[k] != null ? vars[k] : '');
    const onlyName = placeholders.length > 0 && placeholders.every((k) => k === 'name');
    const nameKey = onlyName && vars.name && KNOWN.includes(String(vars.name).toLowerCase()) ? String(vars.name).toLowerCase() : null;
    let audio = null;
    if (placeholders.length === 0) audio = this._audioFor(id, null);
    else if (nameKey) audio = this._audioFor(id, nameKey);
    // Gender-neutralize for non-Carly/Emily/Sophie names? Keep the voice consistent: lines are written for the girls.
    return { text, audio, lineId: nameKey ? id + '__' + nameKey : id };
  }
  // Main entry: say a line from a category (or literal text). Returns estimated duration in ms.
  say(cat, vars = {}, opts = {}) {
    let text, audio = null, lineId = null, mood = opts.mood || MOODS[cat] || 'smug';
    if (opts.text) text = opts.text;
    else {
      const id = this._drawId(cat);
      if (!id) return 0;
      ({ text, audio, lineId } = this.render(id, vars));
    }
    const speaker = opts.speaker || 'nithin';
    const dur = opts.duration || Dialogue.durationFor(text);
    this.room.fx('say', { speaker, text, audio, lineId, mood, dur, priority: opts.priority || 1, sub: opts.sub || null });
    const now = Date.now();
    this.busyUntil = Math.max(this.busyUntil, now) + dur * (this.room.T || 1);
    // Random NOSTROVIA out of nowhere (after Nithin lines, rarely)
    if (speaker === 'nithin' && !opts.noNostrovia && cat !== 'nostrovia' && chance(0.06) && now - this.lastNostrovia > 90000) {
      this.lastNostrovia = now;
      return dur + this.say('nostrovia', {}, { noNostrovia: true });
    }
    return dur;
  }
  potato(kind = 'interrupt', opts = {}) {
    const bark = pick(POTATO.barks);
    const sub = pick(POTATO[kind] || POTATO.interrupt);
    return this.say(null, {}, { speaker: 'potato', text: bark, sub, mood: 'bark', duration: Dialogue.durationFor(sub) * 0.85, ...opts });
  }
  // Scripted Nithin vs Potato argument; returns total duration
  argue() {
    let avail = ARGUE.map((_, i) => i).filter((i) => !this.argueUsed.has(i));
    if (!avail.length) { this.argueUsed.clear(); avail = ARGUE.map((_, i) => i); }
    const idx = pick(avail); this.argueUsed.add(idx);
    const lines = ARGUE[idx].map(([who, t]) => {
      if (who === 'N') return { speaker: 'nithin', text: t, mood: 'angry', dur: Dialogue.durationFor(t), audio: manifest.has('argue_' + idx + '_' + 0) ? null : null };
      const [bark, sub] = t.split('|');
      return { speaker: 'potato', text: bark, sub: sub || null, mood: 'bark', dur: Dialogue.durationFor(sub || bark) * 0.85 };
    });
    // per-line audio for Nithin parts of arguments: argue_<idx>_<lineIndex>.mp3
    ARGUE[idx].forEach(([who], li) => { if (who === 'N' && manifest.has('argue_' + idx + '_' + li)) lines[li].audio = '/audio/nithin/argue_' + idx + '_' + li + '.mp3'; });
    let total = 0;
    for (const l of lines) { this.room.fx('say', { ...l, lineId: null, priority: 2 }); total += l.dur; }
    this.busyUntil = Math.max(this.busyUntil, Date.now()) + total * (this.room.T || 1);
    return total;
  }
  stateLine(s) {
    const fns = shuffle(STATE_LINES.map((f, i) => [f, i]));
    for (const [f, i] of fns) {
      if (this.stateUsed.has(i) && this.stateUsed.size < STATE_LINES.length) continue;
      const t = f(s);
      if (t) { this.stateUsed.add(i); if (this.stateUsed.size >= STATE_LINES.length) this.stateUsed.clear(); return this.say(null, {}, { text: t, mood: 'smug' }); }
    }
    return 0;
  }
  // Random insult for ambient chatter
  ambient(names) {
    const r = Math.random();
    if (r < 0.28) return this.say('generic');
    if (r < 0.40) return this.say('daniella');
    const present = names.map((n) => n.toLowerCase()).filter((n) => KNOWN.includes(n));
    const pool = present.length ? present : KNOWN;
    if (r < 0.80) return this.say(pick(chance(0.8) ? pool : KNOWN));
    return this.say('generic');
  }
}
Dialogue.LINES = LINES;
Dialogue.CATS = CATS;
Dialogue.refreshManifest = refreshManifest;
module.exports = Dialogue;
