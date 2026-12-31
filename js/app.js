/*
 * AC CNY 2027 website · screens.
 * Screens are plain functions that return HTML. Every action calls
 * window.CNYAPI (js/api.js), which saves real data, then re-renders.
 * Routes use the URL hash: #hub #login #shake #lucky #angpau #invite
 * #download #signup #rewards #terms. An invite link is ?ref=CODE
 * (or #join-CODE).
 */
{
const C = window.CNY_CONFIG, API = window.CNYAPI;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (+n || 0).toLocaleString('en-MY');
const pt = n => fmt(n) + ' pts';
const ST = C.lucky.stages, LA = C.lucky.total, GP = C.grandDraw.prize, BLESS = C.blessings;
const dtf = new Intl.DateTimeFormat('en-MY', { timeZone: C.timeZone, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const dfd = new Intl.DateTimeFormat('en-MY', { timeZone: C.timeZone, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const when = t => dtf.format(new Date(t));
const dshort = iso => new Intl.DateTimeFormat('en-MY', { timeZone: C.timeZone, day: 'numeric', month: 'short' }).format(new Date(iso)).toUpperCase();
const left = ms => { if (ms <= 0) return 'ended'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return (d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m + 'm') + ' left'; };
const rid = () => 'd_' + Math.random().toString(36).slice(2, 10);
const ini = s => esc((String(s || '?').trim()[0] || '?').toUpperCase());

// ---------- session (this browser) ----------
const SK = 'cny_session';
let SES;
try { SES = JSON.parse(localStorage.getItem(SK)); } catch (e) {}
if (!SES || !SES.deviceId) SES = { deviceId: rid(), playerId: null };
const saveSes = () => { try { localStorage.setItem(SK, JSON.stringify(SES)); } catch (e) {} };

// ---------- UI state ----------
const U = { route: 'hub', me: null, pts: null, sharer: null, lucky: null, bless: null, last: null, otp: null, needName: false, err: '', notice: null, test: false, gck: false, nudge: null, busy: false, after: 'shake', reset: false, members: null, guests: null, motion: false };

function go(r) { U.err = ''; U.route = r; if (location.hash !== '#' + r) history.replaceState(null, '', '#' + r); render(); window.scrollTo(0, 0); }
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }

async function loadMe() {
  U.me = SES.playerId ? await API.getPlayer(SES.playerId) : null;
  if (SES.playerId && !U.me) { SES.playerId = null; saveSes(); }
  U.pts = U.me ? await API.points(U.me._id) : null;
  U.sharer = null;
  if (U.me && U.me.ref) { const s = await API.getPlayer(U.me.ref); if (s) U.sharer = { name: s.name, code: s.code }; }
  if (U.me && U.me.kind === 'member' && U.me.luckyAt) {
    U.lucky = await API.refreshLucky(U.me._id);
    if (U.lucky) { U.me = U.lucky.player; if (U.lucky.newStages.length) { U.nudge = U.lucky.newStages[U.lucky.newStages.length - 1]; U.pts = await API.points(U.me._id); } }
  } else U.lucky = null;
  if (window.CNY_GPCLOAD) await CNY_GPCLOAD();
  if (U.nudge >= 3) { U.nudge = null; if (window.CNY_GPCAUTO) CNY_GPCAUTO(); }
}

const isGuest = () => U.me && U.me.kind === 'guest';
const isMember = () => U.me && U.me.kind === 'member';
const shakesUsed = () => U.me ? U.me.shakes.length : 0;

// ---------- shared pieces ----------
function header() {
  const back = U.route !== 'hub' ? '<button class="back" data-act="back" aria-label="Back">‹</button>' : '';
  let right = '';
  if (isMember()) right = '<button class="ptchip" data-go="rewards"><span>' + fmt(U.pts ? U.pts.credited : 0) + '</span> pts</button><button class="acct" data-act="acct" aria-label="My account">' + ini(U.me.name) + '</button>';
  else if (isGuest()) right = (U.pts && U.pts.pending ? '<button class="ptchip" data-go="lucky"><span>' + fmt(U.pts.pending) + '</span> pts saved</button>' : '') + (U.me.ref ? '' : '<button class="ptchip" data-act="login">Sign in</button>');
  else right = '<button class="ptchip" data-act="login">Sign in</button>';
  return '<header class="topbar">' + back + '<div class="brand"><b class="brlogo">' + ACLOGO.word + '</b><small>CNY 2027 · Shake Your Luck</small></div>' + right + '</header>' +
    (C.testMode ? '<div class="testbar">Test mode · ' + esc(dfd.format(new Date(API.now()))) + '<button data-act="test">Test tools</button></div>' : '');
}
const tickerCN = () => '<div class="tick cnt"><span>Mei Y. just finished a Bingo line: +10,000 pts · Amy L. opened Stage 2: +18,880 pts · Jessie T. unlocked her Lucky Angpau · Grace W. finished 2 Bingo lines: +20,000 pts</span></div>';
const notOpen = () => { const s = API.campaignState(); return s === 'open' ? '' : '<div class="hint" style="margin:12px 16px">' + (s === 'before' ? 'The campaign starts on ' + esc(when(C.campaignStart)) + '.' : 'The campaign has ended. Thank you for joining!') + '</div>'; };

function termsList() {
  // Final list (30 Dec): one master T&C in js/terms.js. Here: the Shake + Lucky Angpau part, with a link to the full terms.
  return CNY_TERMS.section('shake') + CNY_TERMS.section('lucky') + '<p class="sub" style="margin:8px 0 0;font-size:12.5px"><a href="#terms" data-go="terms">Read the full terms · 查看完整条款 ›</a></p>';
}

// ---------- screens ----------
function scrHub() {
  const n = shakesUsed(), done = U.me && U.me.surpriseAt;
  const goLbl = done ? 'See my Lucky Angpau' : n >= 3 ? 'Open the surprise' : n ? 'Continue shaking' : 'Shake now';
  const goTo = done ? (isGuest() ? 'lucky' : 'angpau') : 'shake';
  const sh = isGuest() && U.sharer ? '<div class="sharerbar"><span class="av">' + ini(U.sharer.name) + '</span><span><b>' + esc(U.sharer.name) + '</b> sent you 3 CNY angpau.</span></div>' : '';
  return '<div class="hub"><span class="cn" style="left:22px;top:120px">福</span><span class="cn" style="right:26px;top:170px;animation-delay:.8s">財</span><span class="cn" style="left:26px;top:330px;animation-delay:1.5s">金</span><span class="cn" style="right:24px;top:400px;animation-delay:2.1s">福</span><span class="sp" style="left:60px;top:76px">✦</span><span class="sp" style="right:64px;top:96px;animation-delay:.7s">✦</span><span class="sp" style="left:48px;top:300px;animation-delay:1.2s">✧</span><span class="sp" style="right:46px;top:330px;animation-delay:.4s">✦</span>' +
    sh + '<span class="chip">AC CNY 2027 · ' + dshort(C.campaignStart) + ' – ' + dshort(C.campaignEnd) + '</span><h3>Shake Your Luck!</h3><div class="zh">摇一摇，赢红包！</div>' +
    '<div class="stage"><div class="rays"></div><div class="halo"></div><button class="envb" data-go="' + goTo + '" aria-label="Shake your angpau"><div class="env"><span>福</span></div><span class="tap">Tap to shake</span></button></div>' +
    '<div class="ch3">' + [0, 1, 2].map(k => '<i class="' + (k < n ? 'u' : '') + '">' + (k < n ? '✓' : '福') + '</i>').join('') + '<span>' + Math.max(0, 3 - n) + ' of 3 chances left</span></div>' +
    '<p>' + (n >= 3 ? (done ? 'All 3 angpau opened. Your Lucky Angpau is waiting.' : 'All 3 shaken. One more surprise is hiding inside…') : '3 angpau are waiting for you. What\'s inside? Shake to find out.') + '</p><button class="go" data-go="' + goTo + '">' + goLbl + '</button>' +
    '<div class="wt"><span>🧧 Mei Y. just opened her angpau · ✨ Jessie T. found a surprise · 🧧 Amy L. unlocked a Lucky Angpau · ✨ Hui Min shook 3 times · 🧧 Siew Wan just won a reward</span></div>' +
    '<button class="dn" data-act="jump" data-to="sec-hub">More CNY campaigns<b>⌄</b></button></div>' + notOpen() +
    '<div class="hubb" id="sec-hub"><h4>More CNY campaigns</h4>' +
    (isMember() && U.me.luckyAt ? '<button class="lvl" data-go="angpau"><span class="n ri"><span class="ap">福</span></span><span class="x"><b>My Lucky Angpau</b><small>Invite besties to open it in 3 stages.</small></span><span class="pt">' + fmt(LA) + '<br>pts</span></button>' : '') +
    '<button class="lvl" data-go="gpc"><span class="n ri"><span class="ap">福</span></span><span class="x"><b>Grand Prosperity Challenge</b><small>如果红包里装的不是钱 · Read the CNY Wish Wall.</small></span><span class="pt">' + fmt(C.gpc.prize) + '<br>pts</span></button>' +
    '<button class="lvl" data-act="soon"><span class="n ri"><span class="cr">♛</span></span><span class="x"><b>Dress Your Story</b><small>Real Moments, Real Style. In the AC App.</small></span><span class="pt">up to<br>' + fmt(C.dys.topPrize) + '</span></button>' +
    '<button class="lvl" data-act="soon"><span class="n ri"><span class="gr">' + '<u></u>'.repeat(9) + '</span></span><span class="x"><b>CNY Bingo</b><small>Each line of 3 missions. In the AC App.</small></span><span class="pt">+10k pts</span></button>' +
    '<details class="card" style="margin-top:12px;font-size:13px"><summary style="font-weight:600;cursor:pointer;min-height:28px">Terms in short</summary>' + termsList() + '</details></div>';
}

function scrLogin() {
  const sent = !!U.otp;
  return '<div class="pad"><h3 class="t">' + (isGuest() ? 'Sign up to collect your rewards' : 'Sign in') + '</h3><p class="sub">' + (isGuest() ? 'New or existing AC member: enter your phone number. Your shake points and Lucky Angpau move to your account.' : 'Use the phone number of your AC account.') + ' In the app you are already signed in, so this step disappears there.</p>' +
    '<form id="fLogin" autocomplete="off"><div class="lbl">Phone number</div><div class="frow"><span class="cc">+60</span><input class="in" id="lPhone" inputmode="tel" placeholder="12-345 6789" value="' + esc(U.otp ? U.otp.raw : '') + '"></div>' +
    (sent && !U.needName ? '<div class="hint">Test mode: no SMS is sent. Your code is <b>' + esc(U.otp.testCode || '') + '</b>.</div><div class="lbl">6-digit code</div><input class="in" id="lCode" inputmode="numeric" maxlength="6" placeholder="••••••">' : '') +
    (sent && U.needName ? '<div class="hint">Number verified ✓ Welcome to AC! One last step.</div><div class="lbl">Your name</div><input class="in" id="lName" placeholder="e.g. Irene Saw">' : '') +
    '<p class="err">' + esc(U.err) + '</p><button class="btn red" type="submit"' + (U.busy ? ' disabled' : '') + '>' + (U.needName ? 'Continue' : sent ? 'Verify and continue' : 'Send code') + '</button></form>' +
    (sent ? '<button class="lk" data-act="otpreset" style="display:block;margin:8px auto 0">Use another number</button>' : '') + '</div>';
}

function scrShake() {
  if (!U.me) return scrLogin();
  const n = shakesUsed(), r = U.last, sur = n >= 3 && !U.me.surpriseAt, out = n >= 3 && U.me.surpriseAt, lft = 3 - n;
  let res = '';
  if (r && !sur && !out) res = r.pts ? '<div class="res"><small>Angpau ' + r.n + ' of 3</small><b>+' + pt(r.pts) + '</b><small>' + (isGuest() ? 'Saved for you. Get the AC App to collect it.' : 'Added to your AC Points.') + '</small></div>'
    : '<div class="res" style="text-align:left"><small>Angpau ' + r.n + ' of 3 · a blessing: <b class="zh" style="font-size:15px;color:#8d1820">' + esc((BLESS[r.bless] || BLESS[0])[0]) + '</b></small><div style="font-weight:700;margin:4px 0 8px">Earn points another way in the AC App:</div>' + C.missions.slice(0, 2).map(misLink).join('') + '</div>';
  const won = U.me.shakes.find(s => s.pts);
  const bS = 'background:#e7cf8f;color:#5d0f15';
  const act = sur ? '<button class="btn" style="' + bS + '" data-act="surprise">Open the surprise</button>'
    : out ? (won ? '<div class="res"><small>Your lucky shake</small><b>+' + pt(won.pts) + '</b></div>' : '') + '<div class="out"><b style="font-size:15px">You\'ve used all your shakes</b><div style="margin-top:4px">' + (isGuest() ? 'Your Lucky Angpau is waiting. Get the AC App to open it.' : 'Shakes are once per campaign. Invite besties to open your Lucky Angpau.') + '</div></div><button class="btn" style="' + bS + '" data-go="' + (isGuest() ? 'lucky' : 'angpau') + '">See my Lucky Angpau</button>'
    : '<button class="btn" style="' + bS + '" data-act="shake"' + (API.campaignState() !== 'open' ? ' disabled' : '') + '>' + (n ? 'Shake again · ' + lft + ' left' : 'Shake now · 3 chances') + '</button>';
  return '<div class="shk">' + (isGuest() && U.sharer && !n ? '<div class="sharerbar"><span class="av">' + ini(U.sharer.name) + '</span><span>Welcome! Your angpau from <b>' + esc(U.sharer.name) + '</b> is ready.</span></div>' : '') +
    '<div style="font-size:12px;color:#e7cf8f;font-weight:600;letter-spacing:.08em">CNY 2027 · 摇一摇</div><h3 class="t" style="color:#fff7e6;font-size:26px">' + (sur ? 'One more angpau…' : out ? 'See you next time' : 'Shake 3 times') + '</h3>' +
    '<p style="margin:4px 0 0;font-size:13px">' + (sur ? 'Something else is hiding in there. Shake once more.' : out ? 'All 3 shakes used.' : 'Shake your phone, or tap the angpau. ' + lft + ' of 3 left.') + '</p>' +
    '<div class="env' + (sur ? ' gold' : '') + (U.motion ? ' motion' : '') + '" id="env" role="button" tabindex="0" aria-label="Shake"' + (out ? ' style="opacity:.45"' : '') + '><span>' + (sur ? '?' : '福') + '</span></div>' +
    (!out ? '<div class="mot">' + (U.motion ? 'Phone shake is on.' : 'Tap the angpau, or shake your phone after the first tap.') + '</div>' : '') +
    '<div class="pips">' + [0, 1, 2].map(i => '<i class="' + (i < n ? 'u' : '') + '"></i>').join('') + '</div>' + res + act + notOpen() + '</div>' +
    (U.bless !== null ? blessHTML() : '') + (U.win ? winHTML() : '');
}
function winHTML() {
  const k = shakesUsed(), lft = 3 - k;
  return '<div class="wov" id="wov"><i class="sray"></i>' + Array.from({ length: 16 }, (_, j) => '<i class="scn" style="left:' + (4 + (j * 41) % 92) + '%;animation-delay:' + (.5 + (j % 6) * .14) + 's;animation-duration:' + (1.7 + (j % 4) * .3) + 's">' + (j % 3 ? '' : '福') + '</i>').join('') + '<div class="wbox"><div class="wk">' + (U.winTag || 'ANGPAU ' + k + ' OF 3 · 恭喜发财') + '</div><div class="wbag"><span>福</span></div><div class="wt">' + (U.winTitle || 'You won') + '</div><div class="wamt" id="winAmt" data-to="' + U.win + '">0</div><div class="wu">AC points</div><p class="wp">' + (isGuest() ? 'Saved for you. Get the AC App to collect it.' : 'Added to your AC Points.') + '</p><button class="btn bgo" data-act="winok">' + (U.winTag ? 'Continue' : lft ? 'Shake again · ' + lft + ' left' : 'Continue') + '</button></div></div>';
}

const misLink = m => '<a class="mis" href="' + esc(C.missionsLink) + '" target="_blank" rel="noopener"><span>' + esc(m[0]) + '</span><b>' + esc(m[1]) + '</b><i>Go ›</i></a>';
function blessHTML() {
  const b = BLESS[U.bless] || BLESS[0], k = shakesUsed(), lft = 3 - k;
  return '<div class="ov blov"><div class="bls"><div class="bk">ANGPAU ' + k + ' OF 3 · A BLESSING FOR YOU</div><div class="bcard"><span class="lt l">🏮</span><span class="lt r">🏮</span><div class="bfu">福</div><div class="bz">' + esc(b[0]) + '</div><div class="be">' + esc(b[1]) + '</div><div class="bfrom">FROM AMPLE COUTURE · 2027</div></div>' +
    '<p class="bp">' + (lft ? 'No points in this one, but luck is on its way. ' + lft + ' more to go!' : 'No points in this one. Something else is still hiding…') + '</p>' +
    '<div class="bm"><div class="bmt">Earn points another way in the AC App</div>' + C.missions.map(misLink).join('') + '</div>' +
    '<button class="btn bgo" data-act="blessok">' + (lft ? 'Shake again · ' + lft + ' left' : 'Continue') + '</button></div></div>';
}

function stageDates(base) {
  const d0 = base ? base : API.now();
  const o = C.tzOffsetMinutes * 6e4, day = 864e5, s0 = Math.floor((d0 + o) / day) * day - o;
  return ST.map(s => s0 + s.dayEnd * day - 1);
}

function scrLucky() {
  if (!U.me || !U.me.surpriseAt) return scrShake();
  const g = isGuest(), dl = stageDates(U.me.luckyAt || null);
  const won = U.me.shakes.find(s => s.pts);
  const fx = U.surpFx ? '<div class="sfx" id="sfx"><i class="sray"></i><div class="sbag"><span>福</span></div><b class="stx">SURPRISE!<small>惊喜大红包</small></b>' + Array.from({ length: 18 }, (_, k) => '<i class="scn" style="left:' + (4 + (k * 37) % 92) + '%;animation-delay:' + (1.1 + (k % 6) * .12) + 's;animation-duration:' + (1.6 + (k % 4) * .3) + 's">' + (k % 3 ? '' : '福') + '</i>').join('') + '</div>' : '';
  return fx + '<div class="shk' + (U.surpFx ? ' sin' : '') + '"><div style="font-size:12px;color:#e7cf8f;font-weight:600">SURPRISE · 幸运大红包</div><div style="font-size:15px;margin-top:10px">You unlocked a Lucky Angpau worth</div><div class="big" id="lkAmt" data-to="' + LA + '">' + (U.surpFx ? '0' : fmt(LA)) + '</div><div style="font-weight:600">AC points</div>' +
    '<p style="font-size:13px;margin:8px 0 0">Open it in 3 stages over 6 days. Invite your besties to shake angpau: 1 bestie for Stage 1, 2 more for Stage 2, 3 more for Stage 3.</p>' +
    '<div class="unlock u2"><div class="uhd"><span>开红包 · OPEN IT IN</span><b>3 Stages</b><small>over 6 days</small></div><div class="ust">' + ST.map((s, i) => '<div class="ur"><i class="un">' + (i + 1) + '</i><span><b>Stage ' + (i + 1) + '</b><small>' + (g ? 'Day ' + (s.dayEnd - 1) + '–' + s.dayEnd : 'by ' + esc(when(dl[i]).replace(/,.*/, ''))) + ' · ' + (i ? 'Invite ' + (s.needTotal - ST[i - 1].needTotal) + ' more besties' : 'Invite 1 bestie') + '</small></span><strong>+' + fmt(s.pts) + '<small>AC pts</small></strong></div>').join('') + '</div>' +
    '<div class="utk"><i>🧧</i><span><small>FINISH ALL 3 STAGES</small>Unlock the <b>Grand Prosperity Challenge</b></span><strong>' + fmt(C.gpc.prize) + '<small>pts to win</small></strong></div><div style="height:12px"></div>' +
    (g && !U.me.ref ? (won ? '<div class="hint" style="margin-top:0">Your shake prize of <b>' + fmt(won.pts) + '</b> pts is saved for you.</div>' : '') +
      '<button class="btn red cta2 shn" data-act="signin">Sign up to collect and open it</button><p class="sub" style="margin-top:8px;font-size:12px;color:#6b5420">Sign up with your phone number, then get the AC App and log in with the same number to use your points. Your 6 days start when you sign up.</p>'
    : g ? (won ? '<div class="hint" style="margin-top:0">Your shake prize of <b>' + fmt(won.pts) + '</b> pts is saved for you.</div>' : '') +
      '<button class="btn red cta2 shn" data-act="download">Download the AC App to open it</button><p class="sub" style="margin-top:8px;font-size:12px;color:#6b5420">Sign up in the app with your phone number. Your points are credited right away' + (U.sharer ? ', you\'ll follow ' + esc(U.sharer.name) + ', and you help ' + esc(U.sharer.name) + ' open a Lucky Angpau too' : '') + '. Your 6 days start when you sign up.</p>'
      : '<button class="btn red" data-go="invite">Invite besties to shake angpau</button><div style="height:8px"></div><button class="btn gh" data-go="angpau">See my Lucky Angpau</button>') + '</div></div>';
}

function statusTag(r) {
  if (r.status === 'existing') return '<span class="tag st-x">Already an AC member · not counted</span>';
  if (r.counted) return '<span class="tag st-c">Joined AC ✓ counted</span>';
  if (r.status === 'download') return '<span class="tag st-p">Tapped download · not signed up yet</span>';
  if (r.status === 'shook') return '<span class="tag st-p">Shook 3 angpau · not in the app yet</span>';
  return '<span class="tag st-p">Opened your link</span>';
}
function besties(refs) {
  if (!refs.length) return '<p class="sub" style="padding:8px 0">No besties yet. Send your link to start.</p>';
  return refs.slice().reverse().map(r => '<div class="fr"><span class="av">' + ini(r.name || '?') + '</span><span class="x"><b>' + esc(r.name || 'New visitor') + '</b><small>' + esc(r.phoneMasked || 'Opened ' + when(r.openedAt)) + (r.countedAt ? ' · joined ' + esc(when(r.countedAt)) : '') + '</small></span>' + statusTag(r) + '</div>').join('');
}

function scrAngpau() {
  if (!isMember()) return isGuest() ? scrLucky() : scrLogin();
  if (!U.lucky || !U.me.luckyAt) return '<div class="pad"><h3 class="t">Your Lucky Angpau is still hidden</h3><p class="sub">Shake your 3 angpau first. A surprise is waiting after that.</p><div style="height:12px"></div><button class="btn red" data-go="shake">Go shake</button></div>';
  const { ev, refs } = U.lucky, fin = ev.state === 'done', xp = ev.state === 'closed', cr = ev.credited, cur = ev.cur;
  const got = U.pts ? U.pts.credited : 0;
  const waiting = (xp || fin ? 0 : LA - cr) + C.bingo.lines * C.bingo.linePts;
  const SVGI = { coin: '<svg viewBox="0 0 48 32" class="tic"><ellipse cx="18" cy="24" rx="13" ry="5" fill="#b8892d"/><rect x="5" y="14" width="26" height="10" fill="#d9b15a"/><ellipse cx="18" cy="14" rx="13" ry="5" fill="#f8e4a8" stroke="#b8892d"/><circle cx="34" cy="18" r="11" fill="#f8e4a8" stroke="#b8892d" stroke-width="2"/><text x="34" y="22" font-size="10" font-weight="800" text-anchor="middle" fill="#8d1820" font-family="Inter,sans-serif">AC</text></svg>',
    ppl: n => '<svg viewBox="0 0 ' + (n * 16 + 4) + ' 24" class="tic">' + Array.from({ length: n }, (_, k) => '<g transform="translate(' + (k * 16) + ',0)" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="7" r="5"/><path d="M2 22c0-5 3.5-8 8-8s8 3 8 8"/></g>').join('') + '</svg>' };
  const plan = ev.canExtend ? API.extPlan(ev.done, API.now()) : [];
  const tile = (s, i) => { const pe = plan.find(x => x.k === i);
    if (pe) { const nb = i ? s.needTotal - ST[i - 1].needTotal : 1, d = pe.days; return '<div class="stc xn"><span class="stl">Stage ' + (i + 1) + '</span><b>' + fmt(s.pts) + '<small> pts</small></b>' + SVGI.ppl(Math.min(nb, 3)) + '<small>' + (i ? 'Invite ' + nb + ' more besties' : 'Invite 1 bestie') + '</small><em class="xt">' + (pe.capped ? 'Until 22 Feb' : '+' + d + ' days') + '</em><small class="xa">after you extend</small></div>'; }
    const st = i < ev.done ? 'on' : xp && i >= ev.done ? 'xp' : i === ev.done ? 'now' : 'lk'; const nb = i ? s.needTotal - ST[i - 1].needTotal : 1; return '<div class="stc ' + st + '">' + (st === 'now' ? '<span class="crn">♛</span>' : '') + '<span class="stl">' + (st === 'on' ? '✓ ' : st === 'lk' ? '🔒 ' : '') + 'Stage ' + (i + 1) + '</span><b>' + (st === 'on' ? '✓ ' : '') + fmt(s.pts) + '<small> pts</small></b>' + SVGI.ppl(Math.min(nb, 3)) + '<small>' + (i ? 'Invite ' + nb + ' more besties' : 'Invite 1 bestie') + '<br>by ' + esc(when(ev.deadlines[i]).replace(/,.*/, '')) + '</small>' + (st === 'xp' ? '<em>Expired</em>' : st === 'now' ? '<em>Now</em>' : '') + '</div>'; };
  const ICO = ['<span class="ap">福</span>', '<span class="gr">' + '<u></u>'.repeat(9) + '</span>', '<span class="cr">♛</span>'];
  const sec = (n, id, zh, en, sub, rw) => '<div class="sech" data-n="' + n + '" id="sec-' + id + '"><u class="tl"></u><u class="tr"></u><i class="ri">' + ICO[n - 1] + '</i><span><small>' + zh + '</small><b>' + en + '</b><em>' + sub + '</em></span><strong>' + rw + '<small>AC pts</small></strong></div>';
  const stamps = '<div class="gst">' + [0, 1, 2].map(i => '<span class="' + (i < ev.done ? 'on' : '') + '">' + (i < ev.done ? '✓' : 'Stage ' + (i + 1)) + '</span>').join('') + '</div>';
  const gd = window.CNY_GPCCARD ? CNY_GPCCARD() : '';  // Grand Prosperity Challenge card (29 Dec, replaces the lucky draw ticket)
  const dl = ev.deadlines[cur];
  const xused = '<span class="xus">✓ 延长机会已使用 · Extension Used</span>';
  const lxHead = ev.canExtend ? '<div class="x2c"><div class="x2i" aria-hidden="true"><span class="x2a">福</span><span class="x2k">⏰</span></div><div class="x2z">再给自己一次机会！</div><div class="x2t">Your Second Chance Awaits</div>' +
      '<p class="x2p">错过了红包期限？别担心！你还有一次机会延长尚未完成的阶段，继续邀请好友赢取积分！</p><p class="x2p en">Missed your Lucky Angpau deadline? You have one more chance to extend your remaining stages and continue earning rewards!</p>' +
      '<div class="x2n">Your Stage ' + (ev.done + 1) + ' deadline ended on ' + esc(when(ev.expiredAt)) + '. Your remaining stages restart only after you confirm the extension.</div></div>' +
      '<div class="x2r"><small>还有机会赢取 · Rewards Still Available</small><b>' + fmt(LA - cr) + '</b><span>AC Points from ' + (3 - ev.done === 1 ? 'Stage 3' : (3 - ev.done) + ' remaining stages') + '</span>' + (cr ? '<em>✓ ' + fmt(cr) + ' pts already earned are yours to keep</em>' : '') + '</div>'
    : ev.campaignOver ? '<div class="x2c end"><div class="x2z">活动已结束</div><div class="x2t">The CNY 2027 campaign has ended</div><p class="x2p en">Lucky Angpau closed on 22 Feb 2027, 11:59 PM (MYT). Thank you for joining!</p>' + (ev.extended ? xused : '') + '<div class="x2e"><b>' + fmt(cr) + '</b><small>AC Points earned · ' + ev.done + ' of 3 stages</small></div></div>'
    : '<div class="x2c end"><div class="x2z">红包挑战已结束</div><div class="x2t">Lucky Angpau Challenge Ended</div><p class="x2p en">You have used your one-time extension. Thank you for participating!</p>' + xused + '<div class="x2e"><b>' + fmt(cr) + '</b><small>AC Points earned · ' + ev.done + ' of 3 stages</small></div></div>';
  const head = xp ? lxHead
    : U.lxok ? '<div class="x2ok"><span>🎉</span><div class="x2z">成功延长红包期限！</div><div class="x2t">Lucky Angpau Reactivated!</div><p class="x2p en">Your remaining stages are open again. New deadlines are shown below.</p>' + xused + '</div>'
    : '<div class="hdw"><i class="hsp" style="left:8%;top:14%">✦</i><i class="hsp" style="right:9%;top:10%;animation-delay:.6s">✧</i><i class="hsp" style="left:14%;bottom:16%;animation-delay:1.1s">✧</i><i class="hsp" style="right:13%;bottom:22%;animation-delay:.3s">✦</i><i class="hcn" style="left:4%;top:44%">福</i><i class="hcn" style="right:4%;top:40%;animation-delay:.9s">财</i><div class="hk">' + (fin ? '大吉大利 · ALL 3 STAGES OPENED' : '恭喜你 · CONGRATULATIONS') + '</div><div class="hap"><span>福</span></div><div class="ht">' + (fin ? 'Your Lucky Angpau is fully open!' : 'You unlocked a <b>Lucky Angpau</b> worth') + '</div><div class="hamt"><span class="cu" data-to="' + LA + '">' + fmt(LA) + '</span><small>AC pts</small></div><div class="hsub">' + (fin ? 'All credited to your AC Points' : 'Opens in 3 stages · = RM' + (LA / C.pointsPerRinggit).toFixed(2)) + '</div></div>';
  const msg = fin ? 'All ' + fmt(LA) + ' points are in your AC Points, and the <b>Grand Prosperity Challenge</b> is unlocked.'
    : xp ? ''
    : ev.extended ? (U.lxok ? '' : xused) + 'Invite besties to finish the remaining stages by the new deadlines. <button class="rules" data-act="rules">How it works ⓘ</button>'
    : 'Invite besties to open it in <b>3 stages, one every 2 days</b>. <button class="rules" data-act="rules">How it works ⓘ</button>';
  return '<div class="cn rw">' + tickerCN() +
    '<div class="rhero"><span class="sp" style="left:8%;top:18px">✦</span><span class="sp" style="right:10%;top:40px;animation-delay:.7s">✧</span><div class="rk">YOUR CNY 2027 REWARDS</div><h2>Shake, play, dress up:<br>win this CNY</h2><div class="rz">摇一摇、玩宾果、穿出故事，新年赢不停</div><p>You\'ve collected <b>' + pt(got) + '</b> so far. Tap a card to jump there.</p>' +
    '<div class="r3">' +
    '<button class="rc rc1" data-act="jump" data-to="sec-lk"><i class="rn">1</i><span class="ri"><span class="ap">福</span></span><b>Lucky Angpau</b><strong class="cu" data-to="' + LA + '">' + fmt(LA) + '</strong><small>pts · invite besties</small><em>' + (fin ? '✓ All open' : ev.canExtend ? 'Second chance' : xp ? 'Ended' : 'Stage ' + (cur + 1) + ' now') + '</em></button>' +
    '<button class="rc rc2" data-act="jump" data-to="sec-bg"><i class="rn">2</i><span class="ri"><span class="gr">' + '<u></u>'.repeat(9) + '</span></span><b>CNY Bingo</b><strong class="cu" data-to="' + (C.bingo.lines * C.bingo.linePts) + '">' + fmt(C.bingo.lines * C.bingo.linePts) + '</strong><small>pts · 10k per line</small><em>8 lines</em></button>' +
    '<button class="rc rc3" data-act="jump" data-to="sec-dys"><i class="rn">3</i><span class="ri"><span class="cr">♛</span></span><b>Dress Your Story</b><strong class="cu" data-to="' + C.dys.topPrize + '">' + fmt(C.dys.topPrize) + '</strong><small>pts · top prize</small><em>5 winners</em></button>' +
    '</div></div>' +
    '<button class="gbar" data-go="getapp"><span>📱</span><span><b>Use your points in the AC App</b><small>Log in with ' + esc(API.maskPhone(U.me.phone)) + '</small></span><i>Get app ›</i></button>' +
    '<section class="band b1">' + sec(1, 'lk', '幸运红包', 'Lucky Angpau', 'Invite besties to shake angpau · get your points in 6 days', fmt(LA)) +
    '<div class="stats" style="margin:0 16px 0"><div><b>' + refs.length + '</b><small>Besties invited</small></div><div><b>' + ev.counted + '</b><small>Joined AC</small></div><div><b>' + fmt(cr) + '</b><small>Stage pts earned</small></div></div>' +
    '<div class="ladder">' + head + (msg ? '<p class="lmsg">' + msg + '</p>' : '') +
    (!fin && !xp ? '<div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;gap:8px"><span>Now on Stage ' + (cur + 1) + ' · ends ' + esc(when(dl)) + '<br><span class="cd">' + left(dl - API.now()) + '</span></span><span class="bdg">' + ev.stageHave + '/' + ev.stageNeed + ' bestie' + (ev.stageNeed > 1 ? 's' : '') + '</span></div>' : '<div style="font-size:13px">' + (fin ? '3 of 3 stages done' : ev.canExtend ? '<b>Your new time limits</b> <span class="xsm">· start only after you extend</span>' : 'Stages') + '</div>') +
    '<div class="lbar"><i style="width:' + (cr / LA * 100) + '%"></i><span class="me" style="left:' + Math.max(cr / LA * 100, 3) + '%;background:#e7cf8f;display:grid;place-items:center;font-weight:800;color:#8d1820;font-size:12px">' + ini(U.me.name) + '</span></div>' +
    '<div class="tpan"><i class="cl1"></i><i class="cl2"></i><div class="tiers2">' + ST.map(tile).join('') + '</div></div>' +
    (ev.canExtend ? '<button class="btn x2b" data-act="lxc"><span>延长我的红包期限</span>⏰ Extend My Lucky Angpau</button><div class="x2o">仅限延长一次 · One-time extension only</div>' : '') +
    (xp && !ev.campaignOver ? '<button class="x2m gp" data-go="gpc"><span class="x2mi">🏆</span><span><b>别错过新春大奖！</b><strong>Don\'t Miss the Grand Prosperity Challenge!</strong><small>' + (ev.canExtend ? 'Finish all 3 stages to send your wish and compete for <em>' + fmt(C.gpc.prize) + ' AC Points</em>. Anyone can vote on the Wish Wall now.' : 'Vote for your favourite wishes on the Wish Wall. The top wish wins <em>' + fmt(C.gpc.prize) + ' AC Points</em>.') + '</small></span><u>›</u></button>' +
      '<button class="x2m bg" data-act="jump" data-to="sec-bg"><span class="x2mi">🎯</span><span><b>更多奖励等着你！</b><strong>More Rewards Await!</strong><small>CNY Bingo is still open for more AC Points.</small></span><u>›</u></button>' : gd) +
    (xp ? '' : fin ? '' : '<button class="btn cta2 shn" data-go="invite" style="margin-top:12px">' + (ev.extended ? '🧧 邀请我的好友 · Invite My Besties ›' : '🧧 Invite besties · open Stage ' + (cur + 1) + ' ›') + '</button>') +
    '<div class="lbl" id="sec-besties" style="margin-top:16px">My besties</div><div class="blist">' + besties(refs) + '</div></div>' +
    '<div class="path"><h3 class="t" style="font-size:20px;margin:0 0 2px">Keep going: your prize path</h3><p class="sub" style="font-size:12px;margin:0 0 6px">After Lucky Angpau, 2 more ways to win below. Tap a step.</p>' +
    [['Shake your 3 angpau', (U.me.shakes.find(s => s.pts) ? pt(U.me.shakes.find(s => s.pts).pts) : 'done'), 'dn', 'data-go="shake"'],
     ['Lucky Angpau', xp ? 'Ended · ' + ev.done + ' of 3 stages done' + (ev.done ? ', ' + fmt(cr) + ' pts earned' : '') + (ev.canExtend ? '. You can still extend once.' : '') : ST.map(s => fmt(s.pts)).join(' + ') + ' pts, then unlock the Grand Prosperity Challenge', fin ? 'dn' : xp ? 'ex' : 'cur', 'data-act="jump" data-to="sec-lk"'],
     ['CNY Bingo', '10,000 pts per line, up to 80,000 pts', fin || xp ? 'cur' : '', 'data-act="jump" data-to="sec-bg"'],
     ['Dress Your Story', 'grand prize 800,000 pts', '', 'data-act="jump" data-to="sec-dys"']].map((p, i) => '<button class="ps ' + p[2] + '" ' + p[3] + '><i>' + (p[2] === 'dn' ? '✓' : i + 1) + '</i><span><b>' + p[0] + '</b><small>' + p[1] + '</small></span>' + (p[2] === 'cur' ? '<em>You are here</em>' : '') + '<u>›</u></button>').join('') + '</div></section>' +
    '<section class="band b2"><span class="orn">✿</span>' + sec(2, 'bg', '新年宾果', 'CNY Bingo', 'Finish a line of 3 missions', fmt(C.bingo.lines * C.bingo.linePts)) +
    '<div class="soon"><b>Play CNY Bingo in the AC App</b>9 missions, 8 lines, 10,000 pts per line. Log in with ' + esc(API.maskPhone(U.me.phone)) + (refs.some(r => r.counted) ? ' and your shake and invite boxes are already ticked.' : ' and your shake box is already ticked. The invite box ticks once your first bestie joins AC.') + '<button class="btn red" data-go="getapp" style="margin-top:10px">Get the AC App</button>' + (C.testMode ? '<button class="tlink" data-go="bingo">Sample: open the in-app Bingo screen ›</button>' : '') + '</div></section>' +
    '<section class="band b3"><span class="orn">❀</span><i class="plm pl1"></i><i class="plm pl2"></i>' + sec(3, 'dys', '穿出你的故事', 'Dress Your Story', 'Real Moments · 5 winners, up to 1,900,000 pts', fmt(C.dys.topPrize)) +
    '<div class="dysc"><img src="img/cny-2.jpg" alt=""><div><b>Wear AC, tell your CNY story</b><small>See the gallery and join in the AC App. Log in with the same phone number.</small><button class="btn red" data-go="getapp">Get the AC App</button>' + (C.testMode ? '<button class="tlink" data-go="dys">Sample: open the in-app screen ›</button>' : '') + '</div></div></section>' +
    (!fin && !xp ? '<div class="sbar"><button data-go="invite">🧧 Invite besties · ' + ev.stageHave + '/' + ev.stageNeed + ' for Stage ' + (cur + 1) + ' <b>›</b></button></div>' : '') + '</div>' +
    (U.nudge ? nudgeHTML() : '') + (U.rules ? rulesHTML() : '') + (U.lxc && ev.canExtend ? lxcHTML(ev) : '');
}

// One-time extension confirmation (Irene, 30 Dec). Deadlines shown from "now"; worked out again on confirm.
function lxcHTML(ev) {
  const plan = API.extPlan(ev.done, API.now()), cap = plan.some(x => x.capped);
  return '<div class="ov" data-act="lxno"><div class="mdl x2d"><div class="x2i sm" aria-hidden="true"><span class="x2a">福</span><span class="x2k">⏰</span></div><div class="x2z">准备好再次挑战了吗？</div><h3 class="t" style="margin:2px 0 10px">Ready for Your Second Chance?</h3>' +
    '<div class="x2tb"><div class="h"><span>Stage</span><span>New deadline</span></div>' + plan.map(x => '<div><span>Stage ' + (x.k + 1) + ' · ' + fmt(ST[x.k].pts) + ' pts</span><b>' + esc(when(x.dl)) + (x.capped ? ' <i>campaign end</i>' : '') + '</b></div>').join('') + '</div>' +
    (cap ? '<p class="x2w">⚠️ The campaign ends on 22 Feb, 11:59 PM, so ' + (plan.filter(x => x.capped).length > 1 ? 'some stages get' : 'one stage gets') + ' less than the usual ' + C.lucky.extDaysPerStage + ' days per stage.</p>' : '') +
    '<p class="x2p en" style="margin:10px 0 14px">Your new countdown will start immediately after confirmation. This extension can only be used once.</p>' +
    '<div class="x2bb"><button class="btn gh" data-act="lxno">稍后再说 · Not Now</button><button class="btn x2b sm" data-act="lext">确认延长 · Confirm Extension</button></div></div></div>';
}

function rulesHTML() {
  const steps = [['Share your link', 'Send it to besties on WhatsApp, Facebook and more.'], ['She shakes 3 angpau', 'She opens your link and shakes her own angpau.'], ['She joins AC', 'She downloads the AC App through your link and signs up as a new member. Now she counts for you.'], ['You get points', 'Each stage is credited as soon as it is done. Finish all 3 to unlock the Grand Prosperity Challenge.']];
  return '<div class="ov" data-act="ovx"><div class="mdl"><button class="cx" data-act="rulesx" aria-label="Close">×</button><div class="k" style="font-size:11px;font-weight:800;letter-spacing:.12em;color:#8d1820">LUCKY ANGPAU · HOW IT WORKS</div><h3 class="t" style="margin:6px 0 10px">Open it in 3 stages</h3>' +
    '<div class="how">' + steps.map(x => '<div><span><b>' + x[0] + '</b><br><small style="color:#6f655c">' + x[1] + '</small></span></div>').join('') + '</div>' +
    '<div class="stg3">' + ST.map((st, i) => '<div><small>Stage ' + (i + 1) + '</small><b>' + (i ? st.needTotal - ST[i - 1].needTotal : 1) + '</b><span>' + (i ? 'more besties' : 'bestie') + '</span><em>+' + fmt(st.pts) + ' pts</em></div>').join('<i>›</i>') + '</div>' +
    '<p class="stgn">One stage every 2 days. If a stage is missed, the points already credited stay yours, and you can extend once: each unfinished stage gets ' + C.lucky.extDaysPerStage + ' more days from the day you confirm, never past 22 Feb.</p>' +
    '<details class="card" style="margin-top:12px;font-size:13px"><summary style="font-weight:600;cursor:pointer;min-height:28px">Full terms</summary>' + termsList() + '</details>' +
    '<div style="height:12px"></div><button class="btn red" data-act="rulesx">Got it</button></div></div>';
}
function nudgeHTML() {
  const k = U.nudge;
  if (k >= 3) return '';   // Stage 3: the Grand Prosperity Challenge unlock pop-up shows instead (gpc.js)
  return '<div class="ov"><div class="mdl" style="text-align:center"><div style="font-size:12px;color:#8d1820;font-weight:700;letter-spacing:.1em">STAGE ' + k + ' CREDITED</div><div class="big" style="color:#8d1820;font-size:44px">+' + fmt(ST[k - 1].pts) + '</div><div style="font-size:12px;color:#6f655c;margin-top:-2px">AC points · added to your AC Points</div><p style="margin:10px 0 12px">Stage ' + (k + 1) + ' needs ' + (ST[k].needTotal - ST[k - 1].needTotal) + ' more besties by ' + esc(when(U.lucky.ev.deadlines[k])) + '.</p><button class="btn red" data-go="invite">Invite more besties</button><button class="lk" data-act="nudgex">Later</button></div></div>';
}

function inviteUrl() {
  const base = C.inviteBaseUrl || ((/^https?:$/.test(location.protocol) && !/claude/.test(location.hostname)) ? location.origin + location.pathname : 'https://ac-cny-2027.vercel.app/');
  return base + '?ref=' + encodeURIComponent(U.me.code);
}
function scrInvite() {
  if (!isMember()) return scrLogin();
  const ev = U.lucky && U.lucky.ev, cur = ev ? ev.cur : 0, url = inviteUrl();
  const msg = '🧧 ' + U.me.name + ' sent you 3 CNY angpau from Ample Couture! Shake to see what\'s inside: ' + url;
  const e = encodeURIComponent;
  const plats = [['WhatsApp', '#25d366', BRAND.whatsapp, 'https://api.whatsapp.com/send?text=' + e(msg)], ['Facebook', '#0866ff', BRAND.facebook, 'https://www.facebook.com/sharer/sharer.php?u=' + e(url)], ['Telegram', '#26a5e4', BRAND.telegram, 'https://t.me/share/url?url=' + e(url) + '&text=' + e(msg.replace(': ' + url, ''))], ['Threads', '#000', BRAND.threads, 'https://www.threads.net/intent/post?text=' + e(msg)]];
  const dl = ev && ev.deadlines.length ? ev.deadlines[cur] : null;
  return '<div class="pad"><h3 class="t">' + (ev && ev.state === 'open' ? 'Stage ' + (cur + 1) + ': invite ' + (cur ? ev.stageNeed + ' more besties' : '1 bestie') : 'Invite besties to shake angpau') + '</h3>' +
    '<p class="sub">' + (ev && ev.state === 'open' ? 'When ' + (cur ? ev.stageNeed + ' more besties join' : '1 bestie joins') + ' AC through your link by <b>' + esc(when(dl)) + '</b>, you get <b>+' + pt(ST[cur].pts) + '</b>.' : ev && ev.state === 'done' ? 'All stages are done. You can still share the fun.' : 'Send your link to your besties.') + '</p>' +
    '<div class="card" style="margin-top:12px"><div class="lbl" style="margin-top:0">Your link</div><div style="display:flex;gap:8px;align-items:center"><code class="lnk">' + esc(url) + '</code><button class="chip" data-act="copy">Copy</button></div></div>' +
    '<div class="lbl">Share to</div><div class="plat">' + plats.map(p => '<a href="' + esc(p[3]) + '" target="_blank" rel="noopener"><i style="background:' + p[1] + '">' + p[2] + '</i>' + p[0] + '</a>').join('') +
    '<button data-act="copy" title="Copy, then paste in Instagram or 小红书"><i style="background:radial-gradient(circle at 30% 107%,#fdf497 0,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285aeb 90%)">' + BRAND.instagram + '</i>Instagram</button><button data-act="copy" title="Copy, then paste in 小红书"><i style="background:#ff2442">' + BRAND.xhs + '</i>小红书</button></div>' +
    '<p class="sub" style="font-size:12px;margin-top:6px">Instagram and 小红书 have no share link, so these copy your message to paste there.</p>' +
    '<div class="gift" style="margin-top:14px"><b>What your bestie does</b><div class="ok">Opens your link and shakes 3 angpau</div><div class="ok">After the surprise, downloads the AC App through your link</div><div class="ok">Signs up with a new phone number: she now counts for your stage</div><div class="stg3">' + ST.map((st, i) => '<div' + (ev && i < ev.done ? ' class="on"' : ev && ev.state === 'open' && i === ev.cur ? ' class="now"' : '') + '><small>Stage ' + (i + 1) + '</small><b>' + (i ? st.needTotal - ST[i - 1].needTotal : 1) + '</b><span>' + (i ? 'more besties' : 'bestie') + '</span><em>+' + fmt(st.pts) + ' pts</em></div>').join('<i>›</i>') + '</div><p class="stgn">🧧 Each bestie is a different person who is new to AC.</p></div>' +
    (C.testMode ? '<div style="height:12px"></div><button class="btn gh" data-act="testbestie">Test: open my link as a new bestie</button>' : '') + '</div>';
}

function scrGetApp() {
  if (!isMember()) return scrHub();
  const ios = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent), got = U.pts ? U.pts.credited : 0;
  const as = '<a class="sto" href="' + esc(C.appStoreUrl || C.appDownloadUrl) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8c1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-1-2.4-4zM14 5.6c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z"/></svg><span><small>Download on the</small>App Store</span></a>';
  const gp = '<a class="sto" href="' + esc(C.playStoreUrl || C.appDownloadUrl) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path fill="#34a853" d="M3.6 2.3 13.4 12l-9.8 9.7c-.4-.2-.6-.6-.6-1.1V3.4c0-.5.2-.9.6-1.1z"/><path fill="#fbbc04" d="m16.8 15.4-3.4-3.4 3.4-3.4 3.9 2.2c1.1.6 1.1 1.8 0 2.4z"/><path fill="#ea4335" d="M13.4 12 3.6 21.7c.3.2.8.2 1.3 0l11.9-6.3z"/><path fill="#4285f4" d="M13.4 12 3.6 2.3c.3-.2.8-.2 1.3 0l11.9 6.3z"/></svg><span><small>Get it on</small>Google Play</span></a>';
  return '<div class="gapp"><div class="gok">✓</div><div class="gk">SIGNED UP · 欢迎加入</div><h3>Welcome to AC, ' + esc(U.me.name.split(' ')[0]) + '!</h3>' +
    (got ? '<div class="gpt"><small>Saved in your AC account</small><b>' + fmt(got) + '</b><span>AC points</span></div>' : '') +
    '<div class="gstep"><b>Last step: get the AC App</b> to use your points, open your Lucky Angpau and unlock more CNY challenges and rewards.</div>' +
    '<div class="stos">' + (ios ? as + gp : gp + as) + '</div>' +
    '<div class="gsame"><div class="gst">Log in with the same details</div><div class="gph"><small>Your phone number</small><b>' + esc(API.maskPhone(U.me.phone)) + '</b></div>' +
    '<ol><li>Open the AC App and tap <b>Log in</b>.</li><li>Enter <b>this same phone number</b> and the 6-digit code we send you.</li><li>Your points and Lucky Angpau are already there.</li></ol>' +
    '<p>Using a different number creates a new account, and your points won\'t show there.</p></div>' +
    '<div class="glock"><b>Only in the AC App</b><span><i class="ri"><span class="gr">' + '<u></u>'.repeat(9) + '</span></i>CNY Bingo</span><span><i class="ri"><span class="cr">♛</span></i>Dress Your Story</span><small>Your Lucky Angpau is open there too.</small></div>' +
    '<button class="glink" data-go="invite">Not now · just share my invite link ›</button></div>';
}

function scrDownload() {
  return '<div class="store"><div class="logo">' + ACLOGO.full + '</div><b style="font:700 20px ACNum,Playfair Display,serif">Ample Couture</b><p style="color:#b4a999;font-size:13px;margin:4px 0 16px">Fashion · Free</p>' +
    (U.sharer ? '<p style="font-size:13px;margin:0 0 14px">Your invite from <b style="color:#e7cf8f">' + esc(U.sharer.name) + '</b> is saved.</p>' : '') +
    '<div class="row" style="justify-content:center;flex-wrap:wrap"><a class="btn" style="background:#f3ece2;color:#111;max-width:200px;text-decoration:none" href="' + esc(C.appDownloadUrl) + '" target="_blank" rel="noopener">App Store</a><a class="btn" style="background:#f3ece2;color:#111;max-width:200px;text-decoration:none" href="' + esc(C.appDownloadUrl) + '" target="_blank" rel="noopener">Google Play</a></div></div>' +
    '<div class="pad"><div class="hint">In the real campaign this button opens the App Store or Google Play, and the app remembers who invited her (deferred deep link). The developer adds this.</div>' +
    (C.testMode ? '<button class="btn red" data-go="signup">Test: the app is installed, open it</button>' : '') + '</div>';
}

function scrSignup() {
  if (!isGuest()) return isMember() ? '<div class="pad"><h3 class="t">You\'re signed in</h3><p class="sub">This account is already an AC member.</p><div style="height:12px"></div><button class="btn red" data-go="angpau">My Lucky Angpau</button></div>' : scrHub();
  const sent = !!U.otp;
  return '<div class="appbar">AMPLE COUTURE</div><div class="pad"><p class="sub" style="font-size:12px">This screen is inside the AC App, the first time she opens it.</p><h3 class="t">Welcome to AC</h3><p class="sub">Sign up with your phone number to collect your CNY points' + (U.sharer ? ' and follow ' + esc(U.sharer.name) : '') + '.</p>' +
    '<form id="fSign" autocomplete="off"><div class="lbl">Phone number</div><div class="frow"><span class="cc">+60</span><input class="in" id="sPhone" inputmode="tel" placeholder="12-345 6789" value="' + esc(U.otp ? U.otp.raw : '') + '"></div>' +
    (sent ? '<div class="hint">Test mode: your code is <b>' + esc(U.otp.testCode || '') + '</b>.</div><div class="lbl">6-digit code</div><input class="in" id="sCode" inputmode="numeric" maxlength="6" placeholder="••••••"><div class="lbl">Your name</div><input class="in" id="sName" placeholder="e.g. Amy Lim">' : '') +
    '<p class="err">' + esc(U.err) + '</p><button class="btn" type="submit"' + (U.busy ? ' disabled' : '') + '>' + (sent ? 'Sign up' : 'Send code') + '</button></form>' +
    (U.notice === 'existing' ? '<div class="hint">This phone number is already an AC member, so it can\'t join through a friend\'s link. Open the CNY campaign in your AC App to shake your own angpau.</div>' : '') + '</div>';
}

function scrRewards() {
  if (!isMember()) return scrLogin();
  const p = U.pts;
  return '<div class="pad"><h3 class="t">My CNY rewards</h3><p class="sub">Test AC points. In the app these go to the real AC Points balance.</p>' +
    '<div class="stats" style="margin:14px 0 0;grid-template-columns:1fr 1fr"><div><b>' + fmt(p.credited) + '</b><small>Credited</small></div><div><b>' + fmt(p.pending) + '</b><small>Pending</small></div></div>' +
    '<div class="card" style="margin-top:14px">' + (p.items.length ? p.items.map(l => '<div class="led"><span>' + esc(l.reason) + '<small>' + esc(when(l.at)) + '</small></span><b class="' + (l.status === 'pending' ? 'pd' : '') + '">+' + fmt(l.pts) + (l.status === 'pending' ? ' · pending' : '') + '</b></div>').join('') : '<p class="sub">No points yet.</p>') + '</div>' +
    '</div>';
}

function scrTerms() { return '<div class="pad"><h3 class="t">Terms &amp; Conditions</h3><div class="zh" style="font-size:13px;color:#8d1820;margin-top:2px">AC CNY 2027 活动条款与细则</div><p class="sub" style="font-size:12.5px">18 Jan – 22 Feb 2027, 11:59 PM (MYT) · Grand Finale 23 Feb 2027, 5 PM</p>' + CNY_TERMS.page() + '<p class="sub" style="margin-top:14px;font-size:13px">We use your phone number and entries only to run this campaign and credit your AC Points. See our <a href="' + esc(C.privacyUrl) + '" target="_blank" rel="noopener">Privacy Policy</a>.</p></div>'; }

// ---------- overlays ----------
function acctHTML() {
  return '<div class="ov" data-act="ovx"><div class="mdl"><button class="cx" data-act="acctx" aria-label="Close">×</button><b style="font:700 20px ACNum,Playfair Display,serif">' + esc(U.me.name) + '</b><p class="sub">' + esc(API.maskPhone(U.me.phone)) + ' · code ' + esc(U.me.code) + '</p>' +
    '<div style="height:12px"></div><button class="btn red" data-go="angpau">My Lucky Angpau</button><div style="height:8px"></div><button class="btn gh" data-go="rewards">My CNY rewards</button><div style="height:8px"></div><button class="btn gh" data-act="logout">Sign out</button></div></div>';
}
function testHTML() {
  const ms = U.members || [], gs = U.guests || [];
  return '<div class="ov" data-act="ovx"></div><div class="tdrawer" role="dialog" aria-label="Test tools"><button class="cx" data-act="testx" aria-label="Close" style="position:absolute;right:10px;top:8px;border:0;background:none;font-size:24px;min-width:40px;min-height:40px">×</button><h4>Test tools</h4><p class="sub">Only in test mode. Data is saved in the ' + esc(API.storageKind()) + '.</p>' +
    '<div class="lbl">Test clock: ' + esc(dfd.format(new Date(API.now()))) + '</div><div class="row"><button class="chip" data-act="adv" data-ms="21600000">+6 hours</button><button class="chip" data-act="adv" data-ms="86400000">+1 day</button><button class="chip" data-act="adv" data-ms="172800000">+2 days</button><button class="chip" data-act="clock0">Back to day 1</button></div>' +
    (isMember() ? '<div class="lbl">Besties</div><button class="btn gh" data-act="testbestie">Open my link as a new bestie (new phone)</button>' : '') +
    (isMember() ? '<div class="lbl">Lucky Angpau extension (sets the clock + my besties)</div><div class="row">' + [['x1', '1 · Stage 1 expired'], ['x2', '2 · Stage 2 expired'], ['x3', '3 · Stage 3 expired'], ['xr', '5 · Extended, reactivated'], ['xc', '6 · Near campaign end (19 Feb)'], ['xp', '7 · Extension used, ended'], ['xe', '8 · Campaign ended']].map(x => '<button class="chip" data-act="tlx" data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><p class="sub" style="font-size:11px;margin:4px 0 0">4 · Confirmation pop-up: load 1, 2, 3 or 6, then tap Extend.</p>' : '') +
    '<div class="lbl">Accounts (' + ms.length + ')</div>' + ms.map(m => '<div class="tacc"><span><b>' + esc(m.name) + '</b><small>' + esc(API.maskPhone(m.phone)) + ' · ' + esc(m.source) + '</small></span><button class="chip" data-act="as" data-ph="' + esc(m.phone) + '" data-nm="' + esc(m.name) + '">Sign in as</button></div>').join('') +
    (gs.length ? '<div class="lbl">Besties not signed up yet</div>' + gs.map(g => '<div class="tacc"><span><b>' + (g.refName ? 'Visitor from ' + esc(g.refName) : 'Visitor, no invite link') + '</b><small>' + g.shakes.length + ' shakes · opened ' + esc(when(g.createdAt)) + '</small></span><button class="chip" data-act="asg" data-id="' + esc(g._id) + '" data-dv="' + esc(g.deviceId) + '">Continue as</button></div>').join('') : '') +
    '<div class="lbl">Existing AC member (to test "not counted")</div><div class="frow"><input class="in" id="tPhone" inputmode="tel" placeholder="12-888 0001"><button class="chip" data-act="addex">Add</button></div>' +
    (window.CNY_EXT_TEST ? CNY_EXT_TEST() : '') +
    '<div class="lbl">Danger</div><div class="row">' + (U.me ? '<button class="chip" data-act="logout">Sign out</button>' : '') + '<button class="chip" data-act="resetall" style="border-color:#c3262f;color:#c3262f">' + (U.reset ? 'Tap again to delete all test data' : 'Reset all test data') + '</button></div></div>';
}

// ---------- render ----------
const SCR = { hub: scrHub, login: scrLogin, shake: scrShake, lucky: scrLucky, angpau: scrAngpau, invite: scrInvite, download: scrDownload, getapp: scrGetApp, signup: scrSignup, rewards: scrRewards, terms: scrTerms };
function render() {
  if (U.route === 'angpau' && !U.nudge && window.CNY_GPCAUTO) CNY_GPCAUTO();
  const f = SCR[U.route] || scrHub;
  $('app').innerHTML = header() + '<main>' + f() + '</main><footer class="foot">AC CNY 2027 · working sample for the AC App · <a href="#terms" data-go="terms">Terms</a></footer>' +
    (U.acct && isMember() ? acctHTML() : '') + (U.test ? testHTML() : '') +
    (U.route === 'angpau' && window.CNY_GPCOVL ? CNY_GPCOVL() : '') + (window.CNY_GPCPREV ? CNY_GPCPREV() : '');
  if (window.CNY_KCV) CNY_KCV(); // Dress Your Story magazine covers are drawn on canvas
  if (U.route === 'lucky' && U.surpFx) { U.surpFx = false; playSurprise(); }
  if (U.winFx && $('winAmt')) { U.winFx = false; countUp($('winAmt'), 900); }
  // Reward cards: numbers count up once each time the page is opened (Irene, 28 Dec).
  const cus = document.querySelectorAll('.rc .cu, .hamt .cu');
  if (!cus.length) U.cuSeen = null;
  else if (U.cuSeen !== U.route) { U.cuSeen = U.route; cus.forEach(el => { el.textContent = '0'; });
    // Start each count only when it scrolls into view (Irene, 28 Dec).
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); countUp(x.target, 150 + (+x.target.dataset.i || 0) * 150); } }), { threshold: 0.6 }) : null;
    cus.forEach((el, i) => { el.dataset.i = el.closest('.rc') ? i : 0; io ? io.observe(el) : countUp(el, 250 + i * 150); }); }
}

