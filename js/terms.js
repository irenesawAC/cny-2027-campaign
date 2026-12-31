/*
 * AC CNY 2027 · Master Terms & Conditions (EN + 简体中文).
 * One source for the #terms page, the Bingo rules, the Dress Your Story rules
 * and the Wish Wall rules. Built from Irene's final execution list (30 Dec 2026).
 * Irene's answers (30 Dec 21:34): 23 Feb 5 PM for all winners, Malaysia 18+, staff can't win, disputes via Messenger. 22:03: support moved to AC's WhatsApp.
 */
(function () {
  const C = window.CNY_CONFIG, D = C.dys, G = C.gpc, L = C.lucky, B = C.bingo;
  const f = n => Number(n).toLocaleString('en-US');
  const S = D.stages;
  // Irene 30 Dec 22:03: support is AC's WhatsApp (replaces Facebook Messenger).
  const supportURL = 'https://api.whatsapp.com/send?phone=60128399289';
  const supportEN = 'AC on WhatsApp (+60 12-839 9289)';
  const supportZH = ' AC 的 WhatsApp（+60 12-839 9289）';

  const SECTIONS = {
    general: ['General · 一般条款', [
      ['The campaign is run by Ample Couture Sdn. Bhd. ("AC").', '本活动由 Ample Couture Sdn. Bhd.（“AC”）主办。'],
      ['It runs from 18 Jan 2027, 12:00 AM, to 22 Feb 2027, 11:59 PM, Malaysia time (MYT). The Grand Finale and the final winner announcements are on 23 Feb 2027 at 5 PM. All times in these terms are MYT.', '活动期为 2027 年 1 月 18 日凌晨 12:00 至 2 月 22 日晚上 11:59（马来西亚时间）。总决选及最终得奖名单于 2027 年 2 月 23 日下午 5 点公布。本条款所有时间均为马来西亚时间。'],
      ['Open to Malaysian residents aged 18 and above with a verified AC account (verified phone number). AC staff and their immediate families may join but cannot win prizes.', '凡年满 18 岁、持有已验证 AC 账户（已验证手机号码）的马来西亚居民均可参加。AC 员工及其直系亲属可参加，但不能获奖。'],
      ['One account per person. Genuine family members who share a delivery address may join separately, each with their own verified account.', '每人限一个账户。同住一个收货地址的家人，只要各自拥有已验证的账户，可分别参加。'],
      ['No purchase is needed to join, except for the CNY Bingo shopping mission.', '参加活动无需消费，CNY 宾果的购物任务除外。'],
      ['Deadlines, eligibility, rewards, votes and winners are decided by AC\'s system records.', '所有截止时间、参赛资格、奖励、投票与得奖结果，以 AC 系统记录为准。']
    ]],
    shake: ['Shake Your Luck · 摇一摇', [
      ['Everyone gets 3 free shakes, once for the whole campaign. New and existing AC members can join.', '每人在整个活动期间可免费摇 3 次，仅限一轮。新旧 AC 会员均可参加。'],
      ['Exactly one of the 3 shakes wins ' + C.shake.prizes.slice(0, -1).map(p => f(p.pts)).join(', ') + ' or ' + f(C.shake.prizes[C.shake.prizes.length - 1].pts) + ' AC Points, picked at random. The other 2 shakes show a festive blessing.', '3 次中只有 1 次会随机获得 ' + C.shake.prizes.map(p => f(p.pts)).join('、') + ' AC 积分其中之一，另外 2 次为新年祝福。'],
      ['Each person can receive the shake reward only once, on any browser, device or account.', '每人只能获得一次摇一摇奖励，不论使用哪个浏览器、设备或账户。'],
      ['A guest\'s reward is saved. To collect it, sign up or log in to a verified AC account by 22 Feb 2027, 11:59 PM. Uncollected rewards lapse.', '访客获得的奖励会先保留，须在 2027 年 2 月 22 日晚上 11:59 前注册或登录已验证的 AC 账户领取，逾期作废。'],
      ['The Lucky Angpau surprise that appears after the 3 shakes is a separate reward, not a 4th shake.', '摇完 3 次后出现的幸运红包惊喜是另一项奖励，不是第 4 次摇奖。'],
      ['Missions suggested after a blessing are the AC App\'s usual Missions and follow their own rules.', '获得祝福后推荐的任务属于 AC App 现有任务，按其原有规则进行。']
    ]],
    lucky: ['Lucky Angpau · 幸运红包', [
      ['After your 3 shakes you unlock a Lucky Angpau worth up to ' + f(L.total) + ' AC Points, opened in 3 stages: Stage 1, 1 qualified new friend, ' + f(L.stages[0].pts) + ' pts; Stage 2, 2 more, ' + f(L.stages[1].pts) + ' pts; Stage 3, 3 more, ' + f(L.stages[2].pts) + ' pts (6 friends in total).', '摇完 3 次后可解锁价值最高 ' + f(L.total) + ' AC 积分的幸运红包，分 3 个阶段开启：第 1 阶段，1 位合格新朋友，' + f(L.stages[0].pts) + ' 积分；第 2 阶段，再 2 位，' + f(L.stages[1].pts) + ' 积分；第 3 阶段，再 3 位，' + f(L.stages[2].pts) + ' 积分（共 6 位）。'],
      ['A friend qualifies when they open your link, finish their shakes, download the AC App through your link and register as a NEW AC member with a verified phone number. Existing members and self-referrals don\'t count. A friend is credited to the first link they open, and is counted only once.', '朋友须通过你的链接进入、完成摇奖、经你的链接下载 AC App，并以已验证手机号码注册成为 AC 新会员，才算合格。现有会员及自己推荐自己不计算。朋友只归属于其第一次打开的链接，且只计算一次。'],
      ['Each stage lasts 2 calendar days (the unlock day is day 1) and ends at 11:59 PM on the deadline shown. Finish a stage early and the next one starts straight away. Friends beyond a stage\'s target earn nothing extra; the maximum is ' + f(L.total) + ' pts.', '每个阶段为 2 个日历天（解锁当天为第 1 天），于显示的截止日晚上 11:59 结束。提早完成可立即进入下一阶段。超出阶段目标的朋友不另计奖励，最高 ' + f(L.total) + ' 积分。'],
      ['Points are credited as soon as each stage is completed.', '每完成一个阶段，积分即时存入。'],
      ['If a stage expires, you can extend once. Each unfinished stage gets ' + L.extDaysPerStage + ' days, starting only when you confirm, and never later than 22 Feb 2027, 11:59 PM. Completed stages and their points stay. Friends already counted for the unfinished stage stay counted. A second extension is not allowed, and all stages end when the campaign ends.', '若阶段逾期，可延长一次。每个未完成阶段各获 ' + L.extDaysPerStage + ' 天，从你确认延长当天开始计算，最迟至 2027 年 2 月 22 日晚上 11:59。已完成阶段及积分保持不变，未完成阶段已计算的朋友继续有效。不可再次延长，活动结束时所有阶段同时结束。'],
      ['Finishing all 3 stages lets you send a wish to the Grand Prosperity Challenge. Everyone with a verified AC account can still read the Wish Wall and vote.', '完成全部 3 个阶段即可在新春大奖提交心愿。所有已验证 AC 账户都可以浏览心愿墙并投票。']
    ]],
    gpc: ['Grand Prosperity Challenge · 新春大奖', [
      ['Wishes and votes both close on 22 Feb 2027, 11:59 PM.', '心愿提交与投票均于 2027 年 2 月 22 日晚上 11:59 截止。'],
      ['Only members who finish all 3 Lucky Angpau stages can send a wish: 1 approved wish per account, under ' + (G.maxChars + 1) + ' characters, on the theme 如果红包里装的不是钱.', '只有完成幸运红包全部 3 个阶段的会员可以提交心愿：每个账户限 1 则获批心愿，不超过 ' + G.maxChars + ' 字，题目为「如果红包里装的不是钱」。'],
      ['Show your AC account name (the default) or post anonymously.', '可显示 AC 账户名称（默认）或选择匿名。'],
      ['Every wish is checked before it appears. A wish that is not approved can be corrected and sent again before the deadline, unless it was fraudulent or abusive. Approved wishes can\'t be edited. Wishes still waiting for approval when voting closes are not eligible, so please send early.', '每则心愿须审核后才会公开。未获批准的心愿可在截止前修改后重新提交（欺诈或恶意内容除外）。已获批准的心愿不可修改。投票截止时仍在审核中的心愿不具资格，请尽早提交。'],
      ['Each verified AC account has ' + G.votesPerAccount + ' free votes for the whole campaign, 1 per wish, to use at any time. Confirmed votes can\'t be withdrawn or changed. You can\'t vote for your own wish. No purchase or paid votes.', '每个已验证 AC 账户在整个活动期间共有 ' + G.votesPerAccount + ' 张免费票，每则心愿限投 1 票，可分次使用。投出后不能撤回或更改，不能投给自己的心愿，无需消费，也不设付费投票。'],
      ['Vote counts and rankings are hidden from 20 Feb until the winner is announced. You can still vote until 22 Feb, 11:59 PM.', '自 2 月 20 日起至公布得奖者为止，票数与排名将隐藏，2 月 22 日晚上 11:59 前仍可投票。'],
      ['Votes are checked before the announcement, and fake or duplicate accounts are removed. The wish with the most valid votes wins ' + f(G.prize) + ' AC Points. If wishes tie for the most votes, each wins the full ' + f(G.prize) + ' pts (the prize is not split). If no wish gets a valid vote, no prize is given. If a winner is disqualified, the next wish with the most valid votes wins, with the same tie rule.', '公布前会核实所有投票，虚假或重复账户将被剔除。有效票数最高的心愿获得 ' + f(G.prize) + ' AC 积分。若多则心愿票数并列最高，每则各得 ' + f(G.prize) + ' 积分（奖金不均分）。若没有心愿获得有效票，则不颁发奖项。若得奖者被取消资格，由下一则有效票数最高的心愿获奖，并适用相同的并列规则。'],
      ['The winner is announced on the Wish Wall on 23 Feb 2027 at 5 PM and contacted through the AC App. This challenge is separate from Dress Your Story, so you can win both.', '得奖者于 2027 年 2 月 23 日下午 5 点在心愿墙公布，并通过 AC App 联系。本挑战与穿出你的故事各自独立，可同时获奖。']
    ]],
    bingo: ['CNY Bingo · 新年宾果', [
      ['9 missions on a 3 × 3 card in the AC App. Every row, column and diagonal counts (8 lines). Each completed line earns ' + f(B.linePts) + ' AC Points once, up to ' + f(B.lines * B.linePts) + ' pts per account.', 'AC App 内 3 × 3 卡共 9 个任务。横、竖、斜线都算（共 8 条）。每完成一条线可获 ' + f(B.linePts) + ' AC 积分，每条只计一次，每个账户最高 ' + f(B.lines * B.linePts) + ' 积分。'],
      ['The missions: shake your 3 angpau; invite 1 qualified new AC member; check in on 3 different days; get a Dress Your Story entry approved; successfully generate a CNY look in the AC Fitting Room; post your Dress Your Story look on 2 different platforms; turn on AC App notifications (already on also counts); watch 5 different product videos for at least 10 seconds each; pay for one AC App order of at least RM40.', '任务：摇完 3 个红包；邀请 1 位合格 AC 新会员；在 3 个不同日子签到；穿出你的故事作品获批；在 AC 试衣间成功生成新年造型；把穿出你的故事造型发布到 2 个不同平台；开启 AC App 通知（已开启也算）；观看 5 个不同的产品视频，每个至少 10 秒；在 AC App 完成一笔满 RM40 的付款订单。'],
      ['Shopping mission: one order of at least RM40 after discounts, not counting shipping, paid successfully during the campaign. Delivery isn\'t needed, and orders delivered after the campaign still count. If the order is cancelled or refunded and no longer reaches RM40, the box and any line points it gave are reversed. One order can qualify only once.', '购物任务：活动期间成功付款的单笔订单，折扣后满 RM40（不含运费）。无需等待送达，活动结束后才送达的订单仍然有效。若订单取消或退款后不足 RM40，该格及其带来的连线积分将被撤回。每笔订单只能计算一次。'],
      ['Two-platform mission: submit your Dress Your Story entry with the first post, then add the post from a second platform in Bingo. AC checks it. The second link is for Bingo only: it is not a new contest entry and doesn\'t add to the community post count.', '双平台任务：先用第一个帖子提交穿出你的故事作品，再在宾果内提交第二个平台的帖子链接，由 AC 审核。第二个链接只用于宾果，不算新的参赛作品，也不计入社群帖子总数。'],
      ['A box ticks only when the AC App records the mission as done. Missions close on 22 Feb 2027, 11:59 PM. After that the card stays visible, and your ticked boxes and points are kept.', '只有 AC App 记录任务完成后才会打勾。任务于 2027 年 2 月 22 日晚上 11:59 截止，之后宾果卡仍可查看，已完成的格子与积分保留。']
    ]],
    dys: ['Dress Your Story · 穿出你的故事', [
      ['Post a photo or video in which you appear wearing real AC clothing that can be seen clearly. AI-generated outfits don\'t qualify. Get permission from everyone shown in your post. The magazine cover is optional.', '发布你本人身穿清晰可见的 AC 真实服装的照片或视频。AI 生成的服装不符合资格。帖子中出现的其他人须同意。杂志封面为自选，非必须。'],
      ['Post it publicly on Facebook, Instagram, Threads, TikTok, 小红书 or YouTube (a normal post, not a Story). Tag AC the right way (Instagram: @amplecouture on the photo; Facebook: the blue @AC - Ample Couture page tag; other platforms: @amplecouture), add ' + D.hashtags + ' and tag at least 1 friend.', '在 Facebook、Instagram、Threads、TikTok、小红书或 YouTube 公开发布（一般帖子，非限时动态）。正确标注 AC（Instagram：在照片上标注 @amplecouture；Facebook：标注蓝色的 @AC - Ample Couture 专页；其他平台：@amplecouture），加上 ' + D.hashtags + '，并标注至少 1 位朋友。'],
      ['Submit 1 post link per entry. Each account can join each category once (Just Me, Couple, Friends, Family), so up to 4 entries. Joining more than one category is optional, and a single entry can win. The same photo or post can\'t be used for more than one entry or account.', '每份作品提交 1 个帖子链接。每个账户每个类别限参加一次（自己、情侣、姐妹/朋友、家人），最多 4 份作品。参加多个类别为自选，只参加一个类别也可以获奖。同一张照片或同一个帖子不能用于多份作品或多个账户。'],
      ['AC checks every entry. Approved entries count towards the community total and appear in the Community Gallery straight away, even with 0 likes.', 'AC 会审核每份作品。获批作品即时计入社群总数并显示在社群画廊，即使 0 个赞也会显示。'],
      ['You can replace your post link within ' + D.editDays + ' days of submitting, and never after 22 Feb 2027, 11:59 PM. A new link is checked again, its likes start from 0, it stays the same entry and doesn\'t add to the count again. Entries already in a finalised stage result can\'t be changed afterwards.', '提交后 ' + D.editDays + ' 天内可更换帖子链接，2027 年 2 月 22 日晚上 11:59 后一律不能更换。新链接须重新审核，点赞从 0 开始，仍属同一份作品，不会再次计入总数。已计入已定案阶段结果的作品，事后不能更改。'],
      ['Stages unlock one at a time as the community total of approved posts grows, and the total never resets: ' + S.map(s => 'Stage ' + s.n + ', ' + s.target + ' posts, ' + f(s.prize) + ' pts').join('; ') + '. Up to 5 different winners and a maximum prize pool of ' + f(S.reduce((a, s) => a + s.prize, 0)) + ' AC Points.', '阶段随社群获批帖子总数逐一解锁，总数不会归零：' + S.map(s => '第 ' + s.n + ' 阶段，' + s.target + ' 帖，' + f(s.prize) + ' 积分').join('；') + '。最多 5 位不同得奖者，奖金池最高 ' + f(S.reduce((a, s) => a + s.prize, 0)) + ' AC 积分。'],
      ['Stages 1 to 4 end the moment their target is reached, and the next stage unlocks straight away. Each winner is picked from the first approved posts up to that target (for example the first ' + S[0].target + ' for Stage 1) and announced ' + D.announceDays + ' days later. A stage that ends in the last ' + D.announceDays + ' days is announced on 23 Feb 2027 at 5 PM. If several targets are reached close together, the winners are finalised in stage order. Earlier entries stay in the running for later stages unless their owner has already won.', '第 1 至 4 阶段在达到目标的那一刻结束，下一阶段立即解锁。各阶段得奖者从截至该目标的前几份获批帖子中选出（例如第 1 阶段为前 ' + S[0].target + ' 帖），并于 ' + D.announceDays + ' 天后公布。在最后 ' + D.announceDays + ' 天内结束的阶段，于 2027 年 2 月 23 日下午 5 点公布。若多个目标在短时间内达成，按阶段顺序定案。较早的作品继续参与之后的阶段，已得奖者除外。'],
      ['Stage 5 unlocks at ' + S[S.length - 1].target + ' approved posts, but entries stay open until 22 Feb 2027, 11:59 PM. The grand prize goes to the most-liked eligible post among all posts at the final judging cutoff, announced on 23 Feb 2027 at 5 PM. Stages not reached by the end are not awarded.', '第 5 阶段在 ' + S[S.length - 1].target + ' 帖获批时解锁，但投稿开放至 2027 年 2 月 22 日晚上 11:59。总冠军为最终评审截止时所有帖子中点赞最多的合格帖子，于 2027 年 2 月 23 日下午 5 点公布。活动结束前未达成的阶段不颁奖。'],
      ['Ranking: most valid likes; if tied, most valid comments; then most verified shares; then the earliest entry.', '排名：有效点赞最多者胜；若相同，比较有效留言数；再比较已核实的分享数；仍相同则以最早提交者为准。'],
      ['Each person can win only one Dress Your Story prize. Past winners can keep posting, and their approved posts still count towards the community targets.', '每人只能获得一次穿出你的故事奖项。已得奖者可继续投稿，其获批帖子仍计入社群目标。'],
      ['Facebook and Instagram engagement is updated automatically; other platforms are entered by the AC team. The last update time is shown. AC takes a frozen snapshot at each judging cutoff, so later likes don\'t change a result. App hearts are cheers only and don\'t count. Posts deleted or made private before verification are not eligible, and bought or fake engagement is disqualified.', 'Facebook 与 Instagram 的互动数据会自动更新，其他平台由 AC 团队录入，并显示最后更新时间。AC 会在每次评审截止时冻结数据，之后的点赞不影响结果。App 内的爱心只是打气，不计入排名。核实前被删除或设为私密的帖子不具资格，购买或虚假的互动将被取消资格。'],
      ['All Dress Your Story prize points are credited on 23 Feb 2027.', '穿出你的故事所有奖金积分于 2027 年 2 月 23 日存入。']
    ]],
    other: ['Points, fair play and support · 积分、公平与客服', [
      ['All rewards are AC Points (1,000 AC Points = RM1). They follow AC\'s usual AC Points expiry and redemption rules and can\'t be exchanged for cash or transferred.', '所有奖励均为 AC 积分（1,000 AC 积分 = RM1），按 AC 现行积分有效期与兑换规则使用，不可兑换现金或转让。'],
      ['When points are credited: the shake reward when you have a verified account, each Lucky Angpau stage when it is completed, each Bingo line when it is completed, and Dress Your Story and Grand Prosperity prizes on 23 Feb 2027 after verification.', '积分存入时间：摇一摇奖励在你拥有已验证账户时存入；幸运红包每完成一个阶段即存入；宾果每完成一条线即存入；穿出你的故事与新春大奖于 2027 年 2 月 23 日核实后存入。'],
      ['Winners are verified before prizes are credited. AC may reject an entry, cancel votes, withhold or take back rewards, or close an account for fake or duplicate accounts, self-referrals, bots, bought engagement, content that isn\'t yours or any other abuse.', '奖项存入前会核实得奖者。如发现虚假或重复账户、自我推荐、机器人、购买互动、非本人内容或其他滥用行为，AC 可拒绝作品、取消投票、扣留或收回奖励，或关闭账户。'],
      ['You confirm your post and wish are your own and that everyone shown agreed. AC may share your submitted post or wish on AC channels during and after the campaign, with credit to you (anonymous wishes stay anonymous).', '你确认帖子与心愿均为本人原创，且其中出现的人都已同意。AC 可在活动期间及之后于 AC 渠道分享你提交的帖子或心愿，并注明出处（匿名心愿保持匿名）。'],
      ['AC uses your name, phone number and entries only to run this campaign and credit your rewards, as set out in the AC Privacy Policy.', 'AC 仅为执行本活动及存入奖励而使用你的姓名、手机号码与作品，详见 AC 隐私政策。'],
      ['Questions or a reward problem? Contact ' + supportEN + ' within 7 days of the result or reward. AC will look into it and reply; AC\'s decision is final.', '如有疑问或奖励问题，请于结果公布或奖励发放后 7 天内联系' + supportZH + '。AC 会调查并回复，AC 的决定为最终决定。'],
      ['This campaign is not sponsored or run by Facebook, Instagram, Threads, TikTok, 小红书 or YouTube. AC may change these terms, or pause or end the campaign, if necessary, and will show any change on the campaign page. These terms are governed by the laws of Malaysia.', '本活动与 Facebook、Instagram、Threads、TikTok、小红书及 YouTube 无关，亦非由其赞助或主办。AC 有权在必要时修改本条款，或暂停、结束活动，任何更改将显示于活动页面。本条款受马来西亚法律管辖。']
    ]]
  };
  const ORDER = ['general', 'shake', 'lucky', 'gpc', 'bingo', 'dys', 'other'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const wa = h => h.replace(/WhatsApp ?[（(]\+60 12-839 9289[)）]/g, m => '<a href="' + supportURL + '" target="_blank" rel="noopener">' + m + '</a>');   // support number opens WhatsApp
  const section = k => '<ol class="tcl">' + SECTIONS[k][1].map(r => '<li><span>' + wa(esc(r[0])) + '</span><small class="zh">' + wa(esc(r[1])) + '</small></li>').join('') + '</ol>';
  const page = () => ORDER.map((k, i) => '<details class="tcs"' + (i ? '' : ' open') + ' id="tc-' + k + '"><summary>' + (i + 1) + '. ' + esc(SECTIONS[k][0]) + '</summary>' + section(k) + '</details>').join('');
  window.CNY_TERMS = { SECTIONS, ORDER, section, page };
})();
