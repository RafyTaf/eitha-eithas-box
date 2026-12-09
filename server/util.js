const crypto = require('crypto');
const uid = (n = 8) => crypto.randomBytes(n).toString('base64url').slice(0, n);
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const chance = (p) => Math.random() < p;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmtMoney = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const clean = (s, max = 140) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// Draw from a bank without repeats inside a session (per room). Resets when exhausted.
function drawUnique(used, bankName, bank, n = 1) {
  const set = used[bankName] || (used[bankName] = new Set());
  const out = [];
  for (let i = 0; i < n; i++) {
    let avail = bank.map((_, idx) => idx).filter((idx) => !set.has(idx));
    if (!avail.length) { set.clear(); avail = bank.map((_, idx) => idx).filter((idx) => !out.includes(bank[idx])); }
    const idx = pick(avail);
    set.add(idx);
    out.push(bank[idx]);
  }
  return n === 1 ? out[0] : out;
}
module.exports = { uid, rand, randInt, pick, shuffle, chance, clamp, fmtMoney, clean, drawUnique };