function countUp(el, delay) {
  const to = +el.dataset.to;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; }
  setTimeout(() => { const t0 = performance.now(), d = 1300; const step = t => { const k = Math.min(1, (t - t0) / d); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); else el.classList.add('pop'); }; requestAnimationFrame(step); }, delay);
}

function playSurprise() {
  const el = $('lkAmt'), fx = $('sfx');
  if (!el) return;
  const to = +el.dataset.to, rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm) { el.textContent = fmt(to); if (fx) fx.remove(); return; }
  setTimeout(() => {
    const t0 = performance.now(), d = 1800;
    const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); else el.classList.add('pop'); };
    requestAnimationFrame(step);
  }, 1500);
  setTimeout(() => { if (fx) fx.classList.add('out'); }, 1700);
  setTimeout(() => { if (fx) fx.remove(); }, 4200);
}

// ---------- actions ----------
async function busy(fn) { if (U.busy) return; U.busy = true; try { await fn(); } catch (e) { console.error(e); toast('Something went wrong. Please try again.'); } U.busy = false; render(); }

async function doShake() {
  if (!U.me || U.busy) return;
  const n = shakesUsed();
  if (n >= 3 && U.me.surpriseAt) return;
  const env = $('env');
  if (env) env.classList.add('wob');
  await new Promise(r => setTimeout(r, 900));
  await busy(async () => {
    if (n >= 3) { const r = await API.openSurprise(U.me._id); if (r.error) return toast(r.error); await loadMe(); U.surpFx = true; U.route = 'lucky'; history.replaceState(null, '', '#lucky'); window.scrollTo(0, 0); return; }
    const r = await API.shake(U.me._id);
    if (r.error) return toast(r.error);
    U.last = r; U.bless = r.pts ? null : r.bless;
    await loadMe();
    if (r.pts) { U.win = r.pts; U.winFx = true; }
  });
}

