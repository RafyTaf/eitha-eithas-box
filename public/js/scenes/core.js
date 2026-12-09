// Shared scenes: lobby, menu, intro, Potato events, results ceremony
window.Scenes = {};
(function (R) {
  const GFONT = { guilty: 'Abril Fatface', hell: 'Creepster', money: 'Abril Fatface', sell: 'Luckiest Guy', under: 'Black Ops One', heist: 'Black Ops One' };
  const GICON = { guilty: '⚖️', hell: '🔥', money: '💸', sell: '💩', under: '🕵️‍♀️', heist: '💎' };
  window.GFONT = GFONT; window.GICON = GICON;
  // ---------- reusable ----------
  R.board = function (H, rows, opts = {}) {
    const max = Math.max(1, ...rows.map((r) => Math.abs(r.score)));
    return '<div class="board ' + (rows.length > 4 ? 'many ' : '') + (opts.cls || '') + '">' + rows.map((r, i) => '<div class="brow slide-l d' + (i + 1) + '" data-k="br' + r.id + '" style="--pc:' + H.color(r.id) + ';--w:' + Math.max(4, (Math.max(0, r.score) / max) * 100) + '%">' +
      '<div class="rk">' + (i + 1) + '</div>' + H.ava(r.id, { size: 96, noname: true, expr: i === 0 ? 'smug' : i === rows.length - 1 ? 'lose' : 'neutral' }) +
      '<div class="bn">' + H.name(r.id) + '</div><div class="bar"><i></i></div><div class="bs">' + H.fmt(r.score) + '</div></div>').join('') + '</div>';
  };
  R.standings = function (v, s, H, k, t) {
    const rows = (v.standings || []).map((r) => ({ id: r.id, score: r.score }));
    return { html: H.title(k, t) + '<div class="center-wrap" style="top:200px">' + R.board(H, rows) + '</div>', nithin: 'left' };
  };
  // ---------- lobby ----------
  R.lobby = function (v, s, H) {
    const ps = s.players.filter((p) => p.connected || true);
    const min = s.minPlayers || 3;
    const slots = Math.max(min, Math.min(8, ps.length + (ps.length < 8 ? 1 : 0)));
    let tiles = '';
    for (let i = 0; i < slots; i++) {
      const p = ps[i];
      if (p) tiles += '<div class="slot filled drop" data-k="slot' + p.id + '" data-pid="' + p.id + '" style="--pc:' + p.color + '">' + H.ava(p.id, { full: true, size: ps.length > 4 ? 150 : 190, expr: i % 3 === 0 ? 'smug' : i % 3 === 1 ? 'laugh' : 'neutral', cls: p.connected ? 'bob' : 'dim' }) + (p.vip ? '<div class="vip">VIP</div>' : '') + (p.wins ? '<div class="wins">🏆×' + p.wins + '</div>' : '') + '<div class="ped"></div></div>';
      else tiles += '<div class="slot empty" data-k="empty' + i + '"><div class="sil">?</div><div class="ped"></div><div class="jt">' + (i < min ? 'NEED YOU' : 'JOIN!') + '</div></div>';
    }
    const n = ps.filter((p) => p.connected).length;
    const vip = ps.find((p) => p.vip);
    const ready = n >= min;
    const url = (s.joinUrl || '').replace(/^https?:\/\//, '').replace(/\/\?room=.*/, '');
    return {
      html: '<div class="lobby-logo" data-k="logo"><div class="l1 mono neon flicker">EITHA EITHA\'S</div><div class="l2">BOX</div><div class="sub">The party game that hates you back</div></div>' +
        '<div class="joincard marquee" data-k="join"><div class="jc-h">GRAB YOUR PHONE</div><img class="qr" src="/qr.svg?room=' + s.code + '" alt="QR"><div class="jc-url">' + H.esc(url) + '</div><div class="jc-code"><span>ROOM</span>' + s.code + '</div></div>' +
        '<div class="slots ' + (slots > 4 ? 'many' : '') + '">' + tiles + '</div>' +
        '<div class="lobby-status ' + (ready ? 'ready' : '') + '" data-k="st' + ready + '">' + (ready ? '<span>EVERYBODY\'S HERE. ' + (vip ? H.esc(vip.name).toUpperCase() + ', ' : '') + 'PRESS START.</span><button class="btn big" data-act="start">START ▶</button>' : '<span>' + n + ' / ' + min + ' PLAYERS. ' + (n ? 'Need ' + (min - n) + ' more victim' + (min - n === 1 ? '' : 's') + '.' : 'Scan the code to join.') + '</span>') + '</div>' +
        '<div class="lobby-toys" data-k="toys">On your phone: pet Potato 🐾 or poke Nithin 👉📺</div>',
      nithin: 'lobby', potato: { x: 1610, y: 790, w: 230 }, strip: false, roomtag: false,
    };
  };
  // ---------- menu ----------
  R.menu = function (v, s, H) {
    const vip = s.players.find((p) => p.vip && p.connected) || s.players[0];
    const cabs = s.games.map((g, i) => '<div class="cab slide-up d' + (i + 1) + (s.lastGameId === g.id ? ' last' : '') + '" data-k="cab' + g.id + '" data-act="pick" data-game="' + g.id + '" style="--gc:' + g.color + ';--gf:\'' + GFONT[g.id] + '\'">' +
      '<div class="cab-top"><span>' + H.esc(g.title) + '</span></div>' +
      '<div class="cab-screen" style="background-image:url(/assets/bg/thumb/' + g.id + '.webp)"><div class="cab-icon">' + GICON[g.id] + '</div><div class="cab-num">' + (i + 1) + '</div></div>' +
      '<div class="cab-panel"><i class="stick"></i><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>' +
      '<div class="cab-tag">' + H.esc(g.tagline) + '</div><div class="cab-time">' + g.time + '</div>' + (s.lastGameId === g.id ? '<div class="cab-last">LAST PLAYED</div>' : '') + '</div>').join('');
    return {
      html: H.title('SELECT A GAME', 'PICK YOUR POISON') + '<div class="cabs">' + cabs + '</div>' +
        '<div class="menu-foot" data-k="mf">' + (vip ? H.ava(vip.id, { size: 70, noname: true, expr: 'smug' }) + '<span><b style="color:' + vip.color + '">' + H.esc(vip.name) + '</b> is the VIP. She picks on her phone. Or click a cabinet.</span>' : '') + '</div>',
      nithin: 'menu', potato: 'menu', strip: false,
    };
  };
  // ---------- intro ----------
  R.intro = function (v, s, H) {
    const g = s.gameId;
    const rules = (v.rules || []).map((r, i) => '<div class="rule slide-r d' + (i * 2 + 3) + '" data-k="rule' + i + '"><div class="rn">' + (i + 1) + '</div><div>' + H.esc(r) + '</div></div>').join('');
    return {
      html: '<div class="intro intro-' + g + '"><div class="intro-icon drop" data-k="ii">' + (GICON[g] || '★') + '</div><div class="intro-title anim-in" data-k="it">' + H.esc(v.title) + '</div><div class="intro-tag slide-up d2" data-k="itg">' + H.esc(v.tagline || '') + '</div><div class="rules">' + rules + '</div></div>',
      nithin: 'left', potato: 'home',
    };
  };
  // ---------- Potato events ----------
  R.potato = function (v, s, H) {
    const p = v.potato || {};
    const amt = (n) => H.fmt(n);
    let inner = '', title = 'POTATO', kick = 'SURPRISE EVENT', ppos = { x: 1180, y: 330, w: 520 }, pose = 'wag', nith = 'left';
    if (p.kind === 'steal') {
      title = 'POTATO STRIKES'; kick = 'GRAND THEFT DOG'; pose = 'sneaky';
      inner = '<div class="pe-target anim-in" data-k="pt">' + H.ava(p.target, { full: true, size: 260, expr: p.done ? 'lose' : 'shock' }) + '<div class="pe-amt minus">−' + amt(p.amount) + '</div>' + (p.done ? H.stamp('ROBBED', '#ff2a4a', 'pe-stamp') : '') + '</div>' +
        (p.done ? '<div class="pe-note slide-up" data-k="pn">' + (p.to ? 'Donated to <b>' + H.name(p.to) + '</b>, the charity case.' : 'Straight into Potato\'s bowl. Gone forever.') + '</div>' : '');
    } else if (p.kind === 'bonus') {
      title = 'SURPRISE BONUS'; kick = 'POTATO PLAYS FAVORITES'; pose = 'wag';
      inner = '<div class="pe-target anim-in" data-k="pt">' + H.ava(p.target, { full: true, size: 260, expr: 'laugh' }) + '<div class="pe-amt plus">+' + amt(p.amount) + '</div><div class="hearts"><i>💖</i><i>💖</i><i>💖</i><i>💖</i></div></div>';
    } else if (p.kind === 'slobber') {
      title = 'SLOBBER ATTACK'; kick = 'SABOTAGE'; pose = 'bark';
      inner = '<div class="pe-target anim-in" data-k="pt">' + H.ava(p.target, { full: true, size: 260, expr: 'shock' }) + '<div class="drool"></div></div><div class="pe-note slide-up d3" data-k="pn"><b>' + H.name(p.target) + '</b>, Potato licked your phone. Wipe it off. Fast.</div>';
    } else if (p.kind === 'fetch') {
      title = 'FETCH!'; kick = 'POTATO CHALLENGE';
      if (p.stage === 'ready') { pose = 'wag'; inner = '<div class="fetch-ball wiggle" data-k="ball">🎾</div><div class="pe-note slide-up" data-k="pn">When Potato throws the ball, TAP IT on your phone. Not before. She can smell cheaters.</div>'; }
      else if (p.stage === 'go') { pose = 'run'; inner = '<div class="fetch-ball fly" data-k="ballgo">🎾</div><div class="fetch-now anim-in" data-k="now">NOW!!!</div>'; }
      else { pose = 'smug'; inner = (p.winner ? '<div class="pe-target anim-in" data-k="pw">' + H.ava(p.winner, { full: true, size: 240, expr: 'win' }) + '<div class="pe-amt plus">' + (p.time != null ? Math.round(p.time / (window.EEH.T || 1)) + ' ms' : '') + '</div></div>' : '<div class="pe-note" data-k="pn0">Nobody caught it. Pathetic.</div>') + ((p.early || []).length ? '<div class="pe-early slide-up d2" data-k="pe">JUMPED THE GUN: ' + p.early.map((id) => '<b style="color:' + H.color(id) + '">' + H.name(id) + '</b>').join(', ') + '</div>' : ''); }
    } else if (p.kind === 'argue') {
      title = 'NITHIN VS POTATO'; kick = 'DOMESTIC DISPUTE'; pose = 'bark'; nith = { x: 260, y: 300, w: 440 }; ppos = { x: 1180, y: 380, w: 480 };
      inner = '<div class="vs anim-in" data-k="vs">VS</div><div class="bolt b1">⚡</div><div class="bolt b2">⚡</div>';
    } else if (p.kind === 'repo') {
      title = 'REPOSSESSED'; kick = 'POTATO COLLECTS'; pose = 'sneaky';
      inner = '<div class="pe-target anim-in" data-k="pt">' + H.ava(p.target, { full: true, size: 240, expr: 'shock' }) + '</div><div class="repo-item drop d2" data-k="ri"><span>' + H.esc(p.item.icon) + '</span>' + H.esc(p.item.name) + '</div>';
    } else if (p.kind === 'swap') {
      title = 'PAPERWORK MIX-UP'; kick = 'POTATO "HELPED"'; pose = 'run';
      inner = '<div class="swap anim-in" data-k="sw">' + H.ava(p.a, { full: true, size: 200, expr: 'shock' }) + '<div class="swap-arrows">⇄</div>' + H.ava(p.b, { full: true, size: 200, expr: 'shock' }) + '</div><div class="pe-note slide-up d2" data-k="pn">They just swapped logos. Pitch what you\'ve got.</div>';
    }
    return {
      html: '<div class="potato-ev pk-' + p.kind + '"><div class="pe-rays"></div>' + H.title(kick, title) + '<div class="pe-body">' + inner + '</div></div>',
      nithin: nith, potato: ppos, potatoPose: pose,
      enter: () => { if (p.kind === 'fetch' && p.stage === 'go') FX.flash(); },
    };
  };
  // ---------- results ----------
  R.tally = function (v, s, H) {
    const rows = v.standings || [];
    return { html: '<div class="res-title anim-in" data-k="go"><div class="mono neon">GAME OVER</div><div class="res-sub">Counting your shame...</div></div><div class="tally-row">' + rows.map((r, i) => '<div class="tally slide-up d' + (i + 1) + '" data-k="t' + r.id + '">' + H.ava(r.id, { full: true, size: rows.length > 4 ? 160 : 220, expr: 'shock' }) + '<div class="tally-score arcade spin">' + '?????'.slice(0, 3 + (i % 3)) + '</div></div>').join('') + '</div>', nithin: 'top', potato: 'home', strip: false };
  };
  R.potatoBonus = function (v, s, H) {
    return { html: H.title('ONE LAST THING', "POTATO'S SURPRISE BONUS") + '<div class="pb-wrap"><div class="pe-rays"></div><div class="pe-target anim-in" data-k="pbt">' + H.ava(v.target, { full: true, size: 300, expr: v.given ? 'laugh' : 'shock' }) + (v.given ? '<div class="pe-amt plus big">+' + H.fmt(v.amount) + '</div><div class="hearts"><i>💖</i><i>🐾</i><i>💖</i><i>🐾</i></div>' : '') + '</div></div>' +
      '<div class="pb-why slide-up d3" data-k="pbw">Potato doesn\'t care about rules. She cares about who drops the most food.</div>', nithin: 'left', potato: { x: 1240, y: 360, w: 460 }, potatoPose: 'wag', strip: false };
  };
  function podiumHtml(v, s, H) {
    const st = v.standings || []; const n = st.length; const rev = v.revealed || 0;
    const isRev = (i) => i >= n - rev;
    const place = (i, cls) => {
      const r = st[i]; if (!r) return '<div class="pod ' + cls + ' empty"></div>';
      const on = isRev(i);
      const expr = i === 0 ? 'win' : i === n - 1 ? 'lose' : 'shock';
      return '<div class="pod ' + cls + (on ? ' on' : '') + (v.spotlight === r.id ? ' spot' : '') + '" data-pid="' + r.id + '">' +
        (on ? '<div class="pod-ava drop" data-k="pa' + r.id + '">' + (i === 0 ? '<div class="crownBig">👑</div>' : '') + H.ava(r.id, { full: true, size: i === 0 ? 270 : 220, expr }) + '</div>' : '<div class="pod-ava"><div class="mystery">?</div></div>') +
        '<div class="block"><div class="pl">' + ['1ST', '2ND', '3RD'][i] + '</div>' + (on ? '<div class="ps arcade anim-in" data-k="ps' + r.id + '">' + H.fmt(r.score) + '</div>' : '') + (i === 0 && on ? '<div class="trophy">🏆</div>' : '') + '</div></div>';
    };
    const off = st.slice(3);
    return '<div class="podium">' + place(1, 'p2') + place(0, 'p1') + place(2, 'p3') + '</div>' +
      (off.length ? '<div class="offpod ' + (v.offPodium ? 'on' : '') + '">' + off.map((r, j) => '<div class="op slide-r d' + (j + 1) + '" data-k="op' + r.id + '">' + (v.offPodium ? H.ava(r.id, { size: 80, noname: true, expr: 'lose' }) + '<b>' + (j + 4) + '.</b> ' + H.name(r.id) + ' <span>' + H.fmt(r.score) + '</span>' : '<b>' + (j + 4) + '.</b> ???') + '</div>').join('') + '</div>' : '');
  }
  R.podium = function (v, s, H) {
    return { html: '<div class="spotlights"><i></i><i></i><i></i></div>' + H.title('THE RESULTS', 'HALL OF SHAME') + podiumHtml(v, s, H), nithin: 'podium', potato: 'podium', potatoPose: 'smug', strip: false,
      enter: () => {} };
  };
  const AICON = { unhinged: '🤪', crown: '👑', bomb: '💣', knife: '🔪', money: '💸', paw: '🐾', tv: '📺' };
  R.awards = function (v, s, H) {
    const aw = (v.awards || []).slice(0, v.shown || 0);
    const cur = aw[aw.length - 1];
    const past = aw.slice(0, -1);
    return { html: H.title('THE CEREMONY', 'AWARDS NOBODY WANTED') + (cur ? '<div class="award-main anim-in" data-k="aw' + aw.length + '" style="--pc:' + H.color(cur.pid) + '"><div class="aw-rays"></div><div class="aw-icon">' + (AICON[cur.icon] || '🏆') + '</div><div class="aw-title">' + H.esc(cur.title) + '</div>' + H.ava(cur.pid, { full: true, size: 220, expr: cur.id === 'least' ? 'smug' : cur.id === 'liability' ? 'lose' : 'laugh' }) + '<div class="aw-detail">' + H.esc(cur.detail || '') + '</div></div>' : '<div class="award-main anim-in" data-k="aw0"><div class="aw-icon">🏆</div><div class="aw-title">AND THE AWARDS GO TO...</div></div>') +
      '<div class="aw-past">' + past.map((a, i) => '<div class="aw-mini slide-up" data-k="am' + i + '" style="--pc:' + H.color(a.pid) + '"><span>' + (AICON[a.icon] || '🏆') + '</span><div><b>' + H.esc(a.title) + '</b>' + H.name(a.pid) + '</div></div>').join('') + '</div>', nithin: { x: 20, y: 640, w: 300, above: true }, potato: 'home', strip: false };
  };
  R.final = function (v, s, H) {
    const st = v.standings || [];
    const vip = s.players.find((p) => p.vip && p.connected);
    return { html: H.title('THAT\'S THE GAME', 'WHAT NOW?') + '<div class="final-left">' + R.board(H, st.map((r) => ({ id: r.id, score: r.score })), { cls: 'compact' }) + '</div>' +
      '<div class="final-btns">' +
      '<button class="fbtn slide-r d1" data-k="f1" data-act="end" data-choice="rematch"><span>🔁</span>REMATCH<small>Same game, fresh humiliation</small></button>' +
      '<button class="fbtn alt slide-r d2" data-k="f2" data-act="end" data-choice="menu"><span>🕹️</span>PICK ANOTHER GAME<small>Six ways to lose</small></button>' +
      '<button class="fbtn gold slide-r d3" data-k="f3" data-act="end" data-choice="lobby"><span>🏠</span>MAIN MENU<small>Back to the lobby</small></button>' +
      '<div class="final-vip">' + (vip ? '<b style="color:' + vip.color + '">' + H.esc(vip.name) + '</b> decides on her phone.' : '') + '</div></div>', nithin: 'corner', potato: 'home', potatoPose: 'smug', strip: false };
  };
  R.fallback = function (v, s, H) { return { html: H.title('', H.esc((v.phase || '').toUpperCase())) }; };
})(window.Scenes);
