// Nithin's House of Hell scenes
(function (R) {
  const RUNE = { fire: '🔥', skull: '💀', eye: '👁️', horn: '😈' };
  const RCOL = { fire: '#ff4a1c', skull: '#f5f0e6', eye: '#33e1ff', horn: '#ff2fa6' };
  window.RUNE = RUNE;
  const soulsChip = (v) => (id) => { const n = v.souls ? v.souls[id] : 3; let h = ''; for (let i = 0; i < 3; i++) h += '<span class="' + (i < n ? '' : 'dead') + '">' + (i < n ? '🔥' : '💀') + '</span>'; if (v.hexed && v.hexed[id]) h += '<span>🧿</span>'; if (v.curses && v.curses[id]) h += '<span>🌀</span>'; return h; };
  const base = (v) => ({ nithin: 'left', chip: soulsChip(v) });
  R['hell.door'] = (v, s, H) => ({ ...base(v), html: '<div class="hdoor"><div class="hd-num" data-k="hn">ROOM ' + v.room.n + ' / ' + v.room.total + '</div><div class="door-frame anim-in" data-k="df"><div class="door l"></div><div class="door r"></div><div class="door-glow"></div><div class="door-name">' + H.esc(v.room.name) + '</div></div><div class="door-rule slide-up d4" data-k="dr">' + H.esc(v.room.rule) + '</div></div>' });
  R['hell.trivia'] = (v, s, H) => {
    const rev = v.reveal != null;
    const opts = v.options.map((o, i) => {
      const who = rev ? H.ids().filter((id) => v.answers && v.answers[id] === o.id) : [];
      return '<div class="tablet slide-up d' + (i + 1) + (rev ? (o.id === v.reveal ? ' right' : ' wrong') : '') + '" data-k="o' + i + '"><div class="tl-l">' + 'ABCD'[i] + '</div><div class="tl-t">' + H.esc(o.label) + '</div><div class="tl-who">' + who.map((id) => H.ava(id, { size: 64, noname: true, expr: o.id === v.reveal ? 'laugh' : 'lose' })).join('') + '</div></div>';
    }).join('');
    return { ...base(v), html: H.title((v.final ? 'THE NINTH CIRCLE · DOUBLE POINTS · ' : 'THE LIBRARY OF THE DAMNED · ') + 'Q' + v.i + '/' + v.n, v.final ? 'LIGHTNING ROUND' : 'ANSWER OR BURN') + '<div class="parch anim-in" data-k="pq"><div class="big-q">' + H.esc(v.q) + '</div></div><div class="tablets">' + opts + '</div>' };
  };
  R['hell.tap'] = (v, s, H) => {
    const ids = H.ids(); const max = Math.max(60, ...ids.map((id) => v.taps[id] || 0));
    const col = (id) => '<div class="shaft" data-tid="' + id + '" style="--pc:' + H.color(id) + '"><div class="climber" style="bottom:' + (13 + Math.min(72, ((v.taps[id] || 0) / max) * 72)) + '%">' + H.ava(id, { size: 110, noname: true, expr: 'shock' }) + '<div class="tc arcade">' + (v.taps[id] || 0) + '</div></div><div class="sn">' + H.name(id) + '</div></div>';
    return { ...base(v), sk: v.stage, html: H.title('THE LAVA CLIMB', v.stage === 'ready' ? 'GET READY' : v.stage === 'go' ? 'MASH!!!' : 'TIME!') + '<div class="lavapit"><div class="shafts">' + ids.map(col).join('') + '</div><div class="lava"><i></i><i></i><i></i><i></i></div></div>' + (v.stage === 'ready' ? '<div class="count3"><span>3</span><span>2</span><span>1</span></div>' : ''),
      update: (root, v2) => { const ids2 = H.ids(); const mx = Math.max(60, ...ids2.map((id) => v2.taps[id] || 0)); root.querySelectorAll('.shaft').forEach((el) => { const id = el.dataset.tid; const n = v2.taps[id] || 0; el.querySelector('.climber').style.bottom = (13 + Math.min(72, (n / mx) * 72)) + '%'; el.querySelector('.tc').textContent = n; }); } };
  };
  R['hell.memory'] = (v, s, H) => {
    const cur = v.show >= 0 ? v.seq[v.show] : null;
    let center;
    if (v.stage === 'watch') center = '<div class="rune-big ' + (cur ? 'on' : '') + '" style="--rc:' + (cur ? RCOL[cur] : '#555') + '" data-k="rb' + v.show + '">' + (cur ? RUNE[cur] : '<span class="rb-q">?</span>') + '</div><div class="rune-row mini">' + v.runes.map((r) => '<div class="rune-sm' + (cur === r.id ? ' lit' : '') + '" style="--rc:' + RCOL[r.id] + '">' + RUNE[r.id] + '</div>').join('') + '</div><div class="rune-dots">' + v.seq.map((_, i) => '<i class="' + (i <= v.show ? 'on' : '') + '"></i>').join('') + '</div>';
    else if (v.stage === 'input') center = '<div class="rune-row">' + v.runes.map((r) => '<div class="rune-sm" style="--rc:' + RCOL[r.id] + '">' + RUNE[r.id] + '</div>').join('') + '</div><div class="rune-prompt">REPEAT ALL ' + v.len + ' ON YOUR PHONE</div>';
    else center = '<div class="rune-answer">' + v.seq.map((r, i) => '<div class="rune-sm slide-up d' + (i + 1) + '" data-k="ra' + i + '" style="--rc:' + RCOL[r] + '">' + RUNE[r] + '</div>').join('') + '</div><div class="rune-scores">' + H.ids().map((id) => '<div class="rsc" data-k="rs' + id + '" style="--pc:' + H.color(id) + '">' + H.ava(id, { size: 90, noname: true, expr: (v.scored || {})[id] === v.len ? 'laugh' : 'lose' }) + '<b>' + ((v.scored || {})[id] || 0) + '/' + v.len + '</b></div>').join('') + '</div>';
    return { ...base(v), html: H.title('THE HALL OF CURSED RUNES', v.stage === 'watch' ? 'MEMORIZE' : v.stage === 'input' ? 'REPEAT THEM' : 'HOW DID YOU DO') + '<div class="rune-stage">' + center + '</div>' };
  };
  R['hell.reaction'] = (v, s, H) => {
    let c;
    const crowd = () => '<div class="rt-crowd">' + H.ids().map((id) => '<div class="rtc" data-k="rtc' + id + '">' + H.ava(id, { size: 130, expr: v.stage === 'go' ? 'shock' : 'neutral', check: H.submitted(id) }) + '</div>').join('') + '</div>';
    if (v.stage === 'wait') c = '<div class="scream-eyes"><i></i><i></i></div><div class="scream-wait" data-k="sw">WAIT FOR IT...</div>' + crowd();
    else if (v.stage === 'go') c = '<div class="scream-go anim-in" data-k="sg">TAP!!!</div>' + crowd();
    else c = '<div class="rtimes">' + H.ids().map((id, i) => { const t = (v.times[id] || []); return '<div class="rt-row slide-l d' + (i + 1) + '" data-k="rt' + id + '" style="--pc:' + H.color(id) + '">' + H.ava(id, { size: 80, noname: true }) + '<b>' + H.name(id) + '</b>' + t.map((x) => '<span class="' + (typeof x === 'number' ? (x < 450 ? 'fast' : '') : 'bad') + '">' + (typeof x === 'number' ? Math.round(x) + 'ms' : x === 'early' ? 'TOO SOON' : 'ASLEEP') + '</span>').join('') + '</div>'; }).join('') + '</div>';
    return { ...base(v), cls: 'react-' + v.stage, html: H.title('THE SCREAM ROOM · ROUND ' + v.r + '/3', v.stage === 'result' ? 'REACTION TIMES' : 'DON\'T FLINCH') + c, enter: () => { if (v.stage === 'go') { FX.flash(); FX.shake(); } } };
  };
  R['hell.hotseat'] = (v, s, H) => {
    const rev = v.stage === 'reveal';
    let c = '<div class="hs-prompt anim-in" data-k="hp">' + H.esc(v.prompt) + '</div>';
    if (!rev) c += '<div class="hotseat-chair drop d2" data-k="hc"><div class="chair">🪑</div><div class="flames"><i>🔥</i><i>🔥</i><i>🔥</i></div></div>';
    else { const ids = H.ids(); const max = Math.max(1, ...ids.map((id) => v.tally[id])); c += '<div class="hs-res">' + ids.map((id, i) => '<div class="hs-col slide-up d' + (i + 1) + (id === v.loser ? ' loser' : '') + '" data-k="hs' + id + '" style="--pc:' + H.color(id) + '"><div class="hs-bar" style="height:' + (40 + (v.tally[id] / max) * 220) + 'px"><b>' + v.tally[id] + '</b></div>' + H.ava(id, { size: id === v.loser ? 170 : 120, expr: id === v.loser ? 'shock' : 'laugh' }) + '</div>').join('') + '</div>'; }
    return { ...base(v), html: H.title('THE HOT SEAT', rev ? 'THE PEOPLE HAVE SPOKEN' : 'VOTE ON YOUR PHONE') + c };
  };
  R['hell.roomResult'] = (v, s, H) => {
    const ids = H.ids().slice().sort((a, b) => (v.pts[b] || 0) - (v.pts[a] || 0));
    return { ...base(v), html: H.title(H.esc(v.room.name), 'ROOM SURVIVED') + '<div class="rr">' + ids.map((id, i) => '<div class="rr-card slide-up d' + (i + 1) + (id === v.loser ? ' loser' : '') + (id === v.winner ? ' winner' : '') + '" data-k="rr' + id + '" style="--pc:' + H.color(id) + '">' + (id === v.winner ? '<div class="rr-tag">ROOM WINNER</div>' : '') + H.ava(id, { size: 150, expr: id === v.loser ? 'lose' : id === v.winner ? 'smug' : 'neutral' }) + '<div class="rr-pts arcade">+' + (v.pts[id] || 0) + '</div><div class="rr-souls">' + [0, 1, 2].map((k) => '<span class="' + (k < v.souls[id] ? '' : 'dead') + '">' + (k < v.souls[id] ? '🔥' : '💀') + '</span>').join('') + '</div>' + (id === v.loser && v.lost ? '<div class="soul-fly">👻</div><div class="rr-lost">−1 SOUL</div>' : '') + '</div>').join('') + '</div>' };
  };
  R['hell.sabotage'] = (v, s, H) => {
    const ch = v.chosen;
    return { ...base(v), html: H.title(H.name(v.winner).toUpperCase() + ' WON THE ROOM', ch ? 'SABOTAGE!' : 'CHOOSING A VICTIM') + '<div class="sab"><div class="sab-w anim-in" data-k="sw">' + H.ava(v.winner, { full: true, size: 220, expr: 'smug' }) + '</div><div class="sab-cards">' + v.cards.map((c, i) => '<div class="scard slide-up d' + (i + 1) + (ch ? (ch.card.id === c.id ? ' picked' : ' faded') : '') + '" data-k="sc' + c.id + '" style="--rot:' + [-8, 0, 8][i] + 'deg"><div class="sc-i">' + ({ fog: '🌫️', shuffle: '🧈', tax: '💰', hex: '🧿', upside: '🙃' }[c.id] || '☠️') + '</div><div class="sc-n">' + H.esc(c.name) + '</div><div class="sc-t">' + H.esc(c.text) + '</div></div>').join('') + '</div>' + (ch ? '<div class="sab-t anim-in d3" data-k="st">' + H.ava(ch.target, { full: true, size: 220, expr: 'shock', cls: 'cursed' }) + '<div class="victim">VICTIM</div></div>' : '') + '</div>' };
  };
  R['hell.punish'] = (v, s, H) => {
    const L = v.loser; let c = '';
    const cage = '<div class="cage anim-in" data-k="cage">' + H.ava(L, { full: true, size: 220, expr: v.stage === 'verdict' ? (v.redeemed ? 'win' : 'lose') : 'shock' }) + '<div class="bars"></div></div>';
    if (v.stage === 'intro') c = cage + '<div class="pun-h slide-up d2" data-k="ph">' + ({ confession: 'THE CONFESSION BOOTH', deal: "THE DEVIL'S DEAL", atone: 'TAPS OF ATONEMENT' })[v.kind] + '</div>';
    else if (v.stage === 'write') c = cage + '<div class="pun-card slide-r" data-k="pw"><div class="pc-h">' + H.esc(v.prompt) + '</div><div class="pc-sub">' + H.name(L) + ' is confessing. Everyone else: fan the flames on your phone.</div></div>';
    else if (v.stage === 'judge') c = cage + '<div class="pun-card conf slide-r" data-k="pj"><div class="pc-h">' + H.name(L) + ' CONFESSES:</div><div class="pc-conf marker">"' + H.esc(v.confession) + '"</div><div class="pc-sub">Forgive her, or damn her. Vote on your phone.</div></div>';
    else if (v.stage === 'deal') c = cage + '<div class="pun-card slide-r" data-k="pd"><div class="pc-h">' + H.esc(v.q) + '</div><div class="deal-opts">' + v.options.map((o, i) => '<span>' + 'ABCD'[i] + '. ' + H.esc(o.label) + '</span>').join('') + '</div></div>';
    else if (v.stage === 'atone') c = cage + '<div class="pun-card slide-r" data-k="pa"><div class="pc-h">TAP ' + v.target + ' TIMES</div><div class="atone"><div class="atone-n arcade">' + (v.count || 0) + '</div><div class="atone-bar"><i style="width:' + Math.min(100, ((v.count || 0) / v.target) * 100) + '%"></i></div></div></div>';
    else c = cage + '<div class="pun-v">' + H.stamp(v.redeemed ? 'REDEEMED' : 'DAMNED', v.redeemed ? '#3dff8b' : '#ff2a4a') + (v.kind === 'confession' ? '<div class="pc-sub">' + (v.forgive || 0) + ' forgave her.</div>' : v.kind === 'deal' && v.reveal != null ? '<div class="pc-sub">Answer: ' + H.esc((v.options.find((o) => o.id === v.reveal) || {}).label || '') + '</div>' : v.kind === 'atone' ? '<div class="pc-sub">' + (v.count || 0) + ' taps</div>' : '') + '</div>';
    return { ...base(v), sk: v.stage, html: H.title('THE PUNISHMENT ROOM', H.name(L).toUpperCase() + ' MUST PAY') + '<div class="chains"></div><div class="punish">' + c + '</div>',
      update: (root, v2) => { const n = root.querySelector('.atone-n'); if (n) { n.textContent = v2.count || 0; root.querySelector('.atone-bar i').style.width = Math.min(100, ((v2.count || 0) / v2.target) * 100) + '%'; } } };
  };
  R['hell.exit'] = (v, s, H) => ({ ...R.standings(v, s, H, 'YOU ESCAPED. BARELY.', 'OUT OF HELL'), chip: soulsChip(v) });
})(window.Scenes);
