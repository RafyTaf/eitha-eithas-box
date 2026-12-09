// Guilty as Fuck scenes
(function (R) {
  const roleOf = (k, id) => (id === k.A ? ['ACCUSED', '#ff2fa6'] : id === k.P ? ['PROSECUTOR', '#ff4a3d'] : id === k.D ? ['DEFENSE', '#33d6ff'] : ['WITNESS', '#ffc93c']);
  const chip = (k) => (id) => { if (!k) return ''; const [r, c] = roleOf(k, id); return '<span class="rt" style="--rc:' + c + '">' + r + '</span>'; };
  const caseHead = (v, H, kicker) => H.title(kicker || ('CASE ' + v.case.n + ' OF ' + v.case.total), 'THE PEOPLE vs ' + H.name(v.case.A).toUpperCase());
  const desk = (H, id, label, color, cls, o = {}) => '<div class="desk ' + (cls || '') + '" data-k="desk' + id + label + '" style="--dc:' + color + '">' + H.ava(id, { full: true, size: o.size || 200, expr: o.expr, noname: true, check: o.check }) + '<div class="desk-front"><div class="plate">' + label + '</div><div class="dn">' + H.name(id) + '</div></div></div>';
  const base = (k) => ({ nithin: 'left', chip: chip(k) });
  R['guilty.charges'] = (v, s, H) => {
    const k = v.case;
    return { ...base(k), html: caseHead(v, H) +
      '<div class="casefile drop" data-k="cf"><div class="cf-tab">CASE #' + (1000 + k.n * 37) + '</div><div class="cf-h typew">CHARGED WITH:</div><div class="cf-crime">' + H.esc(k.crime) + '</div><div class="cf-stamp">' + H.stamp('FELONY', '#ff2a4a') + '</div></div>' +
      '<div class="court">' + desk(H, k.P, 'PROSECUTION', '#ff4a3d', 'slide-l d2', { expr: 'smug', check: H.submitted(k.P) }) + desk(H, k.A, 'THE ACCUSED', '#ff2fa6', 'dock slide-up d3', { size: 230, expr: 'shock', check: H.submitted(k.A) }) + desk(H, k.D, 'DEFENSE', '#33d6ff', 'slide-r d4', { expr: 'neutral', check: H.submitted(k.D) }) + '</div>' +
      (k.W.length ? '<div class="gallery">' + k.W.map((id) => H.ava(id, { size: 80, noname: false, check: H.submitted(id) })).join('') + '<span>WITNESSES</span></div>' : '') };
  };
  R['guilty.prep'] = (v, s, H) => {
    const k = v.case;
    const pin = (id, t, i) => '<div class="pin-note slide-up d' + (i + 1) + (H.submitted(id) ? ' ok' : '') + '" data-k="pn' + id + '" style="--rot:' + H.rot(i) + 'deg;--pc:' + H.color(id) + '">' + H.ava(id, { size: 90, noname: true, expr: H.submitted(id) ? 'smug' : 'neutral' }) + '<div><b>' + H.name(id) + '</b>' + t + '</div>' + (H.submitted(id) ? '<div class="ok-stamp">READY</div>' : '<div class="writing">writing...</div>') + '</div>';
    const notes = [pin(k.P, 'is choosing the most damning evidence', 0), pin(k.D, 'is preparing a desperate defense', 1), pin(k.A, 'is inventing an alibi. Badly.', 2)].concat(k.W.map((id, i) => pin(id, 'is rehearsing her testimony', 3 + i)));
    return { ...base(k), html: caseHead(v, H, 'BUILDING THE CASE') + '<div class="corkboard"><div class="cb-crime typew">RE: ' + H.esc(k.crime) + '</div><div class="pins">' + notes.join('') + '</div><div class="string s1"></div><div class="string s2"></div></div>' };
  };
  R['guilty.tamper'] = (v, s, H) => {
    const t = v.tampered;
    return { ...base(v.case), html: H.title('BREAKING NEWS', 'EVIDENCE TAMPERING') + '<div class="tamper"><div class="evtag anim-in" data-k="t1"><div class="evh">' + (t.side === 'pros' ? 'EXHIBIT A' : 'EXHIBIT B') + '</div><div class="evtx strike">' + H.esc(t.from) + '</div></div><div class="tarrow">➜</div><div class="evtag slime anim-in d4" data-k="t2"><div class="evh">REPLACED WITH</div><div class="evtx">' + H.esc(t.to) + '</div><div class="paw">🐾</div></div></div>', potato: { x: 760, y: 640, w: 300 }, potatoPose: 'sneaky' };
  };
  const evCard = (H, cls, head, sub, text, id, i, hot) => '<div class="evcard ' + cls + (hot ? ' hot' : '') + ' slide-up" data-k="ev' + i + '" style="--rot:' + H.rot(i) + 'deg;--pc:' + H.color(id) + '"><div class="evc-h">' + head + '</div>' + (sub ? '<div class="evc-sub">' + H.esc(sub) + '</div>' : '') + '<div class="evc-t marker">' + (text ? '"' + H.esc(text) + '"' : '<i>No comment.</i>') + '</div><div class="evc-by">' + H.ava(id, { size: 60, noname: true }) + H.name(id) + '</div></div>';
  const sealed = (H, i, label) => '<div class="evcard sealed" data-k="sl' + i + '" style="--rot:' + H.rot(i) + 'deg"><div class="seal-tape">SEALED</div><div class="seal-q">?</div><div class="seal-l">' + label + '</div></div>';
  R['guilty.present'] = (v, s, H) => {
    const k = v.case, ex = v.ex, st = v.step;
    const cards = [];
    if (st >= 1) cards.push(evCard(H, 'alibi', 'THE ALIBI', '', ex.alibi, k.A, 0, st === 1));
    if (st >= 2) cards.push(evCard(H, 'pros', 'EXHIBIT A', ex.pros.card, ex.pros.text, k.P, 1, st === 2));
    if (st >= 3) cards.push(evCard(H, 'def', 'EXHIBIT B', ex.def.card, ex.def.text, k.D, 2, st === 3));
    if (st >= 4) ex.wit.forEach((w, i) => cards.push(evCard(H, w.side === 'P' ? 'pros' : 'def', 'WITNESS FOR THE ' + (w.side === 'P' ? 'PROSECUTION' : 'DEFENSE'), '', w.text, w.id, 3 + i, true)));
    const labels = ['THE ALIBI', 'EXHIBIT A', 'EXHIBIT B'].concat(ex.wit.map(() => 'TESTIMONY'));
    for (let i = cards.length; i < labels.length; i++) cards.push(sealed(H, i, labels[i]));
    return { ...base(k), html: caseHead(v, H, 'COURT IS IN SESSION') + '<div class="evrow n' + cards.length + '">' + cards.join('') + '</div>' };
  };
  R['guilty.witness'] = (v, s, H) => {
    const k = v.case;
    return { ...base(k), html: H.title('ORDER IN THE COURT', 'SURPRISE WITNESS!') + '<div class="witness-spot"><div class="cone"></div><div class="silh anim-in" data-k="sil">?</div><div class="wname drop d3" data-k="wn">' + H.esc(k.witness) + '</div></div>' +
      '<div class="wjobs">' + [[k.P, 'coaching the witness'], [k.D, 'bribing the witness'], [k.A, 'preparing an OBJECTION']].concat(k.W.map((id) => [id, 'heckling from the gallery'])).map(([id, t], i) => '<div class="wjob slide-up d' + (i + 3) + '" data-k="wj' + id + '" style="--pc:' + H.color(id) + '">' + H.ava(id, { size: 70, noname: true, check: H.submitted(id) }) + '<span><b>' + H.name(id) + '</b> ' + t + '</span></div>').join('') + '</div>' };
  };
  R['guilty.witnessShow'] = (v, s, H) => {
    const k = v.case, t = v.testi, st = v.step;
    let h = '<div class="testi-wrap">';
    if (st >= 1) h += '<div class="testi pros slide-l" data-k="ts1"><div class="ts-h">' + H.esc(k.witness) + ' <small>for the prosecution</small></div><div class="ts-t marker">"' + H.esc(t.P) + '"</div><div class="ts-by">coached by ' + H.name(k.P) + '</div></div>';
    if (st >= 2) h += '<div class="testi def slide-r" data-k="ts2"><div class="ts-h">' + H.esc(k.witness) + ' <small>for the defense</small></div><div class="ts-t marker">"' + H.esc(t.D) + '"</div><div class="ts-by">bribed by ' + H.name(k.D) + '</div></div>';
    if (st < 1) h += '<div class="testi sealed-t" data-k="tsx1"><div class="seal-q">?</div><div class="seal-l">FOR THE PROSECUTION</div></div>';
    if (st < 2) h += '<div class="testi sealed-t" data-k="tsx2"><div class="seal-q">?</div><div class="seal-l">FOR THE DEFENSE</div></div>';
    h += '</div>';
    if (st >= 3 && t.obj) h += '<div class="objection anim-in" data-k="obj"><div class="ob-h">OBJECTION!</div><div class="ob-t">' + H.esc(t.obj) + '</div><div class="ob-by">— ' + H.name(k.A) + '</div></div>';
    if (st >= 2 && t.heckles.length) h += '<div class="heckles">' + t.heckles.map((x, i) => '<div class="heckle slide-up d' + (i + 2) + '" data-k="hk' + i + '" style="--pc:' + H.color(x.id) + '"><b>' + H.name(x.id) + ':</b> ' + H.esc(x.text) + '</div>').join('') + '</div>';
    return { ...base(k), html: H.title('THE WITNESS SPEAKS', H.esc(k.witness).toUpperCase()) + h };
  };
  R['guilty.cross'] = (v, s, H) => {
    const k = v.case;
    const job = (id, t, icon, i) => '<div class="xjob slide-up d' + (i + 1) + '" data-k="xj' + id + '" style="--pc:' + H.color(id) + '"><div class="xi">' + icon + '</div>' + H.ava(id, { size: H.ids().length > 4 ? 86 : 130, check: H.submitted(id) }) + '<div class="xt">' + t + '</div></div>';
    return { ...base(k), html: caseHead(v, H, 'CROSS-EXAMINATION') + '<div class="xjobs">' + job(k.P, 'Writing a trap question', '🗡️', 0) + job(k.A, 'Entering a plea', '🙏', 1) + job(k.D, 'Writing a softball', '🥎', 2) + k.W.map((id, i) => job(id, 'Betting on the verdict', '🎲', 3 + i)).join('') + '</div>' };
  };
  R['guilty.answer'] = (v, s, H) => {
    const k = v.case;
    const PLEA = { innocent: 'INNOCENT', sexy: 'GUILTY, BUT SEXY', insane: 'INSANITY' };
    return { ...base(k), html: caseHead(v, H, 'ON THE STAND') + '<div class="stand"><div class="stand-ava anim-in" data-k="sa">' + H.ava(k.A, { full: true, size: 260, expr: 'shock' }) + '<div class="sweat"><i>💧</i><i>💧</i><i>💧</i></div><div class="stand-box"><div class="plate">THE STAND</div></div><div class="plea">PLEA: ' + (PLEA[v.plea] || 'INNOCENT') + '</div></div>' +
      '<div class="qcards">' + v.qs.map((q, i) => '<div class="qcard slide-r d' + (i * 2 + 2) + '" data-k="q' + i + '" style="--pc:' + H.color(q.from) + '"><div class="qh">' + H.name(q.from) + ' ASKS</div><div class="qt marker">' + H.esc(q.text) + '</div></div>').join('') + '<div class="closing-note">Lawyers are writing closing statements...</div></div></div>' };
  };
  R['guilty.crossShow'] = (v, s, H) => {
    const k = v.case, st = v.step;
    const ph = (cls, t) => '<div class="' + cls + ' ph"><div class="qh">' + t + '</div><div class="qt">. . .</div></div>';
    const qa = (i) => '<div class="qa-pair">' + (st >= i * 2 + 1 ? '<div class="qcard sm slide-l" data-k="cq' + i + '" style="--pc:' + H.color(v.qs[i].from) + '"><div class="qh">' + H.name(v.qs[i].from) + ' ASKS</div><div class="qt marker">' + H.esc(v.qs[i].text) + '</div></div>' : ph('qcard sm', 'QUESTION ' + (i + 1))) + (st >= i * 2 + 2 ? '<div class="acard slide-r" data-k="ca' + i + '" style="--pc:' + H.color(k.A) + '"><div class="qh">' + H.name(k.A) + ' ANSWERS</div><div class="qt marker">' + H.esc(v.answers[i]) + '</div></div>' : ph('acard', 'THE ANSWER')) + '</div>';
    const PLEA = { innocent: 'INNOCENT', sexy: 'GUILTY, BUT SEXY', insane: 'INSANITY' };
    let h = '<div class="xs-stand anim-in" data-k="xss">' + H.ava(k.A, { full: true, size: 230, expr: st % 2 ? 'shock' : 'smug', noname: true }) + '<div class="stand-box sm"><div class="plate">' + H.name(k.A) + '</div></div><div class="plea">PLEA: ' + (PLEA[v.plea] || 'INNOCENT') + '</div></div>';
    h += '<div class="qa-wrap">' + qa(0) + qa(1) + '</div>';
    if (st >= 4) h += '<div class="closings">' + [['P', k.P, 'pros'], ['D', k.D, 'def']].filter(([x]) => v.closing[x]).map(([x, id, c]) => '<div class="closing ' + c + ' slide-up" data-k="cl' + x + '"><b>' + H.name(id) + ' closes:</b> ' + H.esc(v.closing[x]) + '</div>').join('') + '</div>';
    return { ...base(k), html: caseHead(v, H, 'CROSS-EXAMINATION') + h };
  };
  R['guilty.twist'] = (v, s, H) => ({ ...base(v.case), html: '<div class="twist-wrap"><div class="pe-rays"></div><div class="twist-rib drop" data-k="tr">PLOT TWIST</div><div class="twist-card anim-in d2" data-k="tc"><div class="tw-t">' + H.esc(v.twist.title) + '</div><div class="tw-x">' + H.esc(v.twist.text) + '</div></div></div>', enter: () => FX.flash() });
  R['guilty.jury'] = (v, s, H) => {
    const ids = H.ids();
    return { ...base(v.case), html: H.title('ALL RISE', 'THE JURY') + '<div class="jury-box drop" data-k="jb"><div class="jb-h">' + v.count + ' statements on trial. Vote for the ones that made you laugh.</div><div class="jurors">' + ids.map((id, i) => '<div class="juror" data-k="jr' + id + '">' + H.ava(id, { size: ids.length > 4 ? 110 : 150, check: H.submitted(id), expr: H.submitted(id) ? 'laugh' : 'neutral' }) + '</div>').join('') + '</div><div class="jb-rail"></div></div>' };
  };
  R['guilty.verdict'] = (v, s, H) => {
    const k = v.case;
    const rev = v.stage === 'reveal';
    const tilt = rev ? Math.max(-18, Math.min(18, (v.dSide - v.pSide) * 4)) : 0;
    let h = '<div class="scales anim-in" data-k="sc"><div class="beam" style="--tilt:' + (rev ? tilt : 0) + 'deg"><div class="pan l"><b>PROSECUTION</b><span>' + (rev ? v.pSide : '?') + '</span></div><div class="pan r"><b>DEFENSE</b><span>' + (rev ? v.dSide : '?') + '</span></div></div><div class="pole"></div></div>';
    h += '<div class="vd-acc">' + H.ava(k.A, { full: true, size: 240, expr: rev ? (v.guilty ? 'lose' : 'win') : 'shock' }) + '</div>';
    if (rev) h += '<div class="vd-stamp">' + H.stamp(v.guilty ? 'GUILTY AS FUCK' : 'NOT GUILTY', v.guilty ? '#ff2a4a' : '#3dff8b') + '</div>' + (v.reason ? '<div class="vd-reason">' + H.esc(v.reason) + '</div>' : '');
    else h += '<div class="vd-wait"><span class="mono">DELIBERATING</span></div>';
    if (rev && v.top && v.top.length) h += '<div class="toplaughs">' + v.top.map((l, i) => '<div class="tl slide-r d' + (i + 3) + '" data-k="tl' + i + '" style="--pc:' + H.color(l.author) + '"><span class="tn">' + '😂'.repeat(Math.min(3, l.n)) + ' ×' + l.n + '</span><b>' + H.name(l.author) + '</b> "' + H.esc(l.text) + '"</div>').join('') + '</div>';
    return { ...base(k), html: caseHead(v, H, 'THE VERDICT') + h, nithin: rev ? 'left' : 'judge', enter: () => {} };
  };
  R['guilty.caseEnd'] = (v, s, H) => ({ ...R.standings(v, s, H, 'CASE CLOSED', v.guilty ? 'JUSTICE, SORT OF' : 'SHE WALKS FREE'), chip: null });
})(window.Scenes);
