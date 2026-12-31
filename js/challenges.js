/*
 * CNY Bingo + Dress Your Story screens.
 * These two challenges live IN THE AC APP (Irene, 26 Dec). On the website a
 * visitor only sees "Get the AC App". The screens below are the working
 * sample of the in-app pages for the developer: they run on the same API
 * (js/api.js) and the same test data.
 * Uses the helpers from app.js (U, API, C, $, esc, fmt, go, busy, render, toast ...).
 */
(function () {
  const { winHTML, U, C, API, $, esc, fmt, busy, render, toast, isMember, loadMe, scrLogin, SCR, ini } = window.CNYUI;
  const B = C.bingo, D = C.dys;
  const hm = t => new Intl.DateTimeFormat('en-MY', { timeZone: C.timeZone, hour: 'numeric', minute: '2-digit' }).format(new Date(t));
  const dateOnly = t => new Intl.DateTimeFormat('en-MY', { timeZone: C.timeZone, day: 'numeric', month: 'short' }).format(new Date(t));
  const appTag = '<div class="apptag">📱 In the AC App · sample of the app screen</div>';
  const ICO = { bingo: '<span class="gr">' + '<u></u>'.repeat(9) + '</span>', dys: '<span class="cr">♛</span>' };

  // ---------- data loading for each screen ----------
  async function loadFor(r) {
    if (!isMember()) return;
    if (r === 'bingo') U.bingo = await API.bingo(U.me._id);
    if (r === 'dys' || r === 'dysjoin' || r === 'dysentry') {
      U.dst = await API.dysStatus();
      U.mine = await API.dysMine(U.me._id);
      U.gal = { A: await API.dysGallery('A') };   // AI Edition (B) paused for CNY 2027
      U.myRanks = {}; for (const e of U.mine) U.myRanks[e._id] = await API.dysMyRank(e._id);
      if (r === 'dysentry' && U.entId) U.ent = await API.dysEntry(U.entId);
    }
  }
  window.CNY_LOADFOR = loadFor;
  window.CNY_ROUTES = ['bingo', 'dys', 'dysjoin', 'dysentry'];
  async function open(r) { await loadFor(r); U.route = r; history.replaceState(null, '', '#' + r); window.scrollTo(0, 0); }

  // ================= CNY Bingo =================
  function scrBingo() {
    if (!isMember()) { U.after = 'bingo'; return scrLogin(); }
    const b = U.bingo;
    if (!b) { setTimeout(() => busy(() => loadFor('bingo'))); return '<div class="pad">Loading…</div>'; }
    const done = k => b.cells[k].done, nDone = b.cells.filter(c => c.done).length;
    // a box is "hot" when finishing it would complete a new line
    const hot = new Set();
    b.allLines.forEach((l, li) => { if (b.lines.includes(li)) return; const left = l.filter(k => !done(k)); if (left.length === 1) hot.add(left[0]); });
    const lineHot = li => !b.lines.includes(li) && b.allLines[li].filter(k => !done(k)).length === 1;
    const cell = c => '<button class="bc' + (c.done ? ' on' : '') + (hot.has(c.k) ? ' hot' : '') + '" data-act="bcell" data-k="' + c.k + '"><span class="bcz">' + esc(c.zh) + '</span><span class="btx"><span class="bce">' + esc(c.en) + '</span>' + (c.done && c.auto ? '<em class="bat">Auto-ticked</em>' : '') + '</span>' + (c.done ? '<i class="bst">✓</i>' : hot.has(c.k) ? '<i class="bsp">✦</i>' : '') + '</button>';
    const ap = (li, dir) => '<span class="bap ' + dir + (b.lines.includes(li) ? ' got' : lineHot(li) ? ' near' : '') + '" title="Line">' + (b.lines.includes(li) ? '✓<small>10k</small>' : '+10k') + '</span>';
    // board: 4 columns x 5 rows. Row 0 = anti-diagonal angpau, rows 1-3 = boxes + row angpau, row 4 = column angpau + diagonal angpau
    const board = '<i></i><i></i><i></i>' + ap(7, 'dg') +
      [0, 1, 2].map(r => [0, 1, 2].map(col => cell(b.cells[r * 3 + col])).join('') + ap(r, 'rw')).join('') +
      [3, 4, 5].map(li => ap(li, 'cl')).join('') + ap(6, 'dg');
    const m = U.bcell != null ? b.cells[U.bcell] : null;
    return '<div class="chl b2 bgx">' + appTag +
      '<div class="chh rib"><u class="tl"></u><u class="tr"></u><span class="stag">SECTION 2</span><i class="ri">' + ICO.bingo + '</i><div><small>新年宾果</small><b>CNY Bingo</b><em>Finish a line of 3 missions · ' + fmt(B.linePts) + ' pts per line</em></div><strong>' + fmt(B.lines * B.linePts) + '<small>AC pts</small></strong></div>' +
      '<div class="bstat"><div><b>' + b.lines.length + '<small>/' + B.lines + '</small></b><span>Lines</span></div><div><b>' + fmt(b.lines.length * B.linePts) + '</b><span>Pts earned</span></div><div><b>' + nDone + '<small>/9</small></b><span>Missions</span></div></div>' +
      '<div class="bbd"><i class="bcl c1"></i><i class="bcl c2"></i><div class="bgrid2">' + board + '</div></div>' +
      (hot.size ? '<p class="bhint">✦ Glowing boxes finish a line. Do one next for +' + fmt(B.linePts) + ' pts.</p>' : '') +
      (b.state !== 'open' ? '<div class="bend"><b>CNY Bingo has ended · 宾果已结束</b><span>Missions closed on 22 Feb 2027, 11:59 PM. Your ticked boxes and the points you earned stay in your account.</span></div>' : '') +
      '<div class="binfo"><i>i</i><span>Rows, columns and diagonals all count: 8 lines, each paid once. Tap a box to see the mission.</span></div>' +
      '<div class="bfull' + (b.full ? ' on' : '') + '"><span>🧧</span><div><b>' + (b.full ? 'Full card · all 8 lines done!' : 'Fill all 9 boxes') + '</b><small>' + (b.full ? fmt(B.lines * B.linePts) + ' AC pts collected' : 'Complete all 8 lines for ' + fmt(B.lines * B.linePts) + ' AC pts in total') + '</small></div></div>' +
      '<button class="xnext" data-act="dysopen"><i class="ri">' + ICO.dys + '</i><span><small>NEXT CHALLENGE · 穿出你的故事</small><b>Dress Your Story</b><em>Win up to ' + fmt(D.topPrize) + ' AC pts · it also ticks a Bingo box</em></span><u>›</u></button>' +
      (window.CNY_TERMS ? '<details class="drules"><summary>CNY Bingo rules · 宾果规则</summary>' + CNY_TERMS.section('bingo') + '</details>' : '') +
      '</div>' + (m ? bingoSheet(m) : '') + (U.win ? winHTML() : '');
  }
  function bingoSheet(m) {
    const autoTxt = { shake: 'Ticks by itself once your 3 angpau are shaken.', bestie: 'Ticks by itself when your first bestie joins AC through your link.', dys: 'Ticks by itself once your Dress Your Story entry is approved by AC.' };
    const s2 = U.bingo && U.bingo.share2, closed = U.bingo && U.bingo.state !== 'open';
    return '<div class="ov" data-act="bx"><div class="mdl bsh"><button class="cx" data-act="bxx" aria-label="Close">×</button><div class="bsz">' + esc(m.zh) + '</div><h3 class="t" style="margin:4px 0 6px">' + esc(m.en) + '</h3>' +
      '<p class="sub" style="margin:0 0 12px">' + esc(m.auto ? autoTxt[m.auto] : m.how || '') + '</p>' +
      (m.steps && !m.done ? '<div class="bstp"><b>How to do it</b><ol>' + m.steps.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></div>' : '') +
      (m.done ? '<div class="bdone">✓ Done</div>'
        : closed ? '<div class="bdone off">CNY Bingo closed on 22 Feb, 11:59 PM</div>'
        : m.id === 'share' ? (s2 && s2.status === 'review' ? '<div class="bs2"><b>Second link received · AC is checking it</b><span>' + esc(s2.platform) + ' · ' + esc(s2.link) + '</span></div>' + (C.testMode ? '<button class="btn gh" data-act="bs2ok" style="margin-top:8px">Test: AC approves the second link</button>' : '')
            : (s2 && s2.status === 'rejected' ? '<p class="err">Your second link was not accepted. Please paste another public post.</p>' : '') + '<div class="lbl" style="margin-top:0">Second post link (Bingo only)</div><input class="in" id="bS2" inputmode="url" placeholder="https://www.facebook.com/…"><p class="sample">Not a new contest entry, and it doesn\'t add to the community post count.</p><button class="btn red" data-act="bs2" style="margin-top:8px">Submit second link</button><button class="btn gh" data-act="dysopen" style="margin-top:8px">Go to Dress Your Story</button>')
        : m.auto === 'dys' ? '<button class="btn red" data-act="dysopen">Go to Dress Your Story</button>'
        : m.auto === 'bestie' ? '<button class="btn red" data-go="invite">Invite besties</button>'
        : m.auto ? '' : '<a class="btn red" style="text-decoration:none;text-align:center" href="' + esc(m.link || C.missionsLink) + '" target="_blank" rel="noopener">' + esc(m.btn || 'Go to mission') + ' ›</a>' +
          (C.testMode ? '<button class="btn gh" data-act="bmark" data-id="' + esc(m.id) + '" style="margin-top:8px">Test: mark as done</button>' : '')) +
      '</div></div>';
  }

  // ================= Dress Your Story =================
  const camp = id => (U.dst ? U.dst.campaigns : []).find(c => c.id === id);
  const stLbl = e => e.status === 'approved' ? (e.likes >= D.galleryMinLikes ? '<em class="es ok">Live in gallery</em>' : '<em class="es">Approved · needs ' + (D.galleryMinLikes - e.likes) + ' more likes to show</em>') : e.status === 'rejected' ? '<em class="es no">Not accepted' + (e.note ? ': ' + esc(e.note) : '') + '</em>' : '<em class="es">In review</em>';
  const thumb = (e, cls) => e.media ? '<img class="' + cls + '" src="' + esc(e.media) + '" alt="" loading="lazy">' : '<span class="' + cls + ' ph">' + ini(e.name) + '</span>';
  const prizeTxt = c => c.prizes.map((p, i) => '<span><small>' + ['1st', '2nd', '3rd', '4th', '5th'][i] + '</small>' + fmt(p) + '</span>').join('');

  // ---------- Community Prize Challenge pieces ----------
  const kfmt = n => n >= 1000 ? (n / 1000) + 'k' : String(n);
  const rm = n => 'RM' + fmt(Math.round(n / C.pointsPerRinggit));
  const SV = {
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="9" width="17" height="4" rx="1"/><path d="M5 13v8h14v-8M12 9v12M12 9C9 9 7 7.5 7.8 5.6 8.6 3.8 11 5 12 9zm0 0c3 0 5-1.5 4.2-3.4C15.4 3.8 13 5 12 9z"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><circle cx="3" cy="7" r="1.6"/><circle cx="21" cy="7" r="1.6"/><circle cx="12" cy="4" r="1.6"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.6"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7.5-4.6-9.5-9.2C1.2 7.6 3.3 4 6.8 4c2.1 0 3.7 1.2 5.2 3 1.5-1.8 3.1-3 5.2-3 3.5 0 5.6 3.6 4.3 6.8C19.5 15.4 12 20 12 20z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14c2.4.2 4 1.6 4.5 4.5"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
    trophy: '<svg viewBox="0 0 96 104" aria-hidden="true"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#b8862f"/><stop offset=".45" stop-color="#ffe9a6"/><stop offset="1" stop-color="#c8963c"/></linearGradient></defs>' +
      '<path d="M22 14h52v14c0 19-11 32-26 32S22 47 22 28z" fill="url(#tg)"/><path d="M22 20H10c0 14 7 22 16 23M74 20h12c0 14-7 22-16 23" fill="none" stroke="url(#tg)" stroke-width="5"/>' +
      '<rect x="42" y="58" width="12" height="16" fill="url(#tg)"/><path d="M30 74h36l4 10H26z" fill="url(#tg)"/><rect x="20" y="84" width="56" height="14" rx="3" fill="#8D1820"/><rect x="34" y="88" width="28" height="6" rx="1" fill="#D9B15A"/>' +
      '<path d="M40 24l3.5 7 7.5 1-5.5 5 1.4 7.6L40 41l-6.9 3.6 1.4-7.6-5.5-5 7.5-1z" transform="translate(8 0)" fill="#fff6d8" opacity=".9"/></svg>'
  };
  const statusChip = st => ({
    won: '<em class="pjc wn">' + SV.check + 'Winner announced</em>', collecting: '<em class="pjc now">In progress</em>',
    reached: '<em class="pjc hit">Target reached</em>', hit: '<em class="pjc hit">Target reached</em>', verifying: '<em class="pjc hit">Target reached</em>', finale: '<em class="pjc hit">Target reached</em>',
    upcoming: '<em class="pjc">Coming up</em>', unachieved: '<em class="pjc off">Target not reached</em>'
  })[st.status];
  function stageNode(st, isCur) {
    const icon = st.status === 'won' ? SV.check : isCur ? (st.grand ? SV.crown : SV.gift) : st.grand ? SV.crown : SV.lock;
    const tag = st.status === 'won' ? 'button data-act="dwin" data-n="' + st.n + '"' : 'div';
    return '<li class="pn ' + st.status + (isCur ? ' cur' : '') + (st.grand ? ' grand' : '') + '"><' + tag + ' class="pni"><i>' + icon + '</i><b>Stage ' + st.n + '</b><span>' + kfmt(st.prize) + '</span><small>' + (st.grand && st.reachedAt && API.now() <= Date.parse(C.campaignEnd) ? 'Entries open' : st.reachedAt ? esc(dateOnly(st.reachedAt)) : st.status === 'unachieved' ? 'Not reached' : '<em class="pnt">' + st.target + ' posts</em>') + '</small></' + tag.split(' ')[0] + '></li>';
  }
  // How a stage winner is chosen (Irene 28 Dec: show the winning rules clearly on the page).
  // How do I win? (Irene 31 Dec UX brief): 3 short icon rules, full winner rules behind a tap.
  const winRules = st => '<div class="pwr2"><b class="pwrh">How do I win?</b><ul>' +
    '<li><i>' + SV.gift + '</i><span>' + (st.grand ? 'The community reaches ' + st.target + ' approved posts' : 'The community reaches the post target') + '</span></li>' +
    '<li><i>' + SV.heart + '</i><span>' + (st.grand ? 'Your eligible post gets the most likes by ' + esc(dateOnly(C.campaignEnd)) : 'Your eligible post receives the most likes') + '</span></li>' +
    '<li><i>' + SV.trophy + '</i><span>Each person can win only once</span></li></ul>' +
    '<p class="pwrn">' + (st.grand ? 'The grand winner is announced on ' + esc(dateOnly(D.latestAnnounce)) + ', 5 PM.' : 'Winners are announced ' + D.announceDays + ' days after each stage ends.') + '</p>' +
    '<details class="pwrd"><summary>View detailed winner rules</summary><ol>' +
    '<li><b>Reach the target.</b> Every approved post adds 1 to the community total, which never resets. When it reaches ' + st.target + ', this stage ends at once and the next one unlocks. ' + (st.grand ? 'Stage 5 unlocks at ' + st.target + ' posts, but entries stay open until ' + esc(dateOnly(C.campaignEnd)) + ', 11:59 PM. The grand winner is the most-liked eligible post among ALL posts at the final cutoff.' : 'The winner is picked from the first ' + st.target + ' approved posts and announced ' + D.announceDays + ' days later (a stage that ends in the last ' + D.announceDays + ' days is announced on ' + esc(dateOnly(D.latestAnnounce)) + ', 5 PM).') + '</li>' +
    '<li><b>AC verifies.</b> Posts must be public (Stories don\'t count), tag AC and at least 1 friend, and show a real AC outfit. Posts deleted or made private before verification are not eligible.<small class="tgr">' + esc(D.tagIG) + '<br>' + esc(D.tagFB) + '</small></li>' +
    '<li><b>Most likes wins.</b> If there is a tie: more comments, then more shares, then whoever submitted first. AC saves the counts at each judging cutoff, so later likes don\'t change a result.</li>' +
    '<li><b>One prize per person.</b> Past winners can keep posting in other categories, and their posts still count towards the targets, but they can\'t win again. Up to ' + D.stages.length + ' different winners.</li>' +
    '<li><b>Points.</b> All prize points are credited on ' + esc(dateOnly(D.pointsAt)) + '. A stage that isn\'t reached by ' + esc(dateOnly(C.campaignEnd)) + ', 11:59 PM is not awarded, with no replacement prize.</li>' +
    '<li><b>Fair play.</b> Bought likes, bots or fake accounts are disqualified.</li></ol></details></div>';
  const dshortD = t => new Intl.DateTimeFormat('en-GB', { timeZone: C.timeZone, day: 'numeric', month: 'short' }).format(new Date(t));
  const moreTxt = n => '<b>' + n + ' more post' + (n === 1 ? '' : 's') + '</b>';
  function curCard(s, me) {
    const st = s.cur >= 0 ? s.stages[s.cur] : null;
    const D2 = d => esc(dateOnly(d)), DL = x => D2(x.dl) + ', 11:59 PM';
    if (s.state === 'completed') return '<div class="pcard fin"><small class="ptag">CHALLENGE COMPLETE · 圆满结束</small><div class="pfinal">' + SV.trophy + '<div><b>All ' + s.stages.length + ' winners announced</b><span>' + fmt(s.awarded) + ' AC pts awarded</span></div></div><p class="pmsg">Thank you for dressing your story with us. Meet the winners below.</p></div>';
    if (s.state === 'ended') { const left = s.stages.filter(x => x.status === 'unachieved'); return '<div class="pcard fin"><small class="ptag">CHALLENGE ENDED · 活动结束</small><div class="pfinal">' + SV.trophy + '<div><b>' + s.winners.length + ' winner' + (s.winners.length === 1 ? '' : 's') + ' announced</b><span>' + fmt(s.awarded) + ' AC pts awarded</span></div></div><p class="pmsg">Together we reached ' + s.count + ' posts by ' + D2(s.end) + '. ' + (left.length ? 'Stage ' + left.map(x => x.n).join(' and ') + ' did not reach ' + (left.length > 1 ? 'their targets' : 'its target') + ', so ' + (left.length > 1 ? 'they stay' : 'it stays') + ' unawarded (see the rules).' : '') + ' Thank you for joining!</p></div>'; }
    // Stages that ended and are waiting for their winner (auto-unlock: the next stage is already open).
    const pend = s.stages.filter(x => (x.status === 'hit' || x.status === 'reached' || x.status === 'verifying') && !(x.grand && s.state === 'open')).map(x => '<div class="pjust">' + (x.status === 'verifying' ? '🔍' : '⏳') + ' <b>Stage ' + x.n + ' ended on ' + D2(x.reachedAt) + '.</b> ' + (x.status === 'hit' ? 'Likes count until the winner is announced on ' + D2(x.announce) + '.' : 'We are checking likes, tags and AC outfits. Winner announced on ' + D2(x.announce) + '.') + '</div>').join('');
    if (s.full && s.state === 'open') { const g = s.stages[s.stages.length - 1];
      return pend + '<div class="pcard grand"><small class="ptag">👑 GRAND PRIZE UNLOCKED · ENTRIES STILL OPEN</small><div class="pmain"><div class="ptro">' + SV.trophy + '</div><div class="pamt"><b>' + fmt(g.prize) + '</b><small>AC pts</small><span>1 winner · worth ' + rm(g.prize) + '</span></div></div>' +
        '<div class="pprog"><div class="phd"><span>Approved posts from everyone</span><b>' + s.count + '</b></div><div class="pbar"><i style="width:100%"></i></div></div>' +
        '<p class="pmsg hit">🎉 <b>All ' + s.stages.length + ' stages unlocked!</b> Keep posting until ' + D2(s.end) + ', 11:59 PM. The grand prize goes to the most-liked post among all posts at the end of the campaign, announced on ' + D2(C.dys.latestAnnounce) + '. Past winners can\'t win again.</p>' +
        '<div class="pcta"><button class="btn red" data-act="djoin" data-c="A">' + SV.cam + 'Join the Challenge</button><button class="btn gold" data-go="invite">Invite Besties to Join</button></div></div>'; }
    if (s.state === 'finale') return pend + '<div class="pcard fin"><small class="ptag">ALL STAGES UNLOCKED · 全部解锁</small><div class="pfinal">' + SV.trophy + '<div><b>' + (s.full ? 'All ' + s.stages.length + ' stages reached!' : 'Entries closed') + '</b><span>' + s.count + ' approved posts</span></div></div><p class="pmsg">' + '' + 'The remaining winners are announced by ' + D2(C.dys.latestAnnounce) + ', and all prize points are credited on ' + D2(s.pointsAt) + '.</p></div>';
    if (!st) return '';
    const msg = {
      collecting: '<p class="pmsg">Only ' + moreTxt(st.left) + ' to unlock this prize!</p>'
    }[st.status] || '';
    const just = (s.justWon && s.state === 'open' ? '<div class="pjust">🎊 <b>Stage ' + s.justWon.stage + ' winner announced!</b> ' + esc(s.justWon.name) + ' won ' + fmt(s.justWon.prize) + ' pts, credited on ' + D2(s.pointsAt) + '.</div>' : '') + pend;
    const ctas = s.state === 'open' ? '<div class="pcta">' + (!me ? '<button class="btn red" data-act="djoin" data-c="A">' + SV.cam + 'Join the Challenge</button>' : '') + '<button class="btn gold" data-go="invite">Invite Besties to Join</button></div>' : '';
    return just + '<div class="pcard' + (st.grand ? ' grand' : '') + '"><small class="ptag">' + (st.grand ? '👑 GRAND PRIZE · ' : 'CURRENT PRIZE · ') + 'STAGE ' + st.n + '</small>' +
      '<div class="pmain"><div class="ptro">' + SV.trophy + '</div><div class="pamt"><b>' + fmt(st.prize) + '</b><small>AC points · Worth ' + rm(st.prize) + '</small><span class="pwk">1 winner · unlocks at ' + st.target + ' approved posts</span></div></div>' +
      '<div class="pprog"><div class="phd"><span>Approved community posts</span><b>' + s.count + ' <small>/ ' + st.target + '</small></b></div><div class="pbar"><i style="width:' + st.pct + '%"></i></div></div>' + msg + winRules(st) + ctas + '</div>';
  }
  // ---------- personal card ----------
  // The player's entries (1 per category). "Primary" = the winning one, else the best-ranked one.
  const myList = () => (U.mine || []).filter(e => e.campaign === 'A');
  function myMe(s) {
    const l = myList(); if (!l.length) return null;
    const won = s.winners.find(w => l.some(e => e._id === w.entryId));
    const rk = e => U.myRanks && U.myRanks[e._id] || 9999;
    const e = won ? l.find(x => x._id === won.entryId) : l.slice().sort((a, b) => (a.status === 'approved' ? 0 : 1) - (b.status === 'approved' ? 0 : 1) || rk(a) - rk(b) || b.likes - a.likes)[0];
    return { e, rank: rk(e) < 9999 ? rk(e) : 0, won: won || null, all: l };
  }
  // ---------- Your Story Journey + Your Story Collection (Irene, 28 Dec redesign) ----------
  // Category icons: one coordinated set (deep red bodies, soft red for people behind, gold accents).
  const PPL = (() => {
    const p = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/><path d="M' + (x - r * 1.9) + ' 44c0-' + (r * 2.1).toFixed(1) + ' ' + (r * .9).toFixed(1) + '-' + (r * 3.1).toFixed(1) + ' ' + (r * 1.9).toFixed(1) + '-' + (r * 3.1).toFixed(1) + 's' + (r * 1.9).toFixed(1) + ' ' + r + ' ' + (r * 1.9).toFixed(1) + ' ' + (r * 3.1).toFixed(1) + 'z" transform="translate(0 ' + (y - 44 + r * 4.3).toFixed(1) + ')" fill="' + c + '"/>';
    const R = '#8d1820', S = '#d27a82', G = '#d9b15a';
    const svg = b => '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#fff7e6" stroke="' + G + '" stroke-width="1.2"/><g>' + b + '</g></svg>';
    const heart = (x, y, s) => '<path d="M' + x + ' ' + (y + s * .9) + 'c-' + s + '-.7-' + (s * 1.6) + '-1.4-' + (s * 1.6) + '-2.3 0-.7.5-1.2 1.1-1.2.3 0 .5.1.5.4.1-.3.3-.4.6-.4.6 0 1.1.5 1.1 1.2' + ' 0 .9-.6 1.6-1.7 2.3z" fill="' + G + '" transform="scale(1)"/>';
    return {
      me: svg(p(24, 17, 6, R) + '<circle cx="24" cy="25.5" r="1.4" fill="' + G + '"/>'),
      couple: svg(p(17.5, 19, 5, S) + p(30.5, 19, 5, R) + '<path d="M24 14.6c-1.6-1.1-2.7-2-2.7-3.2 0-.9.7-1.5 1.4-1.5.6 0 1 .3 1.3.8.3-.5.7-.8 1.3-.8.7 0 1.4.6 1.4 1.5 0 1.2-1.1 2.1-2.7 3.2z" fill="' + G + '"/>'),
      friends: svg(p(14.5, 20, 4.4, S) + p(33.5, 20, 4.4, S) + p(24, 18, 5, R) + '<circle cx="24" cy="26.2" r="1.2" fill="' + G + '"/>'),
      family: svg(p(15.5, 18, 4.8, S) + p(32.5, 18, 4.8, R) + p(24, 26, 3.4, R) + '<circle cx="24" cy="10" r="1.6" fill="' + G + '"/><path d="M24 7.6v-2" stroke="' + G + '" stroke-width="1" stroke-linecap="round"/>')
    };
  })();
  const WHO_ZH = { me: '我的独家故事', couple: '我们的甜蜜故事', friends: '闺蜜的美好时光', family: '一家人的幸福故事' };
  const WHO_EN = { me: 'Just Me', couple: 'Couple', friends: 'Friends', family: 'Family' };
  const ICO_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  const ICO_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
  const ICO_ARR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const BLOSSOM = '<svg class="ysbl" viewBox="0 0 60 40" aria-hidden="true"><path d="M2 6C18 10 30 16 58 36" stroke="#8a5a44" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
    [[16, 10, 4.2], [33, 19, 5], [48, 29, 3.6]].map(([x, y, r]) => [0, 1, 2, 3, 4].map(k => { const a = k * 1.2566; return '<circle cx="' + (x + Math.cos(a) * r * .75).toFixed(1) + '" cy="' + (y + Math.sin(a) * r * .75).toFixed(1) + '" r="' + (r * .55).toFixed(1) + '" fill="#f4b6c2"/>'; }).join('') + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * .3).toFixed(1) + '" fill="#d9b15a"/>').join('') + '</svg>';
  const entState = (s, e) => s.winners.find(w => w.entryId === e._id) ? 'won' : e.status === 'review' ? 'review' : e.status === 'rejected' ? 'rejected' : 'approved';
  function meCard(s, me) {
    if (!me) return '';
    const list = me.all.slice().sort((a, b) => b.submittedAt - a.submittedAt);
    const e = list.find(x => x._id === U.yjf) || (me.won ? me.e : list[0]);
    const st = entState(s, e), won = s.winners.find(w => w.entryId === e._id), who = API.dysWhoOf(e);
    const left = e.submittedAt + D.editDays * 864e5 - API.now(), canEdit = s.state === 'open' && st !== 'won' && left > 0, days = Math.max(1, Math.ceil(left / 864e5));
    const H = { review: ['Entry Submitted', 'Pending Verification', 'pend', 'We are checking your post. Once approved, it will count towards the Community Prize Challenge.'],
      approved: ['Entry Approved', 'Approved · counting', 'ok2', 'Your post is verified and counts towards the Community Prize Challenge. Keep sharing it to collect more likes!'],
      won: ['Winning Entry', 'Stage ' + (won && won.stage) + ' winner', 'win', won ? fmt(won.prize) + ' AC pts were added to your AC account on ' + esc(dateOnly(won.at)) + '. Thank you for sharing your story!' : ''],
      rejected: ['Action Required', 'Needs your attention', 'bad', esc(e.note || 'We could not verify this post.') + ' Please check that it is public, tags ' + esc(D.tagAccount) + ' and shows a real AC outfit.'] }[st];
    const step = st === 'review' ? 1 : st === 'rejected' ? 1 : 3;
    const steps = [['Submitted', 'done'], ['Under Review', step > 1 ? 'done' : st === 'rejected' ? 'err' : 'now'], ['Approved', step > 2 ? 'done' : 'next']];
    const sIco = c => c === 'done' ? SV.check : c === 'now' ? ICO_CLOCK : c === 'err' ? '<b>!</b>' : '';
    const tabs = list.length > 1 ? '<div class="yjtab">' + list.map(x => '<button class="' + (x._id === e._id ? 'on' : '') + '" data-act="yjf" data-id="' + esc(x._id) + '">' + esc(WHO_EN[API.dysWhoOf(x)]) + '</button>').join('') + '</div>' : '';
    const stats = st === 'approved' || st === 'won' ? '<div class="yjst">' + (st === 'won' ? '' : '<div><b>' + (U.myRanks && U.myRanks[e._id] ? '#' + U.myRanks[e._id] : '–') + '</b><span>Rank</span></div>') + '<div><b>' + fmt(e.likes) + '</b><span>Likes</span></div><div><b>' + fmt(e.comments) + '</b><span>Comments</span></div>' + (st === 'won' ? '<div><b>' + fmt(e.shares) + '</b><span>Shares</span></div>' : '') + '</div>' +
      (st === 'approved' && e.likes < D.galleryMinLikes ? '<p class="yjlow">It shows in the public gallery once it has ' + D.galleryMinLikes + ' likes (' + (D.galleryMinLikes - e.likes) + ' to go).</p>' : '') : '';
    return '<div class="yj ' + st + '">' + BLOSSOM +
      '<div class="yjh"><span class="yjmd"><svg viewBox="0 0 48 56" aria-hidden="true"><path d="M14 30l-6 24 9-5 5 7 4-24z" fill="#a3141c"/><path d="M34 30l6 24-9-5-5 7-4-24z" fill="#8d1820"/><circle cx="24" cy="21" r="17" fill="#d9b15a"/><circle cx="24" cy="21" r="13" fill="#f8e4a8" stroke="#c99312" stroke-width="1.2"/>' +
      (st === 'won' ? '<path d="M15 25l2-9 4 4 3-6 3 6 4-4 2 9z" fill="#a3141c"/>' : st === 'rejected' ? '<path d="M24 13v10" stroke="#a3141c" stroke-width="3.2" stroke-linecap="round"/><circle cx="24" cy="28" r="2" fill="#a3141c"/>' : '<path d="M17.5 21.5l4.5 4.5 8.5-9" fill="none" stroke="#a3141c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>') + '</svg></span>' +
      '<div><small>YOUR STORY JOURNEY</small><b>' + H[0] + '</b><em class="yjpill ' + H[2] + '">' + (st === 'review' ? ICO_CLOCK : st === 'won' ? SV.crown : st === 'approved' ? SV.check : '') + H[1] + '</em></div></div>' +
      tabs + '<p class="yjcat">' + PPL[who] + '<span><b>' + esc(WHO_EN[who]) + ' entry</b> · ' + WHO_ZH[who] + '<br><small>Submitted ' + esc(dateOnly(e.submittedAt)) + ' · ' + esc(e.platform) + '</small></span></p>' +
      '<p class="yjd">' + H[3] + '</p>' +
      '<ol class="yjp">' + steps.map(x => '<li class="' + x[1] + '"><i>' + sIco(x[1]) + '</i><span>' + x[0] + '</span></li>').join('') + '</ol>' + stats +
      '<div class="yjb">' + (canEdit ? '<button class="yjc" data-act="djoin" data-c="A" data-id="' + esc(e._id) + '"><i>' + ICO_EDIT + '</i><span><b>Change My Post</b><small>Within ' + D.editDays + ' days of submission · ' + days + ' day' + (days > 1 ? 's' : '') + ' left</small></span></button>' : '') +
      '<button class="yjv" data-act="dent" data-id="' + esc(e._id) + '"><span>View My Entry</span>' + ICO_ARR + '</button></div>' +
      (!canEdit && st !== 'won' && s.state === 'open' ? '<p class="yjx">The ' + D.editDays + '-day change window for this post has ended.</p>' : '') + '</div>';
  }
  function catStrip(s, me) {
    if (!me && s.state !== 'open') return '';
    const all = me ? me.all : [], n = all.length, tot = D.whoOptions.length;
    const cards = D.whoOptions.map(w => {
      const e = all.find(x => API.dysWhoOf(x) === w[0]), k = w[0];
      const st = e ? entState(s, e) : 'none';
      const lab = { none: s.state === 'open' ? '<em class="ysj">+ Join</em>' : '<em class="ysn">Closed</em>', review: '<em class="yss pend">' + ICO_CLOCK + 'Submitted</em>', approved: '<em class="yss ok2">' + SV.check + 'Approved</em>', won: '<em class="yss win">' + SV.crown + 'Winner</em>', rejected: '<em class="yss bad">! Action needed</em>' }[st];
      const act = e ? 'data-act="dent" data-id="' + esc(e._id) + '"' : s.state === 'open' ? 'data-act="djoin" data-c="A" data-w="' + k + '"' : 'disabled';
      return '<button class="ysc ' + st + '" ' + act + '>' + PPL[k] + '<b>' + WHO_EN[k] + '</b><small>' + WHO_ZH[k] + '</small>' + lab + '</button>';
    }).join('');
    return '<div class="ys">' + BLOSSOM + '<div class="ysh"><b>Your Story Collection</b><small>记录属于你的新年故事</small></div>' +
      '<p class="ysw">' + tot + ' Ways to Share Your Story!</p>' + (n ? '<p class="ysln"><b><i>' + SV.check + '</i>' + n + '/' + tot + ' categories joined</b><span>' + (n < tot ? 'Joining more is optional.' : 'Thank you for sharing!') + '</span></p>' : '') +
      '<div class="ysg">' + cards + '</div>' +
      '<div class="ysr">' + (me && me.won ? '<b>Keep Sharing Your Beautiful Moments!</b><span>You\'ve already won a prize! You can still join other categories and help our community unlock bigger prizes.</span>' :
        '<b>Join any category you like!</b><ul class="ysrl">' + ['Join one or more categories.', 'One entry per category (max. ' + tot + ' entries).', 'Each person can only win once.'].map(t => '<li><i>' + SV.check + '</i>' + t + '</li>').join('') + '</ul>') + '</div></div>';
  }
  function winnersHTML(s) {
    const D2 = d => esc(dateOnly(d));
    const ws = s.winners.slice().reverse();
    const cards = ws.map((w, i) => '<a class="wcard' + (s.stages[w.stage - 1].grand ? ' grand' : '') + '" id="win' + w.stage + '" href="' + (/^https:\/\//.test(w.link) ? esc(w.link) : '#') + '" target="_blank" rel="noopener">' +
      '<span class="wph">' + (w.media ? '<img src="' + esc(w.media) + '" alt="" loading="lazy">' : '') + (i === 0 ? '<em class="wlat">Latest winner</em>' : '') + '</span>' +
      '<span class="wtx"><small>' + (s.stages[w.stage - 1].grand ? '👑 GRAND PRIZE' : 'STAGE ' + w.stage + ' WINNER') + '</small><b>' + esc(w.name) + '</b><strong>' + fmt(w.prize) + ' <em>AC pts</em></strong>' +
      '<span class="wct">♥ ' + fmt(w.likes) + ' · 💬 ' + fmt(w.comments) + ' · ↗ ' + fmt(w.shares) + ' <u>verified</u></span><span class="wdt">' + esc(w.platform) + ' · ' + D2(w.at) + (w.sample ? ' · <u class="smp">sample</u>' : '') + '</span></span></a>').join('');
    const nextSt = s.cur >= 0 ? s.stages[s.cur] : null;
    const ph = !s.winners.length && nextSt ? '<div class="wph0"><span>' + SV.crown + '</span><b>Our first winner is coming soon</b><small>Stage 1 · ' + fmt(s.stages[0].prize) + ' AC pts · ' + (s.stages[0].announce ? 'announced on ' + D2(s.stages[0].announce) : 'announced ' + D.announceDays + ' days after we reach ' + s.stages[0].target + ' posts') + '</small></div>' : '';
    return '<div class="dsech"><b>Meet Our Winners</b><small class="zh">恭喜获奖者</small></div>' + (cards ? (ws.length > 1 ? '<p class="swp">⇆ Swipe to explore previous winners</p>' : '') + '<div class="wcar">' + cards + '</div>' : ph) +
      s.stages.filter(x => (x.status === 'hit' || x.status === 'reached' || x.status === 'verifying') && x.announce && !(x.grand && s.state === 'open')).map(x => '<p class="wpend"><b>🎉 Target reached!</b> Our ' + fmt(x.prize) + ' AC points winner will be announced on ' + D2(x.announce) + '.</p>').join('');
  }
  function winSheet(s, n) {
    const w = s.winners.find(x => x.stage === n); if (!w) return '';
    return '<div class="ov" data-act="dwinx"><div class="mdl wsh"><button class="cx" data-act="dwinxx" aria-label="Close">×</button>' +
      (w.media ? '<img class="wshi" src="' + esc(w.media) + '" alt="">' : '') + '<small class="wshk">' + (s.stages[n - 1].grand ? '👑 GRAND PRIZE WINNER' : 'STAGE ' + n + ' WINNER') + '</small><h3>' + esc(w.name) + '</h3>' +
      '<p class="wsha">' + fmt(w.prize) + ' <small>AC pts</small></p><p class="wshc">♥ ' + fmt(w.likes) + ' · 💬 ' + fmt(w.comments) + ' · ↗ ' + fmt(w.shares) + ' · verified</p><p class="wshd">' + esc(w.platform) + ' · announced ' + esc(dateOnly(w.at)) + (w.sample ? ' · sample' : '') + '</p>' +
      (/^https:\/\//.test(w.link) ? '<a class="btn red" style="text-decoration:none;text-align:center" href="' + esc(w.link) + '" target="_blank" rel="noopener">View the winning post ›</a>' : '') + '</div></div>';
  }
  // ---------- gallery ----------
  const PER = 16;
  function galleryHTML(s, me) {
    const g = U.gal.A, f = U.gf || 'new';
    const tabs = '<div class="gft">' + [['new', 'Latest'], ['top', 'Top Leaders'], ['me', 'My Entry']].map(x => '<button class="' + (f === x[0] ? 'on' : '') + '" data-act="gfil" data-f="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    const upd = '<p class="gup">Engagement last updated: ' + (g.lastSync ? esc(dayTime(g.lastSync)) : 'not yet') + ' · counts are verified by AC</p>';
    if (f === 'me') return tabs + myEntryPanel(s, me) ;
    const live = s.cur >= 0;
    const list = f === 'new' ? g.shown.slice().sort((a, b) => b.submittedAt - a.submittedAt) : g.shown.filter(e => !e.won).concat(g.shown.filter(e => e.won));
    const card = e => '<a class="gc' + (e.won ? ' won' : e.rank <= 3 && live ? ' lead' : '') + '" href="' + (/^https:\/\//.test(e.link) ? esc(e.link) : '#') + '" target="_blank" rel="noopener">' + thumb(e, 'gim') +
      (e.won ? '' : e.rank <= 3 && live ? '<i class="gmd m' + e.rank + '">' + e.rank + '</i>' : '') +
      '<span class="gnm">' + esc(e.name) + (e.won ? '<em class="gwt">🏆 Stage ' + e.won + ' winner</em>' : '') + '<i>' + esc(e.platform) + (f === 'new' ? ' · ' + esc(dateOnly(e.submittedAt)) : '') + '</i></span><span class="gct"><b>♥ ' + fmt(e.likes) + '</b><span>💬 ' + fmt(e.comments) + '</span><span>↗ ' + fmt(e.shares) + '</span></span><span class="gview">View post on ' + esc(e.platform) + ' ↗</span></a>';
    if (!list.length) return tabs + upd + '<div class="ggrid">' + ['cny-3', 'cny-2', 'cny-4', 'cny-6'].map(x => '<div class="gc pick"><img class="gim" src="img/' + x + '.jpg" alt=""><span class="gnm">AC Pick</span><span class="gmt"><i>For inspiration · not competing</i></span></div>').join('') + '</div><p class="gnote">No approved entries yet. These AC Picks are for ideas only.</p>';
    const pages = []; for (let k = 0; k < list.length; k += PER) pages.push(list.slice(k, k + PER));
    const np = pages.length, pg = Math.min(U.gp || 0, np - 1);
    const nav = np > 1 ? '<div class="gnav"><button data-act="gpg" data-d="-1" id="gPrev"' + (pg === 0 ? ' disabled' : '') + '>‹ Previous</button><span id="gPgN">Page ' + (pg + 1) + ' of ' + np + '</span><button data-act="gpg" data-d="1" id="gNext"' + (pg === np - 1 ? ' disabled' : '') + '>Next ›</button></div>' +
      (np <= 6 ? '<div class="gdots" id="gDots">' + pages.map((x, k) => '<i class="' + (k === pg ? 'on' : '') + '"></i>').join('') + '</div>' : '') : '';
    return tabs + upd + (np > 1 ? '<p class="swp">⇆ Swipe left or right to explore more looks · <span class="zh">左右滑动，查看更多精彩穿搭</span></p>' : '') +
      '<div class="gpages" id="gPages" data-n="' + np + '" data-total="' + list.length + '">' + pages.map(pp => '<div class="gpage"><div class="ggrid">' + pp.map(card).join('') + '</div></div>').join('') + '</div>' +
      '<p class="gcnt" id="gCnt">Showing ' + (pg * PER + 1) + '–' + Math.min(list.length, (pg + 1) * PER) + ' of ' + list.length + ' entries</p>' + nav +
      (g.hidden ? '<p class="gnote">' + g.hidden + ' more valid entr' + (g.hidden > 1 ? 'ies are' : 'y is') + ' collecting likes. They count for the stages already and show here at ' + D.galleryMinLikes + '+ likes.</p>' : '');
  }
  function myEntryPanel(s, me) {
    if (!me) return '<div class="gme0"><span>' + SV.cam + '</span><b>You haven\'t joined yet</b><small>Share your AC look and help unlock the next prize.</small>' + (s.state === 'open' ? '<button class="btn red" data-act="djoin" data-c="A">Join Now</button>' : '') + '</div>';
    return me.all.map(e => {
      const auto = D.autoSyncPlatforms.includes(e.platform), won = s.winners.find(w => w.entryId === e._id), rank = U.myRanks && U.myRanks[e._id];
      const status = won ? '🏆 Stage ' + won.stage + ' winner' : e.status === 'review' ? 'Pending verification' : e.status === 'rejected' ? 'Not accepted' : e.likes >= D.galleryMinLikes ? 'Verified · in the gallery' : 'Verified · not in the public gallery yet (' + D.galleryMinLikes + '+ likes)';
      const left = e.submittedAt + D.editDays * 864e5 - API.now(), canEdit = s.state === 'open' && !won && left > 0;
      return '<div class="gme">' + thumb(e, 'gmei') + '<div class="gmeb"><small>' + esc(API.dysWhoName(API.dysWhoOf(e))) + ' · ' + esc(status) + '</small><h4>' + esc(e.name) + '</h4>' +
        '<div class="decn"><span><b>' + (rank ? '#' + rank : '–') + '</b>rank</span><span><b>' + fmt(e.likes) + '</b>likes</span><span><b>' + fmt(e.comments) + '</b>comments</span><span><b>' + fmt(e.shares) + '</b>shares</span></div>' +
        '<p class="dsrc">' + esc(e.platform) + ' · ' + (auto ? 'synced automatically' : 'counts updated by the AC team') + (e.syncedAt ? ' · last updated ' + esc(dayTime(e.syncedAt)) : '') + '</p>' +
        '<div class="mebt"><a class="btn gh" style="text-decoration:none;text-align:center" href="' + esc(e.link) + '" target="_blank" rel="noopener">View original post ›</a><button class="btn red" data-act="dshare" data-id="' + esc(e._id) + '">Share My Entry</button></div>' +
        (canEdit ? '<button class="chip" data-act="djoin" data-c="A" data-id="' + esc(e._id) + '" style="margin-top:8px">Change my post link · ' + Math.max(1, Math.ceil(left / 864e5)) + ' day' + (Math.ceil(left / 864e5) > 1 ? 's' : '') + ' left</button>' : !won && s.state === 'open' ? '<p class="dsrc">The ' + D.editDays + '-day change window has ended for this post.</p>' : '') + '</div></div>';
    }).join('') + (s.state === 'open' && me.all.length < D.whoOptions.length ? '<button class="btn gh" data-act="djoin" data-c="A" style="margin:8px 12px 0;width:calc(100% - 24px)">+ Join another category</button>' : '');
  }
  const dayTime = t => { const d = new Date(t), n = new Date(API.now()); const f = o => new Intl.DateTimeFormat('en-MY', Object.assign({ timeZone: C.timeZone }, o)).format(d);
    return (f({ day: 'numeric', month: 'short' }) === new Intl.DateTimeFormat('en-MY', { timeZone: C.timeZone, day: 'numeric', month: 'short' }).format(n) ? 'Today' : f({ day: 'numeric', month: 'short' })) + ', ' + f({ hour: 'numeric', minute: '2-digit' }); };

  // ---------- hero (poster style, 28 Dec) ----------
  const HX = {
    plum: (cls) => '<svg class="' + cls + '" viewBox="0 0 160 120" aria-hidden="true"><path d="M2 8C30 20 52 30 70 52s40 38 86 46M44 30c6-12 18-18 30-18M88 66c10-6 22-6 32 0M64 46c-2 12 2 24 10 32" fill="none" stroke="#7a4a3a" stroke-width="3" stroke-linecap="round"/>' +
      [[40, 28, 1], [74, 12, .8], [70, 52, 1.1], [118, 66, .9], [150, 96, 1], [76, 80, .8], [104, 84, .6]].map(f => '<g transform="translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')">' + [0, 72, 144, 216, 288].map(r => '<ellipse cx="0" cy="-6" rx="5" ry="6.2" fill="#f4a7b6" transform="rotate(' + r + ')"/>').join('') + '<circle r="2.6" fill="#d9b15a"/></g>').join('') +
      '<circle cx="56" cy="40" r="3" fill="#f7c3cd"/><circle cx="96" cy="58" r="2.6" fill="#f7c3cd"/></svg>',
    lantern: '<svg class="hxl" viewBox="0 0 60 120" aria-hidden="true"><path d="M30 0v14" stroke="#b8892d" stroke-width="2"/><rect x="20" y="14" width="20" height="7" rx="2" fill="#d9b15a"/>' +
      '<ellipse cx="30" cy="48" rx="26" ry="28" fill="url(#lg)"/><defs><radialGradient id="lg" cx=".4" cy=".35"><stop offset="0" stop-color="#e8343d"/><stop offset="1" stop-color="#8d1820"/></radialGradient></defs>' +
      '<path d="M30 20c-10 8-10 48 0 56M30 20c10 8 10 48 0 56M12 30c-4 10-4 26 0 36M48 30c4 10 4 26 0 36" fill="none" stroke="#d9b15a" stroke-width="1.2" opacity=".8"/>' +
      '<rect x="20" y="74" width="20" height="7" rx="2" fill="#d9b15a"/><path d="M30 81v8" stroke="#b8892d" stroke-width="2"/><path d="M26 89h8l-1 26h-6z" fill="#c3262f"/></svg>',
    cloud: '<svg class="hxc" viewBox="0 0 64 30" aria-hidden="true"><path d="M6 24c-6 0-6-9 1-9 0-6 9-8 12-3 2-7 13-8 16-1 3-4 11-3 11 3 7-1 10 5 6 9z" fill="none" stroke="#d9b15a" stroke-width="2"/><path d="M18 20c2-3 6-3 8 0M34 18c2-3 6-3 8 0" fill="none" stroke="#d9b15a" stroke-width="1.6"/></svg>',
    // Soft pink silk waves with thin gold curves flowing out from both sides of the grand prize plaque (Irene, 31 Dec)
    wave: '<svg class="hxwv" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 46C40 30 70 64 110 52S170 34 200 50S260 70 290 52S360 30 400 46V86C360 70 330 98 290 88S230 66 200 80S140 104 110 90S40 70 0 86z" fill="#eeb6c2" opacity=".6"/>' +
      '<path d="M0 64C36 50 72 82 112 70S172 52 200 66S258 86 292 70S364 50 400 64V96C362 84 328 108 290 100S232 82 200 92S138 112 108 102S38 84 0 96z" fill="#f6d0d8" opacity=".85"/>' +
      '<path d="M0 50C40 34 70 68 110 56S170 38 200 54" fill="none" stroke="#d4a64e" stroke-width="1.2" opacity=".85"/><path d="M200 54S260 74 290 56S360 34 400 50" fill="none" stroke="#d4a64e" stroke-width="1.2" opacity=".85"/>' +
      '<path d="M0 82C38 70 72 96 110 86" fill="none" stroke="#e8c98a" stroke-width=".8" opacity=".6"/><path d="M290 86C328 96 362 70 400 82" fill="none" stroke="#e8c98a" stroke-width=".8" opacity=".6"/></svg>',
    silk: '<svg class="hxs" viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C70 10 130 60 200 36S330 14 390 30V70H0z" fill="#f6d2d8" opacity=".7"/><path d="M0 52C80 30 150 70 230 48S340 34 390 46V70H0z" fill="#f9dfe4"/>' +
      '<path d="M0 40C70 10 130 60 200 36S330 14 390 30" fill="none" stroke="#f8e4a8" stroke-width="1.5" opacity=".9"/><path d="M0 60C90 44 160 74 250 58S350 50 390 56V70H0z" fill="#fff0f2"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>'
  };
  function heroHTML(s, me, head, grand) {
    // Hero CTA (Irene, 28 Dec, option A): a small status capsule above a short button.
    const HI = {
      clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
      alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3.5l9.5 16.5h-19z" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.4v.1"/></svg>',
      photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8 8.5"/></svg>',
      trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v4.5a5 5 0 01-10 0z"/><path d="M7 6H4.5a3 3 0 003 4M17 6h2.5a3 3 0 01-3 4M12 13.5V17M8.5 20h7l-1-3h-5z"/></svg>',
      chev: '<svg class="hxjc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'
    };
    let cta = '', pill = '';
    if (me) {
      const l = me.all, n = l.length, c = { review: 0, approved: 0, rejected: 0 };
      l.forEach(e => { if (c[e.status] != null) c[e.status]++; });
      const bad = l.find(e => e.status === 'rejected');
      const word = { review: 'pending verification', approved: 'approved', rejected: 'action required' };
      let txt, ic;
      if (n === 1) txt = { review: 'Entry submitted · Pending verification', approved: 'Entry approved', rejected: 'Action required' }[me.e.status] || 'Entry submitted';
      else {
        const parts = ['approved', 'review', 'rejected'].filter(k => c[k]);
        txt = parts.length === 1 ? n + ' entries · All ' + word[parts[0]] : parts.length === 2 ? parts.map(k => c[k] + ' ' + word[k]).join(' · ') : n + ' entries · ' + parts.map(k => c[k] + ' ' + word[k]).join(' · ');
      }
      if (me.won) { ic = HI.trophy; txt = 'Congratulations, Winner!'; }
      else ic = c.rejected ? HI.alert : c.review ? HI.clock : SV.check;
      pill = '<div class="hxs2' + (me.won ? ' w' : c.rejected ? ' b' : '') + '">' + ic + '<span>' + txt + '</span></div>';
      cta = me.won ? '<button class="hxj" data-act="dme">' + SV.crown + '<span>View My Winning Entry</span>' + HI.chev + '</button>'
        : bad ? '<button class="hxj" data-act="dent" data-id="' + esc(bad._id) + '">' + HI.photo + '<span>Review My Entry</span>' + HI.chev + '</button>'
        : '<button class="hxj" data-act="dme">' + HI.photo + '<span>View My Entry</span>' + HI.chev + '</button>';
    } else if (s.state === 'open') cta = '<button class="hxj" data-act="djoin" data-c="A">' + SV.cam + 'Join Now</button>';
    return '<div class="dh3">' + HX.plum('hxp1') + HX.lantern + HX.plum('hxp2') +
      '<div class="hxm"><i class="hxsun"></i><i class="hxring"></i><div class="hxph"><img src="img/dys-real.jpg" alt="Two AC models in modern cheongsam brocade tops"></div></div>' +
      '<div class="hxsp">' + [[18, 30, 0], [62, 18, .8], [88, 44, 1.6], [46, 58, 2.2], [8, 70, 1.1], [94, 80, .4]].map(p => '<i style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:' + p[2] + 's"></i>').join('') + '</div>' +
      '<div class="hxt"><h2>Dress Your<br>Story</h2><div class="hxz">穿出你的故事</div>' +
      '<div class="hxr"><span>Real Moments, Real Style</span></div><div class="hxrz">真实时刻，真我风格</div>' +
      '<div class="hxd">' + HX.cal + '<span>' + head + '</span></div></div>' +
      '<div class="hxgw">' + HX.wave + '<div class="hxg">' + HX.cloud + HX.cloud.replace('hxc', 'hxc r') + ['otl', 'otr', 'obl', 'obr'].map(k => '<i class="hxo ' + k + '"><svg viewBox="0 0 22 22" aria-hidden="true"><path d="M2 20V7a5 5 0 0 1 5-5h13" /><path d="M6 20V10a4 4 0 0 1 4-4h10" /><path d="M10 14h4v-4" /></svg></i>').join('') + '<i class="hxgc">' + SV.crown + '</i><small>✦ GRAND PRIZE ✦</small><b><em>Up to</em> ' + fmt(grand.prize) + '</b><span class="hxgs">AC points · Worth ' + rm(grand.prize) + '</span></div></div>' +
      HX.silk + '</div>' + (cta ? '<div class="hxjw' + (pill ? ' st' : '') + '">' + pill + cta + '</div>' : '') +
      '<div class="dhl hxst"><div>' + SV.cal + '<b>' + esc(dshortD(Date.parse(C.campaignStart))) + ' – ' + esc(dshortD(s.end)) + '</b><span>2027 · ends 11:59 PM</span></div><div>' + SV.users + '<b>Up to 5</b><span>Winners</span></div><div>' + SV.crown + '<b>' + fmt(s.totalPool) + '</b><span>Maximum prize pool (pts)</span></div></div>';
  }

  function scrDys() {
    if (!isMember()) { U.after = 'dys'; return scrLogin(); }
    const s = U.dst;
    if (!s) { setTimeout(() => busy(() => loadFor('dys'))); return '<div class="pad">Loading…</div>'; }
    const me = myMe(s);
    const grand = D.stages[D.stages.length - 1];
    const head = s.state === 'open' ? 'Submit by ' + esc(dateOnly(s.end)) + ', 11:59 PM' : s.state === 'before' ? 'Opens ' + esc(dateOnly(Date.parse(C.campaignStart))) : 'Entries closed';
    setTimeout(galInit);
    return '<div class="chl b3 dv2">' + appTag +
      heroHTML(s, me, head, grand) +
      // How to Join, right under the hero (Irene 31 Dec UX brief): 3 simple steps
      '<div class="hj4"><div class="dsech"><b>3 Simple Steps to Win</b><small class="zh">简单三步，赢取新年大奖</small></div><div class="hj3">' +
      '<div><i>' + SV.cam + '</i><b>Create Your Look</b><em class="zh">穿上 AC</em><span>Wear AC and take a photo or video</span></div><u>›</u>' +
      '<div><i>' + SV.share + '</i><b>Share Your Story</b><em class="zh">分享你的故事</em><span>Post publicly and tag AC</span></div><u>›</u>' +
      '<div><i>' + SV.heart + '</i><b>Collect Likes</b><em class="zh">集赞赢大奖</em><span>Submit your post link and collect likes</span></div></div>' +
      '<p class="hj4s">' + D.whoOptions.length + ' categories · Up to ' + D.stages.length + ' winners · Up to ' + fmt(grand.prize) + ' AC points</p></div>' +
      // 3-4 prize challenge
      '<div class="pchal"><div class="pch"><i class="pcrown">' + SV.crown + '</i><h3>Community Prize Challenge</h3><div class="zh pzh">全民解锁大奖 · 越多人参与，大奖越丰厚</div><p><b>More entries, bigger prizes!</b> Every approved post helps unlock the next prize.</p></div>' +
      '<div class="pst"><div><b>' + fmt(s.awarded) + '</b><span>AC pts awarded</span></div><div><b>' + s.winners.length + ' <small>/ ' + s.stages.length + '</small></b><span>Winners announced</span></div></div>' +
      '<ol class="prow">' + s.stages.map((st, i) => stageNode(st, i === s.cur && s.state !== 'ended')).join('') + '</ol>' + '<p class="ptap"><b>Prizes in AC Points</b>' + (s.winners.length ? ' · tap a finished stage to see its winner' : '') + '</p>' + curCard(s, me) + '</div>' +
      // 5 personal
      meCard(s, me) + catStrip(s, me) +
      // 6 journey
      '<div class="pjour pj2"><div class="dsech"><b>Campaign Journey</b><small class="zh">活动旅程</small></div>' +
      '<div class="pjx2"><i>' + SV.gift + '</i><div><b>How the count works</b><span>Every approved post adds 1 to the community total. Reach each target to unlock a winner and move on to a bigger prize!</span></div></div>' +
      s.stages.map((st, i) => { const cur = i === s.cur && s.state === 'open', done = st.status === 'won', ic = done ? SV.check : st.grand ? SV.crown : cur ? SV.gift : SV.lock;
        const tag = done ? 'button data-act="dwin" data-n="' + st.n + '"' : 'div';
        return '<' + tag + ' class="pjr2 ' + st.status + (cur ? ' cur' : '') + (st.grand ? ' grand' : '') + '"><i class="pji">' + ic + '</i><span class="pjm"><b>Stage ' + st.n + (st.grand ? ' · Grand Prize' : '') + '</b><small>' + st.target + ' approved posts' + (st.reachedAt ? ' · ended ' + esc(dateOnly(st.reachedAt)) : '') + (st.announce && st.status !== 'won' && st.reachedAt ? ' · winner on ' + esc(dateOnly(st.announce)) : '') + '</small></span><span class="pjv"><strong>' + kfmt(st.prize) + ' <em>pts</em></strong>' + statusChip(st) + (done ? '<u>View winner ›</u>' : '') + '</span></' + tag.split(' ')[0] + '>'; }).join('') +
      '<p class="pjn"><b>More posts, bigger prizes!</b> Winners are announced ' + D.announceDays + ' days after each stage ends. Prizes are only awarded when their targets are reached.</p></div>' +
      // 7 winners
      winnersHTML(s) +
      // 9 gallery
      '<div id="gSec"><div class="dsech"><b>Community Gallery</b><small>' + (s.cur >= 0 ? 'Stage ' + s.stages[s.cur].n + ' leaders · past winners can\'t win again' : 'Ranked by likes') + '</small></div>' + galleryHTML(s, me) +
      (C.testMode ? '<button class="chip tsync" data-act="dsync">Test: sync likes now</button>' : '') + '</div>' +
      // 10 bingo
      '<button class="xnext" data-act="bingoopen"><i class="ri">' + ICO.bingo + '</i><span><small>KEEP PLAYING · 新年宾果</small><b>CNY Bingo</b><em>' + fmt(B.linePts) + ' pts per line · up to ' + fmt(B.lines * B.linePts) + ' AC pts</em></span><u>›</u></button>' +
      // 11 rules
      '<details class="drules"><summary>Full Rules & Terms · 活动细则</summary>' + CNY_TERMS.section('dys') + '<p class="sub" style="font-size:12.5px"><a href="#terms" data-go="terms">All campaign terms ›</a></p></details></div>' + (U.winN ? winSheet(s, U.winN) : '');
  }
  // gallery paging: native horizontal swipe (scroll-snap) + buttons share one page index
  function galInit() {
    const el = $('gPages'); if (!el) return;
    const np = +el.dataset.n, tot = +el.dataset.total;
    U.gp = Math.min(U.gp || 0, np - 1);
    el.scrollLeft = U.gp * el.clientWidth;
    let tm = null;
    el.onscroll = () => { clearTimeout(tm); tm = setTimeout(() => {
      const pg = Math.round(el.scrollLeft / el.clientWidth); if (pg === U.gp) return;
      U.gp = pg; galMark(np, tot); galTop();
    }, 120); };
  }
  function galMark(np, tot) {
    const pg = U.gp, q = id => $(id);
    if (q('gPgN')) q('gPgN').textContent = 'Page ' + (pg + 1) + ' of ' + np;
    if (q('gPrev')) q('gPrev').disabled = pg === 0;
    if (q('gNext')) q('gNext').disabled = pg === np - 1;
    if (q('gCnt')) q('gCnt').textContent = 'Showing ' + (pg * PER + 1) + '–' + Math.min(tot, (pg + 1) * PER) + ' of ' + tot + ' entries';
    if (q('gDots')) [...q('gDots').children].forEach((d, k) => d.classList.toggle('on', k === pg));
  }
  function galTop() { const sec = $('gPages'); if (!sec) return; const y = sec.getBoundingClientRect().top + window.scrollY - 110; if (window.scrollY > y + 10 || sec.getBoundingClientRect().top > window.innerHeight) window.scrollTo({ top: y, behavior: 'smooth' }); }

  // ===== Join flow (step pages, like the approved mockup) =====
  // 1 Photo/video · 2 Cover? · 3 Cover editor · 4 Cover preview · 5 Tell your story · 6 Share · 7 Submit link
  // Wishes (Irene, 30 Dec): 10 preset lines + 'write my own'.
  const DG = [["羊年大吉", "Good Fortune in the Year of the Goat"], ["三羊开泰，万事如意", "A Year of Prosperity and Wishes Fulfilled"], ["所愿皆成，所盼皆至", "May All Your Wishes and Dreams Come True"], ["新岁新装，自在闪耀", "New Year, New Style. Shine Your Way."], ["穿上好运，迎接新一年", "Dressed for a Lucky New Year"], ["新年暴富，美丽不打烊", "More Wealth, More Glam, All Year Long"], ["好运满格，美貌在线", "Maximum Luck, Always Fabulous"], ["羊年有型，好运不停", "Endless Style, Endless Good Fortune"], ["岁岁相伴，年年欢喜", "Together Through the Years, Sharing Joy"], ["最好的新年，是我们都在", "The Best New Year Is One Spent Together"]];
  const TONES = [['fun', 'Fun & Playful'], ['chic', 'Elegant & Stylish'], ['warm', 'Heartwarming & Meaningful'], ['cute', 'Cute & Sweet'], ['short', 'Short & Catchy']];
  const CNYL = {
    fun: [['Gong xi fa cai! New year, new fit, same chaotic energy.', '恭喜发财！新年新造型，快乐不打烊。'], ['Huat ah! Dressed for luck, ready for ang pao. 🧧', '发发发！穿上好运，准备收红包。🧧']],
    chic: [['Welcoming the Year of the Goat in quiet confidence and a little gold.', '以从容与一点金色，迎接羊年。'], ['Tradition, worn with intention.', '把传统穿成自己的样子。']],
    warm: [['May this new year bring us more time together and more reasons to smile.', '愿新的一年，我们有更多相聚的时光、更多微笑的理由。'], ['Grateful for every moment, and every person in it. ❤️', '感恩每一个瞬间，和每一个陪伴的人。❤️']],
    cute: [['Sending you the sweetest ang pao of good vibes this CNY.', '新年送你一个满满好运的甜甜红包。'], ['Extra sweet, extra lucky, extra me. 🍊', '加倍甜、加倍旺、加倍做自己。🍊']],
    short: [['New year, my story.', '新年，我的故事。'], ['Real moments, real style.', '真实时刻，真我风格。']]
  };
  // Invite line: the user MUST tag a friend. A pasted @username is not detected as a tag by the
  // social apps, so the caption uses a placeholder that the user replaces by tagging in the app.
  const FRIEND = "[Your friend's username]", FRIEND_ZH = '[朋友的用户名]';
  const DINV = [['your turn', '轮到你啦', '✨'], ['show me your CNY look?', '换你穿出你的故事？', '🧧'], ['dress your story with me', '一起穿出新年故事吧', '🧧']];
  const JSTEPS = 7;
  const pr = on => ' aria-pressed="' + (on ? 'true' : 'false') + '"';
  const jsteps = n => '<div class="steps">' + Array.from({ length: JSTEPS }, (_, i) => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</div>';
  const photoCss = src => 'background-image:url(&quot;' + esc(src || 'img/dys-real.jpg') + '&quot;)';
  const plainCv = (src, vid) => '<div class="cv"><div class="ph" style="' + photoCss(src) + '"></div>' + (vid ? '<span class="vid">▶ Video</span>' : '') + '</div>';
  const scaled = (w, h) => '<div class="dsc" style="width:' + w + 'px;height:' + (w * 1.25) + 'px"><div style="width:332px;transform:scale(' + (w / 332) + ');transform-origin:0 0">' + h + '</div></div>';
  const greet = j => j.g === -1 ? (j.own || '写下你的新年祝福') : (DG[j.g || 0] || DG[0])[0];
  // ---------- CNY magazine covers v3 (Irene, 30 Dec): 10 approved transparent PNG overlays ----------
  // Four layers, bottom to top: customer photo (pan + zoom) > PNG overlay > official AC logo (black or white) > wishes + fixed text.
  // Drawn on one 1080 x 1920 (9:16) canvas, so the preview and the saved image are the same picture.
  // Text sits in each overlay's clearest LOWER area, left / right / bottom (tp L, R, C; ty = centre), and the logo sits at the top centre
  // (lt = clear top per logo type). Measured from the Cover Pack V2 PNG alpha so nothing covers the artwork (Irene, 30 Dec: keep this layout).
  const KC = [
    { id: 'B10', f: '01-b10-blush-pink-goat', n: 'Blush Pink Goat', zh: '粉羊', c: 'goat', tp: 'L', ty: 0.846, lg: 'word', lt: { word: 0.102, mark: 0.03, full: 0.03 } },
    { id: 'A01', f: '02-a01-golden-goat', n: 'Golden Goat', zh: '金羊', c: 'goat', tp: 'R', ty: 0.796, lg: 'word', lt: { word: 0.092, mark: 0.03, full: 0.03 } },
    { id: 'B01', f: '03-b01-golden-goat-lantern', n: 'Golden Goat & Lantern', zh: '金羊灯笼', c: 'goat', tp: 'R', ty: 0.821, lg: 'mark', lt: { word: 0.115, mark: 0.03, full: 0.03 } },
    { id: 'A04', f: '04-a04-modern-ink-goat', n: 'Modern Ink Goat', zh: '水墨羊', c: 'goat', tp: 'L', ty: 0.865, lg: 'word', lt: { word: 0.096, mark: 0.03, full: 0.03 } },
    { id: 'B04', f: '05-b04-prosperity-goat', n: 'Prosperity Goat', zh: '吉祥羊', c: 'goat', tp: 'L', ty: 0.837, lg: 'word', lt: { word: 0.108, mark: 0.03, full: 0.03 } },
    { id: 'A02', f: '06-a02-oriental-lantern', n: 'Oriental Lantern', zh: '东方灯笼', c: 'cny', tp: 'R', ty: 0.862, lg: 'word', lt: { word: 0.168, mark: 0.03, full: 0.03 } },
    { id: 'B09', f: '07-b09-golden-blossom', n: 'Golden Blossom', zh: '金花', c: 'cny', tp: 'R', ty: 0.862, lg: 'word', lt: { word: 0.106, mark: 0.03, full: 0.03 } },
    { id: 'B03', f: '08-b03-blossom-fan', n: 'Blossom & Fan', zh: '花扇', c: 'cny', tp: 'L', ty: 0.865, lg: 'mark', lt: { word: 0.17, mark: 0.03, full: 0.03 } },
    { id: 'B08', f: '09-b08-traditional-lantern', n: 'Traditional Lantern', zh: '传统灯笼', c: 'cny', tp: 'L', ty: 0.865, lg: 'word', lt: { word: 0.106, mark: 0.03, full: 0.03 } },
    { id: 'B06', f: '10-b06-pink-blossom', n: 'Pink Blossom', zh: '粉樱', c: 'cny', tp: 'R', ty: 0.862, lg: 'word', lt: { word: 0.086, mark: 0.03, full: 0.03 } }
  ];
  const KCOL = [['goat', 'Year of the Goat · 羊年限定'], ['cny', 'CNY Signature · 新春精选']];
  const KW = 1080, KH = 1920, FIXED = 'DRESS YOUR STORY · 穿出你的故事';
  const kcov = id => KC.find(k => k.id === id) || KC[0];
  // Official AC logo versions (customer picks; default per cover). Width share of the cover and viewBox ratio.
  const KLOGO = { full: { n: 'AC + name', w: 0.20, r: 434 / 620 }, mark: { n: 'AC', w: 0.14, r: 370 / 620 }, word: { n: 'AMPLE COUTURE', w: 0.80, r: 28 / 563 } };
  const KLC = [['auto', 'Auto'], ['#000000', 'Black'], ['#FFFFFF', 'White'], ['#C9A24B', 'Gold']];
  const KIMG = {};
  const kimg = src => KIMG[src] || (KIMG[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete KIMG[src]; no(new Error('img')); }; i.src = src; }));
  // Official AC logo (monogram + AMPLE COUTURE) from brand-icons.js, only recoloured to pure black or white.
  const logoSrc = (t, col) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ACLOGO[t].replace(/\sclass="aclogo"/, ' xmlns="http://www.w3.org/2000/svg" width="' + Math.round(1000) + '" height="' + Math.round(1000 * KLOGO[t].r) + '"').replace(/currentColor/g, col));
  const CJK = /[\u3000-\u9fff\uff00-\uffef]/;
  // average brightness (0-1) and spread of a canvas area, to pick black or white
  function kLum(ctx, x, y, w, h) {
    const d = ctx.getImageData(Math.max(0, x | 0), Math.max(0, y | 0), Math.max(1, w | 0), Math.max(1, h | 0)).data;
    let s = 0, q = 0, n = 0;
    for (let i = 0; i < d.length; i += 16) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; s += l; q += l * l; n++; }
    const m = s / n; return { m, sd: Math.sqrt(Math.max(0, q / n - m * m)) };
  }
  function kWrap(ctx, t, maxW) {
    const zh = CJK.test(t);
    // Chinese wishes with a comma or dot break there first, so each phrase stays whole.
    const parts = t.split(/(?<=[，,。、·])\s*/).filter(Boolean);
    if (zh && parts.length === 2 && parts.every(p => ctx.measureText(p).width <= maxW)) return parts;
    const toks = zh ? Array.from(t) : t.split(/\s+/), lines = [];
    let cur = '';
    toks.forEach(tk => { const nx = cur ? cur + (zh ? '' : ' ') + tk : tk; if (ctx.measureText(nx).width > maxW && cur) { lines.push(cur); cur = tk; } else cur = nx; });
    if (cur) lines.push(cur);
    return lines;
  }
  async function kFonts(t) {
    if (!document.fonts || !document.fonts.load) return;
    try { await Promise.all(["700 60px 'Noto Serif SC'", "700 60px 'Playfair Display'", "700 30px 'Inter'", "700 30px 'Noto Sans SC'"].map(f => document.fonts.load(f, t + FIXED))); } catch (err) { }
  }
  // Draws the whole cover onto a canvas. sc = output scale (1 = 1080 x 1920).
  async function drawCover(cv, j, sc) {
    sc = sc || 1;
    const k = kcov(j.cs), t = greet(j);
    const [ph, ov] = await Promise.all([kimg(j.hi || j.media || 'img/dys-real.jpg'), kimg('img/covers/' + k.f + '.png'), kFonts(t)]);
    const W = Math.round(KW * sc), H = Math.round(KH * sc);
    if (cv.width !== W) { cv.width = W; cv.height = H; }
    const ctx = cv.getContext('2d');
    ctx.setTransform(sc, 0, 0, sc, 0, 0); ctx.clearRect(0, 0, KW, KH); ctx.fillStyle = '#2a1d12'; ctx.fillRect(0, 0, KW, KH);
    // 1 photo: cover-fit, then the customer's zoom and position (kept when switching covers)
    const p = j.pan || { x: 0, y: 0, z: 1 }, s = Math.max(KW / ph.width, KH / ph.height) * (p.z || 1);
    const dw = ph.width * s, dh = ph.height * s, mx = (dw - KW) / 2, my = (dh - KH) / 2;
    ctx.drawImage(ph, (KW - dw) / 2 + Math.max(-1, Math.min(1, p.x || 0)) * mx, (KH - dh) / 2 + Math.max(-1, Math.min(1, p.y || 0)) * my, dw, dh);
    // 2 overlay, full canvas, untouched
    ctx.drawImage(ov, 0, 0, KW, KH);
    const px = (x, y, w, h) => [x * sc, y * sc, w * sc, h * sc];
    // 3 logo: the customer's version + colour; Auto = black on light areas, white on dark areas
    const lt = KLOGO[j.lt] ? j.lt : k.lg, L = KLOGO[lt], lw = KW * L.w, lh = lw * L.r, lx = (KW - lw) / 2, ly = KH * k.lt[lt];
    let lc = j.lc && j.lc !== 'auto' ? j.lc : '';
    if (!lc) lc = kLum(ctx, ...px(lx, ly, lw, Math.max(lh, 30))).m < 0.58 ? '#FFFFFF' : '#000000';
    // a faint local shadow keeps the thin logo readable on busy photos (the logo itself is unchanged)
    ctx.save(); ctx.shadowColor = lc === '#000000' ? 'rgba(255,255,255,.8)' : 'rgba(0,0,0,.55)'; ctx.shadowBlur = 10;
    ctx.drawImage(await kimg(logoSrc(lt, lc)), lx, ly, lw, lh);
    ctx.restore();
    // 4 wishes + fixed campaign line, in the lower part: left- or right-aligned at the side, or centred at the bottom
    const side = k.tp !== 'C', maxW = KW * (side ? 0.42 : 0.58), zh = CJK.test(t);
    const fam = (zh ? "'Noto Serif SC','Playfair Display'" : "'Playfair Display','Noto Serif SC'") + ',serif';
    let fs = side ? (zh ? 76 : 64) : (zh ? 84 : 76), lines;
    for (; fs >= 30; fs -= 2) { ctx.font = '700 ' + fs + 'px ' + fam; lines = kWrap(ctx, t, maxW); if (lines.length <= 2) break; }
    if (fs < 30) fs = 30;
    const fixed = side ? ['DRESS YOUR STORY', '穿出你的故事'] : [FIXED], ffs = side ? 28 : 30, flh = ffs * 1.35;
    const lh2 = fs * 1.22, blockH = lines.length * lh2 + 22 + fixed.length * flh;
    const top = (k.ty + (j.ty || 0)) * KH - blockH / 2, ax = k.tp === 'L' ? KW * 0.09 : k.tp === 'R' ? KW * 0.91 : KW / 2;
    ctx.textAlign = k.tp === 'L' ? 'left' : k.tp === 'R' ? 'right' : 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + fs + 'px ' + fam; const tw = Math.max(...lines.map(l => ctx.measureText(l).width), side ? 330 : 560) + 40;
    const bx = k.tp === 'L' ? ax - 20 : k.tp === 'R' ? ax - tw + 20 : ax - tw / 2, by = top - 10, bh = blockH + 20;
    const tl = kLum(ctx, ...px(bx, by, tw, bh)), dark = tl.m < 0.55;
    // busy photo behind the text: a small soft backing, never a big panel
    if (tl.sd > 0.2) {
      ctx.save(); ctx.fillStyle = dark ? 'rgba(20,8,8,.30)' : 'rgba(255,250,242,.42)'; ctx.filter = 'blur(18px)';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx + 10, by, tw - 20, bh, 36) : ctx.rect(bx + 10, by, tw - 20, bh); ctx.fill(); ctx.restore();
    }
    ctx.shadowColor = dark ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.75)'; ctx.shadowBlur = 14;
    ctx.fillStyle = dark ? '#FFFFFF' : '#8E0F20';
    lines.forEach((l, i) => ctx.fillText(l, ax, top + lh2 * (i + .5)));
    ctx.font = '700 ' + ffs + "px 'Inter','Noto Sans SC',sans-serif"; if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
    ctx.fillStyle = dark ? '#F3D9A0' : '#2a1d12'; ctx.shadowBlur = 10;
    const fy = top + lines.length * lh2 + 22;
    fixed.forEach((l, i) => ctx.fillText(l, ax + (ctx.textAlign === 'right' ? 4 : 0), fy + flh * (i + .5)));
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    return cv;
  }
  // Draw every cover canvas on the page (called after each render, and live while dragging).
  let kRaf = 0;
  const kDrawAll = () => { if (!U.dj || !U.dj.useCv) return; document.querySelectorAll('canvas.kcv').forEach(cv => drawCover(cv, U.dj, cv.id === 'kMain' ? 0.75 : 0.25).catch(() => { })); };
  const kDrawMain = () => { cancelAnimationFrame(kRaf); kRaf = requestAnimationFrame(() => { const cv = document.getElementById('kMain'); if (cv && U.dj) drawCover(cv, U.dj, 0.75).catch(() => { }); }); };
  window.CNY_KCV = kDrawAll;
  window.CNY_KCOVER = { drawCover, KC }; // used by the test tools / QA renders
  const kcvBox = (w, j) => '<div class="dsc kbx" style="width:' + w + 'px;height:' + Math.round(w * 16 / 9) + 'px"><canvas class="kcv" aria-label="Your magazine cover"></canvas></div>';
  const lookThumb = (w, j) => j.useCv ? kcvBox(w, j) : scaled(w, finalLook(j));
  function coverEditor(j) {
    const cs = kcov(j.cs).id, p = j.pan || { x: 0, y: 0, z: 1 };
    return '<div class="kst"><canvas class="kcv" id="kMain" role="img" aria-label="Your magazine cover. Drag to move your photo."></canvas></div>' +
      '<p class="khint">Drag the photo to move it.</p>' +
      '<div class="kctl"><label for="kZoom">Zoom</label><input type="range" id="kZoom" min="1" max="3" step="0.01" value="' + (p.z || 1) + '"><button class="chip" data-act="kreset">Reset</button></div>' +
      '<div class="lbl">AC logo</div><div class="chips">' + Object.keys(KLOGO).map(t => '<button class="chip klg" data-act="klt" data-v="' + t + '"' + pr((KLOGO[j.lt] ? j.lt : kcov(j.cs).lg) === t) + ' aria-label="' + KLOGO[t].n + '"><span class="klgi klg-' + t + '">' + ACLOGO[t] + '</span></button>').join('') + '</div>' +
      '<div class="chips" style="margin-top:6px">' + KLC.map(c => '<button class="chip" data-act="klc" data-v="' + c[0] + '"' + pr((j.lc || 'auto') === c[0]) + '>' + (c[0] === 'auto' ? '' : '<span class="jsw" style="background:' + c[0] + '"></span> ') + c[1] + '</button>').join('') + '</div>' +
      '<div class="kctl"><label for="kTy">Wishes</label><input type="range" id="kTy" min="-0.2" max="0.08" step="0.005" value="' + (j.ty || 0) + '"><small>move up / down</small></div>' +
      KCOL.map(col => '<div class="lbl">' + col[1] + '</div><div class="thumbs mini kth">' + KC.filter(k => k.c === col[0]).map(k =>
        '<button data-act="jcs" data-v="' + k.id + '"' + pr(cs === k.id) + ' aria-label="' + esc(k.n) + '"><span class="kti" style="' + photoCss(j.media) + '"><img src="img/covers/th/' + k.f + '.png" alt=""></span><small>' + esc(k.n) + '</small></button>').join('') + '</div>').join('');
  }
  const finalLook = j => j.useCv ? '<div class="kfin">' + kcvBox(300, j) + '</div>' : plainCv(j.media, j.kind === 'video');
  // ---------- Real 4:5 image of the final look (photo + cover), for sharing ----------
  // Renders the same HTML cover off-screen with html-to-image (MIT, js/vendor), 1080 x 1350 px.
  // Fonts: only the letters on the cover are fetched from Google Fonts (text= subset), so it stays small.
  let h2iP = null;
  const loadH2I = () => h2iP || (h2iP = new Promise((ok, no) => { if (window.htmlToImage) return ok(); const sc = document.createElement('script'); sc.src = 'js/vendor/html-to-image.js'; sc.onload = ok; sc.onerror = () => { h2iP = null; no(new Error('lib')); }; document.head.appendChild(sc); }));
  const toData = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
  async function coverFonts(text) {
    const fam = 'family=Playfair+Display:ital,wght@0,500;0,700;0,900;1,500&family=Noto+Serif+SC:wght@500;700;900&family=Inter:wght@400;500;600;700;800';
    const get = async q => (await fetch('https://fonts.googleapis.com/css2?' + q + '&display=swap&text=' + encodeURIComponent(q.includes('DM+Sans') ? '0123456789,.' : text))).text();
    let css = (await get(fam)) + (await get('family=DM+Sans:ital,wght@0,400;0,700;1,400')).replace(/font-family: 'DM Sans'/g, "font-family: 'ACNum'");
    const urls = [...new Set(css.match(/https:\/\/fonts\.gstatic\.com[^)'"]+/g) || [])];
    for (const u of urls) css = css.split(u).join(await toData(await (await fetch(u)).blob()));
    return css;
  }
  const lookCache = {};
  async function lookBlob(j) {
    const key = JSON.stringify([j.useCv, j.cs, j.pan, j.ty, j.lt, j.lc, greet(j), (j.hi || j.media || '').length, (j.hi || j.media || '').slice(-40)]);
    if (lookCache.k === key) return lookCache.b;
    if (j.useCv) { // 1080 x 1920 cover: the same drawing as the preview, without any editing controls
      const cv = await drawCover(document.createElement('canvas'), j, 1);
      const b = await new Promise((ok, no) => cv.toBlob(x => x ? ok(x) : no(new Error('blob')), 'image/png'));
      lookCache.k = key; lookCache.b = b; return b;
    }
    await loadH2I();
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-2000px;top:0;width:332px;pointer-events:none';
    box.innerHTML = finalLook(Object.assign({}, j, { kind: 'photo' }));
    document.body.appendChild(box);
    try {
      const node = box.firstChild; node.style.borderRadius = '0'; node.style.boxShadow = 'none';
      const src = j.media || 'img/dys-real.jpg';
      await new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = src; });
      let fontEmbedCSS = '';
      try { fontEmbedCSS = await coverFonts(node.textContent.replace(/\s+/g, '') + 'AC'); } catch (err) { fontEmbedCSS = ''; }
      const opt = { pixelRatio: 1080 / 332, cacheBust: false, backgroundColor: '#333' };
      let b;
      try { b = await htmlToImage.toBlob(node, Object.assign({ fontEmbedCSS: fontEmbedCSS || undefined, skipFonts: !fontEmbedCSS }, opt)); }
      catch (err) { b = await htmlToImage.toBlob(node, Object.assign({ skipFonts: true }, opt)); }
      lookCache.k = key; lookCache.b = b; return b;
    } finally { box.remove(); }
  }
  const lookFile = b => new File([b], 'ac-dress-your-story.png', { type: 'image/png' });
  function dlBlob(b) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'ac-dress-your-story.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  const jback = (n, label) => '<button class="jbk" data-act="jstep" data-n="' + n + '">‹ ' + label + '</button>';
  function scrDysJoin() {
    if (!isMember()) return scrLogin();
    const j = U.dj, x = j && camp(j.c);
    if (!x) return scrDys();
    const st = j.step || 1;
    const head = '<div class="djh"><span class="xci">' + SV.crown + '</span><div><small>Dress Your Story · ' + esc(x.zh) + '</small><b>' + esc(x.name) + '</b></div></div>';
    let h = '';
    if (st === 1) {
      h = jsteps(1) + '<h3 class="t">Pick your real moment</h3><p class="sub">You in real AC clothing. Solo, couple, group or family.</p>' +
        '<div class="seg" style="margin-top:12px"><button data-act="jkind" data-v="photo"' + pr(j.kind !== 'video') + '>Photo</button><button data-act="jkind" data-v="video"' + pr(j.kind === 'video') + '>Video</button></div>' +
        '<label class="dup">' + (j.media ? '<img src="' + esc(j.media) + '" alt="">' + (j.kind === 'video' ? '<span class="vid">▶ ' + esc(j.video || 'Video') + '</span>' : '') : '<span><i class="dupi">' + SV.cam + '</i>' + (j.kind === 'video' ? 'Add a video of you in AC' : 'Add a photo of you in AC') + '<small>Tap to choose from your phone' + (j.kind === 'video' ? ' · up to 60 seconds' : '') + '</small></span>') + '<input type="file" id="dFile" accept="' + (j.kind === 'video' ? 'video/*' : 'image/*') + '" hidden></label>' +
        '<label class="chk" style="margin-top:12px"><input type="checkbox" id="jReal"' + (j.real ? ' checked' : '') + '> I am wearing real AC clothing.</label>' +
        (U.err ? '<p class="err">' + esc(U.err) + '</p>' : '') +
        '<button class="btn red" data-act="jnext1" style="margin-top:10px">Next</button>';
    } else if (st === 2) {
      h = jback(1, 'Change photo') + jsteps(2) + plainCv(j.media, j.kind === 'video') +
        '<h3 class="t" style="margin-top:16px">Make it a CNY magazine cover?</h3><p class="sub">Optional. Be the cover model of your own CNY fashion magazine.</p>' +
        '<div class="row" style="margin-top:10px"><button class="btn gh" data-act="jcv" data-v="0" style="flex:1">Skip</button><button class="btn red" data-act="jcv" data-v="1" style="flex:2">✨ Create my cover</button></div>';
    } else if (st === 3) {
      h = jback(2, 'Back') + jsteps(3) + coverEditor(j) +
        '<div class="lbl">Wishes · 新年祝福</div><div class="dgl">' + DG.map((g, i) => '<button data-act="jg" data-v="' + i + '"' + pr((j.g || 0) === i) + '><span class="zh">' + g[0] + '</span><small>' + g[1] + '</small></button>').join('') + '<button data-act="jg" data-v="-1"' + pr(j.g === -1) + '><span class="zh">✎ Edit or write my own</span></button></div>' +
        (j.g === -1 ? '<input class="in" id="jOwn" data-dj="own" maxlength="24" placeholder="Up to 24 characters" value="' + esc(j.own) + '" style="margin-top:6px">' : '') +
        '<button class="btn red" data-act="jstep" data-n="4" style="margin-top:14px">Preview my cover</button>';
    } else if (st === 4) {
      h = jback(3, 'Edit cover') + jsteps(4) + finalLook(j) +
        '<div class="row" style="margin-top:12px"><button class="btn gh" data-act="jsave" style="flex:1">⤓ Save image</button><button class="btn gh" data-act="jstep" data-n="3" style="flex:1">Edit</button></div>' +
        '<button class="btn red" data-act="jstep" data-n="5" style="margin-top:8px">Next: tell your story</button><p class="sample">' + (j.kind === 'video' ? 'For a video, the cover is saved as the video\'s cover image.' : 'Saved as a high-resolution 1080 × 1920 (9:16) image, ready for any platform.') + '</p>';
    } else if (st === 5) {
      const who = j.who, op = D.openers[j.opener];
      h = jback(j.useCv ? 4 : 2, 'Back') + jsteps(5) + '<h3 class="t">Tell your story</h3><p class="sub">First, who\'s in your look? Then pick the line you want to start with.</p>' +
        '<div class="lbl">Who\'s in your look?</div><div class="dwho">' + D.whoOptions.map(w => { const used = myList().some(e => e._id !== j.entryId && API.dysWhoOf(e) === w[0]); return '<button class="' + (who === w[0] ? 'on' : '') + (used ? ' used' : '') + '"' + (used ? ' disabled' : ' data-act="dwho" data-w="' + w[0] + '"') + '><b>' + esc(w[1]) + '</b><small>' + (used ? 'Joined ✓' : esc(w[2])) + '</small></button>'; }).join('') + '</div>' +
        '<p class="sample" style="margin-top:6px">You can join each category once.</p>' +
        (!who ? '<p class="jpick">Choose one above to see 6 opening lines for your story.</p>' + (U.err ? '<p class="err">' + esc(U.err) + '</p>' : '') :
        '<div class="lbl">Pick your opening line</div><div class="dgl">' + D.openers.map((o, i) => D.openerWho[i] !== who ? '' : '<button data-act="dopn" data-i="' + i + '"' + pr(j.opener === i) + '><span class="dol">' + esc(o[0]) + '</span><small class="zh">' + esc(o[1]) + '</small></button>').join('') + '</div>' +
        '<div class="lbl">Then</div><div class="seg"><button data-act="jmode" data-v="own"' + pr(j.mode !== 'ai') + '>I\'ll write it</button><button data-act="jmode" data-v="ai"' + pr(j.mode === 'ai') + '>✨ AI writes it</button></div>' +
        (j.mode === 'ai'
          ? '<div class="chips">' + TONES.map(t => '<button class="chip" data-act="dtone" data-v="' + t[0] + '"' + pr((j.tone || 'warm') === t[0]) + '>' + t[1] + '</button>').join('') + '</div><p class="sample">AI writes from your opening line in the style you pick. You can still edit it.</p>' +
            '<button class="btn gh" data-act="dwrite" style="margin-top:8px">' + (j.aiN ? '✨ Write another version' : '✨ Write it for me') + '</button>'
          : '') +
        '<textarea class="in" id="dStory" data-dj="story" rows="4" placeholder="' + esc(op[2]) + '" style="margin-top:8px">' + esc(j.story) + '</textarea>' +
        '<div class="lbl">Language</div><div class="chips">' + [['en', 'English'], ['zh', '中文'], ['both', 'English + 中文']].map(l => '<button class="chip" data-act="dlang" data-v="' + l[0] + '"' + pr((j.lang || 'both') === l[0]) + '>' + l[1] + '</button>').join('') + '</div>' +
        '<div class="lbl">Invite a friend · required</div><p class="sample" style="margin-top:0">Tag at least 1 person to celebrate CNY with. They can join too: they make their own look and submit their own post link for a chance to win.</p>' +
        '<div class="chips">' + DINV.map((v, i) => '<button class="chip" data-act="dinv" data-v="' + i + '"' + pr((j.inv || 0) === i) + '>' + ((j.lang || 'both') === 'zh' ? v[1] : v[0]) + ' ' + v[2] + '</button>').join('') + '</div>' +
        '<p class="dinvw"><b>Important:</b> after pasting, replace <span>' + esc((j.lang || 'both') === 'zh' ? FRIEND_ZH : FRIEND) + '</span> by typing <b>@</b> and picking your friend in the app. A pasted username doesn\'t tag them.</p>' +
        '<div class="lbl">Your caption</div><div class="cap" id="dCap">' + captionHTML() + '</div>' +
        '<div class="row" style="margin-top:12px"><button class="btn gh" data-act="dcopy" style="flex:1">Copy caption</button><button class="btn red" data-act="jnext5" style="flex:1">Next: share</button></div>' + (U.err ? '<p class="err">' + esc(U.err) + '</p>' : ''));
    } else if (st === 6) {
      const PL = [['Facebook', '#0866ff', BRAND.facebook, 'https://www.facebook.com/'], ['Instagram', 'radial-gradient(circle at 30% 107%,#fdf497 0,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285aeb 90%)', BRAND.instagram, 'https://www.instagram.com/'], ['小红书', '#ff2442', BRAND.xhs, 'https://www.xiaohongshu.com/'], ['TikTok', '#000', BRAND.tiktok, 'https://www.tiktok.com/'], ['Threads', '#000', BRAND.threads, 'https://www.threads.net/'], ['Others', '#9b8f80', '⋯', '']];
      h = jback(5, 'Back') + jsteps(6) + '<h3 class="t">Post it publicly</h3><p class="sub">Any social platform you like, one or several. Next you nominate the one post you think will get the most likes.</p>' +
        '<div class="dfl">' + lookThumb(64, j) + '<div><div class="jok' + (j.saved ? ' y' : '') + '">' + (j.useCv ? 'Cover saved to your gallery' : 'Photo ready in your gallery') + '</div><div class="jok' + (j.copied ? ' y' : '') + '">Caption copied</div></div></div>' +
        '<button class="btn red jsh" data-act="jshare">' + SV.cam.replace('<svg', '<svg aria-hidden="true"') + (j.kind === 'video' ? 'Share caption' : 'Share photo + caption') + '</button>' +
        '<p class="jshn">' + (j.kind === 'video' ? 'Your caption is copied. Pick your video from your gallery in the app.' : 'Opens your phone\'s share menu with your ' + (j.useCv ? 'cover' : 'photo') + ' attached and the caption copied. Pick the app, then long-press and paste the caption.') + '</p>' +
        '<p class="jsho">Or open an app yourself. The caption is copied when you tap.</p>' +
        '<div class="plat" style="margin-top:8px">' + PL.map(p => p[3] ? '<a class="jpl" data-act="jplat" data-p="' + esc(p[0]) + '" href="' + (p[0] === 'Threads' ? 'https://www.threads.net/intent/post?text=' + encodeURIComponent(caption()) : p[3]) + '" target="_blank" rel="noopener"><i style="background:' + p[1] + '">' + p[2] + '</i>' + p[0] + '</a>' : '<button data-act="dcopy"><i style="background:' + p[1] + '">' + p[2] + '</i>' + p[0] + '</button>').join('') + '</div>' +
        '<div class="jchk"><b>Before you post, check:</b><div class="jok y">A public post. Stories don\'t count</div><div class="jok y"><b>Instagram:</b> tag @amplecouture on the photo (Tag people), not only in the caption</div><div class="jok y"><b>Facebook:</b> type @AC - Ample Couture and pick the Page so it turns blue</div><div class="jok y">' + esc(D.hashtags) + '</div><div class="jok y">' + esc(FRIEND) + ' replaced with a real @tag of your friend</div></div>' +
        '<div class="jinv"><b>Invite your friend to join too</b><span>They make their own look, post it and submit their own link, for their own chance to win.</span><button class="btn gh" data-act="jinvite">Send the challenge link</button></div>' +
        '<button class="btn red" data-act="jstep" data-n="7" style="margin-top:12px">I\'ve posted. Submit my entry</button>';
    } else {
      h = jback(6, 'Back') + jsteps(7) + '<h3 class="t">Nominate 1 post</h3><p class="sub">Paste the link of the ONE post you want judged: the one you think will get the most likes. Any platform.</p>' +
        '<div class="jsum">' + lookThumb(64, j) + '<div><b>' + esc(x.name) + '</b><span>' + (j.useCv ? 'With CNY magazine cover' : j.kind === 'video' ? 'Video' : 'Photo') + '</span></div></div>' +
        '<div class="lbl">Post link</div><div class="frow" style="margin:0"><input class="in" id="dLink" data-dj="link" inputmode="url" placeholder="https://www.instagram.com/p/…" value="' + esc(j.link) + '"></div>' +
        '<p class="jpd" id="jPd">' + platHint(j.link) + '</p>' +
        '<label class="dtag"><input type="checkbox" id="dTag"' + (j.tagged ? ' checked' : '') + '><span>This is my own content, the post is public (not a Story), it tags AC the right way (Instagram: <b>@amplecouture on the photo</b> · Facebook: <b>blue @AC - Ample Couture</b>) and at least 1 friend, and I agree to the campaign rules (no bought likes or bots).</span></label>' +
        '<p class="sample">You can change this link within ' + D.editDays + ' days after submitting. 1 post per category (Just me, Couple, Friends, Family).</p>' +
        (U.err ? '<p class="err">' + esc(U.err) + '</p>' : '') +
        '<button class="btn red" data-act="dsubmit" style="margin-top:10px">Submit entry</button>';
    }
    return '<div class="chl b3">' + appTag + head + '<div class="jpad">' + h + '</div></div>';
  }
  function platHint(u) {
    u = (u || '').trim().toLowerCase();
    if (!u) return '';
    if (!/^https:\/\/\S+\.\S+/.test(u)) return '<span class="no">Paste the full link, starting with https://</span>';
    const p = /instagram\./.test(u) ? 'Instagram' : /facebook\.|fb\.(com|watch)/.test(u) ? 'Facebook' : /xiaohongshu\.|xhslink\./.test(u) ? '小红书' : /tiktok\./.test(u) ? 'TikTok' : /threads\./.test(u) ? 'Threads' : /youtube\.|youtu\.be/.test(u) ? 'YouTube' : '';
    if (/\/stories\//.test(u) || /facebook\.com\/story\.php/.test(u) && !/story_fbid=/.test(u)) return '<span class="no">This looks like a Story. Stories can\'t be counted, please post it as a normal post.</span>';
    if (p === 'Facebook' && /facebook\.com\/share\//.test(u)) return '<span class="no">This is a Facebook share link, and we may not be able to match your likes with it. Please open your post and copy its full link (with /posts/ or /permalink/ in it).</span>';
    if (p === 'Instagram') return '✓ Instagram post detected · make sure @amplecouture is tagged <b>on the photo</b>';
    if (p === 'Facebook') return '✓ Facebook post detected · make sure <b>@AC - Ample Couture</b> is tagged in blue in your text';
    return p ? '✓ ' + p + ' post detected · the AC team will check your tag and likes' : '<span class="no">This platform isn\'t supported yet</span>';
  }
  // caption pieces: [opener, text] per language, then invite line, then tags
  function capParts() {
    const j = U.dj, o = D.openers[j.opener], lang = j.lang || 'both', ai = j.mode === 'ai';
    const t = j.tone || 'warm', L = CNYL[t][((j.aiN || 1) - 1) % CNYL[t].length];
    let en = j.story && j.story.trim() ? j.story.trim() : o[2], zh = o[3] || '';
    if (ai && t === 'short') zh = zh.split(/[，。]/)[0] + '。';
    const enTail = ai ? '\n\n' + L[0] : '', zhTail = ai ? '\n\n' + L[1] : '';
    const ownZh = !ai && j.story && j.story.trim();
    const parts = [];
    if (lang !== 'zh') parts.push([o[0].replace(/\.\.\.$/, ' '), en + enTail]);
    if (lang !== 'en') parts.push([o[1].replace(/……$/, ''), (ownZh ? (lang === 'both' ? '(AI 翻译) ' : '') + j.story.trim() : zh) + zhTail]);
    const I = DINV[j.inv || 0];
    const inv = lang === 'zh' ? FRIEND_ZH + '，' + I[1] + ' ' + I[2] : lang === 'en' ? FRIEND + ', ' + I[0] + ' ' + I[2] : FRIEND + ', ' + I[0] + ' ' + I[1] + ' ' + I[2];
    return { parts, inv, tags: D.tagAccount + ' ' + D.hashtags };
  }
  function aiWrite(j) {
    const o = D.openers[j.opener];
    j.aiN = (j.aiN || 0) + 1;
    j.story = (j.tone || 'warm') === 'short' ? o[2].split(/[,.]/)[0] + '.' : o[2];
  }
  function copyText(c, msg) { (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(() => toast(msg), () => toast('Select the text and copy it')); }
  function caption() { const c = capParts(); return c.parts.map(p => p[0] + p[1]).join('\n\n') + '\n\n' + c.inv + '\n\n' + c.tags; }
  function captionHTML() { const c = capParts(); return c.parts.map(p => '<span class="o">' + esc(p[0]) + '</span>' + esc(p[1])).join('\n\n') + '\n\n<span class="jfr">' + esc(c.inv) + '</span>\n\n<span class="h">' + esc(c.tags) + '</span>'; }

  function scrDysEntry() {
    const e = U.ent;
    if (!e) return scrDys();
    const c = camp(e.campaign) || { name: 'Real Moments, Real Style' }, mine = isMember() && e.cheers.includes(U.me._id), rk = (U.gal[e.campaign].shown.find(x => x._id === e._id) || {}).rank;
    return '<div class="chl b3">' + appTag + '<div class="den">' + thumb(e, 'deim') + (rk && rk <= 3 ? '<i class="grk r' + rk + '">' + rk + '</i>' : '') + '</div>' +
      '<div class="deb"><small>' + esc(c ? c.name : '') + (rk ? ' · Rank #' + rk : '') + '</small><h3>' + esc(e.name) + '</h3>' +
      '<div class="decn"><span><b>' + fmt(e.likes) + '</b>likes</span><span><b>' + fmt(e.comments) + '</b>comments</span><span><b>' + fmt(e.shares) + '</b>shares</span></div>' +
      (e.story ? '<p class="dest"><b>' + esc(D.openers[e.opener][0].replace(/\.\.\.$/, '')) + '</b> ' + esc(e.story) + '</p>' : '') +
      '<p class="dsrc">' + (D.autoSyncPlatforms.includes(e.platform) ? '⟳ Read from ' + esc(e.platform) + ' every hour' + (e.syncedAt ? ' · last at ' + esc(hm(e.syncedAt)) : '') : '✎ ' + esc(e.platform) + ' counts are updated by the AC team') + '</p>' +
      '<a class="btn red" style="text-decoration:none;text-align:center" href="' + esc(e.link) + '" target="_blank" rel="noopener">Open the post on ' + esc(e.platform) + ' ›</a>' +
      '<button class="btn gh dchr' + (mine ? ' on' : '') + '" data-act="dcheer" style="margin-top:8px">♥ ' + (mine ? 'Cheered' : 'Cheer') + ' · ' + e.cheers.length + '</button>' +
      '<p class="gnote">Cheers in the app show support only. Winners are ranked by likes on the post itself.</p></div></div>';
  }

  Object.assign(SCR, { bingo: scrBingo, dys: scrDys, dysjoin: scrDysJoin, dysentry: scrDysEntry });

  // ---------- actions ----------
  window.CNY_EXT = {
    bcell: t => { U.bcell = +t.dataset.k; render(); },
    bx: (t, e) => { if (e.target === t) { U.bcell = null; render(); } },
    bxx: () => { U.bcell = null; render(); },
    bmark: t => busy(async () => {
      const r = await API.bingoMark(U.me._id, t.dataset.id);
      if (r.error) return toast(r.error);
      U.bingo = r; U.bcell = null; await loadMe(); bingoWin(r);
    }),
    bs2: () => busy(async () => { const i = $('bS2'); const r = await API.bingoShareLink(U.me._id, i ? i.value : ''); if (r.error) return toast(r.error); U.bingo = r; render(); toast('Second link received. AC will check it.'); }),
    bs2ok: () => busy(async () => { const r = await API.testBingoShareApprove(U.me._id); if (r.error) return toast(r.error); U.bingo = r; U.bcell = null; await loadMe(); bingoWin(r); }),
    bingoopen: () => busy(() => open('bingo')),
    dysopen: () => { U.bcell = null; return busy(() => open('dys')); },
    dtab: t => { U.dtab = t.dataset.c; render(); },
    dent: t => { U.entId = t.dataset.id; return busy(() => open('dysentry')); },
    djoin: t => {
      const e = t.dataset.id ? (U.mine || []).find(x => x._id === t.dataset.id) : null, cv = e && e.cover;
      U.dj = { c: t.dataset.c, entryId: e ? e._id : null, step: 1, kind: 'photo', media: e ? e.media : null, real: !!e, who: e ? API.dysWhoOf(e) : (t.dataset.w || null), opener: e ? e.opener : (t.dataset.w ? Math.max(0, D.openerWho.indexOf(t.dataset.w)) : 0), story: e ? e.story : '', link: e ? e.link : '',
        useCv: !!cv, cs: kcov(cv && cv.cs).id, pan: cv && cv.pan ? Object.assign({}, cv.pan) : { x: 0, y: 0, z: 1 }, ty: cv ? +cv.ty || 0 : 0, lt: cv && cv.lt || '', lc: cv && cv.lc || 'auto', g: cv ? cv.g : 0, own: cv ? cv.own || '' : '', mode: 'own', tone: 'warm', lang: 'both', inv: 0 };
      U.err = ''; U.route = 'dysjoin'; history.replaceState(null, '', '#dysjoin'); render(); window.scrollTo(0, 0);
    },
    jstep: t => { U.err = ''; U.dj.step = +t.dataset.n; render(); window.scrollTo(0, 0); },
    jkind: t => { if (U.dj.kind !== t.dataset.v) { U.dj.kind = t.dataset.v; U.dj.media = null; U.dj.video = null; } render(); },
    jnext1: () => {
      const r = $('jReal'); U.dj.real = !!(r && r.checked);
      U.err = !U.dj.media ? 'Add your ' + (U.dj.kind === 'video' ? 'video' : 'photo') + ' first.' : !U.dj.real ? 'Please confirm you are wearing real AC clothing.' : '';
      if (!U.err) U.dj.step = 2;
      render(); if (!U.err) window.scrollTo(0, 0);
    },
    jcv: t => { U.dj.useCv = t.dataset.v === '1'; U.dj.step = U.dj.useCv ? 3 : 5; render(); window.scrollTo(0, 0); },
    jcs: t => { U.dj.cs = t.dataset.v; render(); },
    jg: t => { U.dj.g = +t.dataset.v; render(); if (U.dj.g === -1) setTimeout(() => { const i = $('jOwn'); if (i) i.focus(); }); },
    // Copy the caption when an app button is tapped; the link itself still opens the app.
    jplat: () => { U.dj.copied = true; copyText(caption(), 'Caption copied. Paste it in the app.'); },
    jshare: t => {
      const j = U.dj, txt = caption();
      U.dj.copied = true; copyText(txt, 'Caption copied');
      if (j.kind === 'video') { if (navigator.share) navigator.share({ text: txt }).catch(() => {}); return; }
      t.disabled = true; const lbl = t.innerHTML; t.innerHTML = '<span>Preparing your image…</span>';
      lookBlob(j).then(async b => {
        t.disabled = false; t.innerHTML = lbl; U.dj.saved = true;
        const f = lookFile(b), data = { files: [f], text: txt, title: 'Dress Your Story' };
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          try { await navigator.share(data); } catch (err) { if (err && err.name !== 'AbortError') { dlBlob(b); toast('Image saved. Caption copied, paste it in your post.'); } }
        } else { dlBlob(b); toast('Image downloaded and caption copied. Add both to your post.'); }
        const ok = document.querySelectorAll('.dfl .jok'); ok.forEach(x => x.classList.add('y'));
      }, () => { t.disabled = false; t.innerHTML = lbl; toast('Could not make the image here. Please try again.'); });
    },
    jsave: t => {
      const j = U.dj; if (!j.useCv) { j.saved = true; toast('Saved to your gallery (sample).'); return render(); }
      t.disabled = true; lookBlob(j).then(b => { t.disabled = false; j.saved = true; dlBlob(b); toast('Cover saved · 1080 × 1920'); }, () => { t.disabled = false; toast('Could not make the image here. Please try again.'); });
    },
    klt: t => { U.dj.lt = t.dataset.v; render(); },
    klc: t => { U.dj.lc = t.dataset.v; render(); },
    kreset: () => { U.dj.pan = { x: 0, y: 0, z: 1 }; U.dj.ty = 0; render(); },
    jmode: t => { U.dj.mode = t.dataset.v; if (U.dj.mode === 'ai' && !U.dj.aiN) aiWrite(U.dj); render(); },
    jnext5: () => { if (!U.dj.who) { U.err = 'Choose who is in your look first.'; render(); return; } U.err = ''; U.dj.step = 6; if (!U.dj.copied) { U.dj.copied = true; copyText(caption(), 'Caption copied'); } render(); window.scrollTo(0, 0); },
    jinvite: () => {
      const url = location.href.split('#')[0] + '#dys', txt = 'Join me in the AC Dress Your Story CNY challenge! Post your CNY look in AC for a chance to win AC points: ' + url;
      if (navigator.share) navigator.share({ title: 'Dress Your Story · AC CNY 2027', text: txt }).catch(() => {}); else copyText(txt, 'Challenge link copied');
    },
    dtplp: t => { U.dj.media = 'img/' + t.dataset.t + '.jpg'; U.dj.hi = null; render(); },
    dopn: t => { const j = U.dj; j.opener = +t.dataset.i; if (j.mode === 'ai') { j.aiN = 0; aiWrite(j); } render(); },
    dwho: t => { const w = t.dataset.w, j = U.dj; if (j.who === w) return; if (j.entryId) return toast('To post in another category, start a new entry.'); const samples = D.openers.map(o => o[2]); if (!j.story || samples.includes(j.story)) j.story = ''; j.who = w; j.opener = D.openerWho.indexOf(w); j.aiN = 0; U.err = ''; if (j.mode === 'ai') aiWrite(j); render(); },
    dwrite: () => { aiWrite(U.dj); render(); },
    dinv: t => { U.dj.inv = +t.dataset.v; render(); },
    dtone: t => { U.dj.tone = t.dataset.v; U.dj.aiN = 0; aiWrite(U.dj); render(); },
    dlang: t => { U.dj.lang = t.dataset.v; if (U.dj.mode === 'ai') { U.dj.aiN = Math.max(0, (U.dj.aiN || 1) - 1); aiWrite(U.dj); } render(); },
    dcopy: () => { U.dj.copied = true; render(); copyText(caption(), 'Caption copied'); },
    dsubmit: () => busy(async () => {
      const j = U.dj, tg = document.getElementById('dTag'); j.tagged = !!(tg && tg.checked);
      if (!j.media) { U.err = 'Add your photo or video first.'; j.step = 1; return; }
      if (!j.who) { U.err = 'Choose who is in your look first.'; j.step = 5; return; }
      if (!j.tagged) { U.err = 'Please tick the box to confirm your post is public and tags ' + D.tagAccount + ' and a friend.'; return; }
      const r = await API.dysSubmit(U.me._id, { campaign: j.c, entryId: j.entryId, link: j.link, who: j.who, opener: j.opener, story: j.story, media: j.media, kind: j.kind, cover: j.useCv ? { cs: kcov(j.cs).id, pan: j.pan, ty: j.ty || 0, lt: j.lt || '', lc: j.lc || 'auto', g: j.g, own: j.own } : null });
      if (r.error) { U.err = r.error; return; }
      U.err = ''; U.dtab = j.c; U.dj = null;
      await API.bingo(U.me._id); await loadMe(); await open('dys');
      toast(r.changed ? 'Link updated. It goes back to review.' : 'Entry received! We\'ll review it soon.');
    }),
    dcheer: () => busy(async () => { U.ent = await API.dysCheer(U.me._id, U.ent._id); }),
    dsync: () => busy(async () => { const r = await API.dysSyncLikes(); await loadFor('dys'); toast(r.skipped ? 'Like source is not "test".' : 'Likes synced for ' + r.updated + ' entries'); }),
    // test drawer
    tbingo: () => { U.test = false; return busy(() => open('bingo')); },
    tdys: () => { U.test = false; return busy(() => open('dys')); },
    tseed: () => (U.test = false, busy(async () => { await API.testDysSeed(12); await loadFor(U.route); toast('12 sample entries added'); })),
    tappr: () => (U.test = false, busy(async () => { await API.testDysApproveAll(); await loadFor(U.route); toast('Pending entries approved'); })),
    tlike: () => (U.test = false, busy(async () => { await API.testDysLikes(U.me._id, 10); await loadFor(U.route); toast('+10 likes on your entries'); })),
    dwin: t => { U.winN = +t.dataset.n; render(); },
    dwinx: (t, e) => { if (e.target === t) { U.winN = 0; render(); } },
    dwinxx: () => { U.winN = 0; render(); },
    gfil: t => { U.gf = t.dataset.f; U.gp = 0; render(); setTimeout(() => { const g = $('gSec'); if (g) window.scrollTo({ top: g.getBoundingClientRect().top + window.scrollY - 100 }); }); },
    gpg: t => { const el = $('gPages'); if (!el) return; const np = +el.dataset.n; U.gp = Math.max(0, Math.min(np - 1, (U.gp || 0) + (+t.dataset.d))); el.scrollTo({ left: U.gp * el.clientWidth, behavior: 'smooth' }); galMark(np, +el.dataset.total); galTop(); },
    yjf: t => { U.yjf = t.dataset.id; render(); },
    dme: () => { U.gf = 'me'; render(); setTimeout(() => { const g = $('gSec'); if (g) window.scrollTo({ top: g.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' }); }); },
    dshare: t => { const me = myMe(U.dst), e = (t && t.dataset && t.dataset.id && myList().find(x => x._id === t.dataset.id)) || (me && me.e); if (!e) return; const txt = 'Help me win Dress Your Story by AC! Like my post: ' + e.link;
      if (navigator.share) navigator.share({ text: txt, url: e.link }).catch(() => {}); else (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Link copied. Paste it to your friends!'), () => toast(e.link)); },
    tscn: t => (U.test = false, busy(async () => { await API.testDysScenario(t.dataset.k, U.me._id); U.gp = 0; U.gf = 'new'; await loadMe(); await open('dys'); toast('Sample scenario loaded'); })),
    tver: () => (U.test = false, busy(async () => { const r = await API.dysStageVerify(); if (r.error) return toast(r.error); await loadFor('dys'); toast('Stage is now being verified'); })),
    tann: () => (U.test = false, busy(async () => { const r = await API.dysStageAnnounce(); if (r.error) return toast(r.error); await loadMe(); await open('dys'); toast(r.winner.name + ' wins Stage ' + r.winner.stage); })),
    tfill: () => (U.test = false, busy(async () => { toast('Adding entries…'); await API.testDysFill(); await loadFor(U.route); toast('Both campaigns now have enough entries'); }))
  };
  function bingoWin(r) {
    if (r.newLines && r.newLines.length) { U.win = r.newLines.length * B.linePts; U.winFx = true; U.winTag = 'CNY BINGO · LINE ' + r.lines.length + ' OF ' + B.lines; U.winTitle = 'Bingo! You got'; }
    else if (r.newFull) toast('Full card! All 8 lines done.');
    else toast('Mission done');
  }
  window.CNY_EXT_TEST = () => isMember() ? '<div class="lbl">CNY Bingo + Dress Your Story (app screens)</div><div class="row"><button class="chip" data-act="tbingo">Open Bingo</button><button class="chip" data-act="tdys">Open Dress Your Story</button></div>' +
    '<div class="row" style="margin-top:6px"><button class="chip" data-act="tseed">Add 12 sample entries</button><button class="chip" data-act="tappr">Approve pending entries</button><button class="chip" data-act="tlike">+10 likes on mine</button></div>' +
    '<div class="lbl" style="margin-top:10px">Dress Your Story · prize challenge scenarios (sample data)</div><div class="row">' +
    [['s1', 'Stage 1 · 6/25'], ['s1r', 'Stage 1 target reached'], ['s1v', 'Verifying winner'], ['w1', 'First winner · Stage 2 opens'], ['s2x', 'Stage 2 · 43/50'], ['s4', 'Stage 4 · 92/110'], ['s5', 'Grand · 180/200'], ['s5r', 'Grand target reached'], ['s5v', 'Grand finale · verifying'], ['all', 'All 5 winners'], ['end', 'Ended · stages left']].map(x => '<button class="chip" data-act="tscn" data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    '<div class="lbl" style="margin-top:10px">Your own entry (Stage 4 state)</div><div class="row">' + [['u0', 'Not joined'], ['u1', 'Submitted · pending'], ['u2', 'Verified · few likes'], ['u3', 'Verified · more likes'], ['u4', 'Already won Stage 2']].map(x => '<button class="chip" data-act="tscn" data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    '<div class="lbl" style="margin-top:10px">Gallery size</div><div class="row">' + [['g12', '12 posts'], ['g16', '16 posts'], ['g25', '25 posts'], ['g68', '68 posts'], ['g200', '200 posts']].map(x => '<button class="chip" data-act="tscn" data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    '<div class="lbl" style="margin-top:10px">Admin (AC team)</div><div class="row"><button class="chip" data-act="tver">Verify current stage</button><button class="chip" data-act="tann">Announce winner</button></div>' : '';

  // keep form values without re-rendering
  document.addEventListener('input', e => {
    const k = e.target.dataset && e.target.dataset.dj;
    if (!k || !U.dj) return;
    U.dj[k] = e.target.value;
    const cap = $('dCap'); if (cap && k === 'story') cap.innerHTML = captionHTML();
    const pd = $('jPd'); if (pd && k === 'link') pd.innerHTML = platHint(U.dj.link);
  });
  document.addEventListener('input', e => {
    if (!U.dj) return;
    if (e.target.id === 'kZoom') { U.dj.pan = Object.assign({ x: 0, y: 0 }, U.dj.pan, { z: +e.target.value }); kDrawMain(); }
    if (e.target.id === 'kTy') { U.dj.ty = +e.target.value; kDrawMain(); }
  });
  let kDrag = null;
  document.addEventListener('pointerdown', e => { if (e.target.id !== 'kMain' || !U.dj) return; e.target.setPointerCapture(e.pointerId); kDrag = { x: e.clientX, y: e.clientY, p: Object.assign({ x: 0, y: 0, z: 1 }, U.dj.pan) }; });
  document.addEventListener('pointermove', e => {
    if (!kDrag || e.target.id !== 'kMain') return;
    const r = e.target.getBoundingClientRect(), f = KW / r.width, pc = kDrag.p, im = KIMG[U.dj.hi || U.dj.media || 'img/dys-real.jpg'];
    im && im.then(ph => { const s = Math.max(KW / ph.width, KH / ph.height) * (pc.z || 1), mx = (ph.width * s - KW) / 2, my = (ph.height * s - KH) / 2;
      U.dj.pan = { z: pc.z, x: mx > 0 ? Math.max(-1, Math.min(1, pc.x + (e.clientX - kDrag.x) * f / mx)) : 0, y: my > 0 ? Math.max(-1, Math.min(1, pc.y + (e.clientY - kDrag.y) * f / my)) : 0 }; kDrawMain(); });
  });
  ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { kDrag = null; }));
  // own greeting: redraw the cover when the user leaves the field
  document.addEventListener('change', e => { if (e.target.id === 'jOwn' && U.dj) render(); });
  // photo: shrink to a small JPEG so it can be saved with the entry
  document.addEventListener('change', e => {
    if (e.target.id !== 'dFile' || !e.target.files[0]) return;
    const f = e.target.files[0];
    U.err = '';
    if (/^video\//.test(f.type)) { U.dj.media = 'img/dys-real.jpg'; U.dj.video = f.name; toast('Video added (sample uses a cover picture)'); return render(); }
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => { const w = 480, h = Math.round(img.height * w / img.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h); U.dj.media = cv.toDataURL('image/jpeg', .72);
      // sharp copy (memory only, not saved with the entry) so the 1080 x 1920 cover stays crisp
      const k = Math.min(1, 2000 / Math.max(img.width, img.height)), hc = document.createElement('canvas'); hc.width = Math.round(img.width * k); hc.height = Math.round(img.height * k); hc.getContext('2d').drawImage(img, 0, 0, hc.width, hc.height); U.dj.hi = hc.toDataURL('image/jpeg', .9); U.dj.pan = { x: 0, y: 0, z: 1 };
      URL.revokeObjectURL(url); render(); };
    img.src = url;
  });
})();
