#!/usr/bin/env node
// Generate Nithin's voice lines with ElevenLabs. NOT run automatically; costs credits.
//   ELEVENLABS_API_KEY=... VOICE_ID=GSvNDZsT0i8NKI79rH7K node scripts/generate-voice.js [--dry-run] [--limit N] [--cat carly,generic]
// Writes public/audio/nithin/<lineId>.mp3 (no placeholders), <lineId>__carly|emily|sophie.mp3 ({name}-only lines)
// and argue_<i>_<j>.mp3 (Nithin's half of Potato arguments). Existing files are skipped, so it is resumable.
// The server picks files up automatically within 30s (no restart needed). Lines with other placeholders
// ({fact}, {amount}...) are dynamic and stay as speech bubbles.
const fs = require('fs');
const path = require('path');
const Dialogue = require('../server/dialogue');
const ARGUE = require('../server/content/argue');

const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const limitI = args.indexOf('--limit'); const LIMIT = limitI >= 0 ? Number(args[limitI + 1]) : Infinity;
const catI = args.indexOf('--cat'); const CATS = catI >= 0 ? new Set(args[catI + 1].split(',')) : null;
const KEY = process.env.ELEVENLABS_API_KEY; const VOICE = process.env.VOICE_ID || 'GSvNDZsT0i8NKI79rH7K';
const MODEL = process.env.MODEL_ID || 'eleven_multilingual_v2';
const OUT = path.join(__dirname, '..', 'public', 'audio', 'nithin');
const NAMES = { carly: 'Carly', emily: 'Emily', sophie: 'Sophie' };
const MOOD_SETTINGS = { yell: { stability: 0.25, style: 0.8 }, angry: { stability: 0.3, style: 0.7 }, laugh: { stability: 0.35, style: 0.7 } };

const jobs = [];
for (const line of Object.values(Dialogue.LINES)) {
  if (CATS && !CATS.has(line.cat)) continue;
  const ph = (line.text.match(/\{(\w+)\}/g) || []).map((m) => m.slice(1, -1));
  if (!ph.length) jobs.push({ file: line.id, text: line.text, cat: line.cat });
  else if (ph.every((k) => k === 'name')) for (const [k, n] of Object.entries(NAMES)) jobs.push({ file: line.id + '__' + k, text: line.text.split('{name}').join(n), cat: line.cat });
}
if (!CATS || CATS.has('argue')) ARGUE.forEach((conv, i) => conv.forEach(([who, t], j) => { if (who === 'N') jobs.push({ file: 'argue_' + i + '_' + j, text: t, cat: 'argue' }); }));

const todo = jobs.filter((j) => !fs.existsSync(path.join(OUT, j.file + '.mp3'))).slice(0, LIMIT);
const chars = todo.reduce((s, j) => s + j.text.length, 0);
console.log('lines total ' + jobs.length + ', to generate ' + todo.length + ' (~' + chars + ' characters)');
if (DRY) { todo.slice(0, 20).forEach((j) => console.log('  ' + j.file + ': ' + j.text)); process.exit(0); }
if (!KEY) { console.error('Set ELEVENLABS_API_KEY'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  let ok = 0, fail = 0;
  for (const j of todo) {
    const s = MOOD_SETTINGS[j.cat === 'nostrovia' ? 'yell' : ''] || { stability: 0.4, style: 0.55 };
    try {
      const res = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + VOICE + '?output_format=mp3_44100_128', {
        method: 'POST', headers: { 'xi-api-key': KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
        body: JSON.stringify({ text: j.text, model_id: MODEL, voice_settings: { stability: s.stability, similarity_boost: 0.8, style: s.style, use_speaker_boost: true } }),
      });
      if (!res.ok) throw new Error(res.status + ' ' + (await res.text()).slice(0, 200));
      fs.writeFileSync(path.join(OUT, j.file + '.mp3'), Buffer.from(await res.arrayBuffer()));
      ok++; if (ok % 10 === 0) console.log('  ' + ok + '/' + todo.length);
    } catch (e) { fail++; console.error('FAIL ' + j.file + ': ' + e.message); if (/401|402|quota/i.test(e.message)) break; }
  }
  console.log('done: ' + ok + ' written, ' + fail + ' failed');
  process.exit(0);
})();