async function openRef(code) {
  const r = await API.openInvite(code, SES.deviceId, SES.playerId);
  if (r.error) { toast(r.error); return; }
  if (r.self) { toast('This is your own invite link.'); return; }
  if (r.existingMember) { toast('You are already an AC member, so your own shakes are in the app.'); return; }
  SES.playerId = r.playerId; saveSes();
}

document.addEventListener('click', async e => {
  const t = e.target.closest('[data-go],[data-act],#env');
  if (!t) return;
  if (t.id === 'env') { if (U.route === 'shake') doShake(); return; }
  const g = t.dataset.go, a = t.dataset.act;
  if (g) {
    e.preventDefault(); U.acct = false; U.test = false; U.gck = false; U.nudge = null; U.lxok = false; U.lxc = false; U.gpcPop = U.gpcMine = U.gpcSent = U.gpcConf = U.gpcVoted = U.gpcRules = false;
    if (['angpau', 'invite', 'rewards'].includes(g) && !U.me) { U.after = g; return go('login'); }
    if (g === 'shake') {
      U.last = null; startMotion();
      if (!U.me) return busy(async () => { const r = await API.startGuest(SES.deviceId); SES.playerId = r.playerId; saveSes(); await loadMe(); U.route = 'shake'; history.replaceState(null, '', '#shake'); window.scrollTo(0, 0); });
    }
    if ((window.CNY_ROUTES || []).includes(g)) return busy(async () => { await CNY_LOADFOR(g); U.route = g; history.replaceState(null, '', '#' + g); window.scrollTo(0, 0); });
    return go(g);
  }
  if (window.CNY_EXT && CNY_EXT[a]) return CNY_EXT[a](t, e);
  switch (a) {
    case 'back': if (U.route === 'dysjoin' || U.route === 'dysentry') return busy(async () => { await CNY_LOADFOR('dys'); U.route = 'dys'; history.replaceState(null, '', '#dys'); window.scrollTo(0, 0); });
      if (U.route === 'bingo' || U.route === 'dys' || U.route === 'gpc') return go(isMember() && U.me.luckyAt ? 'angpau' : 'hub');
      return go(U.route === 'signup' ? 'download' : U.route === 'invite' || U.route === 'rewards' ? (isMember() && U.me.luckyAt ? 'angpau' : 'hub') : 'hub');
    case 'login': U.after = isGuest() && U.me.surpriseAt ? 'angpau' : 'shake'; return go('login');
    case 'signin': U.after = 'angpau'; return go('login');
    case 'jump': { const el = $(t.dataset.to); if (el) el.scrollIntoView({ behavior: 'smooth' }); return; }
    case 'soon': return isMember() ? go('getapp') : toast('Available in the AC App.');
    case 'shake': startMotion(); return doShake();
    case 'surprise': return doShake();
    case 'blessok': U.bless = null; return render();
    case 'winok': U.win = 0; U.winTag = U.winTitle = null; return render();
    case 'download': return busy(async () => { await API.downloadClick(U.me._id); U.route = 'download'; history.replaceState(null, '', '#download'); window.scrollTo(0, 0); });
    case 'copy': {
      const url = inviteUrl(), msg = '🧧 ' + U.me.name + ' sent you 3 CNY angpau from Ample Couture! Shake to see what\'s inside: ' + url;
      try { await navigator.clipboard.writeText(t.title ? msg : url); toast(t.title ? 'Message copied. Paste it in the app.' : 'Link copied'); }
      catch (err) { toast('Copy is blocked here. Select the link and copy it.'); }
      return;
    }
    case 'rules': U.rules = true; return render();
    case 'rulesx': U.rules = false; return render();
    case 'nudgex': U.nudge = null; return render();
    case 'acct': U.acct = true; return render();
    case 'acctx': U.acct = false; return render();
    case 'ovx': if (e.target === t) { U.acct = false; U.test = false; U.reset = false; U.rules = false; render(); } return;
    case 'otpreset': U.otp = null; U.needName = false; U.code = ''; U.err = ''; return render();
    case 'logout': SES = { deviceId: SES.deviceId, playerId: null }; saveSes(); U.acct = false; U.test = false; await loadMe(); return go('hub');
    case 'test': return busy(async () => { U.test = true; U.reset = false; await refreshTest(); });
    case 'testx': U.test = false; U.reset = false; return render();
    case 'adv': return busy(async () => { await API.testAdvance(+t.dataset.ms); await loadMe(); await refreshTest(); toast('Test clock moved'); });
    case 'clock0': return busy(async () => { await API.testClockToStart(); await loadMe(); await refreshTest(); });
    case 'lxc': U.lxc = true; return render();
    case 'tlx': return busy(async () => { await API.testLuckyScenario(t.dataset.k, U.me._id); U.test = false; U.lxc = false; U.lxok = t.dataset.k === 'xr'; await loadMe(); U.route = 'angpau'; history.replaceState(null, '', '#angpau'); setTimeout(() => { const el = document.getElementById('sec-lk'); if (el) window.scrollTo(0, el.offsetTop - 60); }, 50); toast('Scenario loaded'); });
    case 'lxno': if (e.target.closest('.mdl') && !e.target.closest('[data-act="lxno"].btn')) return; U.lxc = false; return render();
    case 'lext': if (U.lxBusy) return; U.lxBusy = true; return busy(async () => {
      try {
        const r = await API.luckyExtend(SES.playerId);
        if (r.error) { toast(r.error); await loadMe(); return; }   // nothing used up on an error
        U.lxc = false; U.lxok = true; await loadMe(); window.scrollTo(0, (document.getElementById('sec-lk') || {}).offsetTop || 0);
      } catch (err) { toast('Network problem. Your extension has not been used, please try again.'); }
      finally { U.lxBusy = false; }
    });
    case 'testbestie': return busy(async () => {
      const code = U.me.code;
      SES = { deviceId: rid(), playerId: null }; saveSes();
      await openRef(code); await loadMe(); U.test = false; U.last = null; U.otp = null;
      U.route = 'hub'; history.replaceState(null, '', '#hub'); window.scrollTo(0, 0);
      toast('You are now a new bestie on a new phone');
    });
    case 'as': return busy(async () => {
      const r = await API.login(t.dataset.ph, C.testOtp, t.dataset.nm, SES.deviceId);
      if (r.playerId) { SES.playerId = r.playerId; saveSes(); await loadMe(); U.test = false; U.route = U.me.luckyAt ? 'angpau' : 'hub'; history.replaceState(null, '', '#' + U.route); }
    });
    case 'asg': SES = { deviceId: t.dataset.dv, playerId: t.dataset.id }; saveSes(); U.test = false; return busy(async () => { await loadMe(); U.route = 'hub'; });
    case 'addex': return busy(async () => { const r = await API.testAddExisting($('tPhone').value, 'Existing member'); toast(r.error || 'Existing member added'); await refreshTest(); });
    case 'resetall':
      if (!U.reset) { U.reset = true; return render(); }
      return busy(async () => { await API.testResetAll(); SES = { deviceId: rid(), playerId: null }; saveSes(); U.reset = false; U.test = false; await loadMe(); U.route = 'hub'; toast('All test data deleted'); });
  }
});

