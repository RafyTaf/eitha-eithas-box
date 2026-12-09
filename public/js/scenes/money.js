// Financially Irresponsible scenes
(function (R) {
  const invChip = (v) => (id) => { const it = (v.inv && v.inv[id]) || []; let h = it.slice(0, 4).map((x) => '<span>' + H.esc(x.icon) + '</span>').join(''); if (v.loans && v.loans[id]) h += '<span class="rt" style="--rc:#ff6b7f">LOAN</span>'; return h; };
  const base = (v) => ({ nithin: 'left', chip: invChip(v) });
  const KIND = { auction: ['AUCTION', '🔨', 'Bid on garbage. The real value is a secret.'], mega: ['MEGA AUCTION', '💥', 'Two items. One terrible decision.'], invest: ['INVESTMENT ROUND', '📈', 'Safe, risky, or completely unhinged.'], final: ['THE FINAL MARKET', '🎰', 'Last chance to get rich or go broke.'], alliance: ['ALLIANCES', '🤝', 'Split or steal. Trust nobody.'] };
  R['money.roundCard'] = (v, s, H) => { const k = KIND[v.kind] || ['ROUND', '💸', '']; return { ...base(v), html: '<div class="mround"><div class="mr-n anim-in" data-k="mn">ROUND ' + v.n + ' / ' + v.total + '</div><div class="mr-card drop d2" data-k="mc"><div class="mr-i">' + k[1] + '</div><div class="mr-k">' + k[0] + '</div><div class="mr-d">' + k[2] + '</div></div><div class="ticker"><span>' + 'BITCHCOIN ▲ 420% · POTATO TREATS ▲ 12% · NITHIN COLOGNE ▼ 88% · EMILY\'S EX\'S SOUNDCLOUD ▼ 100% · DOGECOIN ▲ 3% · '.repeat(3) + '</span></div></div>' }; };
  R['money.auction'] = (v, s, H) => {
    const L = v.lot; const sold = v.stage === 'sold'; const nob = v.stage === 'nobids';
    const leadA = v.leader ? H.ava(v.leader, { size: 120, expr: 'smug' }) : '<div class="nolead">NO BIDS YET</div>';
    return { ...base(v), sk: (v.stage || 'live') + '|' + (v.leader || ''),
      html: H.title(L.mega ? 'MEGA AUCTION' : 'LIVE AUCTION', 'GOING ONCE...') +
        '<div class="lot"><div class="lot-spot"></div><div class="lot-icon anim-in" data-k="li">' + H.esc(L.icon) + '</div><div class="pedestal"></div><div class="lot-name slide-up d2" data-k="ln">' + H.esc(L.name) + '</div><div class="lot-desc slide-up d3" data-k="ld">' + H.esc(L.desc) + '</div></div>' +
        '<div class="bidboard glass anim-in d2" data-k="bb"><div class="bb-h">CURRENT BID</div><div class="bb-amt arcade">' + H.fmt(v.bid) + '</div><div class="bb-lead">' + leadA + '</div><div class="bb-time"><i></i></div><div class="bb-hist">' + (v.history || []).slice(0, 5).map((x) => '<div style="color:' + H.color(x.id) + '"><b>' + H.name(x.id) + '</b> ' + H.fmt(x.amt) + '</div>').join('') + '</div></div>' +
        (sold ? '<div class="sold-stamp">' + H.stamp('SOLD!', '#ffc93c') + '<div class="sold-to">to ' + H.name(v.sold.id) + ' for ' + H.fmt(v.sold.bid) + '</div></div>' : '') + (nob ? '<div class="sold-stamp">' + H.stamp('NO BIDS', '#ff2a4a') + '</div>' : ''),
      after: (root) => tickBar(root, v), update: (root, v2) => { root.querySelector('.bb-amt').textContent = H.fmt(v2.bid); root.querySelector('.bb-hist').innerHTML = (v2.history || []).slice(0, 5).map((x) => '<div style="color:' + H.color(x.id) + '"><b>' + H.name(x.id) + '</b> ' + H.fmt(x.amt) + '</div>').join(''); const a = root.querySelector('.bb-amt'); a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump'); tickBar(root, v2); } };
  };
  function tickBar(root, v) {
    const bar = root.querySelector('.bb-time i'); if (!bar) return;
    clearInterval(root._tb);
    const step = () => { const left = Math.max(0, v.ends - H.now()); const tot = 14000 * (window.EEH.T || 1); bar.style.width = Math.min(100, (left / tot) * 100) + '%'; bar.parentElement.classList.toggle('low', left < 3000 * (window.EEH.T || 1)); if (!document.body.contains(bar)) clearInterval(root._tb); };
    step(); root._tb = setInterval(step, 100);
  }
  const RISK = { safe: ['SAFE', '#3dff8b', 1], risky: ['RISKY', '#ffc93c', 2], degen: ['DEGENERATE', '#ff2a4a', 3] };
  function chart(mul, seed) {
    const pts = []; let y = 60; const end = 60 - (mul - 1) * 40;
    for (let i = 0; i <= 10; i++) { const t = i / 10; const noise = Math.sin(seed * 7 + i * 2.3) * 12 * (1 - t * 0.5); y = 60 + (end - 60) * t * t + noise; pts.push(i * 30 + ',' + Math.max(4, Math.min(116, y)).toFixed(1)); }
    return '<svg class="chart" viewBox="0 0 300 120"><polyline points="' + pts.join(' ') + '" fill="none" stroke="' + (mul >= 1.2 ? '#3dff8b' : mul < 0.8 ? '#ff2a4a' : '#ffc93c') + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }
  R['money.invest'] = (v, s, H) => {
    const rev = v.stage === 'reveal';
    const cards = v.opts.map((o, i) => {
      const r = RISK[o.risk]; const shown = rev && i <= v.shown; const mul = rev ? v.rolls[i] : null;
      const inv = rev ? Object.entries(v.stakes || {}).filter(([, st]) => st.i === i) : [];
      return '<div class="stock slide-up d' + (i + 1) + (shown ? (mul >= 1.2 ? ' up' : mul < 0.8 ? ' down' : ' flat') : '') + '" data-k="st' + i + '" style="--rk:' + r[1] + '"><div class="sk-risk">' + r[0] + ' ' + '🔥'.repeat(r[2]) + '</div><div class="sk-i">' + H.esc(o.icon) + '</div><div class="sk-n">' + H.esc(o.name) + '</div><div class="sk-d">' + H.esc(o.desc) + '</div>' +
        (shown ? '<div class="sk-res anim-in" data-k="sr' + i + '">' + chart(mul, i + 1) + '<div class="sk-mul arcade">×' + mul.toFixed(1) + '</div><div class="sk-news">' + H.esc(v.news[i]) + '</div></div>' : '') +
        '<div class="sk-inv">' + inv.map(([id, st]) => '<div class="ski" style="--pc:' + H.color(id) + '">' + H.ava(id, { size: 50, noname: true }) + H.fmt(st.amt) + '</div>').join('') + '</div></div>';
    }).join('');
    return { ...base(v), html: H.title(v.final ? 'THE FINAL MARKET' : 'INVESTMENT ROUND', rev ? 'THE MARKET HAS SPOKEN' : 'PICK YOUR POISON') + '<div class="stocks">' + cards + '</div>' };
  };
  R['money.alliance'] = (v, s, H) => {
    let c = '';
    if (v.stage === 'propose') c = '<div class="al-prop"><div class="al-i anim-in" data-k="ai">🤝</div><div class="al-t slide-up d2" data-k="at">Secretly pick a partner on your phone. If you both pick each other, you share a pot.</div><div class="al-who">' + H.ids().map((id) => H.ava(id, { size: 120, check: H.submitted(id) })).join('') + '</div></div>';
    else {
      const out = v.outcomes || [];
      const pairs = (v.pairs || []).map(([a, b], i) => { const o = out.find((x) => x.a === a || x.a === b); const ch = (id) => o ? (id === o.a ? o.ca : o.cb) : null; const card = (id) => '<div class="al-p">' + H.ava(id, { full: true, size: 170, expr: o ? (ch(id) === 'steal' ? 'smug' : (o.o === 'split' ? 'laugh' : 'lose')) : 'neutral' }) + (o ? '<div class="al-ch ' + ch(id) + ' anim-in d2">' + ch(id).toUpperCase() + '</div>' : '') + '</div>'; return '<div class="al-pair slide-up d' + (i + 1) + '" data-k="ap' + i + '">' + card(a) + '<div class="al-link">' + (o ? (o.o === 'split' ? '💖' : o.o === 'both' ? '🐶' : '🔪') : '💞') + '</div>' + card(b) + (o ? '<div class="al-res">' + (o.o === 'split' ? '$200 EACH' : o.o === 'both' ? 'POTATO ATE IT' : 'BETRAYAL! $400 STOLEN') + '</div>' : '<div class="al-res">$400 ON THE TABLE</div>') + '</div>'; }).join('');
      const big = !pairs;
      const solo = (v.solo || []).map((id) => '<div class="al-solo slide-up" data-k="as' + id + '">' + H.ava(id, { size: big ? 210 : 110, full: big, expr: (v.unrequited || []).includes(id) ? 'lose' : 'neutral' }) + ((v.unrequited || []).includes(id) ? '<div class="rejected">REJECTED</div>' : '<div class="solo-t">SOLO</div>') + (v.loans && v.loans[id] ? '<div class="shark">🦈 LOAN</div>' : '') + '</div>').join('');
      c = '<div class="al-pairs">' + (pairs || '<div class="al-none anim-in" data-k="an">NO ALLIANCES. TRUST ISSUES.</div>') + '</div><div class="al-solos' + (big ? ' big' : '') + '">' + (solo && !big ? '<div class="al-sh">🦈 THE LOAN SHARK IS CIRCLING</div>' : '') + solo + '</div>';
    }
    return { ...base(v), html: H.title('ALLIANCES', v.stage === 'reveal' ? 'SPLIT OR STEAL?' : v.stage === 'pairs' ? ((v.pairs || []).length ? 'IT\'S A MATCH' : 'NOBODY MATCHED') : 'PICK A PARTNER') + c };
  };
  R['money.appraisal'] = (v, s, H) => {
    const rows = v.rows.map((r, ri) => '<div class="ap-row slide-l d' + (ri + 1) + '" data-k="ar' + r.id + '" style="--pc:' + H.color(r.id) + '">' + H.ava(r.id, { size: 90, noname: true, expr: 'neutral' }) + '<div class="ap-n">' + H.name(r.id) + '</div><div class="ap-items">' + (r.items.length ? r.items.map((it, k) => { const key = r.id + ':' + k; const rv = v.revealed[key]; return '<div class="ptag' + (v.cur === key ? ' cur' : '') + (rv ? (rv.value >= it.price ? ' gain' : ' loss') : '') + '"><span class="pi">' + H.esc(it.icon) + '</span><div class="pn">' + H.esc(it.name) + '</div><div class="pp">PAID ' + H.fmt(it.price) + '</div><div class="pv">' + (rv ? 'WORTH ' + H.fmt(rv.value) : 'WORTH ???') + '</div></div>'; }).join('') : '<div class="ap-empty">Bought nothing. Coward.</div>') + '</div></div>').join('');
    return { ...base(v), html: H.title('THE APPRAISAL', 'WHAT IS YOUR CRAP WORTH?') + '<div class="ap">' + rows + '</div>' };
  };
})(window.Scenes);
