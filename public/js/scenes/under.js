// Undercover Bitch scenes
(function (R) {
  const base = { nithin: 'left' };
  const lineup = (H, v, o = {}) => '<div class="lineup' + (o.narrow ? ' narrow' : '') + '">' + '<div class="heights">' + [7, 6, 5, 4].map((f) => '<div><span>' + f + '\'</span></div>').join('') + '</div>' + H.ids().map((id, i) => {
    if (o.narrow && id !== o.focus) return '';
    const dim = o.focus && o.focus !== id; const votes = o.tally ? o.tally[id] || 0 : null;
    return '<div class="suspect' + (dim ? ' dim' : '') + (o.focus === id ? ' focus' : '') + '" data-k="sp' + id + '" data-pid="' + id + '">' + (votes != null ? '<div class="votes">' + '🫵'.repeat(Math.min(votes, 6)) + '<b>' + votes + '</b></div>' : '') + H.ava(id, { full: true, size: o.narrow ? 330 : H.ids().length > 6 ? 170 : H.ids().length > 4 ? 210 : 330, expr: o.expr ? o.expr(id) : 'neutral', noname: true, check: o.checks ? H.submitted(id) : false }) + '<div class="placard">' + (i + 1) + ' · ' + H.name(id) + '</div></div>';
  }).join('') + '</div>';
  R['under.secret'] = (v, s, H) => ({ ...base, html: H.title('ROUND ' + v.n + ' OF ' + v.total, 'CHECK YOUR PHONE') + '<div class="spy-hero"><div class="spy-i anim-in" data-k="si">🕵️‍♀️</div><div class="spy-t slide-up d2" data-k="st">COVER YOUR SCREEN. ONE OF YOU HAS A DIFFERENT WORD.</div><div class="spy-who">' + H.ids().map((id) => H.ava(id, { size: 120, check: H.submitted(id) })).join('') + '</div></div>' });
  R['under.clue'] = (v, s, H) => ({ ...base, html: H.title('ROUND ' + v.n + ' · CLUE ' + v.clueN, 'GIVE A CLUE') + '<div class="dossiers">' + H.ids().map((id, i) => '<div class="dossier slide-up d' + (i + 1) + '" data-k="do' + id + '" style="--rot:' + H.rot(i) + 'deg">' + '<div class="do-tab">FILE ' + (i + 1) + '</div>' + H.ava(id, { size: 120, check: H.submitted(id), cls: H.submitted(id) ? '' : 'typing' }) + '<div class="do-c typew">' + (H.submitted(id) ? 'CLUE SEALED' : 'thinking...') + '</div></div>').join('') + '</div>' + hist(H, v) });
  R['under.clueShow'] = (v, s, H) => ({ ...base, html: H.title('ROUND ' + v.n + ' · CLUE ' + v.clueN, 'THE CLUES') + '<div class="dossiers">' + H.ids().map((id, i) => '<div class="dossier open slide-up d' + (i + 1) + '" data-k="dc' + id + '" style="--rot:' + H.rot(i) + 'deg"><div class="do-tab">FILE ' + (i + 1) + '</div>' + H.ava(id, { size: 110 }) + '<div class="do-clue typew' + (String(v.clues[id] || '').length > 24 ? ' xs' : String(v.clues[id] || '').length > 12 ? ' sm' : '') + '">' + H.esc(v.clues[id]) + '</div><div class="classified">CLASSIFIED</div></div>').join('') + '</div>' });
  function ring(H, v, show) {
    const ids = H.ids(); const n = ids.length; const R0 = 300, cx = 960, cy = 560;
    const pos = (i) => [cx + R0 * Math.cos((i / n) * Math.PI * 2 - Math.PI / 2), cy + R0 * 0.78 * Math.sin((i / n) * Math.PI * 2 - Math.PI / 2)];
    let arrows = '';
    ids.forEach((id, i) => { const j = ids.indexOf(v.asks[id]); if (j < 0) return; const [x1, y1] = pos(i), [x2, y2] = pos(j); const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; arrows += '<line x1="' + (x1 + (x2 - x1) * .25) + '" y1="' + (y1 + (y2 - y1) * .25) + '" x2="' + (x1 + (x2 - x1) * .72) + '" y2="' + (y1 + (y2 - y1) * .72) + '" stroke="' + H.color(id) + '" stroke-width="10" marker-end="url(#ah)" stroke-linecap="round"/>'; });
    return '<svg class="ring" viewBox="0 0 1920 1080"><defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#fff"/></marker></defs>' + arrows + '</svg>' + ids.map((id, i) => { const [x, y] = pos(i); return '<div class="ring-p" style="left:' + x + 'px;top:' + y + 'px">' + H.ava(id, { size: 130, check: H.submitted(id) }) + '</div>'; }).join('');
  }
  function hist(H, v) { return ''; }
  R['under.interrogate'] = (v, s, H) => ({ ...base, html: H.title('THE INTERROGATION', 'ASK YOUR TARGET') + '<div class="ring-wrap">' + ring(H, v) + '</div><div class="ring-hint">Follow the arrow. Ask her one question about her word.</div>' });
  R['under.answer'] = (v, s, H) => ({ ...base, html: H.title('THE INTERROGATION', 'ANSWER. CAREFULLY.') + '<div class="ring-wrap">' + ring(H, v) + '</div><div class="ring-hint">Everyone is answering the question they got. Don\'t expose yourself.</div>' });
  R['under.qaShow'] = (v, s, H) => ({ ...base, html: H.title('INTERROGATION TRANSCRIPTS', 'READ HER BODY LANGUAGE') + '<div class="transcripts">' + v.qa.slice(0, v.step).map((x, i) => '<div class="tscript slide-up' + (i === v.step - 1 ? ' hot' : '') + '" data-k="tq' + i + '"><div class="tq"><span style="color:' + H.color(x.from) + '">' + H.name(x.from) + ':</span> ' + H.esc(x.q) + '</div><div class="ta">' + H.ava(x.to, { size: 70, noname: true, expr: 'shock' }) + '<span class="typew"><b style="color:' + H.color(x.to) + '">' + H.name(x.to) + ':</b> ' + H.esc(x.a) + '</span></div></div>').join('') + '</div>' });
  R['under.accuse'] = (v, s, H) => ({ ...base, html: H.title('THE LINEUP', 'WHO IS THE RAT?') + lineup(H, v, { checks: true }) });
  R['under.reveal'] = (v, s, H) => {
    const st = v.stage; let h = '';
    if (st === 'votes') h = lineup(H, v, { tally: v.tally, expr: (id) => (v.tally[id] ? 'shock' : 'smug') });
    else if (st === 'accused') h = lineup(H, v, { tally: v.tally, focus: v.accused, expr: (id) => (id === v.accused ? 'shock' : 'smug') });
    else {
      const U = v.U; const caught = v.caught;
      h = lineup(H, v, { narrow: true, focus: U, expr: (id) => (id === U ? (caught ? (st === 'lastResult' && v.lastChance ? 'win' : 'lose') : 'win') : (caught ? 'laugh' : 'shock')) }) +
        '<div class="truth">' + H.stamp(caught ? 'BUSTED' : 'GOT AWAY', caught ? '#ff2a4a' : '#c64bff') + '<div class="truth-t">' + H.name(U).toUpperCase() + ' WAS THE UNDERCOVER BITCH</div><div class="words"><div class="wd civ">EVERYONE: <b>' + H.esc(v.civWord) + '</b></div><div class="wd und">HER WORD: <b>' + H.esc(v.undWord) + '</b></div></div>' +
        (st === 'lastChance' ? '<div class="lastc anim-in" data-k="lc">LAST CHANCE: she guesses your word to steal the round...</div>' : '') +
        (st === 'lastResult' ? '<div class="lastc anim-in" data-k="lr">' + (v.lastChance ? 'SHE GUESSED IT. SNAKE.' : 'WRONG GUESS: "' + H.esc(v.guess || 'nothing') + '"') + '</div>' : '') +
        (!caught && v.accused !== U ? '<div class="lastc">' + H.name(v.accused) + ' got framed. Innocent. Humiliated.</div>' : '') + '</div>';
    }
    return { ...base, html: H.title('THE REVEAL', st === 'votes' ? 'THE VOTES ARE IN' : st === 'accused' ? 'STEP INTO THE LIGHT' : 'THE TRUTH') + h };
  };
  R['under.roundEnd'] = (v, s, H) => { const o = R.standings(v, s, H, 'ROUND ' + v.n + ' · ' + (v.caught ? 'RAT CAUGHT' : 'RAT ESCAPED'), 'CASE FILE CLOSED'); o.html += '<div class="recap">' + H.name(v.U) + ' had <b>' + H.esc(v.undWord) + '</b>. Everyone else had <b>' + H.esc(v.civWord) + '</b>.</div>'; return o; };
})(window.Scenes);
