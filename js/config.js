/*
 * AC CNY 2027 · campaign settings.
 * Every number, date and rule the admin may change lives here, so the
 * developer can move it into the admin panel / backend config later.
 * Values marked "ASSUMPTION" are waiting for Irene's confirmation.
 */
window.CNY_CONFIG = {
  // Test mode: shows test codes, the test-tools drawer and a test clock.
  testMode: true,
  // Test clock starts here (day 1 of the campaign) so dates look real.
  testClockStart: '2027-01-18T10:00:00+08:00',

  timeZone: 'Asia/Kuala_Lumpur',
  tzOffsetMinutes: 480,   // Malaysia, no daylight saving
  campaignStart: '2027-01-18T00:00:00+08:00',   // confirmed 30 Dec (final list)
  campaignEnd: '2027-02-22T23:59:59+08:00',     // Irene, 29 Dec: campaign 18 Jan - 22 Feb (was 28 Feb)
  drawDateLabel: '31 Mar 2027',                 // Irene, 25 Dec: draw moves to 31 March
  drawWhere: 'drawn live on Facebook',

  pointsPerRinggit: 1000,

  // --- Shake ---
  shake: {
    chances: 3,              // once per person for the whole campaign
    // Exactly ONE of the 3 shakes wins. The amount is picked by weight.
    // ASSUMPTION: equal weights (admin can change to control cost).
    prizes: [
      { pts: 888, weight: 1 },
      { pts: 1688, weight: 1 },
      { pts: 2888, weight: 1 },
      { pts: 8800, weight: 1 }
    ]
  },

  // --- Lucky Angpau (surprise after the 4th shake) ---
  lucky: {
    total: 56640,
    // needTotal = besties counted so far (1, then 2 more, then 3 more).
    // dayEnd = the stage closes at 11:59 PM on this day, counting the
    // unlock day as day 1.
    stages: [
      { needTotal: 1, dayEnd: 2, pts: 8880 },
      { needTotal: 3, dayEnd: 4, pts: 18880 },
      { needTotal: 6, dayEnd: 6, pts: 28880 }
    ],
    // One-time extension (Irene, 30 Dec, Option B; 11:21 changed to 3 days): the first unfinished stage gets 3 days from the exact
    // day the member confirms (ends 11:59 PM), each later stage 3 more.days. Never past campaignEnd.
    extDaysPerStage: 3
  },

  // When does a bestie count for the sharer?
  //  'signup'        = she downloads the app through the link, opens it and
  //                    signs up as a NEW member with her phone (ASSUMPTION, default)
  //  'download_click'= she taps the download button on the website
  bestieCountsOn: 'signup',

  // A bestie's own shake points wait until she signs up in the app.
  holdBestiePointsUntilSignup: true,

  grandDraw: { prize: 288000 },   // kept for old code paths; the prize now belongs to gpc below

  // --- Grand Prosperity Challenge (Irene, 29 Dec: replaces the lucky draw) ---
  // Irene, 29 Dec 17:40 (replaces the Top 5 version): a wish contest decided only by public votes.
  // Unlock: all 3 Lucky Angpau stages done. 1 wish per person, under 300 characters, can't be edited.
  // The member chooses to post anonymously; if not, the wish shows their AC account name.
  // Wishes appear on the CNY Wish Wall after AC screens them (final list 30 Dec: a rejected wish can be corrected and sent again unless flagged as abuse).
  // Voting runs on the Wall the whole time, 18 Jan - 22 Feb 11:59 PM: 5 votes per verified AC account,
  // 1 per wish, not for your own wish. Most valid votes wins 288,000 AC pts, announced 23 Feb. No draw, no judging.
  // Tie (Irene, 30 Dec): every wish tied on the most votes wins the full 288,000 pts.
  // Wishes are screened before showing; counts hidden 20-22 Feb; no FB Live (Irene, 30 Dec).
  gpc: {
    prize: 288000, maxChars: 299,
    votesPerAccount: 5,                          // Irene, 29 Dec 15:54: 5 votes per account, 1 per wish
    submitEnd: '2027-02-22T23:59:59+08:00',      // wishes and votes close (= campaign end)
    hideVotesFrom: '2027-02-20T00:00:00+08:00',  // Irene, 30 Dec: live counts hidden in the last 3 days, 20-22 Feb
    announceAt: '2027-02-23T17:00:00+08:00',     // Irene, 30 Dec (final list): winner shown on the site at 5 PM on 23 Feb, no FB Live
    announceLabel: '23 Feb 2027',
    // SAMPLE data for the preview. The real wall, count and votes come from the backend.
    // [ref, wish, AC name or null = anonymous, sample votes]
    sampleTotal: 1280,
    sampleWishes: [
      ['0128', '我想把健康装进红包，送给爸妈。希望他们永远有力气陪我吃饭、聊天、看世界。', 'Mei Ling', 1284],
      ['0236', '我想装进一张无限假期券，送给每天辛苦工作的自己！', null, 963],
      ['0382', '我想把勇气送给所有不够自信的女生，愿我们都能穿自己喜欢的衣服。', 'Joanne Tan', 1402],
      ['0468', '想把时光装进红包，送给妈妈，让她也能再当一次无忧无虑的小女孩。', null, 1377],
      ['0588', '装满好运送给闺蜜，希望我们今年一起变漂亮、变有钱！', 'Grace W.', 871],
      ['0668', '我想把所有没说出口的谢谢，装进红包，送给一路陪伴我的人。', null, 655],
      ['0712', '我想装一个不用加班的晚上，送给老公，让我们好好吃一顿饭。', 'Siti Aisyah', 412],
      ['0805', '想把奶奶那碗汤的味道装进去，送给今年在外地过年的弟弟。', null, 538],
      ['0921', '我想送女儿一句“慢慢来”：考不好也没关系，妈妈永远在你身后。', 'Vivian Chong', 1196],
      ['1033', 'I would fill it with one whole day of no worries, and give it to my mum, who has never taken a day off in thirty years.', 'Priya N.', 744],
      ['1107', '装一句“好久不见，我很想你”，送给好多年没联系的老同学。', null, 301],
      ['1150', '想把一场说走就走的旅行装进红包，送给刚退休的爸爸。', 'Rachel Ho', 489]
    ]
  },

  // --- CNY Bingo (in the AC App) ---
  // 3x3 card, read left to right, top to bottom. Each completed line of 3
  // (3 rows, 3 columns, 2 diagonals = 8 lines) pays linePts once.
  // auto = the system ticks it by itself:
  //   'shake'  = the 3 shakes are done
  //   'bestie' = at least 1 bestie counted for the Lucky Angpau
  //   'dys'    = a Dress Your Story entry was submitted
  // Other missions are ticked by the AC App when the member does them
  // (API.bingoMark), e.g. 'notify' when push notifications are allowed.
  // Must-have missions (Irene, 26 Dec): shake, Dress Your Story, notifications.
  // The rest is a SAMPLE, admin sets the real list.
  bingo: {
    linePts: 10000, lines: 8,
    fullCard: [],   // Irene, 26 Dec: no gifts for a full card, AC points only
    missions: [
      { id: 'shake', zh: '摇', en: 'Shake your 3 angpau', auto: 'shake' },
      { id: 'bestie', zh: '邀', en: 'Invite a bestie who joins AC', auto: 'bestie' },
      { id: 'checkin', zh: '福', en: 'Check in 3 days', how: 'Tap Check in on the Me page on 3 different days during the campaign.' },
      { id: 'dys', zh: '事', en: 'Submit a Dress Your Story entry', auto: 'dys' },   // Irene 30 Dec (final list): ticks only once the entry is APPROVED.   // Irene: done only once a post link is submitted,
      { id: 'tryon', zh: '试', en: 'Try on a CNY look', how: 'Successfully generate a try-on of any CNY piece in the AC Fitting Room.', btn: 'Open AC Fitting Room',
        steps: ['Open the AC App and go to the CNY collection, or tap ☰ › AC Fitting Room.', 'Pick any CNY piece and tap Try on on the product photo.', 'Upload your photo, choose your size and colour, then tap Generate.', 'Your try-on photo is ready, and this box ticks by itself.'] },   // developer: link btn to the Fitting Room deep link
      { id: 'share', zh: '享', en: 'Post your look on 2 platforms', how: 'Post your Dress Your Story look on 2 different social platforms, for example Instagram and Facebook. Submit your entry with the first post, then add the second post link here for AC to check. The second link is for Bingo only: it is not a new contest entry.', btn: 'Go to Dress Your Story',
        steps: ['Make your look in Dress Your Story.', 'Post it on one platform, for example Instagram.', 'Post the same look on a second platform, for example Facebook or 小红书.', 'Both posts must be public and tag @amplecouture. Paste the second post link below.'] },
      { id: 'notify', zh: '铃', en: 'Turn on AC App notifications', how: 'Allow notifications for the AC App so you never miss a stage, a live or a winner announcement. Already turned on? Open the AC App during the campaign and the box ticks by itself.' },
      { id: 'live', zh: '播', en: 'Watch 5 product videos', how: 'Watch 5 different product videos from our past lives in the AC App.', btn: 'Open Past Lives',
        steps: ['Open the AC App and tap LIVE, the centre button at the bottom.', 'Go to Past Lives and pick a live marked Video ready.', 'The live is split into a short video for each piece. Tap a piece to watch it.', 'Watch each video for at least 10 seconds. After 5 different videos, this box ticks by itself.'] },   // Irene, 29 Dec: app can't track FB live watch time; counts product clips instead. Proposal for developer: a clip counts after 10 s of playback (in-app player), each product counted once
      { id: 'buy', zh: '购', en: 'Shop RM40 in the AC App', how: 'Pay for one order of at least RM40 in the AC App during the campaign (any products). RM40 is counted after discounts and without shipping. The box ticks once payment succeeds; delivery is not needed. If the order is cancelled or refunded and no longer reaches RM40, the box and any Bingo line it completed are taken back.' }   // Irene 30 Dec (final list): ticks on successful payment, not delivery; refund/cancel reverses
    ]
  },

  // --- Dress Your Story (in the AC App) ---
  dys: {
    topPrize: 800000,
    hashtags: '#ACDressYourStory #AC新年穿出你的故事',
    tagAccount: '@amplecouture',
    // How AC must be tagged so the hourly FB/IG sync can find the post (from the fashion-show campaign-social notes, 30 Dec)
    tagIG: 'Instagram: tag @amplecouture on the photo (Tag people). A caption @mention alone can\'t be counted.',
    tagFB: 'Facebook: type @AC - Ample Couture in your post text and pick the Page so it turns blue. A "with" tag can\'t be counted.',
    tagOther: '小红书, Threads, TikTok, YouTube: tag @amplecouture. These are checked by the AC team.',
    galleryMinLikes: 0,           // Irene 30 Dec (final list): NO minimum, every approved entry shows (was 10)
                                  // (gallery only: an approved entry counts for the stages from day 1)
    // --- Community Prize Challenge · 全民解锁大奖 (Irene, 28 Dec; replaces the
    // old "extend + 10% bigger" rule). One stage at a time, smallest prize first.
    // Entries are counted in total (never reset). When a stage's target is
    // reached, AC verifies and announces ONE winner (most likes on the post,
    // ties: comments, then shares), then the next stage starts. A stage that
    // misses its planned week simply continues. Each person can win once.
    // AUTO-UNLOCK (Irene, 30 Dec, replaces stage deadlines): a stage ends the moment the total approved posts
    // reach its target, and the next stage unlocks straight away. Each stage winner is announced 3 days after
    // that stage ends (likes count until then), chosen from the OLDEST approved posts up to that target
    // (Stage 1: first 25 posts, Stage 2: first 50, and so on; Irene confirmed 30 Dec). A stage ending in the last
    // 3 days is announced on 23 Feb. Stage 5 (grand): entries stay open after 200 posts until 22 Feb 11:59 PM; the
    // winner is the most-liked post among ALL posts at the campaign end, announced 23 Feb. No repeat winners.
    // All prize points are credited on pointsAt (23 Feb). Stages not reached by the campaign end stay unawarded.
    stages: [
      { n: 1, label: 'Stage 1', short: 'S1', target: 25,  prize: 100000 },
      { n: 2, label: 'Stage 2', short: 'S2', target: 50,  prize: 200000 },
      { n: 3, label: 'Stage 3', short: 'S3', target: 80,  prize: 300000 },
      { n: 4, label: 'Stage 4', short: 'S4', target: 110, prize: 500000 },
      { n: 5, label: 'Stage 5', short: 'S5', target: 200, prize: 800000, grand: true }
    ],
    announceDays: 3,                               // winner announced 3 days after the stage ends
    pointsAt: '2027-02-23T17:00:00+08:00',         // all DYS prize points credited on 23 Feb
    latestAnnounce: '2027-02-23T17:00:00+08:00',   // Irene, 30 Dec: no announcement later than 23 Feb
    unachievedRule: 'void',       // PROPOSED: stages not reached by the deadline stay unawarded (configurable)
    finalTieRule: 'earliest',     // TO CONFIRM: if likes, comments and shares are all equal -> earlier submission wins
    minStageDays: 0,              // TO CONFIRM: minimum days a stage stays open before AC announces
    // Where like counts come from: 'test' (this sample), 'meta' (scheduled
    // job reading Facebook/Instagram, like the fashion-show campaign-social
    // function) or 'manual' (team types them in the admin page).
    likeSource: 'test',
    // Same method as the fashion-show page (campaign-social function): a
    // scheduled job every hour reads each approved post from Meta and saves
    // likes, comments, shares, the post photo and its permalink.
    //  Facebook: posts that tag the AC Page (/{page-id}/tagged, likes/comments/shares summary)
    //  Instagram: posts that tag @amplecouture (/{ig-user-id}/tags, like_count/comments_count)
    // Threads, TikTok, 小红书, YouTube: no free way to read other people's posts,
    // so the AC team types the counts in the admin page (dysSetCounts).
    autoSyncPlatforms: ['Facebook', 'Instagram'],
    syncEveryMinutes: 60,
    campaigns: [
      { id: 'A', name: 'Real Moments, Real Style', zh: '真实时刻 · 真我风格', kind: 'real', minEntries: 80,
        what: 'Your own photo or video wearing real AC clothing. Solo, couple, friends or family.',
        prizes: [800000, 500000, 300000, 200000, 100000] },
      // AI Edition is paused for CNY 2027 (Irene, 28 Dec). Kept here, switched
      // off, so it can come back in a later campaign.
      { id: 'B', enabled: false, name: 'Style It Your Way · AI Edition', zh: 'AI 穿搭 · 随你风格', kind: 'ai', minEntries: 100,
        what: 'Pick a CNY AI template and mix and match AC pieces. No face photo needed.',
        prizes: [300000, 200000, 100000] }
    ],
    openers: [
      ['My 2027 wish for myself is...', '2027年，我希望自己能够……', 'to be braver with my choices, and dress like the woman I want to become.', '更勇敢地做选择，穿成我想成为的样子。'],
      ['One thing I love about my style is...', '我最喜欢自己穿搭的一点是……', 'that I never follow the rules. Festive red with old denim, because CNY can still feel like me.', '从不跟着规则走，喜庆红配旧牛仔，过年也可以很像我。'],
      ['One thing I appreciate about us is...', '我最珍惜我们之间的一件事是……', 'how we laugh through every hard week. You are still my favourite person to dress up for.', '再难的一周我们都能笑着过，你依然是我最想为之打扮的人。'],
      ["I'm grateful to have these people in my life because...", '很庆幸生命中有你们，因为……', 'they showed up for every big and small moment this year.', '今年每一个大大小小的时刻，你们都在。'],
      ['This reunion means the most to me because...', '这次团圆对我意义最大，因为……', 'it is the first time in three years we are all at one table again.', '三年来，我们终于又围坐在同一张桌子旁。'],
      ['This year I am proud of myself for...', '今年我为自己感到骄傲，因为……', 'finally choosing myself, and this outfit is my little celebration.', '终于选择了自己，这身穿搭就是我的小小庆祝。'],
      ['Our first CNY together feels like...', '我们一起过的第一个新年，感觉就像……', 'a brand new chapter, and matching in AC made it feel official.', '全新的篇章，穿上AC情侣装，一切都变得更有仪式感。'],
      ['The little thing you do that I love most is...', '你做的小事里，我最爱的是……', 'how you always save me the last piece of nian gao, every single year.', '每一年，你总把最后一块年糕留给我。'],
      ['Our friendship started when...', '我们的友谊开始于……', 'we both wore red to the same party by accident, and laughed about it all night.', '我们不约而同穿了红色去同一个派对，笑了一整晚。'],
      ['Every CNY with you girls means...', '每年和你们一起过年，意味着……', 'endless photos, too many snacks, and outfits planned weeks ahead.', '拍不完的照片、吃不完的零食，还有提前几周就计划好的穿搭。'],
      ['No matter how busy life gets…', '无论生活有多忙……', 'we always dress up and come home for reunion dinner together.', '我们总会盛装打扮，一起回家吃团圆饭。'],
      ['My mum taught me that...', '妈妈教会我……', 'looking your best for the New Year is a way of welcoming good luck.', '新年穿得美美的，就是在迎接好运。'],
      ['One thing I\'ve overcome that I\'m proud of is...', '这一年来，我最为自己感到骄傲的是……', 'getting back on my feet after a tough year. Dressing up again is me choosing myself.', '在艰难的一年后重新站起来。重新打扮，就是我选择了自己。'],
      ['This outfit reminds me of...', '这身穿搭让我想起……', 'my grandmother\'s old photos, the ones where she always wore red for the New Year.', '外婆的旧照片，每到新年她总是穿着一身红。'],
      ['This year, I want to give myself more…', '新的一年，我想多给自己一点……', 'time to rest, and the courage to wear what makes me happy.', '休息的时间，也多一点勇气，穿上让自己开心的衣服。'],
      ['The moment I knew you were the one was...', '让我确定就是你的那一刻，是……', 'when you remembered how I like my tea on our very first date.', '第一次约会，你就记住了我喜欢怎样的茶。'],
      ['Our wish for the Year of the Goat is...', '我们的羊年愿望是……', 'more slow mornings, more trips together, and matching outfits for every reunion.', '更多慢悠悠的早晨、更多一起的旅行，每次团圆都穿情侣装。'],
      ['New year, same person, more…', '新的一年，还是同一个你，多了一点……', 'patience, more inside jokes, and still half of every last dumpling.', '耐心，多了一点默契，最后一个饺子还是一人一半。'],
      ['Because of my besties...', '因为有你们……', 'this year felt lighter, louder and a lot more fun.', '这一年变得更轻松、更热闹，也更有趣。'],
      ['Our squad\'s CNY tradition is...', '我们姐妹团的新年传统是……', 'a matching photo every year, no matter how busy life gets.', '每年一张同款合照，再忙也不缺席。'],
      ['To the friend who always shows up...', '致那个永远都在的你……', 'thank you for every late-night talk and every outfit check.', '谢谢你陪我聊过的每个深夜，帮我看过的每一套穿搭。'],
      ['Home feels special because...', '家之所以特别，是因为……', 'Mum still cooks too much and Dad still tells the same jokes.', '妈妈还是煮太多菜，爸爸还是讲同样的笑话。'],
      ['Our family photo this year means…', '今年这张全家福，记录了……', 'all three generations together, dressed up and smiling at the same time.', '三代同堂，盛装出席，难得大家同时都在笑。'],
      ['What I want my family to know is...', '我想对家人说……', 'every reunion dinner is my favourite meal of the year.', '每一顿团圆饭，都是我一年里最爱的一餐。']
    ],
    // Who is in the look. Each opener above belongs to one group (same order).
    editDays: 3,               // a post link can be changed within 3 days after it was first submitted
    // 1 post per category per person (up to 4 posts). Each person can still win only once (5 unique winners).
    whoOptions: [['me', 'Just me', '自己'], ['couple', 'Couple', '情侣'], ['friends', 'Friends', '姐妹/朋友'], ['family', 'Family', '家人']],
    openerWho: ['me', 'me', 'couple', 'friends', 'family', 'me', 'couple', 'couple', 'friends', 'friends', 'family', 'family', 'me', 'me', 'me', 'couple', 'couple', 'couple', 'friends', 'friends', 'friends', 'family', 'family', 'family']
  },

  // Where "Download the AC App" goes. The developer replaces this with the
  // real deferred deep link (App Store / Google Play) carrying ref + guest id.
  appDownloadUrl: 'https://amplecouture.com/',
  privacyUrl: 'https://amplecouture.com/policies/privacy-policy',
  appStoreUrl: 'https://apps.apple.com/my/app/ample-couture/id6819325028',
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.amplecouture.app',

  // Test OTP (real version sends an SMS).
  testOtp: '123456',

  blessings: [
    ['新年快乐', 'Happy New Year!'],
    ['万事如意', 'May everything go the way you wish.'],
    ['身体健康', 'Wishing you good health all year round.'],
    ['心想事成', 'May all your wishes come true.'],
    ['年年有余', 'Abundance, year after year.'],
    ['羊年吉祥', 'A lucky and joyful Year of the Goat.']
  ],
  // Missions offered after an empty shake (done in the AC app).
  // Each opens the AC App's Missions section. The developer replaces the
  // link with the app's deep link (e.g. acapp://missions); on a phone without
  // the app it should fall back to the store page.
  missionsLink: 'https://amplecouture.com/',
  missions: [
    ["Watch today's AC Live", '+100'],
    ['Share a post to any app', '+20 / app'],
    ["Do today's check-in", '+10']
  ]
};