async function refreshTest() {
  U.members = await API.testMembers();
  U.guests = await API.testGuests();
}

document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'fLogin') return busy(async () => {
    const raw = $('lPhone').value;
    if (!U.otp) { const r = await API.sendOtp(raw); if (r.error) { U.err = r.error; return; } U.otp = { raw, testCode: r.testCode }; U.err = ''; return; }
    if ($('lCode')) U.code = $('lCode').value;
    const r = await API.login(raw, U.code || '', ($('lName') || {}).value || '', SES.deviceId, isGuest() && !U.me.ref ? U.me._id : null);
    if (r.needName) { U.err = U.needName ? 'Please enter your name.' : ''; U.needName = true; return; }
    if (r.error) { U.err = r.error; return; }
    SES.playerId = r.playerId; saveSes(); U.otp = null; U.needName = false; U.code = ''; U.err = '';
    await loadMe(); U.next = U.after === 'gpc' ? 'gpc' : U.me && U.me.luckyAt ? 'angpau' : (U.after || 'shake'); U.route = r.isNew ? 'getapp' : U.next; history.replaceState(null, '', '#' + U.route); window.scrollTo(0, 0);
    if (U.route === 'gpc') await CNY_LOADFOR('gpc');
    if (r.isNew) return;
    if (r.merged === 'already') toast('This account already used its 3 shakes, so the new shakes were not added.');
    else if (r.merged) toast('Welcome! Your rewards are now in your account.');
  });
  if (e.target.id === 'fSign') return busy(async () => {
    const raw = $('sPhone').value;
    if (!U.otp) { const r = await API.sendOtp(raw); if (r.error) { U.err = r.error; return; } U.otp = { raw, testCode: r.testCode }; U.err = ''; U.notice = null; return; }
    const r = await API.appSignup(U.me._id, raw, ($('sCode') || {}).value || '', ($('sName') || {}).value || '', SES.deviceId);
    if (r.needName) { U.err = 'Please enter your name.'; return; }
    if (r.existing) { U.notice = 'existing'; U.otp = null; U.err = ''; return; }
    if (r.error) { U.err = r.error; return; }
    U.otp = null; U.err = ''; await loadMe();
    U.route = 'angpau'; history.replaceState(null, '', '#angpau'); window.scrollTo(0, 0);
    toast('Welcome to AC!' + (r.credited ? ' +' + pt(r.credited) + ' credited' : ''));
  });
});

