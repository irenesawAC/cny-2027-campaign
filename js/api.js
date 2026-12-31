/*
 * CNY campaign "server".
 * Each public function below is one backend endpoint the developer builds
 * in the AC backend (same name, same inputs, same result). In this working
 * sample it runs in the browser on top of store.js so every function really
 * saves and reads data. In production these rules MUST run on the server:
 * the winning shake, stage checks, points and tickets cannot be trusted to
 * the phone.
 */
(function () {
  const C = window.CNY_CONFIG;
  const DAY = 86400000;
  let S = null;            // store
  let offset = 0;          // test clock offset (ms)
  let clockSaved = false;

  // ---------- helpers ----------
  const rid = (p) => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  async function put(col, id, data) { data._id = id; await S.set(col, id, data); return data; }
  function now() { return Date.now() + (C.testMode ? offset : 0); }
  function dayStart(t) { const o = C.tzOffsetMinutes * 60000; return Math.floor((t + o) / DAY) * DAY - o; }
  function normPhone(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.startsWith('60')) d = d.slice(2);
    if (d.startsWith('0')) d = d.slice(1);
    if (!/^1\d{7,9}$/.test(d)) return null;     // Malaysian mobile: 1x xxxx xxxx
    return '60' + d;
  }
  function maskPhone(p) { return p ? '+60 ' + p.slice(2, 4) + '-*** ' + p.slice(-4) : ''; }
  function pickPrize() {
    const list = C.shake.prizes, tot = list.reduce((a, b) => a + b.weight, 0);
    let r = Math.random() * tot;
    for (const x of list) { if ((r -= x.weight) < 0) return x.pts; }
    return list[0].pts;
  }
  async function ensureClock() {
    if (!C.testMode || clockSaved) return;
    const m = await S.get('meta', 'clock');
    if (!m) await put('meta', 'clock', { offset });
    else offset = m.offset;
    clockSaved = true;
  }
  async function newCode(name) {
    const base = (String(name || 'ac').toLowerCase().replace(/[^a-z]/g, '').slice(0, 8)) || 'ac';
    for (let i = 0; i < 20; i++) {
      const c = base + (1000 + Math.floor(Math.random() * 9000));
      if (!(await S.list('players', { code: c })).length) return c;
    }
    return base + Date.now().toString().slice(-6);
  }
  function blankPlayer(o) {
    return Object.assign({
      kind: 'member', name: '', code: null, phone: null, ref: null, refAt: null,
      createdAt: now(), shakes: [], win: null, surpriseAt: null, luckyAt: null,
      stagesCredited: 0, closed: false, ticketNo: null, deviceId: null, follows: []
    }, o);
  }
  async function addLedger(playerId, pts, reason, status) {
    const id = rid('l_');
    await put('ledger', id, { playerId, pts, reason, status, at: now() });
  }
  // Preview switch. A phase saved by the older Top 5 version (submit, judge, vote...) is ignored.
  async function wallRaw() {
    const votes = await S.list('votes'), cnt = {};
    votes.forEach(v => (v.refs || []).forEach(r => { cnt[r] = (cnt[r] || 0) + 1; }));
    const t0 = Date.parse(C.campaignStart);
    const real = (await S.list('wishes')).filter(w => w.status === 'approved').map(w => ({ ref: w.ref, text: w.text, name: w.anon === false ? w.name : null, votes: cnt[w.ref] || 0, at: w.at, playerId: w.playerId, dq: !!w.dq }));
    const sample = C.gpc.sampleWishes.map((x, i) => ({ ref: x[0], text: x[1], name: x[2], votes: x[3] + (cnt[x[0]] || 0), at: t0 + i * 3600000, playerId: null }));
    return { total: C.gpc.sampleTotal + real.length, wishes: real.concat(sample) };
  }
  function gpcPrev() {
    let v = {}; try { v = JSON.parse(localStorage.getItem('cny_gpc_preview')) || {}; } catch (e) {}
    if (v.phase && !['before', 'open', 'openhide', 'verify', 'result'].includes(v.phase)) v.phase = '';
    return v;
  }
  function campaignState() {
    const t = now();
    if (t < Date.parse(C.campaignStart)) return 'before';
    if (t > Date.parse(C.campaignEnd)) return 'ended';
    return 'open';
  }

  // ---------- Lucky Angpau rules (pure function) ----------
  // Extension plan: deadlines the unfinished stages would get if extended at time `at`.
  function extPlan(done, at) {
    const end = Date.parse(C.campaignEnd), step = C.lucky.extDaysPerStage * DAY;
    // Irene, 30 Dec: deadlines end at 11:59 PM (MYT) on the day, e.g. confirmed 22 Jan 10 AM -> Stage ends 24 Jan 11:59 PM.
    return C.lucky.stages.map((s, k) => k < done ? null : { k, days: (k - done + 1) * C.lucky.extDaysPerStage, full: dayStart(at) + (k - done + 1) * step + DAY - 1 }).filter(Boolean)
      .map(x => Object.assign(x, { dl: Math.min(end, x.full), capped: x.full > end + 999 }));
  }
  function evalLucky(p, refs) {
    const st = C.lucky.stages;
    if (!p.luckyAt) return { state: 'locked', done: 0, counted: 0, deadlines: [] };
    const d0 = dayStart(p.luckyAt), end = Date.parse(C.campaignEnd);
    // Extension (Irene, 30 Dec): after the angpau closes, the member can extend once. Every stage not yet done
    // gets a new deadline counted from the extension day (Stage 1 = 2 days, Stage 2 = 4 days, Stage 3 = 6 days).
    const xp = p.extAt ? extPlan(p.extFrom | 0, p.extAt) : [];
    const deadlines = st.map((s, k) => { const x = xp.find(e => e.k === k); return x ? x.dl : Math.min(end, d0 + s.dayEnd * DAY - 1); });
    const times = refs.filter(r => r.counted).map(r => Math.max(r.countedAt, p.luckyAt)).sort((a, b) => a - b);
    let done = 0;
    for (let k = 0; k < st.length; k++) {
      const t = times[st[k].needTotal - 1];
      if (t !== undefined && t <= deadlines[k]) done++; else break;
    }
    const closed = done < st.length && now() > deadlines[done];
    const credited = st.slice(0, done).reduce((a, s) => a + s.pts, 0);
    const cur = Math.min(done, st.length - 1);
    return {
      state: done === st.length ? 'done' : closed ? 'closed' : 'open',
      done, cur, deadlines, counted: times.length, credited,
      extended: !!p.extAt, extAt: p.extAt || null, canExtend: closed && !p.extAt && now() < end,
      campaignOver: done < st.length && now() >= end, expiredAt: closed ? deadlines[done] : null,
      needNow: done < st.length ? Math.max(0, st[done].needTotal - times.length) : 0,
      stageNeed: done < st.length ? st[done].needTotal - (done ? st[done - 1].needTotal : 0) : 0,
      stageHave: done < st.length ? Math.max(0, times.length - (done ? st[done - 1].needTotal : 0)) : 0
    };
  }


  // ---------- CNY Bingo rules (pure) ----------
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function evalBingo(doneSet) {
    const lines = LINES.map((l, i) => l.every(k => doneSet.has(k)) ? i : -1).filter(i => i >= 0);
    return { lines, full: doneSet.size === 9 };
  }

  // ---------- Dress Your Story rules (pure) ----------
  const PLAT = [
    [/(^|\.)(facebook\.com|fb\.watch|fb\.com)$/, 'Facebook'], [/(^|\.)instagram\.com$/, 'Instagram'],
    [/(^|\.)threads\.(net|com)$/, 'Threads'], [/(^|\.)tiktok\.com$/, 'TikTok'],
    [/(^|\.)(xiaohongshu\.com|xhslink\.com)$/, '小红书'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube']
  ];
  function platformOf(link) {
    let u; try { u = new URL(String(link || '').trim()); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.toLowerCase();
    for (const [re, n] of PLAT) if (re.test(h)) return n;
    return null;
  }
  // Ranking: likes, then comments, then shares (Irene, 18 Dec).
  const rankSort = (a, b) => b.likes - a.likes || b.comments - a.comments || b.shares - a.shares || a.submittedAt - b.submittedAt;

  // Sample Real Moments entries (test only). n posts with 10+ likes (falling likes so ranks look real), plus `low` entries under 10 likes.
  async function testSeedA(n, low) {
    const names = ['Amy Lim', 'Mei Ling', 'Siti Aisyah', 'Joanne Tan', 'Priya Nair', 'Grace Wong', 'Nurul Huda', 'Vivian Chong', 'Rachel Ho', 'Kelly Teh', 'Aileen Lee', 'Fiona Yap', 'Jasmine Koh', 'Hui Min', 'Farah Aziz', 'Celine Ng', 'Wendy Lau', 'Sharon Goh', 'Elaine Chua', 'Yvonne Tay'];
    // Sample photos from the SHOPLINE "Modern Cheongsam & CNY 2027 Outfits" collection, with the category each one shows.
    const pics = [['cny-1', 'me'], ['cny-2', 'friends'], ['cny-3', 'me'], ['cny-4', 'family'], ['cny-5', 'friends'], ['cny-6', 'me'], ['cny-7', 'me'], ['cny-8', 'friends'], ['cny-9', 'me'], ['cny-10', 'family']];
    const opFor = (w, i) => { const l = C.dys.openerWho.map((x, k) => x === w ? k : -1).filter(k => k >= 0); return l[i % l.length]; };
    const plats = ['https://www.instagram.com/p/', 'https://www.facebook.com/share/p/', 'https://www.xiaohongshu.com/explore/', 'https://www.threads.net/@ac/post/', 'https://www.tiktok.com/@ac/video/'];
    const docs = [];
    for (let i = 0; i < n + (low || 0); i++) {
      const id = 'e_seed' + rid('') + '_A', link = plats[i % plats.length] + rid('x'), hi = i < n;
      const nm = names[i % names.length] + (i >= names.length ? ' ' + String.fromCharCode(65 + Math.floor(i / names.length) % 26) + '.' : '');
      const pk = pics[i % pics.length], op = opFor(pk[1], Math.floor(i / pics.length));
      docs.push([id, { playerId: 'seed', name: nm, campaign: 'A', link, platform: platformOf(link), who: pk[1], opener: op, story: C.dys.openers[op][2],
        media: 'img/' + pk[0] + '.jpg', status: 'approved',
        likes: hi ? Math.max(10, Math.round(270 * Math.exp(-i / (n > 30 ? 45 : 9))) + Math.floor(Math.random() * 6)) : 1 + Math.floor(Math.random() * 8),
        comments: Math.floor(Math.random() * 30), shares: Math.floor(Math.random() * 12), cheers: [],
        submittedAt: now() - Math.floor(Math.random() * 20 * DAY) - 3600000, syncedAt: now() - 2 * 3600000, source: /instagram|facebook/.test(link) ? 'auto' : 'manual', seed: true }]);
    }
    for (let k = 0; k < docs.length; k += 20) await Promise.all(docs.slice(k, k + 20).map(d => put('entries', d[0], d[1])));
  }

  // ================= endpoints =================
  const API = {
    async init() {
      S = await window.CNYStore.makeStore();
      if (C.testMode) {
        const m = await S.get('meta', 'clock');
        if (m) { offset = m.offset; clockSaved = true; }
        else offset = Date.parse(C.testClockStart) - Date.now();
      }
      return { storage: S.kind };
    },
    now, campaignState, maskPhone, normPhone, evalLucky, extPlan,

    // --- login (sharer coming from the AC app / website) ---
    async sendOtp(phone) {
      const p = normPhone(phone);
      if (!p) return { error: 'Please enter a valid Malaysian mobile number.' };
      return { ok: true, phone: p, testCode: C.testMode ? C.testOtp : undefined };
    },
    async login(phone, code, name, deviceId, guestId) {
      const p = normPhone(phone);
      if (!p) return { error: 'Please enter a valid Malaysian mobile number.' };
      if (code !== C.testOtp) return { error: 'That code is not right. Please try again.' };
      await ensureClock();
      let m = await S.get('members', p), isNew = false;
      if (!m) {
        if (!name || !name.trim()) return { needName: true };
        m = await put('members', p, { phone: p, name: name.trim(), code: null, playerId: null, source: 'app-member (test)', createdAt: now() });
        isNew = true;
      }
      let pl = m.playerId ? await S.get('players', m.playerId) : null;
      const g = guestId ? await S.get('players', guestId) : null;
      let merged = null;
      if (g && g.kind === 'guest' && !g.ref) {
        if (!pl) {                                  // first time: the visitor becomes this member
          g.kind = 'member'; g.name = m.name; g.phone = p; g.code = m.code || await newCode(m.name);
          if (g.surpriseAt) g.luckyAt = now();
          await put('players', g._id, g); pl = g; m.playerId = g._id; m.code = g.code;
          await put('members', p, m); merged = 'new';
        } else if (!pl.shakes.length && g.shakes.length) {   // member who had not shaken yet: keep the visitor's shakes
          pl.shakes = g.shakes; pl.win = g.win; pl.surpriseAt = g.surpriseAt; if (g.surpriseAt) pl.luckyAt = now();
          await put('players', pl._id, pl);
          for (const l of await S.list('ledger', { playerId: g._id })) { l.playerId = pl._id; await put('ledger', l._id, l); }
          await S.del('players', g._id); merged = 'moved';
        } else if (g.shakes.length) merged = 'already';      // this account already used its shakes
        if (merged !== 'already') for (const l of await S.list('ledger', { playerId: pl._id })) if (l.status === 'pending') { l.status = 'credited'; await put('ledger', l._id, l); }
      }
      if (!pl) {
        const id = rid('p_');
        pl = blankPlayer({ name: m.name, phone: p, code: m.code || await newCode(m.name), deviceId });
        await put('players', id, pl);
        m.playerId = id; m.code = pl.code;
        await put('members', p, m);
      }
      const dv = await S.get('devices', deviceId);
      await put('devices', deviceId, { phone: p, guestId: null, at: now() });
      return { playerId: m.playerId, merged, isNew };
    },

    // --- visitor shakes before signing in (no invite link) ---
    async startGuest(deviceId) {
      await ensureClock();
      const dv = await S.get('devices', deviceId);
      if (dv && dv.guestId) { const g = await S.get('players', dv.guestId); if (g && g.kind === 'guest') return { playerId: g._id }; }
      const id = rid('p_');
      await put('players', id, blankPlayer({ kind: 'guest', deviceId }));
      await put('devices', deviceId, { phone: dv ? dv.phone : null, guestId: id, at: now() });
      return { playerId: id };
    },

    async getPlayer(id) { return id ? S.get('players', id) : null; },
    async getSharerByCode(code) { return (await S.list('players', { code }))[0] || null; },

    // --- bestie opens the sharer's link ---
    async openInvite(code, deviceId, sessionPlayerId) {
      await ensureClock();
      const sharer = (await S.list('players', { code }))[0];
      if (!sharer) return { error: 'This invite link is not valid.' };
      const pub = { name: sharer.name, code: sharer.code };
      if (sessionPlayerId) {
        const me = await S.get('players', sessionPlayerId);
        if (me && me.kind === 'member') return me._id === sharer._id ? { self: true, sharer: pub } : { existingMember: true, sharer: pub };
        if (me && me.kind === 'guest') {
          const first = await S.get('players', me.ref);
          return { playerId: me._id, sharer: first ? { name: first.name, code: first.code } : pub };
        }
      }
      const dv = await S.get('devices', deviceId);
      if (dv && dv.phone) return { existingMember: true, sharer: pub };
      if (dv && dv.guestId) {                         // first link wins
        const g = await S.get('players', dv.guestId);
        const first = g && await S.get('players', g.ref);
        if (g) return { playerId: g._id, sharer: first ? { name: first.name, code: first.code } : pub };
      }
      if (campaignState() !== 'open') return { error: 'The campaign is not open right now.' };
      const id = rid('p_');
      await put('players', id, blankPlayer({ kind: 'guest', ref: sharer._id, refAt: now(), deviceId }));
      await put('devices', deviceId, { phone: null, guestId: id, at: now() });
      await put('referrals', id, { sharerId: sharer._id, guestId: id, openedAt: now(), status: 'opened', counted: false, countedAt: null, downloadAt: null, signupAt: null, name: '', phoneMasked: '' });
      return { playerId: id, sharer: pub, isNew: true };
    },

    // --- shake once ---
    async shake(playerId) {
      if (campaignState() !== 'open') return { error: 'The campaign is not open right now.' };
      const p = await S.get('players', playerId);
      if (!p) return { error: 'Please sign in first.' };
      if (p.shakes.length >= C.shake.chances) return { error: 'All shakes used.' };
      if (!p.win) p.win = { at: Math.floor(Math.random() * C.shake.chances), pts: pickPrize() };
      const n = p.shakes.length;
      const pts = n === p.win.at ? p.win.pts : 0;
      let bless = null;
      if (!pts) {
        const used = p.shakes.map(s => s.bless);
        const free = C.blessings.map((_, i) => i).filter(i => !used.includes(i));
        bless = free[Math.floor(Math.random() * free.length)];
      }
      p.shakes.push({ n: n + 1, pts, bless, at: now() });
      await put('players', playerId, p);
      if (pts) {
        const hold = p.kind === 'guest' && C.holdBestiePointsUntilSignup;
        await addLedger(playerId, pts, 'Shake prize', hold ? 'pending' : 'credited');
      }
      if (p.kind === 'guest') {
        const r = await S.get('referrals', playerId);
        if (r && p.shakes.length === C.shake.chances) { r.status = r.status === 'opened' ? 'shook' : r.status; r.shookAt = now(); await put('referrals', playerId, r); }
      }
      return { pts, bless, n: n + 1, left: C.shake.chances - n - 1 };
    },

    // --- the hidden 4th shake ---
    async openSurprise(playerId) {
      const p = await S.get('players', playerId);
      if (!p || p.shakes.length < C.shake.chances) return { error: 'Shake 3 times first.' };
      if (!p.surpriseAt) {
        p.surpriseAt = now();
        if (p.kind === 'member') p.luckyAt = now();
        await put('players', playerId, p);
      }
      return { player: p };
    },

    // --- bestie taps "Download the AC App" ---
    async downloadClick(guestId) {
      const r = await S.get('referrals', guestId);
      if (!r) return { ok: true };
      if (!r.downloadAt) r.downloadAt = now();
      if (r.status === 'opened' || r.status === 'shook') r.status = 'download';
      if (C.bestieCountsOn === 'download_click' && !r.counted) { r.counted = true; r.countedAt = now(); }
      await put('referrals', guestId, r);
      return { ok: true, url: C.appDownloadUrl };
    },

    // --- first sign-up inside the AC app (the developer calls this from the app) ---
    async appSignup(guestId, phone, code, name, deviceId) {
      const ph = normPhone(phone);
      if (!ph) return { error: 'Please enter a valid Malaysian mobile number.' };
      if (code !== C.testOtp) return { error: 'That code is not right. Please try again.' };
      const g = await S.get('players', guestId);
      if (!g || g.kind !== 'guest') return { error: 'This sign-up is already done.' };
      const r = await S.get('referrals', guestId);
      if (await S.get('members', ph)) {
        if (r) { r.status = 'existing'; await put('referrals', guestId, r); }
        g.guestStatus = 'existing-member'; await put('players', guestId, g);
        return { existing: true };
      }
      const dv = await S.get('devices', deviceId);
      if (dv && dv.phone && dv.phone !== ph) return { error: 'This phone already has an AC account. One account per device.' };
      if (!name || !name.trim()) return { needName: true };
      g.kind = 'member'; g.phone = ph; g.name = name.trim(); g.code = await newCode(g.name);
      g.joinedAt = now(); g.follows = [g.ref];
      if (g.surpriseAt) g.luckyAt = now();          // her own Lucky Angpau starts now
      await put('players', guestId, g);
      await put('members', ph, { phone: ph, name: g.name, code: g.code, playerId: guestId, source: 'cny-referral', referredBy: g.ref, createdAt: now() });
      await put('devices', deviceId, { phone: ph, guestId, at: now() });
      let credited = 0;
      for (const l of await S.list('ledger', { playerId: guestId })) {
        if (l.status === 'pending') { l.status = 'credited'; credited += l.pts; await put('ledger', l._id, l); }
      }
      if (r) {
        r.signupAt = now(); r.status = 'joined'; r.name = g.name; r.phoneMasked = maskPhone(ph);
        if (C.bestieCountsOn === 'signup' && !r.counted) { r.counted = true; r.countedAt = now(); }
        await put('referrals', guestId, r);
      }
      return { playerId: guestId, credited };
    },

    // --- Extend a closed Lucky Angpau (once per member; ASSUMPTION: once only) ---
    async luckyExtend(playerId) {
      const p = await S.get('players', playerId);
      if (!p || p.kind !== 'member') return { error: 'Please sign in first.' };
      const refs = await S.list('referrals', { sharerId: playerId });
      const ev = evalLucky(p, refs);
      if (!ev.canExtend) return { error: p.extAt ? 'You have already extended your Lucky Angpau.' : 'Your Lucky Angpau is still open.' };
      p.extAt = now(); p.extFrom = ev.done; p.closed = false;   // deadlines worked out again at this exact moment
      await put('players', playerId, p);
      return API.refreshLucky(playerId);
    },
    // --- sharer's Lucky Angpau: check stages, credit points ---
    async refreshLucky(playerId) {
      const p = await S.get('players', playerId);
      if (!p) return null;
      const refs = (await S.list('referrals', { sharerId: playerId })).sort((a, b) => a.openedAt - b.openedAt);
      const ev = evalLucky(p, refs);
      const newStages = [];
      let changed = false;
      if (p.kind === 'member') {
        while (p.stagesCredited < ev.done) {
          const k = p.stagesCredited;
          await addLedger(playerId, C.lucky.stages[k].pts, 'Lucky Angpau · Stage ' + (k + 1), 'credited');
          p.stagesCredited++; newStages.push(k + 1); changed = true;
        }
        // (29 Dec) No lucky draw ticket any more: finishing all 3 stages unlocks the
        // Grand Prosperity Challenge (see gpcEligible below).
        if (ev.state === 'closed' && !p.closed) { p.closed = true; changed = true; }
        if (changed) await put('players', playerId, p);
      }
      return { player: p, ev, refs, newStages };
    },


    // ================= CNY Bingo =================
    // Real app: call bingoMark(playerId, missionId) when the member finishes a mission.
    async bingoMark(playerId, missionId) {
      if (campaignState() !== 'open') return { error: 'CNY Bingo is closed.' };
      const p = await S.get('players', playerId);
      if (!p || p.kind !== 'member') return { error: 'Please sign in first.' };
      const k = C.bingo.missions.findIndex(m => m.id === missionId);
      if (k < 0) return { error: 'Unknown mission.' };
      p.bingo = p.bingo || { done: [], lines: [], full: false };
      if (!p.bingo.done.includes(k)) { p.bingo.done.push(k); p.bingo.doneAt = Object.assign({}, p.bingo.doneAt, { [k]: now() }); await put('players', playerId, p); }
      return API.bingo(playerId);
    },
    // Two-platform mission (final list): the member adds a SECOND post link for Bingo only.
    // It never creates a Dress Your Story entry and never adds to the community post count.
    // AC checks it (status 'review' -> 'approved' or 'rejected' in the admin page).
    async bingoShareLink(playerId, link) {
      if (campaignState() !== 'open') return { error: 'CNY Bingo is closed.' };
      const p = await S.get('players', playerId);
      if (!p || p.kind !== 'member') return { error: 'Please sign in first.' };
      link = String(link || '').trim();
      const platform = platformOf(link);
      if (!platform) return { error: 'Paste the full link of your public post (Facebook, Instagram, Threads, TikTok, 小红书 or YouTube).' };
      const ents = (await S.list('entries', { playerId })).filter(e => e.status !== 'rejected');
      if (!ents.length) return { error: 'Submit your Dress Your Story entry first. The second link is for the same look on another platform.' };
      if (ents.some(e => e.link === link)) return { error: 'This link is already your contest entry. Paste the post from your second platform.' };
      if (ents.every(e => e.platform === platform)) return { error: 'Use a different platform from your entry (' + ents[0].platform + ').' };
      p.bingo = p.bingo || { done: [], lines: [], full: false };
      if (p.bingo.share2 && p.bingo.share2.status === 'approved') return { error: 'Already approved.' };
      p.bingo.share2 = { link, platform, status: 'review', at: now() };
      await put('players', playerId, p);
      return API.bingo(playerId);
    },
    async testBingoShareApprove(playerId) {
      const p = await S.get('players', playerId);
      if (!p || !p.bingo || !p.bingo.share2) return { error: 'No second link yet.' };
      p.bingo.share2.status = 'approved'; await put('players', playerId, p);
      return API.bingo(playerId);
    },
    // Reads the card, ticks the auto missions and credits new lines.
    async bingo(playerId) {
      const p = await S.get('players', playerId);
      if (!p || p.kind !== 'member') return null;
      p.bingo = p.bingo || { done: [], lines: [], full: false };
      const ms = C.bingo.missions, done = new Set(p.bingo.done);
      const refs = await S.list('referrals', { sharerId: playerId });
      const ents = await S.list('entries', { playerId });
      ms.forEach((m, k) => {
        if (m.auto === 'shake' && p.shakes.length >= C.shake.chances) done.add(k);
        if (m.auto === 'bestie' && refs.some(r => r.counted)) done.add(k);
        if (m.auto === 'dys' && ents.some(e => e.status === 'approved')) done.add(k);   // final list: approved entries only
        if (m.id === 'share' && p.bingo.share2 && p.bingo.share2.status === 'approved') done.add(k);
      });
      const ev = evalBingo(done), newLines = [];
      let newFull = false;
      for (const li of ev.lines) if (!p.bingo.lines.includes(li)) {
        p.bingo.lines.push(li); newLines.push(li);
        await addLedger(playerId, C.bingo.linePts, 'CNY Bingo · Line ' + p.bingo.lines.length, 'credited');
      }
      if (ev.full && !p.bingo.full) {
        p.bingo.full = true; newFull = true;
        for (const g of C.bingo.fullCard) await addLedger(playerId, 0, 'CNY Bingo full card · ' + g, 'credited');
      }
      if (newLines.length || newFull) await put('players', playerId, p);
      return { cells: ms.map((m, k) => Object.assign({ k, done: done.has(k) }, m)), lines: p.bingo.lines.slice(), allLines: LINES, newLines, full: p.bingo.full, newFull, share2: p.bingo.share2 || null, state: campaignState() };
    },

    // ================= Dress Your Story =================
    platformOf,
    // One entry per person per campaign. Submitting again before the deadline
    // replaces the link (and sends it back to review).
    async dysSubmit(playerId, d) {
      const st = await API.dysStatus();
      if (st.state !== 'open') return { error: 'Entries are closed.' };
      const p = await S.get('players', playerId);
      if (!p || p.kind !== 'member') return { error: 'Please sign in first.' };
      const camp = C.dys.campaigns.find(c => c.id === d.campaign && c.enabled !== false);
      if (!camp) return { error: 'Pick a campaign.' };
      const platform = platformOf(d.link);
      if (!platform) return { error: 'Paste the link of your public post (Facebook, Instagram, Threads, TikTok, 小红书 or YouTube).' };
      const who = ['me', 'couple', 'friends', 'family'].includes(d.who) ? d.who : null;
      if (!who) return { error: 'Choose who is in your look: just me, couple, friends or family.' };
      const mine = await S.list('entries', { playerId });
      const old = mine.find(e => e.campaign === camp.id && (e.who || C.dys.openerWho[e.opener | 0] || 'me') === who) || null;
      const id = old ? old._id : 'e_' + playerId + '_' + camp.id + '_' + who;
      if (old && d.entryId !== old._id) return { error: 'You have already joined the ' + API.dysWhoName(who) + ' category. Each category can be joined once per person.' };
      if (old && !API.dysCanEdit(old)) return { error: 'This post can no longer be changed. Links can be changed within ' + C.dys.editDays + ' days after submitting.' };
      // Final list: an entry that is part of a stage being verified or already decided can't be changed afterwards.
      if (old && old.status === 'approved' && st.stages.some(x => (x.status === 'verifying' || x.status === 'won') && x.reachedAt && (old.reviewedAt || old.submittedAt) <= x.reachedAt))
        return { error: 'This entry is part of a stage result that is being finalised, so its link can no longer be changed.' };
      const dup = (await S.list('entries', { link: d.link.trim() })).find(e => e._id !== id);
      if (dup) return { error: 'This post link is already used in another entry.' };
      const e = Object.assign(old || { playerId, name: p.name, campaign: camp.id, likes: 0, comments: 0, shares: 0, cheers: [], submittedAt: now() }, {
        link: d.link.trim(), platform, who, opener: d.opener | 0, story: String(d.story || '').slice(0, 600), media: d.media || (old && old.media) || null, kind: d.kind === 'video' ? 'video' : 'photo', cover: d.cover && typeof d.cover === 'object' ? { cs: String(d.cover.cs || 'B10').slice(0, 4), pan: { x: Math.max(-1, Math.min(1, +(d.cover.pan || {}).x || 0)), y: Math.max(-1, Math.min(1, +(d.cover.pan || {}).y || 0)), z: Math.max(1, Math.min(3, +(d.cover.pan || {}).z || 1)) }, ty: Math.max(-0.2, Math.min(0.08, +d.cover.ty || 0)), lt: ['full', 'mark', 'word'].includes(d.cover.lt) ? d.cover.lt : '', lc: ['auto', '#000000', '#FFFFFF', '#C9A24B'].includes(d.cover.lc) ? d.cover.lc : 'auto', g: d.cover.g | 0, own: String(d.cover.own || '').slice(0, 24) } : null,
        status: 'review', updatedAt: now()
      });
      if (old && old.link !== e.link) { e.likes = 0; e.comments = 0; e.shares = 0; }
      await put('entries', id, e);
      return { entry: e, changed: !!old };
    },
    dysWhoName(w) { const o = C.dys.whoOptions.find(x => x[0] === w); return o ? o[1] : w; },
    dysWhoOf(e) { return e.who || C.dys.openerWho[e.opener | 0] || 'me'; },
    // A link can be changed within editDays of the first submission (and not after it has won).
    // Final list (30 Dec): 3 days from submitting, and never after the campaign ends.
    dysCanEdit(e) { return now() - e.submittedAt <= C.dys.editDays * 864e5 && now() <= Date.parse(C.campaignEnd); },
    async dysMine(playerId) { return (await S.list('entries', { playerId })).sort((a, b) => a.campaign < b.campaign ? -1 : 1); },
    async dysEntry(id) { return S.get('entries', id); },
    // Gallery: approved entries with enough likes, best first.
    async dysGallery(campaign) {
      const all = (await S.list('entries', { campaign })).filter(e => e.status === 'approved').sort(rankSort);
      const sync = await S.get('meta', 'dysSync');
      const m = (await S.get('meta', 'dysStages')) || { winners: [] };
      const wins = {}; m.winners.forEach(w => { wins[w.entryId] = w.stage; });
      let r = 0; all.forEach(e => { e.won = wins[e._id] || 0; e.rank = e.won ? 0 : ++r; });
      return { shown: all.filter(e => e.likes >= C.dys.galleryMinLikes), hidden: all.filter(e => e.likes < C.dys.galleryMinLikes).length, total: all.length, lastSync: sync ? sync.at : null };
    },
    // ----- Community Prize Challenge (全民解锁大奖) -----
    // Valid entries = approved Real Moments entries (no 10-like minimum here:
    // that rule is only for showing in the gallery). Counted in total.
    async dysValidCount() {
      const n = (await S.list('entries', { campaign: 'A' })).filter(e => e.status === 'approved').length;
      const x = C.testMode ? await S.get('meta', 'dysExtra') : null;   // test only: extra sample entries without photos
      return n + (x ? x.n : 0);
    },
    async dysStatus() {
      const t = now(), D = C.dys, end = Date.parse(C.campaignEnd), start = Date.parse(C.campaignStart);
      const m = (await S.get('meta', 'dysStages')) || { winners: [], verifying: null };
      const count = await API.dysValidCount();
      const N = D.stages.length, past = t > end, cap = Date.parse(D.latestAnnounce), payAt = Date.parse(D.pointsAt);
      // Auto-unlock (Irene, 30 Dec): a stage ends when the total approved posts reach its target. The time is saved
      // once (backend: when the post that hits the target is approved). Winner announced announceDays later.
      m.reached = m.reached || {}; let dirty = false;
      D.stages.forEach(st => { if (count >= st.target && !m.reached[st.n] && t >= start) { m.reached[st.n] = Math.min(t, end); dirty = true; } });
      // Prize points are credited on 23 Feb (pending until then).
      if (t >= payAt && !m.paid && m.winners.length) {
        for (const w of m.winners) if (w.playerId !== 'seed') for (const l of await S.list('ledger', { playerId: w.playerId })) if (l.status === 'pending' && /^Dress Your Story/.test(l.reason)) { l.status = 'credited'; await put('ledger', l._id, l); }
        m.paid = true; dirty = true;
      }
      if (dirty) await put('meta', 'dysStages', m);
      const cur = D.stages.findIndex(st => !m.reached[st.n]);
      const stages = D.stages.map((st, i) => {
        const w = m.winners.find(x => x.stage === st.n) || null, rAt = m.reached[st.n] || null;
        // Grand stage (Irene, 30 Dec): entries stay open after 200; winner = most likes among ALL posts at the campaign end, announced 23 Feb.
        const announce = rAt ? (st.grand ? cap : Math.min(rAt + D.announceDays * DAY, cap)) : null;
        let status;
        if (w) status = 'won';
        else if (rAt) status = m.verifying === st.n ? 'verifying' : t < announce ? 'hit' : 'reached';
        else if (past) status = 'unachieved';
        else status = i === cur ? 'collecting' : 'upcoming';
        return Object.assign({}, st, { status, winner: w, reachedAt: rAt, announce, dl: rAt || end, extWk: 0, left: Math.max(0, st.target - count), pct: Math.min(100, count / st.target * 100) });
      });
      const won = m.winners.length, full = cur < 0, open = stages.some(x => x.status === 'hit' || x.status === 'reached' || x.status === 'verifying');
      const state = t < start ? 'before'
        : won === N ? 'completed'
        : past ? (open ? 'finale' : 'ended')
        : 'open';
      const lastWin = won ? m.winners[won - 1] : null;
      return {
        state, end, now: t, count, cur, stages, winners: m.winners.slice(), full, pointsAt: payAt,
        justWon: lastWin && t - lastWin.at < 3 * DAY ? lastWin : null,
        totalPool: D.stages.reduce((a, b) => a + b.prize, 0),
        awarded: m.winners.reduce((a, b) => a + b.prize, 0),
        campaigns: D.campaigns.filter(c => c.enabled !== false).map(c => ({ id: c.id, name: c.name, zh: c.zh, kind: c.kind, what: c.what }))
      };
    },
    // Stage being judged: the earliest reached stage without a winner; otherwise the stage collecting posts.
    async dysJudgeStage(st) { st = st || await API.dysStatus(); return st.stages.find(x => x.status === 'hit' || x.status === 'reached' || x.status === 'verifying') || (st.cur >= 0 ? st.stages[st.cur] : null); },
    // Eligible to win a stage: the OLDEST approved posts up to that stage's target (Irene, 30 Dec), past winners left out.
    async dysLeaders(stage) {
      const m = (await S.get('meta', 'dysStages')) || { winners: [] };
      const sg = stage || await API.dysJudgeStage(), target = sg && !sg.grand ? sg.target : Infinity;   // grand prize: all posts
      const pool = (await S.list('entries', { campaign: 'A' })).filter(e => e.status === 'approved').sort((a, b) => (a.submittedAt || 0) - (b.submittedAt || 0)).slice(0, target);
      const out = new Set(m.winners.map(w => w.playerId + '|' + w.entryId));
      return pool.filter(e => !out.has(e.playerId + '|' + e._id) && !m.winners.some(w => w.playerId === e.playerId && e.playerId !== 'seed')).sort(rankSort);
    },
    // Rank of one entry among the eligible entries of the active stage (0 = not ranked).
    async dysMyRank(entryId) { const l = await API.dysLeaders(); const i = l.findIndex(e => e._id === entryId); return i < 0 ? 0 : i + 1; },
    // Admin step 1: target reached -> AC starts checking (likes, tags, AC clothing).
    async dysStageVerify() {
      const c = await API.dysJudgeStage();
      if (!c || !(c.status === 'reached' || (C.testMode && c.status === 'hit'))) return { error: c && c.status === 'hit' ? 'Likes are still counting. The winner is announced 3 days after the stage ends.' : 'This stage has not reached its target yet.' };
      const m = (await S.get('meta', 'dysStages')) || { winners: [] };
      m.verifying = c.n; await put('meta', 'dysStages', m);
      return { ok: true };
    },
    // Admin step 2: announce. Winner = top eligible entry at this moment
    // (counts frozen into the winner record). Points go to the winner.
    async dysStageAnnounce() {
      const c = await API.dysJudgeStage();
      if (!c || c.status !== 'verifying') return { error: 'Verify the stage first.' };
      const top = (await API.dysLeaders(c))[0];
      if (!top) return { error: 'No eligible entry.' };
      const m = (await S.get('meta', 'dysStages')) || { winners: [] };
      const w = { stage: c.n, prize: c.prize, entryId: top._id, playerId: top.playerId, name: top.name, media: top.media, platform: top.platform, link: top.link, likes: top.likes, comments: top.comments, shares: top.shares, at: now(), sample: !!top.seed };
      m.winners.push(w); m.verifying = null; await put('meta', 'dysStages', m);
      // Points are credited on 23 Feb (Irene, 30 Dec): pending until then.
      if (top.playerId !== 'seed') await addLedger(top.playerId, c.prize, 'Dress Your Story · Stage ' + c.n + ' winner', now() >= Date.parse(C.dys.pointsAt) ? 'credited' : 'pending');
      return { winner: w };
    },
    // App heart = a cheer only. It is NOT counted for winning.
    async dysCheer(playerId, entryId) {
      const e = await S.get('entries', entryId);
      if (!e) return null;
      const i = e.cheers.indexOf(playerId);
      if (i >= 0) e.cheers.splice(i, 1); else e.cheers.push(playerId);
      await put('entries', entryId, e);
      return e;
    },
    // Like sync. likeSource 'test' adds random likes here. In production this
    // is a scheduled job (e.g. hourly) that reads each approved post's likes,
    // comments and shares from Meta (Facebook/Instagram), like the fashion-show
    // "campaign-social" function. Other platforms: team enters counts (dysSetCounts).
    async dysSyncLikes() {
      if (C.dys.likeSource !== 'test') return { skipped: true };
      const es = (await S.list('entries')).filter(e => e.status === 'approved' && C.dys.autoSyncPlatforms.includes(e.platform));
      for (const e of es) {
        e.likes += Math.floor(Math.random() * 7); e.comments += Math.floor(Math.random() * 3); e.shares += Math.random() < .3 ? 1 : 0;
        e.syncedAt = now(); e.source = 'auto'; await put('entries', e._id, e);
      }
      await put('meta', 'dysSync', { at: now(), updated: es.length });
      return { updated: es.length };
    },
    // Admin fallback: type the counts in by hand.
    async dysSetCounts(entryId, likes, comments, shares) {
      const e = await S.get('entries', entryId);
      if (!e) return null;
      Object.assign(e, { likes: +likes || 0, comments: +comments || 0, shares: +shares || 0, syncedAt: now(), source: 'manual' });
      await put('entries', entryId, e);
      return e;
    },
    // Admin: approve or reject an entry after checking the post (tags, hashtags, AC clothing).
    async dysReview(entryId, ok, note) {
      const e = await S.get('entries', entryId);
      if (!e) return null;
      e.status = ok ? 'approved' : 'rejected'; e.note = note || ''; e.reviewedAt = now();
      await put('entries', entryId, e);
      return e;
    },

    async points(playerId) {
      const l = (await S.list('ledger', { playerId })).sort((a, b) => b.at - a.at);
      return {
        items: l,
        credited: l.filter(x => x.status === 'credited').reduce((a, b) => a + b.pts, 0),
        pending: l.filter(x => x.status === 'pending').reduce((a, b) => a + b.pts, 0)
      };
    },

    // ================= Grand Prosperity Challenge =================
    // Open voting version (Irene, 29 Dec 17:40). Phases change by date (and by the preview switch in test mode):
    //  before · open (wishes + votes) · openhide (last 3 days, counts hidden) · verify (23 Feb, before results) · result
    gpcPhase() {
      const pv = gpcPrev();
      if (C.testMode && pv.phase) return pv.phase;
      const t = now(), G = C.gpc, d = x => Date.parse(x);
      if (t < d(C.campaignStart)) return 'before';
      if (t < d(G.hideVotesFrom)) return 'open';
      if (t <= d(G.submitEnd)) return 'openhide';
      if (t < d(G.announceAt)) return 'verify';
      return 'result';
    },
    gpcPreview() { return gpcPrev(); },
    gpcSetPreview(o) { const v = Object.assign(gpcPrev(), o); try { localStorage.setItem('cny_gpc_preview', JSON.stringify(v)); } catch (e) {} return v; },
    // Unlocked when all 3 Lucky Angpau stages are done (verified AC member).
    gpcEligible(p) {
      const pv = gpcPrev();
      if (C.testMode && pv.elig === 'yes') return !!p;
      if (C.testMode && pv.elig === 'no') return false;
      return !!(p && p.kind === 'member' && p.stagesCredited >= C.lucky.stages.length);
    },
    async gpcMyWish(playerId) { return playerId ? S.get('wishes', 'w_' + playerId) : null; },
    // anon = true: no name on the wall. Otherwise the wall shows the AC account name.
    async gpcSubmit(playerId, text, anon) {
      const p = await S.get('players', playerId);
      if (!p || p.kind !== 'member') return { error: 'Please sign in with your AC account.' };
      const ph = API.gpcPhase();
      if (ph !== 'open' && ph !== 'openhide') return { error: 'Wish submissions are closed.' };
      if (!API.gpcEligible(p)) return { error: 'Finish all 3 Lucky Angpau stages to unlock the challenge.' };
      // Final list (30 Dec): a wish that was not approved can be corrected and sent again before the deadline,
      // unless AC marked it as fraud or abuse (w.abuse). Approved or pending wishes can't be changed.
      const old = await S.get('wishes', 'w_' + playerId);
      if (old && old.status !== 'rejected') return { error: 'You have already sent your wish.' };
      if (old && old.abuse) return { error: 'This wish was removed for breaking the rules and can\'t be sent again.' };
      const t = String(text || '').trim(), n = Array.from(t).length;
      if (!n) return { error: 'Please write your wish first.' };
      if (n > C.gpc.maxChars) return { error: 'Please keep it under 300 characters.' };
      if (/(\+?6?01\d[\s-]?\d{3,4}[\s-]?\d{4})|@[a-z0-9_.]{3,}|https?:\/\/|www\./i.test(t)) return { error: 'Please leave out phone numbers, usernames and links.' };
      const all = await S.list('wishes');
      const ref = String(C.gpc.sampleTotal + 1 + all.length).padStart(4, '0');
      return put('wishes', 'w_' + playerId, { playerId, text: t, ref: old ? old.ref : ref, anon: !!anon, name: p.name, status: 'review', at: now(), resent: old ? (old.resent || 0) + 1 : 0 });
    },
    // The wall: approved wishes only. name = null when the member chose anonymous.
    // Final list (30 Dec): the public wall never exposes who wrote a wish (only "mine" for the viewer),
    // and from hideVotesFrom until the announcement it carries NO vote counts (votes: null).
    async gpcWall(viewerId) {
      const raw = await wallRaw(), ph = API.gpcPhase(), hidden = ph === 'openhide' || ph === 'verify';
      return { total: raw.total, hidden, wishes: raw.wishes.map(w => ({ ref: w.ref, text: w.text, name: w.name, at: w.at, votes: hidden ? null : w.votes, mine: viewerId && w.playerId === viewerId ? viewerId : null })) };
    },
    // A vote saved by the older Top 5 version has fids (finalist ids) and no refs: start it fresh.
    async gpcMyVote(playerId) { const v = playerId ? await S.get('votes', playerId) : null; return v ? Object.assign({}, v, { refs: Array.isArray(v.refs) ? v.refs.slice() : [], at: Array.isArray(v.refs) && Array.isArray(v.at) ? v.at.slice() : [] }) : null; },
    // 5 free votes per verified AC account, 1 per wish, not for your own wish. Can't be taken back.
    async gpcVote(playerId, refs) {
      const p = await S.get('players', playerId);
      if (!p || p.kind !== 'member') return { error: 'Please sign in with your AC account to vote.' };
      const ph = API.gpcPhase();
      if (ph !== 'open' && ph !== 'openhide') return { error: 'Voting has closed.' };
      refs = [...new Set([].concat(refs || []))];
      const wall = (await wallRaw()).wishes;
      if (!refs.length || !refs.every(r => wall.some(w => w.ref === r))) return { error: 'Please pick a wish.' };
      if (refs.some(r => (wall.find(w => w.ref === r) || {}).playerId === playerId)) return { error: 'You can\'t vote for your own wish.' };
      const v0 = await API.gpcMyVote(playerId), v = v0 ? { playerId, refs: v0.refs, at: v0.at } : { playerId, refs: [], at: [] }, max = C.gpc.votesPerAccount;
      if (refs.some(r => v.refs.includes(r))) return { error: 'You have already voted for this wish.' };
      if (v.refs.length + refs.length > max) return { error: 'Each account has ' + max + ' votes.' + (max - v.refs.length > 0 ? ' You have ' + (max - v.refs.length) + ' left.' : ' You have used them all.') };
      v.refs = v.refs.concat(refs); v.at = v.at.concat(refs.map(() => now()));
      return put('votes', playerId, v);
    },
    // Winner = most valid votes. Ties (Irene, 30 Dec): every wish with the top count wins the full prize; the page shows them all.
    // Final list (30 Dec): only shown once announced. Disqualified wishes (dq) are left out, so the next
    // highest wins with the same tie rule. If no wish has a valid vote, there is no winner.
    async gpcResults() {
      if (API.gpcPhase() !== 'result') return [];
      return (await wallRaw()).wishes.filter(w => !w.dq).sort((a, b) => b.votes - a.votes || a.at - b.at).map(w => ({ ref: w.ref, text: w.text, name: w.name, votes: w.votes, at: w.at }));
    },

    // ================= test tools (not part of the real backend) =================
    async testAdvance(ms) { await ensureClock(); offset += ms; await put('meta', 'clock', { offset }); },
    async testClockToStart() { offset = Date.parse(C.testClockStart) - Date.now(); clockSaved = true; await put('meta', 'clock', { offset }); },
    async testMembers() { return (await S.list('members')).sort((a, b) => b.createdAt - a.createdAt); },
    async testGuests() {
      const gs = (await S.list('players', { kind: 'guest' })).sort((a, b) => b.createdAt - a.createdAt);
      for (const g of gs) { const s = await S.get('players', g.ref); g.refName = s ? s.name : ''; }
      return gs;
    },
    async testAddExisting(phone, name) {
      const p = normPhone(phone);
      if (!p) return { error: 'Invalid phone.' };
      if (await S.get('members', p)) return { error: 'Already a member.' };
      await put('members', p, { phone: p, name: name || 'Existing member', code: null, playerId: null, source: 'existing AC member (test)', createdAt: now() });
      return { ok: true };
    },
    async testDysSeed(n) { return testSeedA(n, 0); },
    async testDysSeedOld(n) {
      const names = ['Amy Lim', 'Mei Ling', 'Siti Aisyah', 'Joanne Tan', 'Priya Nair', 'Grace Wong', 'Nurul Huda', 'Vivian Chong', 'Rachel Ho', 'Kelly Teh', 'Aileen Lee', 'Fiona Yap'];
      const real = ['cny-1', 'cny-3', 'cny-6', 'cny-7', 'cny-9', 'cny-2', 'cny-5'], ai = ['tpl1', 'tpl2', 'tpl3', 'tpl4', 'tpl5', 'tpl6', 'tpl7', 'tpl8', 'tpl11', 'tpl12', 'dys-ai'];
      const plats = ['https://www.instagram.com/p/', 'https://www.facebook.com/share/p/', 'https://www.threads.net/@ac/post/', 'https://www.tiktok.com/@ac/video/'];
      for (let i = 0; i < n; i++) {
        const camp = i % 2 ? 'B' : 'A', id = 'e_seed' + rid('') + '_' + camp, nm = names[i % names.length];
        const link = plats[i % plats.length] + rid('x');
        await put('entries', id, { playerId: 'seed', name: nm, campaign: camp, link, platform: platformOf(link), opener: i % 6, story: C.dys.openers[i % 6][2],
          media: 'img/' + (camp === 'A' ? real[i % real.length] : ai[i % ai.length]) + '.jpg', status: 'approved', likes: Math.floor(Math.random() * 60), comments: Math.floor(Math.random() * 12), shares: Math.floor(Math.random() * 6), cheers: [], submittedAt: now() - i * 3600000, seed: true });
      }
    },
    // Test scenarios for the prize challenge. Sample data only (marked seed).
    // gal = sample posts with 10+ likes in the gallery; low = sample entries under 10 likes;
    // user = what happens to the signed-in tester's own entry.
    // Lucky Angpau extension scenarios for the preview (Irene, 30 Dec). Rebuilds the signed-in member's angpau.
    async testLuckyScenario(key, playerId) {
      const p = await S.get('players', playerId); if (!p) return;
      const T = s => Date.parse(s + '+08:00');
      const SC = {           // luckyAt, clock, counted besties (times), extension
        x1: { at: '2027-01-20T10:00:00', clock: '2027-01-22T10:00:00', c: [] },
        x2: { at: '2027-01-20T10:00:00', clock: '2027-01-24T10:00:00', c: ['2027-01-20T15:00:00', '2027-01-22T12:00:00'] },
        x3: { at: '2027-01-20T10:00:00', clock: '2027-01-26T10:00:00', c: ['2027-01-20T15:00:00', '2027-01-22T12:00:00', '2027-01-23T09:00:00', '2027-01-24T11:00:00', '2027-01-25T16:00:00'] },
        xr: { at: '2027-01-20T10:00:00', clock: '2027-01-22T12:00:00', c: [], ext: '2027-01-22T10:00:00' },
        xc: { at: '2027-02-14T10:00:00', clock: '2027-02-19T10:00:00', c: [] },
        xp: { at: '2027-01-20T10:00:00', clock: '2027-01-29T10:00:00', c: ['2027-01-20T15:00:00', '2027-01-22T12:00:00'], ext: '2027-01-24T10:00:00' },
        xe: { at: '2027-02-14T10:00:00', clock: '2027-02-23T09:00:00', c: ['2027-02-14T13:00:00'] }
      }[key];
      if (!SC) return;
      offset = T(SC.clock) - Date.now(); clockSaved = true; await put('meta', 'clock', { offset });
      for (const r of await S.list('referrals', { sharerId: playerId })) await S.del('referrals', r._id);
      for (const l of await S.list('ledger', { playerId })) if (/^Lucky Angpau/.test(l.reason)) await S.del('ledger', l._id);
      const names = ['Amy Lim', 'Mei Ling', 'Joanne Tan', 'Grace Wong', 'Vivian Chong', 'Rachel Ho'];
      for (let i = 0; i < SC.c.length; i++) { const t = T(SC.c[i]); await put('referrals', 'g_lx' + i + playerId, { sharerId: playerId, guestId: 'g_lx' + i + playerId, openedAt: t - 3600000, status: 'joined', counted: true, countedAt: t, signupAt: t, name: names[i], phoneMasked: '+60 1' + i + '-*** 00' + (10 + i) }); }
      p.luckyAt = T(SC.at); p.surpriseAt = p.surpriseAt || p.luckyAt; p.stagesCredited = 0; p.closed = false;
      p.extAt = SC.ext ? T(SC.ext) : null; p.extFrom = SC.ext ? evalLucky(Object.assign({}, p, { extAt: null }), await S.list('referrals', { sharerId: playerId })).done : 0;
      await put('players', playerId, p);
      return API.refreshLucky(playerId);
    },
    async testDysScenario(key, playerId) {
      const SC = {
        s1:   { at: '2027-01-20T12:00', n: 6,   w: 0, gal: 4, low: 2 },
        s1r:  { at: '2027-01-23T12:00', n: 27,  w: 0 },
        s1v:  { at: '2027-01-25T10:00', n: 27,  w: 0, verify: true },
        w1:   { at: '2027-01-25T12:00', n: 31,  w: 1 },
        s2x:  { at: '2027-02-03T12:00', n: 43,  w: 1 },   // Stage 2 · 43/50 (no extensions any more)
        s4:   { at: '2027-02-12T12:00', n: 92,  w: 3 },
        s5:   { at: '2027-02-18T12:00', n: 180, w: 4 },
        s5r:  { at: '2027-02-20T12:00', n: 206, w: 4 },
        s5v:  { at: '2027-02-23T10:00', n: 212, w: 4, verify: true },
        all:  { at: '2027-02-23T12:00', n: 212, w: 5 },
        end:  { at: '2027-02-23T09:00', n: 95,  w: 3 },
        // signed-in tester's own entry (Stage 4 state)
        u0:   { at: '2027-02-12T12:00', n: 92, w: 3, user: 'none' },
        u1:   { at: '2027-02-12T12:00', n: 92, w: 3, user: 'review' },
        u2:   { at: '2027-02-12T12:00', n: 92, w: 3, user: 'low' },
        u3:   { at: '2027-02-12T12:00', n: 92, w: 3, user: 'in' },
        u4:   { at: '2027-02-12T12:00', n: 92, w: 3, user: 'won' },
        // gallery sizes
        g12:  { at: '2027-01-30T12:00', n: 40,  w: 1, gal: 12, low: 6 },
        g16:  { at: '2027-01-30T12:00', n: 40,  w: 1, gal: 16, low: 6 },
        g25:  { at: '2027-02-03T12:00', n: 43,  w: 1, gal: 25, low: 6 },
        g68:  { at: '2027-02-12T12:00', n: 92,  w: 3, gal: 68, low: 10 },
        g200: { at: '2027-02-20T12:00', n: 206, w: 4, gal: 200, low: 6 }
      }[key];
      if (!SC) return;
      const gal = SC.gal != null ? SC.gal : 12, low = SC.low != null ? SC.low : 0;
      for (const e of await S.list('entries')) if (e.seed) await S.del('entries', e._id);
      offset = Date.parse(SC.at + ':00+08:00') - Date.now(); clockSaved = true; await put('meta', 'clock', { offset });
      await testSeedA(gal, low);
      // tester's own entry
      const myId = playerId ? 'e_' + playerId + '_A' : null;
      if (myId && SC.user) {
        const p = await S.get('players', playerId);
        if (SC.user === 'none') await S.del('entries', myId);
        else await put('entries', myId, { playerId, name: p ? p.name : 'Me', campaign: 'A', link: 'https://www.instagram.com/p/MYPOST' + rid(''), platform: 'Instagram', opener: 4, story: C.dys.openers[4][2], media: 'img/cny-9.jpg',
          status: SC.user === 'review' ? 'review' : 'approved', likes: SC.user === 'low' || SC.user === 'review' ? 6 : SC.user === 'won' ? 999 : 55, comments: SC.user === 'low' ? 1 : 9, shares: SC.user === 'low' ? 0 : 3, cheers: [], submittedAt: now() - 5 * DAY, syncedAt: now() - 2 * 3600000, source: 'auto' });
      }
      const mineOk = myId ? (await S.get('entries', myId)) : null;
      const real = gal + low + (mineOk && mineOk.status === 'approved' ? 1 : 0);
      await put('meta', 'dysExtra', { n: Math.max(0, SC.n - real) });
      // winners: highest sample posts at the time (the tester wins stage 2 in u4)
      const seeds = (await S.list('entries', { campaign: 'A' })).filter(e => e.seed && e.likes >= C.dys.galleryMinLikes).sort(rankSort);
      const pool = seeds.slice(0, SC.w + 1);
      const order = [];
      for (let i = 0; i < SC.w; i++) order.push(SC.user === 'won' && i === 1 ? mineOk : pool.shift());
      // Auto-unlock times: won stages ended every 6 days from 21 Jan; a reached stage without a winner ended
      // 1 day ago (3.5 days ago when verifying, so its 3 likes-counting days are over).
      const t0 = Date.parse(C.campaignStart), reached = {};
      C.dys.stages.forEach((st, k) => { if (SC.n >= st.target) reached[st.n] = k < SC.w ? Math.min(now() - 4 * DAY, t0 + (k * 6 + 3) * DAY) : now() - (SC.verify ? 3.5 : 1) * DAY; });
      const winners = order.map((e, i) => { const st = C.dys.stages[i];
        return { stage: st.n, prize: st.prize, entryId: e._id, playerId: e.playerId, name: e.name, media: e.media, platform: e.platform, link: e.link, likes: e.likes, comments: e.comments, shares: e.shares, at: Math.min(now() - 3600000, reached[st.n] + 3 * DAY), sample: true }; });
      await put('meta', 'dysStages', { winners, reached, verifying: SC.verify ? C.dys.stages[SC.w].n : null });
      await put('meta', 'dysSync', { at: now() - 3600000 * 2, updated: gal });
    },
    async testDysApproveAll() { for (const e of await S.list('entries')) if (e.status === 'review') { e.status = 'approved'; e.reviewedAt = now(); await put('entries', e._id, e); } },
    async testDysLikes(playerId, n) { for (const e of await S.list('entries', { playerId })) { e.likes += n; await put('entries', e._id, e); } },
    async testDysFill() {   // add enough approved sample entries to reach both minimums
      for (const c of C.dys.campaigns) {
        const have = (await S.list('entries', { campaign: c.id })).filter(e => e.status === 'approved').length;
        for (let i = have; i < c.minEntries; i++) await put('entries', 'e_fill' + rid('') + '_' + c.id, { playerId: 'seed', name: 'Member ' + (i + 1), campaign: c.id, link: 'https://www.instagram.com/p/' + rid('f'), platform: 'Instagram', opener: i % 6, story: '', media: null, status: 'approved', likes: Math.floor(Math.random() * 9), comments: 0, shares: 0, cheers: [], submittedAt: now(), seed: true });
      }
    },
    // Demo account that has finished all 3 Lucky Angpau stages (6 besties counted), so the
    // challenge is unlocked for real. Each call starts it fresh: no wish, no votes.
    async testGpcDemo(deviceId) {
      await ensureClock();
      const ph = '60128880288', t0 = now() - 4 * DAY;
      const old = await S.get('members', ph);
      if (old && old.playerId) {
        for (const r of await S.list('referrals', { sharerId: old.playerId })) await S.del('referrals', r._id);
        for (const l of await S.list('ledger', { playerId: old.playerId })) await S.del('ledger', l._id);
        await S.del('wishes', 'w_' + old.playerId); await S.del('votes', old.playerId); await S.del('players', old.playerId);
      }
      const id = rid('p_'), code = 'demo' + (1000 + Math.floor(Math.random() * 9000));
      await put('players', id, blankPlayer({ name: 'Demo Member', phone: ph, code, deviceId, createdAt: t0,
        shakes: [{ n: 1, pts: 0, bless: 0, at: t0 }, { n: 2, pts: 1688, bless: null, at: t0 }, { n: 3, pts: 0, bless: 2, at: t0 }], win: 1688,
        surpriseAt: t0, luckyAt: t0, stagesCredited: 3 }));
      await put('members', ph, { phone: ph, name: 'Demo Member', code, playerId: id, source: 'demo: 3 stages done', createdAt: t0 });
      const names = ['Amy Lim', 'Mei Ling', 'Joanne Tan', 'Grace Wong', 'Vivian Chong', 'Rachel Ho'], at = [0.1, 1.2, 1.4, 2.6, 2.8, 3.2];
      for (let i = 0; i < 6; i++) await put('referrals', 'g_demo' + i + id, { sharerId: id, guestId: 'g_demo' + i + id, openedAt: t0 + at[i] * DAY - 3600000, status: 'joined', counted: true, countedAt: t0 + at[i] * DAY, signupAt: t0 + at[i] * DAY, name: names[i], phoneMasked: '+60 1' + i + '-*** 00' + (10 + i) });
      await addLedger(id, 1688, 'Shake prize', 'credited');
      for (let k = 0; k < 3; k++) await addLedger(id, C.lucky.stages[k].pts, 'Lucky Angpau · Stage ' + (k + 1), 'credited');
      await put('devices', deviceId, { phone: ph, guestId: null, at: now() });
      return { playerId: id };
    },
    async testGpcApprove(playerId) { const w = await S.get('wishes', 'w_' + playerId); if (w) { w.status = 'approved'; await put('wishes', w._id, w); } return w; },
    async testGpcReject(playerId) { const w = await S.get('wishes', 'w_' + playerId); if (w) { w.status = 'rejected'; w.note = 'please remove the phone number'; await put('wishes', w._id, w); } return w; },
    async testGpcDelWish(playerId) { await S.del('wishes', 'w_' + playerId); },
    async testGpcDelVote(playerId) { await S.del('votes', playerId); },
    async testResetAll() {
      for (const c of window.CNYStore.COLS) {
        for (const d of await S.list(c)) if (d._id) await S.del(c, d._id);
      }
      offset = Date.parse(C.testClockStart) - Date.now(); clockSaved = false;
    },
    storageKind() { return S ? S.kind : ''; }
  };

  window.CNYAPI = API;
})();
