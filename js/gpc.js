/*
 * Grand Prosperity Challenge · 如果红包里装的不是钱 (Irene, 29 Dec 17:40, open voting version).
 * Finish all 3 Lucky Angpau stages, send 1 wish (anonymous or with your AC name),
 * everyone votes on the CNY Wish Wall from 18 Jan to 22 Feb 11:59 PM, most votes wins
 * 288,000 AC pts, announced 23 Feb. No Top 5, no judging, no draw.
 * Screens: A entry, B wish pop-up + confirmation, C Wish Wall with votes, E results.
 * Route #gpc. Test mode adds a small Preview switch to jump between phases.
 */
(function () {
  const { U, C, API, $, esc, fmt, busy, render, toast, isMember, loadMe, SCR } = window.CNYUI;
  const G = C.gpc, ST = C.lucky.stages;
  const dOnly = t => new Intl.DateTimeFormat('en-MY', { timeZone: C.timeZone, day: 'numeric', month: 'short' }).format(new Date(t));
  const PH = { before: 'Starts 18 Jan', open: 'Wishes & voting open', openhide: 'Voting · final 3 days', verify: 'Voting closed', result: 'Winner announced' };
  const TL = [['open', '18 Jan – 22 Feb', 'Send wishes & vote', '心愿征集 · 投票'], ['verify', '22 Feb, 11:59 PM', 'Voting closes', '截止'], ['result', '23 Feb', 'Winner announced', '公布得主']];
  const tlIdx = ph => ({ before: -1, open: 0, openhide: 0, verify: 1, result: 2 }[ph]);
  const isOpen = ph => ph === 'open' || ph === 'openhide';
  const SEALS = ['福', '乐', '美', '爱', '喜', '安'];

  // ---------- data ----------
  async function gpcLoad() {
    U.gph = API.gpcPhase();
    U.gw = isMember() ? await API.gpcMyWish(U.me._id) : null;
    U.gelig = isMember() && API.gpcEligible(U.me);
    U.gwv = U.gw && U.gw.status === 'approved' ? (((await API.gpcWall(isMember() ? U.me._id : null)).wishes.find(x => x.ref === U.gw.ref)) || {}).votes || 0 : 0;
  }
  async function gpcLoadPage() {
    await gpcLoad();
    U.gwall = await API.gpcWall(isMember() ? U.me._id : null);
    U.gres = U.gph === 'result' ? await API.gpcResults() : null;
    U.gvote = isMember() ? await API.gpcMyVote(U.me._id) : null;
  }
  window.CNY_GPCLOAD = gpcLoad;
  const prevLoad = window.CNY_LOADFOR;
  window.CNY_LOADFOR = async r => { if (r === 'gpc') return gpcLoadPage(); return prevLoad(r); };
  window.CNY_ROUTES.push('gpc');

  // ---------- pieces ----------
  const angpauSVG = (cls) => '<svg class="gang ' + (cls || '') + '" viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-8 60 60)"><rect x="30" y="22" width="60" height="84" rx="7" fill="#b3141f"/><path d="M30 29q0-7 7-7h46q7 0 7 7v14L60 58 30 43z" fill="#d42a2f"/><rect x="40" y="6" width="40" height="40" rx="3" fill="#fbf3e2" transform="rotate(6 60 26)"/><path d="M50 18h20M50 25h16M50 32h18" stroke="#c9a35a" stroke-width="2.4" stroke-linecap="round" transform="rotate(6 60 26)"/><path d="M60 40c-4-5-11-2-9 4 1 4 9 9 9 9s8-5 9-9c2-6-5-9-9-4z" fill="#d42a2f" transform="rotate(6 60 26)"/><path d="M30 43l30 15 30-15v56q0 7-7 7H37q-7 0-7-7z" fill="#c21d27"/><circle cx="60" cy="78" r="13" fill="none" stroke="#e7c47a" stroke-width="2"/><text x="60" y="84" font-size="15" text-anchor="middle" fill="#f3d58f" font-family="Noto Serif SC,serif" font-weight="700">福</text></g></svg>';
  const prize = (sm) => '<div class="gprz' + (sm ? ' sm' : '') + '"><span class="gcr">♛</span><small>赢取大奖 · Grand prize</small><b>' + fmt(G.prize) + '</b><em>AC Points · most votes wins</em></div>';
  // ----- below the hero (refinement, Irene 30 Dec) -----
  const SI = {
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    gift: '<rect x="4" y="10" width="16" height="10.5" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13.5M12 7c-1.5-3-5-3.5-5-1.2C7 7 9.5 7 12 7zm0 0c1.5-3 5-3.5 5-1.2C17 7 14.5 7 12 7z"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 14.5h7M9 18h4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    share: '<path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v7.5h14V12"/>'
  };
  const si = (k, c) => '<svg class="' + (c || 'gsi') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SI[k] + '</svg>';
  const timeline = ph => { const k = tlIdx(ph);
    const T = [['18 Jan 2027', '', '活动开始', 'Campaign starts'], ['22 Feb 2027', '11:59 PM (MYT)', '提交与投票截止', 'Submission & voting ends'], ['23 Feb 2027', '', '公布得奖者', 'Winner announcement']];
    return '<section class="gbx gtl2"><div class="gbh">' + si('cal') + '<b>活动时间 · Campaign Timeline</b></div><div class="gtr">' + T.map((x, i) => '<div class="' + (i === k ? 'on' : i < k ? 'dn' : '') + '"><b>' + x[0] + '</b>' + (x[1] ? '<em>' + x[1] + '</em>' : '') + '<span>' + x[2] + '</span><small>' + x[3] + '</small></div>').join('') + '</div></section>'; };
  function stagesBox() {   // compact Lucky Angpau progress card (logic unchanged)
    const done = isMember() ? Math.min(U.me.stagesCredited || 0, 3) : 0, ok = U.gelig;
    const dots = ST.map((s, i) => { const d = ok || i < done, cur = !ok && i === done; return '<span class="' + (d ? 'd' : cur ? 'c' : 'l') + '"><i>' + (d ? '✓' : i + 1) + '</i><b>Stage ' + (i + 1) + '</b><small>' + (i ? 'Invite ' + (s.needTotal - ST[i - 1].needTotal) + ' more besties' : 'Invite 1 bestie') + '</small></span>'; }).join('');
    return '<section class="gbx gref2"><div class="gbh">' + si('gift') + '<b>Lucky Angpau 进度 · Referral Progress</b></div><div class="grw"><div class="grs2">' + dots + '</div>' +
      (ok ? '<div class="gun"><b>✓ 已完成</b><small>Challenge Unlocked</small></div>' : '') + '</div>' +
      (ok ? '' : '<p class="gbn">Finish all 3 stages to unlock the challenge.' + (done ? ' ' + done + ' of 3 done.' : '') + '</p>') + '</section>';
  }
  // CTA by phase and status (Screen A). Hero redesign (Irene's brief, 30 Dec): labels follow the member's progress.
  function cta() {
    const ph = U.gph, w = U.gw;
    if (ph === 'before') return ['Starts 18 Jan', '1月18日开始', 'disabled'];
    if (isOpen(ph)) {
      if (w && w.status === 'rejected' && !w.abuse) return ['Correct My Wish', '修改我的心愿', 'data-act="gresend"'];
      if (w) return ['View My Wish', '查看我的心愿', 'data-act="gmine"'];
      if (U.gelig) return ['Write My Wish', '写下我的心愿', 'data-act="gpop"'];
      return isMember() && U.me.luckyAt ? ['Continue Lucky Angpau', '继续幸运红包', 'data-go="angpau"'] : ['Start Lucky Angpau', '开始幸运红包', 'data-go="shake"'];
    }
    return ph === 'result' ? ['View Results', '查看结果', 'data-act="gjump" data-j="gres"'] : ['Explore Wish Wall', '浏览新春心愿墙', 'data-act="gjump" data-j="gwall"'];
  }
  // small line icons (stroke = currentColor)
  const ICO = {
    family: '<path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16.5 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2.5 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6M13 15.2c1-.8 2.2-1.2 3.5-1.2 2.8 0 5 2.4 5 5.5"/>',
    love: '<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10C19.5 15.6 12 20 12 20z"/>',
    career: '<rect x="3" y="7.5" width="18" height="12" rx="2"/><path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3 12.5h18M11 12.5v2h2v-2"/>',
    health: '<path d="M3 12h4l2-4.5 3.5 9 2.5-6 1.5 1.5H21"/>',
    wealth: '<path d="M4 15h16l-2 4H6zM7 15c0-3 2.2-5.5 5-5.5s5 2.5 5 5.5M9.5 9.8 8 6.5M14.5 9.8 16 6.5M12 9.5V6"/>',
    stages: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M4 9c2.5 2 5.3 3 8 3s5.5-1 8-3"/><circle cx="12" cy="12" r="2"/>',
    angp: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 8.5l9 5.5 9-5.5"/><path d="M12 12.6s-2.4-1.4-2.4-3A1.3 1.3 0 0 1 12 8.9a1.3 1.3 0 0 1 2.4.7c0 1.6-2.4 3-2.4 3z" fill="currentColor"/>',
    write: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    votes: '<path d="M7 11V20H4v-9zM7 11l4-7c1.3 0 2.2 1 2 2.3L12.5 10H18a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 16.8 20H7"/>'
  };
  const ic = (k, c) => '<svg class="' + (c || 'gi') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[k] + '</svg>';
  const CARDS = [['family', '家人', 'Family'], ['love', '爱情', 'Love'], ['career', '事业', 'Career'], ['health', '健康', 'Health'], ['wealth', '财运', 'Prosperity']];
  // Open red angpau with 5 gold wish cards rising out of it (decoration only: not selectable topics).
  // Luxurious open angpau (Irene 31 Dec, reference image): 5 gold wish cards rise out of an embossed red envelope
  // with gold clouds, plum blossoms, the 福 emblem and a golden tassel. Decoration only (cards are not selectable).
  const bloom = (x, y, r, c) => '<g transform="translate(' + x + ' ' + y + ')">' + [0, 72, 144, 216, 288].map(d => '<circle cx="0" cy="' + (-r * .62) + '" r="' + (r * .5) + '" transform="rotate(' + d + ')" fill="' + (c || '#f7b7c0') + '"/>').join('') + '<circle r="' + (r * .3) + '" fill="#f3c25a"/></g>';
  const plum = cls => '<svg class="hpl ' + cls + '" viewBox="0 0 90 60" aria-hidden="true"><path d="M2 56C22 48 38 36 52 22M30 42c8 0 16-2 24 2M44 30c2-8 8-14 16-16M52 22c10-4 22-4 34 0" stroke="#8a4a3a" stroke-width="2" fill="none" stroke-linecap="round"/>' + bloom(52, 22, 9) + bloom(30, 42, 8, '#f39aa8') + bloom(62, 14, 6) + bloom(80, 21, 7, '#f39aa8') + bloom(54, 44, 5) + '<circle cx="14" cy="50" r="2.5" fill="#f39aa8"/><circle cx="70" cy="8" r="2" fill="#f7b7c0"/></svg>';
  const cloud = cls => '<svg class="hcl ' + cls + '" viewBox="0 0 48 22" aria-hidden="true"><path d="M4 18h38c3 0 4-4 1-5 1-4-3-7-7-5-1-5-8-7-12-3-3-3-9-2-10 3-5-1-8 3-6 6-3 0-5 4-4 4z" fill="none" stroke="#d6a548" stroke-width="1.6" stroke-linejoin="round"/><path d="M18 13c0-3 4-4 5-1s-2 4-3 2M30 12c1-2 4-2 4 1" fill="none" stroke="#d6a548" stroke-width="1.3" stroke-linecap="round"/></svg>';
  const openAngpau = () => '<div class="hpau" aria-hidden="true"><i class="hglow"></i>' +
    '<svg class="hback" viewBox="0 0 320 60"><path d="M22 52C40 14 100 6 160 6s120 8 138 46z" fill="#9c1420"/><path d="M22 52C40 14 100 6 160 6s120 8 138 46" fill="none" stroke="#d9a945" stroke-width="1.5" opacity=".8"/></svg>' +
    '<div class="hcards">' + CARDS.map((c, i) => '<div class="hcd c' + i + '">' + ic(c[0]) + '<b>' + c[1] + '</b><small>' + c[2] + '</small></div>').join('') + '</div>' +
    '<svg class="hbody" viewBox="0 0 320 150"><defs>' +
    '<linearGradient id="hpR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d22430"/><stop offset=".6" stop-color="#b5161f"/><stop offset="1" stop-color="#8d1820"/></linearGradient>' +
    '<linearGradient id="hpG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdeab0"/><stop offset=".5" stop-color="#d9a945"/><stop offset="1" stop-color="#f8dc93"/></linearGradient>' +
    '<pattern id="hpE" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 7h14M7 0v14" stroke="#ff8a8a" stroke-width=".5" opacity=".18"/><circle cx="7" cy="7" r="2.2" fill="none" stroke="#ffb0a8" stroke-width=".5" opacity=".22"/></pattern>' +
    '<clipPath id="hpC"><path d="M14 30Q160 66 306 30V132a12 12 0 0 1-12 12H26a12 12 0 0 1-12-12z"/></clipPath></defs>' +
    '<path d="M14 30Q160 66 306 30V132a12 12 0 0 1-12 12H26a12 12 0 0 1-12-12z" fill="url(#hpR)"/>' +
    '<g clip-path="url(#hpC)"><rect width="320" height="150" fill="url(#hpE)"/>' +
    // gold auspicious clouds (right)
    '<g fill="none" stroke="#e2b453" stroke-width="2" stroke-linecap="round" opacity=".95"><path d="M196 112c4-12 18-14 24-6 4-10 20-10 24 0 6-6 18-2 18 8 8-2 14 6 10 12H200c-8 0-10-8-4-14z"/><path d="M222 112c2-5 8-5 9 0M248 108c2-4 7-4 8 1"/><path d="M262 84c3-8 12-9 16-4 3-6 12-5 14 1 5-2 10 2 8 7h-34c-5 0-7-3-4-4z"/><path d="M278 82c1-3 5-3 6 0"/></g>' +
    '<path d="M180 140c20-6 40-6 60 0s40 6 66-2" stroke="#e2b453" stroke-width="1.4" fill="none" opacity=".7"/>' +
    // plum blossom branch (left)
    '<path d="M18 126C44 116 66 100 86 82M50 110c6-8 16-12 26-12M70 92c-2-8 2-16 10-20" stroke="#6e2a20" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    bloom(86, 82, 12) + bloom(56, 108, 11, '#f39aa8') + bloom(80, 72, 8) + bloom(106, 92, 9, '#f39aa8') + bloom(36, 120, 7) + bloom(76, 100, 6, '#fde0e4') +
    '<path d="M100 66c4-4 8-4 10 0" stroke="#e2b453" stroke-width="1.2" fill="none"/></g>' +
    // gold rim on the pocket mouth
    '<path d="M14 30Q160 66 306 30" stroke="url(#hpG)" stroke-width="3.5" fill="none"/><path d="M18 36Q160 71 302 36" stroke="#f3d58f" stroke-width=".8" fill="none" opacity=".7"/>' +
    // 福 emblem + tassel
    '<path d="M160 70v36" stroke="#e2b453" stroke-width="1.8"/><path d="M160 104c-6 0-9 4-6 7 2 2 4 1 6-2 2 3 4 4 6 2 3-3 0-7-6-7z" fill="#e2b453"/><path d="M154 112h12l-1 4h-10z" fill="#f3d58f"/><path d="M155 116h10l2 26h-14z" fill="url(#hpG)"/><path d="M157 118v22M160 118v24M163 118v22" stroke="#b8862f" stroke-width=".7"/>' +
    '<circle cx="160" cy="46" r="27" fill="url(#hpG)"/><circle cx="160" cy="46" r="22.5" fill="#b3141f"/><circle cx="160" cy="46" r="19.5" fill="none" stroke="#f3d58f" stroke-width="1.1"/><text x="160" y="55" font-size="24" text-anchor="middle" fill="#f8dc93" font-family="Noto Serif SC,serif" font-weight="900">福</text></svg></div>';
  const laurel = side => '<svg class="hlr ' + side + '" viewBox="0 0 30 80" aria-hidden="true"><path d="M24 78C8 64 4 40 12 6" stroke="#c99a3e" stroke-width="1.6" fill="none"/>' + [12, 24, 36, 48, 60].map((y, k) => '<ellipse cx="' + (10 + k * 0.6) + '" cy="' + (y + 4) + '" rx="6" ry="2.6" transform="rotate(-40 ' + (10 + k * 0.6) + ' ' + (y + 4) + ')" fill="#d9ab4f"/><ellipse cx="' + (19 - k * 0.2) + '" cy="' + (y + 10) + '" rx="6" ry="2.6" transform="rotate(35 ' + (19 - k * 0.2) + ' ' + (y + 10) + ')" fill="#e7c06a"/>').join('') + '</svg>';
  const crown = () => '<svg class="hcrn" viewBox="0 0 60 40" aria-hidden="true"><defs><linearGradient id="hcG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".55" stop-color="#e2b453"/><stop offset="1" stop-color="#a8741f"/></linearGradient></defs><path d="M6 32 3 10l14 10 13-17 13 17 14-10-3 22z" fill="url(#hcG)" stroke="#9a6a1c" stroke-width="1"/><rect x="6" y="32" width="48" height="6" rx="2" fill="url(#hcG)" stroke="#9a6a1c" stroke-width="1"/><circle cx="3" cy="10" r="2.6" fill="#fff0b8"/><circle cx="30" cy="3" r="2.8" fill="#fff0b8"/><circle cx="57" cy="10" r="2.6" fill="#fff0b8"/><circle cx="30" cy="24" r="3.2" fill="#c11f2b"/><circle cx="17" cy="27" r="2.2" fill="#c11f2b"/><circle cx="43" cy="27" r="2.2" fill="#c11f2b"/></svg>';
  const lantern = c => '<svg class="hln ' + c + '" viewBox="0 0 40 90" aria-hidden="true"><path d="M20 0v14" stroke="#c99a3e" stroke-width="1.2"/><rect x="13" y="13" width="14" height="5" rx="1.5" fill="#d9a945"/><ellipse cx="20" cy="38" rx="17" ry="21" fill="#c11f2b"/><path d="M20 17v42M10 21c-4 10-4 24 0 34M30 21c4 10 4 24 0 34" stroke="#e7b552" stroke-width="1" fill="none" opacity=".7"/><rect x="13" y="57" width="14" height="5" rx="1.5" fill="#d9a945"/><path d="M17 62v18M20 62v22M23 62v18" stroke="#d9a945" stroke-width="1.1"/></svg>';
  function entry() {   // Screen A: hero banner (redesign, Irene 30 Dec)
    const ph = U.gph, c = cta();
    const steps = [['angp', '完成三个红包<br>分享阶段', 'Complete all 3 angpau sharing stages'], ['write', '写下你的新春心愿', 'Write your CNY wish'], ['votes', '在心愿墙收集投票', 'Collect votes for your wish']];
    const note = ph === 'verify' ? '<p class="hnote">Wishes and voting closed on 22 Feb, 11:59 PM. The winner is announced here on 23 Feb, 5 PM.</p>' : ph === 'result' ? '<p class="hnote">Voting has closed. Thank you to everyone who shared a wish and voted.</p>' : '';
    return '<section class="gent ghero">' + lantern('l1') + lantern('l2') + '<i class="gfl f1"></i><i class="gfl f2"></i><i class="gcl c1"></i><i class="gcl c2"></i>' +
      '<div class="gk">AC CNY 2027 · ' + esc(PH[ph]) + '</div><h2>Grand Prosperity<br>Challenge</h2>' + openAngpau() +
      '<div class="hq"><i class="hqc otl"></i><i class="hqc otr"></i><i class="hqc obl"></i><i class="hqc obr"></i>' + plum('pl') + plum('pr') +
      '<div class="hqz"><p class="hq1">' + cloud('ca') + '<b>如果<span class="hqk">红包里装的不是钱</span>，</b>' + cloud('cb') + '</p><p class="hq2">你最想把什么装进红包里，<br>又想送给谁呢？</p></div>' +
      '<div class="hqd"><i></i></div><small>If an angpau held something other than money, what would you put inside, and who would you give it to?</small></div>' +
      '<div class="hpzw"><div class="hprz">' + crown() + laurel('l') + laurel('r') + '<div class="hpt">Grand Prize · 新春大奖</div><b>' + fmt(G.prize) + '</b><em>AC Points</em><span class="hpw">Worth RM' + Math.round(G.prize / 1000) + '</span></div>' +
      '<div class="hrb"><span>最高有效票数者获胜</span><i>|</i><span>Highest valid vote count wins</span></div></div>' +
      '<div class="hsw"><h3 class="hsh"><em>3 Simple Steps to Join</em> · <span>简单三步参与</span></h3><div class="hsteps">' + steps.map((x, i) => '<div class="hst"><u>' + (i + 1) + '</u><i>' + ic(x[0]) + '</i><b>' + x[1] + '</b><small>' + x[2] + '</small></div>').join('<span class="har">›</span>') + '</div>' +
      '<p class="hinf"><i>i</i><span>完成三个红包分享阶段后，即可提交你的新春心愿。<em>Complete all 3 sharing stages to submit your wish.</em></span></p></div>' +
      '<div class="hdates"><span><small>Campaign</small><b>18 Jan – 22 Feb 2027</b></span><span><small>Cutoff</small><b>22 Feb, 11:59 PM</b></span><span><small>Winner</small><b>23 Feb 2027</b></span></div>' + note +
      '<button class="gcta" ' + c[2] + '><b>' + c[1] + '</b><span>' + c[0] + ' ›</span></button>' +
      (c[0] !== 'Explore Wish Wall' ? '<button class="glnk" data-act="gjump" data-j="gwall">' + (isOpen(ph) ? '浏览心愿墙并投票 · Vote on the Wish Wall ›' : '浏览新春心愿墙 · Explore the Wish Wall ›') + '</button>' : '') +
      (isOpen(ph) && !isMember() ? '<p class="gnote">Anyone can read the Wish Wall. To send a wish, sign up and finish your Lucky Angpau. To vote, sign in with your AC account.</p>' : '') + '</section>';
  }
  function mineNote() {   // My Wish card (members who sent a wish)
    const w = U.gw; if (!w) return '';
    const onWall = w.status === 'approved', ww = onWall && ((U.gwall || {}).wishes || []).find(x => x.ref === w.ref), hide = U.gph === 'openhide' || U.gph === 'verify';
    const st = onWall ? '' : w.status === 'rejected' ? (w.abuse ? '<p class="gmn">This wish was removed for breaking the campaign rules, so it can\'t be sent again.</p>' : '<p class="gmn">This wish wasn\'t approved' + (w.note ? ': ' + esc(w.note) : '') + '. You can correct it and send it again before 22 Feb, 11:59 PM.</p>' + (isOpen(U.gph) ? '<button class="gbtn sm" data-act="gresend">修改后重新提交 · Correct and send again ›</button>' : '')) : '<p class="gmn">⏳ Under review. It appears on the wall' + (w.anon ? ' anonymously' : ' with your AC name') + ' once our team approves it, usually within a day.</p>';
    return '<section class="gmyc"><div class="gmt"><span><small>我的心愿 · My Wish</small><b>Wish #' + esc(w.ref) + '</b><em>' + (w.anon ? '匿名 Anonymous' : esc(w.name || '')) + '</em></span>' +
      (onWall ? '<strong>' + (hide ? '<i>🔒</i><small>Counts hidden</small>' : fmt(ww ? ww.votes : 0) + '<small>votes</small>') + '</strong>' : '') + '</div>' + st +
      (onWall ? '<div class="gma"><button class="gmb" data-act="gfind"><span><b>查看我的心愿</b><small>View My Wish</small></span></button><button class="gmb pri" data-act="gshare" data-r="' + esc(w.ref) + '">' + si('share') + '<span><b>分享我的心愿</b><small>Share My Wish</small></span></button></div>' : '') + '</section>';
  }
  const pau = (used) => '<i class="' + (used ? 'u' : '') + '"><svg viewBox="0 0 24 30" aria-hidden="true"><rect x="2" y="2" width="20" height="26" rx="3" fill="' + (used ? '#e3d3c0' : '#c11f2b') + '"/><path d="M2 7l10 6 10-6" fill="none" stroke="' + (used ? '#cdb9a2' : '#8e1220') + '" stroke-width="1.4"/><circle cx="12" cy="17" r="5" fill="' + (used ? '#cdb9a2' : '#e7bd5d') + '"/></svg>' + (used ? '<b>✓</b>' : '<b class="f">福</b>') + '</i>';
  function voteBar() {   // votes left for this account (5 per account for the whole campaign)
    const MX = G.votesPerAccount, used = U.gvote ? U.gvote.refs.length : 0, left = MX - used;
    if (!isOpen(U.gph)) return '';
    if (!isMember()) return '<section class="gbx gvb2" id="gvbar"><div class="gpaus">' + Array.from({ length: MX }, () => pau(false)).join('') + '</div><b>每个 AC 账号有 ' + MX + ' 次投票机会</b><small>Every AC account has ' + MX + ' free votes. 1 vote per wish.</small><button class="gbtn sm" data-act="gsignvote">登录投票 · Sign in to vote ›</button></section>';
    return '<section class="gbx gvb2" id="gvbar"><div class="gpaus">' + Array.from({ length: MX }, (_, i) => pau(i < used)).join('') + '</div>' +
      (left ? '<b>你还有 ' + left + ' 次投票机会</b><strong>' + left + ' of ' + MX + ' votes remaining</strong><small>Support the wishes you love. One vote per wish. Votes cannot be withdrawn.</small>' : '<b>你的 ' + MX + ' 票已全部投出</b><strong>All ' + MX + ' votes used</strong><small>Thank you! Share your favourite wishes so more friends vote too.</small>') + '</section>';
  }
  function votePill() {   // small sticky reminder while scrolling the wall
    if (!isOpen(U.gph) || !isMember()) return '';
    const left = G.votesPerAccount - (U.gvote ? U.gvote.refs.length : 0);
    return '<div class="gvpill" id="gvpill" aria-live="polite">🧧 <b>' + left + '</b> of ' + G.votesPerAccount + ' votes left</div>';
  }
  function card(w, i, mineId) {
    const mine = mineId && w.mine === mineId, ph = U.gph, hide = ph === 'openhide' || ph === 'verify';
    const voted = U.gvote && U.gvote.refs.includes(w.ref), left = G.votesPerAccount - (U.gvote ? U.gvote.refs.length : 0);
    const cnt = hide ? '<em class="gvc h">🔒 Hidden</em>' : '<em class="gvc">♥ ' + fmt(w.votes) + ' <small>votes</small></em>';
    let btn = '';
    if (isOpen(ph)) btn = mine ? '<span class="gvb own">Your Wish</span>' : voted ? '<span class="gvb on">✓ Voted</span>' : isMember() && !left ? '<button class="gvb" disabled title="You have used all your votes">No votes left</button>' : '<button class="gvb" data-act="gvote1" data-r="' + esc(w.ref) + '">投票 · Vote</button>';
    return '<article class="gwc' + (mine ? ' mine' : '') + (voted ? ' vtd' : '') + '"' + (mine ? ' id="gmine"' : '') + '>' + (mine ? '<span class="gyw">Your Wish</span>' : '') + '<header><small>心愿 #' + esc(w.ref) + '</small><i>' + SEALS[i % SEALS.length] + '</i></header><p>' + esc(w.text) + '</p>' +
      '<div class="gby">— ' + (w.name ? esc(w.name) : '匿名 · Anonymous') + '</div>' +
      '<footer class="gvf">' + cnt + btn + '<button type="button" class="gsh" data-act="gshare" data-r="' + esc(w.ref) + '" aria-label="Share this wish">' + si('share') + '</button></footer></article>';
  }
  function wall() {   // Screen C: the Wish Wall, voting happens right here
    const W = U.gwall || { total: 0, wishes: [] }, mineId = isMember() ? U.me._id : null, ph = U.gph, hide = ph === 'openhide' || ph === 'verify';
    const sort = U.gsort || 'new';
    const list = W.wishes.slice().sort(sort === 'top' && !hide ? (a, b) => b.votes - a.votes || a.at - b.at : (a, b) => b.at - a.at);
    const cards = list.map((w, i) => card(w, i, mineId)).join('');
    const chips = '<div class="gseg" role="tablist"><button role="tab" class="' + (sort !== 'top' || hide ? 'on' : '') + '" data-act="gsort" data-s="new">最新 · Newest</button>' + (hide ? '' : '<button role="tab" class="' + (sort === 'top' ? 'on' : '') + '" data-act="gsort" data-s="top">最多票 · Most Voted</button>') + '</div>';
    const ended = ph === 'verify' || ph === 'result';
    return '<section class="gwall2" id="gwall"><div class="gwh2"><i class="gdeco l"></i><i class="gdeco r"></i><h3>新春心愿墙 <em>CNY Wish Wall</em></h3><p>每一份心愿，都值得被看见。<br><small>Every wish deserves to be seen.</small></p>' +
      '<details class="gprompt"><summary>查看心愿主题 · View wish prompt</summary><div><b>如果红包里装的不是钱，<br>你最想把什么装进红包里，又想送给谁呢？</b><span>If an angpau held something other than money, what would you put inside, and who would you give it to?</span></div></details></div>' +
      '<div class="gstat"><div class="gbx">' + si('doc') + '<span><small>已收集心愿 · Wishes collected</small><b>' + fmt(W.total) + '</b></span></div>' + countdown() + '</div>' +
      voteBar() + (hide ? '<div class="ghid">' + (ph === 'verify' ? '🔒 Voting has closed. Vote counts stay hidden until the winner is announced on 23 Feb, 5 PM.' : '🔒 Final 3 days: vote counts are hidden until the winner is announced on 23 Feb, 5 PM. You can still vote until 22 Feb, 11:59 PM.') + '</div>' : '') +
      mineNote() + chips + '<div class="gmas">' + cards + '</div>' +
      '<section class="gbx gfoot"><div><small><i class="gzh">' + (ended ? '心愿征集与投票已截止' : '心愿征集与投票截止') + '</i>' + (ended ? 'Submission and voting closed' : 'Submission and voting close') + '</small><b>22 February 2027, 11:59 PM (MYT)</b></div><div><small><i class="gzh">公布得主</i>Winner announcement</small><b>23 February 2027</b></div>' +
      '<p class="gzp">每则心愿默认显示会员的 AC 账号名称，选择匿名者则显示「匿名」。心愿经审核后才会显示。</p><p>Each wish shows the member\'s AC account name by default, or "Anonymous" if they chose to post anonymously. Wishes appear after a quick review.</p><button class="glnk dk" data-act="grules">查看活动规则 · How it works ›</button></section></section>' + votePill();
  }
  function countdown() {
    const box = (inner) => '<div class="gbx">' + si('clock') + '<span><small>投票倒数 · Voting ends in</small>' + inner + '</span></div>';
    if (!isOpen(U.gph)) return box('<b class="gcl3">Closed</b>');
    const pv = C.testMode ? API.gpcPreview().phase : '';   // preview switch: show a typical countdown for that phase
    const ms = Math.max(0, Date.parse(G.submitEnd) - (pv === 'open' ? Date.parse('2027-01-28T09:00:00+08:00') : pv === 'openhide' ? Date.parse('2027-02-20T09:00:00+08:00') : API.now()));
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
    return box('<b class="gcd2">' + d + '<i>天</i>' + String(h).padStart(2, '0') + '<i>时</i>' + String(m).padStart(2, '0') + '<i>分</i></b>');
  }
  function results() {   // Screen E (result phase only). Ties: every wish tied on the most votes wins the full prize.
    const R = U.gres || []; if (!R.length) return '';
    if (!R[0].votes) return '<section class="gres" id="gres"><div class="glb">No wish received a valid vote, so no prize is awarded.</div></section>';
    const top = R[0].votes, W = R.filter(x => x.votes === top), rest = R.filter(x => x.votes !== top);
    const win = w => '<div class="gwin"><i class="gsp s1">✦</i><i class="gsp s2">✧</i><i class="gsp s3">✦</i><div class="gwb">🏆 大奖得主 · GRAND WINNER</div><div class="gwr">心愿 #' + esc(w.ref) + ' · ' + (w.name ? esc(w.name) : '匿名 Anonymous') + '</div><p class="gwt">“' + esc(w.text) + '”</p><div class="gwp"><b>' + fmt(G.prize) + '</b> AC Points</div><small>' + fmt(w.votes) + ' verified votes</small></div>';
    return '<section class="gres" id="gres">' + (W.length > 1 ? '<div class="glb c">' + W.length + ' wishes tied for the most votes · each wins ' + fmt(G.prize) + ' AC Points</div>' : '') + W.map(win).join('') +
      '<div class="glb">Most-voted wishes · final verified votes</div>' + rest.slice(0, 9).map((f, i) => '<div class="grow"><b>' + (i + 1 + W.length) + '</b><p>' + esc(f.text) + '<small>' + (f.name ? esc(f.name) : 'Anonymous') + '</small></p><em>' + fmt(f.votes) + '</em></div>').join('') +
      '<p class="gnote">If two or more wishes tie for the most votes, each wins the full ' + fmt(G.prize) + ' AC Points. Winners are contacted through the AC App.</p></section>';
  }

  // ---------- screen ----------
  function scrGpc() {
    const ph = U.gph || API.gpcPhase();
    return '<div class="gpc">' + entry() + '<div class="gbelow">' + (ph === 'before' || isOpen(ph) ? stagesBox() : '') + timeline(ph) + (ph === 'result' ? results() : '') + wall() + '</div></div>' + overlays();
  }
  SCR.gpc = scrGpc;

  // ---------- overlays ----------
  function overlays() {
    if (U.gpcPop) return popHTML();
    if (U.gpcSent) return sentHTML();
    if (U.gpcMine) return mineHTML();
    if (U.gpcConf) return confHTML();
    if (U.gpcVoted) return votedHTML();
    if (U.gpcRules) return rulesHTML();
    return '';
  }
  window.CNY_GPCOVL = overlays;
  function popHTML() {   // Screen B
    const n = Array.from(U.gdraft || '').length;
    return '<div class="ov gov"><div class="gpop"><button class="cx" data-act="gpopx" aria-label="Close">×</button><i class="gfl f1"></i><i class="gfl f2"></i>' + angpauSVG('pop') +
      '<div class="gpk">恭喜解锁新春特别挑战！</div><div class="gpe">You unlocked the Grand Prosperity Challenge</div><div class="gpill">♛ <b>' + fmt(G.prize) + '</b> AC Points</div>' +
      '<div class="gpt3">如果红包里装的不是钱…</div><p class="gpq">你最想把什么装进红包里，又想送给谁呢？<br><small>What would you put inside, and who would you give it to?</small></p>' +
      '<div class="gta"><textarea id="gtxt" maxlength="' + G.maxChars + '" placeholder="写下你的创意心愿… Write your wish in 中文 or English">' + esc(U.gdraft || '') + '</textarea><span id="gwc" class="' + (n > G.maxChars ? 'over' : '') + '">' + n + ' / ' + G.maxChars + '</span></div>' +
      '<div class="gnm"><div class="gnmh">在心愿墙上显示 · Show on the Wish Wall as</div>' +
      '<label class="' + (!U.ganon ? 'on' : '') + '"><input type="radio" name="ganon" value="0"' + (!U.ganon ? ' checked' : '') + '><span><b>' + esc(U.me && U.me.name ? U.me.name : 'My AC name') + '</b><small>My AC account name (default)</small></span></label>' +
      '<label class="' + (U.ganon ? 'on' : '') + '"><input type="radio" name="ganon" value="1"' + (U.ganon ? ' checked' : '') + '><span><b>匿名 · Anonymous</b><small>No name shown</small></span></label></div>' +
      '<p class="ganon"><small>Shown after a quick review. Please leave out phone numbers, usernames and links. Once approved, your wish and name choice can\'t be changed.</small></p>' +
      '<p class="err">' + esc(U.gerr || '') + '</p><button class="gbtn" data-act="gsubmit"' + (U.busy ? ' disabled' : '') + '>提交我的心愿 · Submit My Wish ›</button><button class="gbtn2" data-act="gpopx">稍后提交 · Submit Later</button><small class="glater">No rush: you can send it any time before 22 Feb, 11:59 PM.</small></div></div>';
  }
  function sentHTML() {
    return '<div class="ov gov"><div class="gpop sent"><button class="cx" data-act="gsentx" aria-label="Close">×</button><div class="gok">✓</div><div class="gpk">心愿已送达！</div><div class="gpe">Your wish has been sent</div><p class="gpq">你的心愿将在通过内容审核后展示于新春心愿墙。<br><small>After a quick review, it appears on the CNY Wish Wall as 心愿 #' + esc(U.gw ? U.gw.ref : '') + (U.gw && U.gw.anon ? ', anonymously' : ', with your AC name') + '. Then everyone can vote for it until 22 Feb, 11:59 PM.</small></p><button class="gbtn" data-act="gtowall">前往新春心愿墙 · Go to the Wish Wall ›</button></div></div>';
  }
  function mineHTML() {
    const w = U.gw; if (!w) return '';
    const st = w.status === 'approved' ? ['ok', 'On the Wish Wall'] : w.status === 'rejected' ? ['no', 'Not approved'] : ['pd', 'Under review'];
    return '<div class="ov gov" data-act="gminex"><div class="gpop mine"><button class="cx" data-act="gminex" aria-label="Close">×</button><div class="gpk">我的心愿 · My wish</div><span class="gst2 ' + st[0] + '">' + st[1] + '</span><article class="gwc v1 big"><header><small>心愿 #' + esc(w.ref) + '</small><i>福</i></header><p>' + esc(w.text) + '</p><footer>Sent ' + esc(dOnly(w.at)) + ' · ' + (w.anon ? '匿名 Anonymous' : esc(w.name || '')) + '</footer></article>' + (w.status === 'rejected' ? (w.abuse ? '<p class="gpq"><small>This wish was removed for breaking the campaign rules and can\'t be sent again.</small></p>' : '<p class="gpq"><small>Not approved' + (w.note ? ': ' + esc(w.note) : '') + '. Correct it and send it again before 22 Feb, 11:59 PM.</small></p>' + (isOpen(U.gph) ? '<button class="gbtn" data-act="gresend">Correct and send again ›</button>' : '')) : '<p class="gpq"><small>One wish per person. ' + (w.status === 'approved' ? 'It can\'t be edited. ' : '') + 'Share it so friends vote for it before 22 Feb, 11:59 PM.</small></p><button class="gbtn" data-act="gtowall">Go to the Wish Wall ›</button>') + '</div></div>';
  }
  function confHTML() {
    const w = ((U.gwall || {}).wishes || []).find(x => x.ref === U.gpick); if (!w) return '';
    const left = G.votesPerAccount - (U.gvote ? U.gvote.refs.length : 0) - 1;
    return '<div class="ov gov"><div class="gpop"><button class="cx" data-act="gconfx" aria-label="Close">×</button><div class="gpk">确认投票？</div><div class="gpe">Vote for this wish?</div><article class="gwc v0 big"><header><small>心愿 #' + esc(w.ref) + '</small><i>♥</i></header><p>' + esc(w.text) + '</p><footer>' + (w.name ? esc(w.name) : '匿名 Anonymous') + '</footer></article><p class="gpq"><small>A vote can\'t be taken back. ' + (left ? 'You\'ll still have ' + left + ' vote' + (left > 1 ? 's' : '') + ' for other wishes.' : 'This is your last vote.') + '</small></p><p class="err">' + esc(U.gerr || '') + '</p><button class="gbtn" data-act="gvoteok"' + (U.busy ? ' disabled' : '') + '>确认 · Yes, vote for #' + esc(w.ref) + '</button><button class="gbtn2" data-act="gconfx">再想想 · Not yet</button></div></div>';
  }
  function votedHTML() {
    const v = U.gvote, left = G.votesPerAccount - (v ? v.refs.length : 0);
    return '<div class="ov gov"><div class="gpop sent"><button class="cx" data-act="gvotedx" aria-label="Close">×</button><div class="gok">✓</div><div class="gpk">投票成功！</div><div class="gpe">Thank you for voting</div><p class="gpq">You voted for 心愿 #' + esc(U.gpick || '') + '.' + (left ? '<br><small>You have ' + left + ' more vote' + (left > 1 ? 's' : '') + ' to use before 22 Feb, 11:59 PM.</small>' : '<br><small>You have used all ' + G.votesPerAccount + ' votes.</small>') + '<br><small>The winner is announced here on 23 Feb 2027, 5 PM.</small></p><button class="gbtn" data-act="gshare" data-r="' + esc(U.gpick || '') + '">Share this wish ↗</button><button class="gbtn2" data-act="gvotedx">Done</button></div></div>';
  }
  function rulesHTML() {
    return '<div class="ov gov" data-act="grulesx"><div class="gpop rules"><button class="cx" data-act="grulesx" aria-label="Close">×</button><div class="gpk">活动规则 · How it works</div>' + CNY_TERMS.section('gpc') + '<button class="gbtn" data-act="grulesx">Got it</button></div></div>';
  }

  // ---------- compact card for the Lucky Angpau page (replaces the old draw ticket) ----------
  // Ticket redesign (Irene, 30 Dec): premium invitation ticket. Always clickable: anyone can open the
  // challenge page to browse and vote; only sending a wish needs the 3 Lucky Angpau stages.
  window.CNY_GPCCARD = function () {
    const ph = U.gph || API.gpcPhase(), w = U.gw, ok = !!U.gelig, done = isMember() ? Math.min(U.me.stagesCredited || 0, 3) : 0;
    const op = isOpen(ph), ended = ph === 'verify' || ph === 'result', gold = ok || !!w;
    const circles = '<div class="tkp">' + [0, 1, 2].map(i => (i ? '<i class="tkl' + (i < done ? ' on' : '') + '"></i>' : '') +
      '<span class="tkc' + (i < done ? ' on' : '') + '"><b>' + (i < done ? '✓' : i + 1) + '</b><small>Stage ' + (i + 1) + '</small></span>').join('') + '</div>';
    let right, cta, go = 'data-go="gpc"';
    if (ended) {
      right = ph === 'result'
        ? '<span class="tks">🏆 得主已公布 · Winner announced</span><small class="tkn">The winning wish is now on the challenge page.</small>'
        : '<span class="tks">⏳ 投票已截止 · Voting closed</span><small class="tkn">Results on ' + esc(G.announceLabel.replace(/ 2027$/, '')) + ', 5 PM.</small>';
      if (w) right += '<small class="tkn">Your wish <b>#' + esc(w.ref) + '</b></small>';
      cta = ph === 'result' ? '查看活动结果 · View Results ›' : '结果待公布 · Results on 23 Feb ›';
    } else if (w) {
      const v = w.status !== 'approved' ? 'Under review' : ph === 'openhide' || ph === 'verify' ? 'Votes hidden until 23 Feb, 5 PM' : fmt(U.gwv || 0) + (U.gwv === 1 ? ' vote' : ' votes');
      right = '<span class="tks">✓ 心愿已提交 · Wish submitted</span><div class="tkw"><span>Wish ID<b>#' + esc(w.ref) + '</b></span><span>' + (w.status === 'approved' && ph !== 'openhide' && ph !== 'verify' ? 'Votes<b>' + fmt(U.gwv || 0) + '</b>' : 'Status<b class="sm">' + v + '</b>') + '</span></div>';
      cta = '查看我的心愿 · View My Wish ›';
    } else if (ok) {
      right = circles + '<span class="tks">恭喜解锁 · Challenge Unlocked</span><small class="tkn">You can now submit your CNY wish.</small>';
      cta = op ? '写下你的心愿 · Write My Wish ›' : '18 Jan 开放 · Opens 18 Jan ›';
      if (op) go = 'data-act="gpop"';   // opens the wish form straight away (Irene, 29 Dec)
    } else {
      right = '<small class="tke">🔒 Complete 3 stages to submit your wish</small>' + circles + '<small class="tkn">' + done + ' of 3 stages completed</small>';
      cta = op ? '浏览心愿与投票 · View Wishes &amp; Vote ›' : '18 Jan 开放 · Opens 18 Jan ›';
    }
    return '<button class="gtk' + (gold ? ' gold' : '') + '" ' + go + ' aria-label="Open the Grand Prosperity Challenge">' +
      '<span class="gshn" aria-hidden="true"></span>' + (gold ? '<i class="tsp" style="left:6%;top:30%">✦</i><i class="tsp" style="left:48%;top:22%;animation-delay:.7s">✧</i><i class="tsp" style="right:5%;top:58%;animation-delay:1.3s">✦</i>' : '') +
      '<span class="tkh">✦ GRAND PROSPERITY CHALLENGE ✦</span>' +
      '<span class="tkb"><span class="tkL"><span class="tkcr">♛</span><span class="tkk">新春大奖 · GRAND PRIZE</span><b class="tka">' + fmt(G.prize) + '</b><span class="tku">AC Points</span><span class="tkz">最高有效票数者获胜</span><small class="tkzz">Highest valid votes wins</small></span>' +
      '<span class="tkR"><span class="tkq">如果红包里装的不是钱</span>' + right + '<small class="tkd">18 Jan – 22 Feb · Winner on ' + esc(G.announceLabel.replace(/ 2027$/, '')) + '</small></span></span>' +
      '<span class="tkcta">' + cta + '</span></button>';
  };
  // The unlock pop-up shows by itself once, when Stage 3 is credited (or the first visit after).
  window.CNY_GPCAUTO = function () {
    if (isMember()) U.gelig = API.gpcEligible(U.me);
    if (!isMember() || !U.gelig || U.gw || !isOpen(U.gph || API.gpcPhase())) return false;
    const k = 'cny_gpc_pop_' + U.me._id;
    try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); } catch (e) {}
    U.gpcPop = true; return true;
  };

  // ---------- preview switch (test mode only, outside the customer UI) ----------
  window.CNY_GPCPREV = function () {
    if (!C.testMode || U.route !== 'gpc') return '';
    const pv = API.gpcPreview();
    const ph = [['', 'Auto (by date)'], ['open', 'Wishes & voting open'], ['openhide', 'Last 3 days (counts hidden)'], ['verify', 'Closed, before 23 Feb'], ['result', 'Winner announced']];
    const el = [['', 'Auto'], ['no', 'Not eligible'], ['yes', 'Eligible']];
    if (!U.gpv) return '<button class="gpvb" data-act="gpv">Preview ▾</button>';
    return '<div class="gpvp"><div class="gpvt">Preview only · not in the real site <button data-act="gpv">×</button></div><label>Phase<select id="gpvPh">' + ph.map(x => '<option value="' + x[0] + '"' + ((pv.phase || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>' +
      '<label>Eligibility<select id="gpvEl">' + el.map(x => '<option value="' + x[0] + '"' + ((pv.elig || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>' +
      '<button class="gpvdemo" data-act="gpvdemo">▶ Demo: a member who finished all 3 stages</button>' +
      (isMember() ? '<div class="gpvr"><button data-act="gpvok">Approve my wish</button><button data-act="gpvrej">Reject my wish</button><button data-act="gpvdel">Delete my wish</button><button data-act="gpvvote">Clear my vote</button><button data-act="gpvpop">Show unlock pop-up</button></div>' : '<div class="gpvr"><small>Sign in (Test tools) to try submitting and voting.</small></div>') + '</div>';
  };

  // ---------- actions ----------
  const reload = async () => { await gpcLoadPage(); };
  const EXT = window.CNY_EXT || (window.CNY_EXT = {});
  Object.assign(EXT, {
    gpop: () => { U.gerr = ''; U.gpcPop = true; render(); },
    gpopx: () => { U.gpcPop = false; U.gerr = ''; render(); if (U.route === 'gpc') return; toast('You can send your wish later from the challenge card.'); },
    gsubmit: () => busy(async () => {
      const el = $('gtxt'); U.gdraft = el ? el.value : U.gdraft;
      const r = await API.gpcSubmit(U.me._id, U.gdraft, !!U.ganon);
      if (r.error) { U.gerr = r.error; return; }
      U.gdraft = ''; U.ganon = false; U.gerr = ''; U.gpcPop = false; U.gpcSent = true; await gpcLoad();
    }),
    gsentx: () => { U.gpcSent = false; render(); },
    gtowall: () => busy(async () => { U.gpcSent = false; U.gpcMine = false; await reload(); U.route = 'gpc'; history.replaceState(null, '', '#gpc'); setTimeout(() => { const e = $('gwall'); if (e) e.scrollIntoView({ behavior: 'smooth' }); }, 60); }),
    gmine: () => { U.gpcMine = true; render(); },
    gminex: (t, e) => { if (e.target === t) { U.gpcMine = false; render(); } },
    gfind: () => { const e = $('gmine'); if (e) { e.scrollIntoView({ behavior: 'smooth', block: 'center' }); e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); } },
    gjump: (t) => { const e = $(t.dataset.j); if (e) e.scrollIntoView({ behavior: 'smooth' }); },
    gsort: (t) => { U.gsort = t.dataset.s; render(); },
    gvote1: (t) => { if (!isMember()) { U.after = 'gpc'; return window.CNYUI.go('login'); } U.gpick = t.dataset.r; U.gerr = ''; U.gpcConf = true; render(); },
    gconfx: () => { U.gpcConf = false; render(); },
    gvoteok: () => busy(async () => {
      const r = await API.gpcVote(U.me._id, [U.gpick]);
      if (r.error) { U.gerr = r.error; return; }
      U.gpcConf = false; U.gpcVoted = true; await reload();
    }),
    gvotedx: () => { U.gpcVoted = false; render(); },
    gsignvote: () => { U.after = 'gpc'; window.CNYUI.go('login'); },
    grules: () => { U.gpcRules = true; render(); },
    grulesx: (t, e) => { if (e.target === t) { U.gpcRules = false; render(); } },
    gshare: async (t, e) => {
      e.preventDefault(); e.stopPropagation();
      const f = ((U.gwall || {}).wishes || []).find(x => x.ref === t.dataset.r); if (!f) return;
      const url = (/^https?:$/.test(location.protocol) && !/claude/.test(location.hostname) ? location.origin + location.pathname : 'https://ac-cny-2027.vercel.app/') + '#gpc';
      const text = '如果红包里装的不是钱… 心愿 #' + f.ref + '：“' + f.text + '” Vote for this wish in the AC Grand Prosperity Challenge before 22 Feb: ';
      try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (er) { return; }
      try { await navigator.clipboard.writeText(text + url); toast('Copied. Paste it anywhere to share.'); } catch (er) { toast('Copy is blocked here.'); }
    },
    gpv: () => { U.gpv = !U.gpv; render(); },
    gpvdemo: () => busy(async () => {
      const r = await API.testGpcDemo(window.CNYUI.SES().deviceId);
      window.CNYUI.SES().playerId = r.playerId; window.CNYUI.saveSes();
      API.gpcSetPreview({ phase: 'open', elig: '' });
      try { localStorage.setItem('cny_gpc_pop_' + r.playerId, '1'); } catch (e) {}   // pop-up shown right below, so it doesn't show again
      U.gpv = false; U.ganon = false; await loadMe(); await gpcLoadPage();
      U.gpcPop = true; U.route = 'gpc'; history.replaceState(null, '', '#gpc'); window.scrollTo(0, 0);
      toast('You are Demo Member: all 3 stages done');
    }),
    gpvok: () => busy(async () => { const w = await API.testGpcApprove(U.me._id); toast(w ? 'Your wish is approved' : 'Send a wish first'); await reload(); }),
    gpvdel: () => busy(async () => { await API.testGpcDelWish(U.me._id); try { localStorage.removeItem('cny_gpc_pop_' + U.me._id); } catch (e) {} toast('Wish deleted'); await reload(); }),
    gpvvote: () => busy(async () => { await API.testGpcDelVote(U.me._id); toast('Vote cleared'); await reload(); }),
    gresend: () => { U.gpcMine = false; U.gerr = ''; U.gdraft = U.gw ? U.gw.text : ''; U.ganon = !!(U.gw && U.gw.anon); U.gpcPop = true; render(); },
    gpvrej: () => busy(async () => { const w = await API.testGpcReject(U.me._id); toast(w ? 'Your wish is marked not approved' : 'Send a wish first'); await reload(); }),
    gpvpop: () => { U.gpv = false; U.gerr = ''; U.gpcPop = true; render(); }
  });

  // Sticky votes pill: shows once the vote counter has scrolled away, while the wall is on screen.
  window.addEventListener('scroll', () => {
    const p = $('gvpill'), bar = $('gvbar'), w = $('gwall'); if (!p || !bar || !w) return;
    const show = bar.getBoundingClientRect().bottom < 0 && w.getBoundingClientRect().bottom > window.innerHeight * 0.6 && !document.querySelector('.ov');
    p.classList.toggle('show', show);
  }, { passive: true });
  document.addEventListener('input', e => {
    if (e.target.id === 'gtxt') { U.gdraft = e.target.value; const n = Array.from(U.gdraft).length, c = $('gwc'); if (c) { c.textContent = n + ' / ' + G.maxChars; c.className = n > G.maxChars ? 'over' : ''; } }
  });
  document.addEventListener('change', e => {
    if (e.target.name === 'ganon') { U.ganon = e.target.value === '1'; const t = $('gtxt'); if (t) U.gdraft = t.value; render(); }
    if (e.target.id === 'gpvPh' || e.target.id === 'gpvEl') busy(async () => { API.gpcSetPreview(e.target.id === 'gpvPh' ? { phase: e.target.value } : { elig: e.target.value }); await reload(); });
  });
})();