document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'env') { e.preventDefault(); doShake(); } });

// ---------- real phone shake ----------
let lastMot = 0, motOn = false;
function onMotion(ev) {
  const a = ev.accelerationIncludingGravity || ev.acceleration; if (!a) return;
  const f = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
  if (!U.motion) { U.motion = true; const el = $('env'); if (el) el.classList.add('motion'); }
  if (f > 22 && Date.now() - lastMot > 1500 && U.route === 'shake' && U.bless === null && !U.win) { lastMot = Date.now(); doShake(); }
}
function startMotion() {
  if (motOn || typeof DeviceMotionEvent === 'undefined') return;
  const add = () => { motOn = true; window.addEventListener('devicemotion', onMotion); };
  if (typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().then(s => { if (s === 'granted') add(); }).catch(() => {});
  else add();
}

// ---------- boot ----------
async function boot() {
  $('app').innerHTML = '<div class="loading"><div><div class="spin"></div>Loading your angpau…</div></div>';
  await API.init();
  let ref = null;
  try { ref = new URLSearchParams(location.search).get('ref'); } catch (e) {}
  const h = location.hash.replace('#', '');
  if (!ref && /^join-/.test(h)) ref = h.slice(5);
  if (ref) await openRef(ref);
  await loadMe();
  U.route = SCR[h] ? h : 'hub';
  if ((window.CNY_ROUTES || []).includes(U.route)) { if (U.route !== 'bingo' && U.route !== 'dys' && U.route !== 'gpc') U.route = 'dys'; await CNY_LOADFOR(U.route); }
  if (U.route === 'shake') startMotion();
  render();
  setInterval(() => { if (U.route === 'angpau' && !U.busy && !U.test && !U.acct && !U.gpcPop && !U.gpcSent && !U.gpcMine) refreshAngpau(); }, 30000);
}
async function refreshAngpau() { await loadMe(); render(); }
addEventListener('hashchange', () => { const h = location.hash.replace('#', ''); if (SCR[h] && h !== U.route) { if ((window.CNY_ROUTES || []).includes(h)) return busy(async () => { await CNY_LOADFOR(h); U.route = h; }); U.route = h; render(); } });
window.CNYUI = { SES: () => SES, saveSes, winHTML, U, C, API, $, esc, fmt, go, busy, render, toast, isMember, loadMe, scrLogin, SCR, ini };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot);
}
