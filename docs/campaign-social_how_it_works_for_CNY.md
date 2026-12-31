# How the ac-fashion-show-2026 likes sync works (`campaign-social`)

Written 30 Dec 2026 from the live code (Edge Function `campaign-social` v10 on Supabase project `gstvnusoorehzpnfahlh`), its tables and its cron job. No token or secret is in this file.

**Short version.** One Supabase Edge Function, called every hour by pg_cron, uses one long-lived Facebook **user** token (Carine's), kept in a database row. It reads (a) Instagram posts where **@amplecouture is tagged on the photo** and (b) Facebook posts that **@mention the AC Page in the post text**, then upserts likes, comments and shares into `campaign_social_posts`. The team approves posts on the board. Only approved posts inside the contest window are ranked.

---

## 1. Meta setup

- **App:** "AC Ads Tool", App ID `1462851199198012`, in **Development mode**. Whether its app type is Business wasn't recorded; check App settings > Basic on developers.facebook.com.
- **Assets read:** Facebook Page "AC - Ample Couture" `303915139678621`, Instagram business account `amplecouture` `17841400519184907`.
- **Permissions on the token** (14 in total; the exact list shows in the Access Token Debugger). The sync needs:
  - `pages_show_list`, `pages_read_engagement`, `pages_read_user_content` (posts by other people that tag the Page)
  - `business_management`: the Page is owned by a Business. Without it `/me/accounts` came back empty, so no Page token.
  - `instagram_basic`, `instagram_manage_comments`: `/tags` and the counts on tagged media
- **App Review: none.** In Development mode, an app admin can use these permissions on Pages and IG accounts they manage without review. That is why only Carine's own token works. If the CNY site needs other people to log in, or the app has to go Live, you need Advanced Access through App Review (and likely Business Verification).
- **Not used:** Page Public Content Access. Asking for reactions or comments **on the `/tagged` list** fails with error #10 without it, so each post is read on its own instead (section 3).

## 2. Token

- **Type:** long-lived **user** token of Carine Tan. Made in Graph API Explorer under this app, then "Extend Access Token" in the Access Token Debugger. `debug_token` returned `expires_at = 0`, so the board shows "never expires".
- **Page token:** fetched fresh on every run: `GET /303915139678621?fields=access_token` with the user token.
- **Where it is stored:** not a Supabase secret and not a Vercel env. It sits in table `public.campaign_social_cfg`, row `id = 1`, column `token`. RLS is on with no policies, so only the service role can read it.
- **How it gets there:**
  1. On the board, the user pastes the token into the 「保存钥匙」 box.
  2. Vercel `/api/social` (board cookie required) passes it on to the Edge Function action `set_key`.
  3. `set_key` checks `/me`, the Page token and `debug_token`, then saves the token with `token_user` and `token_expires`.

  The board only ever shows the name and the expiry, never the token.
- **Refresh:** nothing automatic. If it stops working (password change, app removed, data access lapsed), Carine pastes a new one in the same box.
- Saved 9 Dec 2026, 20:33 MYT. The last good read was 17 Dec, 23:55 MYT.
- **Check before CNY:** even with `expires_at = 0`, a long-lived user token still has a **data access expiry** (`data_access_expires_at`, about 90 days). Look at it in the Access Token Debugger before CNY goes live. If it lapses mid-campaign, every read fails with code 190 until she logs in to Explorer again and saves a new token.

## 3. Finding posts

Meta only gives the Page posts that **tag** the brand. Posts are not searched by hashtag or by the customer's link.

| | Endpoint | What comes back |
|---|---|---|
| Instagram | `GET /17841400519184907/tags` (user token) | Media where @amplecouture is tagged **on the photo** (Tag people). Caption-only @mentions do **not** come back. Those need `mentioned_media` with a webhook, which is not built. |
| Facebook | `GET /303915139678621/tagged?fields=id,tagged_time` (Page token) | Public posts that type the Page as a **blue @mention in the text**. The "is with AC - Ample Couture" people tag and plain text do **not** come back. Tested: code 100, missing permissions. |
| Facebook, per post | `GET /{post-id}?fields=created_time,permalink_url,full_picture,message,shares,reactions.limit(0).summary(true),comments.limit(0).summary(true)` | The counts. A photo id (no underscore) is read with `created_time,link,name,reactions…,comments…`. It has no share count, which is stored as null. |

- Graph API **v26.0**. `?ids=` batching is deprecated in v26, so it makes one call per post, 6 at a time.
- **Matching a post to a customer is not done in the function.**
  - **How the board matches:** `admin.html`, `postKeys()`, compares the post link she submitted on the form:
    - IG shortcode from `/p/`, `/reel/` or `/tv/`
    - FB `pfbid…`, `story_fbid=`, `/posts/`, `/permalink/`, `fbid=`, `/videos/`, `/reel/` or `/share/x/` code
    - Her IG username against the `ig_handle` she typed
  - **FB short share links** (`facebook.com/share/p/…`) don't contain the post id, so they often don't match on their own. Some were resolved by opening them by hand.
  - **Poster names:** Facebook never returns the poster's name (`from` is hidden on user posts), so the team types it on the board (`set_who`).

## 4. Fields read, and what can't be read

- **IG:** `id, username, timestamp, media_type, media_url, thumbnail_url, permalink, like_count, comments_count, caption, shares_count`. If Meta refuses `shares_count`, it reads again without it.
- **FB:** the fields in the table above. "likes" = `reactions.summary.total_count`, so all reaction types count, not only Like.
- **Pictures:** copied once into Storage bucket `campaign-photos`, path `social/<platform>_<id>.jpg`, because Meta picture links expire within days. At most 30 new pictures per run.
- **Never readable:**
  - Stories (IG and FB)
  - Private IG accounts
  - FB posts not set to Public
  - FB posts with the "with" tag or plain text instead of a blue @mention
  - IG posts with only a caption @mention
  - If the owner hides like counts, `like_count` is missing and stored as 0.
- **Caps in the code:** 10 pages of each list, at most 150 FB posts read per run, 20 s timeout per call.

## 5. Schedule

- **Cron job:** pg_cron job `campaign-social-sync`, schedule `55 * * * *`. It does `net.http_post` to the function with `{"action":"sync"}` and no auth header (`sync` is public, `verify_jwt` is off).
- **Run gap:** the function claims a run by setting `last_sync` only when the last run is more than 50 minutes old, so extra calls are skipped. The board button 「现在读一次」 forces it with a 60 s gap. When a Best Dress entrant gives her link, it asks for a "soon" run with a 4 min gap.
- **After the deadline:** after `END` (17 Dec, 23:59:59 MYT) `sync` returns `{frozen: true}`, so the deadline ranking stays. The cron job is still scheduled and does nothing.
- **Rate limits:**
  - There is no retry or back-off.
  - Errors map to `key_expired`, `no_permission`, `rate_limited` or `meta_error`. They are saved in `campaign_social_cfg.last_error` and `last_stats`, and the next hourly run tries again.
  - One user token is one rate-limit bucket. A second campaign reading with the same token shares it.
- **Deleted or made private:** the post just stops coming back. Its row is **not** deleted or zeroed. It keeps its last counts and its status, and the team hides it on the board. There is no automatic "gone" flag.

## 6. Database and approval

- **Statuses:** new rows arrive as `status = 'new'` (board group 等你看). The board sets `'ok'` (上榜, counts) or `'hidden'` (不要的).
- **Public ranking:** the public `list` action returns only `status = 'ok'` AND `posted_at` between START and END. It orders by likes, then comments, shares and posted_at.
- **Winners:** the board sets `prize` = `grand` (one) or `cons` (up to four). The `winners` action shows them from `WIN`.
- **Other columns:**
  - `who`: poster name typed by the team
  - `gallery_slot`: homepage gallery photos refreshed hourly
  - `phone_tail`: added 18 Dec, unused
- **Keys the function uses:**
  - `SUPABASE_SERVICE_ROLE_KEY`, set by Supabase automatically.
  - Board actions need header `x-board-token`. The Vercel env `RUNWAY_BOARD_TOKEN` on the fashion show project is checked against a SHA-256 hash in the code. Or the admin PIN, also checked against a hash.

```sql
-- settings and key, one row only
create table public.campaign_social_cfg (
  id             integer primary key default 1 check (id = 1),
  token          text,          -- the Meta user token (never shown to a browser)
  token_user     text,
  token_expires  timestamptz,
  token_saved_at timestamptz,
  last_sync      timestamptz,   -- used to claim a run
  last_ok        timestamptz,
  last_error     text,
  last_stats     jsonb
);
insert into public.campaign_social_cfg (id) values (1);
alter table public.campaign_social_cfg enable row level security;   -- no policies: service role only

-- one row per post
create table public.campaign_social_posts (
  id           text primary key,                 -- 'ig:<media id>' or 'fb:<post id>'
  platform     text not null check (platform in ('ig','fb')),
  post_id      text not null,
  username     text,                             -- IG only, FB gives no name
  permalink    text,
  media_type   text,
  caption      text,
  posted_at    timestamptz,
  likes        integer not null default 0,
  comments     integer not null default 0,
  shares       integer default 0,                -- null for FB photo ids
  picture_path text,                             -- our copy in Storage
  status       text not null default 'new' check (status in ('new','ok','hidden')),
  first_seen   timestamptz not null default now(),
  synced_at    timestamptz,
  gallery_slot text unique,
  who          text,
  prize        text check (prize is null or prize in ('grand','cons')),
  phone_tail   text
);
create index campaign_social_posts_rank on public.campaign_social_posts (status, likes desc);
alter table public.campaign_social_posts enable row level security; -- no policies: service role only

-- hourly run at minute 55 (pg_cron + pg_net)
select cron.schedule(
  'campaign-social-sync',
  '55 * * * *',
  $$ select net.http_post(
       url := 'https://<project-ref>.supabase.co/functions/v1/campaign-social',
       headers := '{"content-type":"application/json"}'::jsonb,
       body := '{"action":"sync"}'::jsonb,
       timeout_milliseconds := 120000
     ) $$
);
```

## 7. Reusing it for CNY

- **Same Meta app, Page and IG account: yes.** Nothing in Meta is tied to the fashion show.
- **The token: please don't copy it.** It is Carine's own Facebook login. Every copy is another place to leak it and another place to update. Two options:
  1. **Simplest:** put the CNY function on the same Supabase project and read the token from `campaign_social_cfg` on the server (service role). There is still only one key to update.
  2. **Cleaner later:** a System User token from AC's Business Manager (needs the business admin), stored as a Supabase secret.

  Check with Carine before any new system uses her token.
- **Change for CNY:**
  - The dates: `START`, `END`, `WIN`, `KEEP_FROM`, `GALLERY_SINCE`
  - Separate tables, or a `campaign` column, so CNY posts don't mix with Own The Runway rows
  - The board hashes
  - The Storage path
- **The biggest catch is customer behaviour, not code.** During the fashion show many customers posted Stories or typed "AMPLE COUTURE" as plain text, and none of those could be counted. The CNY page must say exactly:
  - **Facebook:** type @AC - Ample Couture in the text and pick the Page (it turns blue).
  - **Instagram:** tag @amplecouture on the photo.
  - The post must be public, and a Story doesn't count.

  A name like "Dress Your **Story**" may push people to post Stories, which can't be counted.
- **If the plan is to find a `/t/<code>` link inside the post:** the lists can't be searched by text. But `message` (FB) and `caption` (IG) are returned, so you can look for the code in them. This only works for posts that also tag AC.

---

## Appendix: the Edge Function code (live v10, two hashes replaced)

Deploy with `verify_jwt` **off** (the cron call and the public page send no JWT).

```ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

// ACREATION 2026 "Own The Runway" online contest.
// Public posts that tag the brand (a photo tag of the Instagram business account, or a tag of the Facebook Page) are
// read from the Graph API with a read key saved from the board; their likes, comments and shares are kept here.
// list (public): approved posts made inside the contest window, ranked by likes, with signed picture urls.
// sync (public, runs at most once every 50 minutes; the board may force it): reads Meta and refreshes the counts.
//   Nothing changes after the deadline, so the ranking at the deadline stays.
// gallery (public): counts for the posts behind the homepage "real looks" photos (rows with a gallery_slot), refreshed by sync.
// winners (public, from WIN): the grand and consolation prizes chosen on the board, with name, likes and picture.
// admin_state / set_status / set_who / set_prize / set_key / probe: board token or PIN, same as the other campaign functions.
const ADMIN_PIN_SHA256 = '<sha256 of your admin PIN>'
const BOARD_TOKEN_SHA256 = '<sha256 of your board token>'
const GRAPH = 'https://graph.facebook.com/v26.0'
const PAGE_ID = '303915139678621'
const IG_ID = '17841400519184907'
const START = Date.parse('2026-12-10T20:00:00+08:00')
const END = Date.parse('2026-12-17T23:59:59+08:00')
// winners show on the page from announcement day
const WIN = Date.parse('2026-12-18T00:00:00+08:00')
// the homepage gallery posts were made before the contest; Instagram is read back to this date to find them
const GALLERY_SINCE = Date.parse('2026-11-25T00:00:00+08:00')
// contest posts are kept from the contest start only (the gallery posts are read on their own)
// stored from show day noon so Best Dress posts made at the venue before 8 PM can give their photo; the contest
// lists and the board still count only posts from START
const KEEP_FROM = Date.parse('2026-12-10T12:00:00+08:00')
const BUCKET = 'campaign-photos'
const AUTO_GAP_MS = 50 * 60e3
const FORCE_GAP_MS = 60e3
// a Best Dress entrant just gave her post link: read again soon so her photo can go up
const SOON_GAP_MS = 4 * 60e3
const MAX_PAGES = 10
const MAX_FB_READS = 150
const MAX_PICS = 30
const PUBLIC_URL_SECONDS = 3600
const ADMIN_URL_SECONDS = 6 * 3600

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-admin-pin, x-board-token',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

class MetaError extends Error { code: number; constructor(m: string, c: number) { super(m); this.code = c } }

// Graph error codes to a short reason for the board (never the raw message, which can be long)
function reason(e: any): string {
  const c = Number(e && e.code)
  if (c === 190 || c === 102) return 'key_expired'
  if (c === 10 || c === 200 || (c >= 200 && c < 300)) return 'no_permission'
  if (c === 4 || c === 17 || c === 32 || c === 613 || c === 80001 || c === 80002) return 'rate_limited'
  return 'meta_error'
}

async function getJson(u: string) {
  const r = await fetch(u, { signal: AbortSignal.timeout(20000) })
  const j = await r.json().catch(() => null)
  if (!r.ok || !j || j.error) throw new MetaError((j && j.error && j.error.message) || ('http ' + r.status), (j && j.error && j.error.code) || 0)
  return j
}

function graph(path: string, token: string, params: Record<string, string> = {}) {
  const u = new URL(GRAPH + '/' + path)
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v)
  u.searchParams.set('access_token', token)
  return getJson(u.toString())
}

async function pageToken(userToken: string): Promise<string> {
  const j = await graph(PAGE_ID, userToken, { fields: 'access_token' })
  if (!j.access_token) throw new MetaError('no page access', 200)
  return j.access_token
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<(R | null)[]> {
  const out: (R | null)[] = new Array(items.length).fill(null)
  let i = 0
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; try { out[k] = await fn(items[k]) } catch { out[k] = null } }
  }))
  return out
}

const num = (x: any) => { const v = Number(x); return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0 }
const clip = (s: any, n: number) => { const v = (s == null ? '' : String(s)).trim(); return v ? v.slice(0, n) : null }

type Row = Record<string, any>

// Instagram: media where the business account is photo-tagged, newest first
async function readInstagram(userToken: string, since: number, until: number): Promise<{ rows: Row[], pics: Record<string, string> }> {
  const base = 'id,username,timestamp,media_type,media_url,thumbnail_url,permalink,like_count,comments_count,caption'
  let j: any
  let withShares = true
  try { j = await graph(IG_ID + '/tags', userToken, { fields: base + ',shares_count', limit: '50' }) }
  catch (e) { if (reason(e) !== 'meta_error') throw e; withShares = false; j = await graph(IG_ID + '/tags', userToken, { fields: base, limit: '50' }) }
  const rows: Row[] = [], pics: Record<string, string> = {}
  const now = new Date().toISOString()
  for (let page = 0; ; page++) {
    const data = j.data || []
    let allOld = data.length > 0
    for (const m of data) {
      const ts = Date.parse(m.timestamp)
      if (!(ts >= since)) continue
      allOld = false
      if (ts > until) continue
      const id = 'ig:' + m.id
      rows.push({
        id, platform: 'ig', post_id: String(m.id), username: clip(m.username, 60), permalink: clip(m.permalink, 300),
        media_type: clip(m.media_type, 30), caption: clip(m.caption, 500), posted_at: new Date(ts).toISOString(),
        likes: num(m.like_count), comments: num(m.comments_count), shares: withShares ? num(m.shares_count) : 0, synced_at: now,
      })
      const pic = m.media_type === 'VIDEO' ? (m.thumbnail_url || null) : (m.media_url || m.thumbnail_url || null)
      if (pic) pics[id] = pic
    }
    if (allOld || !j.paging || !j.paging.next || page + 1 >= MAX_PAGES) break
    j = await getJson(j.paging.next)
  }
  return { rows, pics }
}

// Facebook: posts that tag the Page; the list gives ids only, each post is then read on its own for its counts
async function readFacebook(pgToken: string, since: number, until: number): Promise<{ rows: Row[], pics: Record<string, string>, tagged: number, failed: number }> {
  let j = await graph(PAGE_ID + '/tagged', pgToken, { fields: 'id,tagged_time', limit: '100' })
  const ids: string[] = []
  for (let page = 0; ; page++) {
    const data = j.data || []
    let allOld = data.length > 0
    for (const p of data) { const t = Date.parse(p.tagged_time); if (t >= since) { allOld = false; ids.push(String(p.id)) } }
    if (allOld || !j.paging || !j.paging.next || page + 1 >= MAX_PAGES) break
    j = await getJson(j.paging.next)
  }
  const uniq = [...new Set(ids)].slice(0, MAX_FB_READS)
  const got = await pool(uniq, 6, (id) => graph(id, pgToken, { fields: FB_FIELDS }))
  const rows: Row[] = [], pics: Record<string, string> = {}
  let failed = 0
  got.forEach((p: any, k) => {
    if (!p) { failed++; return }
    const r = fbRow(uniq[k], p)
    const ts = Date.parse(r.posted_at)
    if (!(ts >= since && ts <= until)) return
    rows.push(r)
    if (p.full_picture) pics[r.id] = p.full_picture
  })
  return { rows, pics, tagged: uniq.length, failed }
}

const FB_FIELDS = 'created_time,permalink_url,full_picture,message,shares,reactions.limit(0).summary(true),comments.limit(0).summary(true)'
// a photo (id without an underscore) has no shares count or message of its own; its shares are left empty, not zero
const PHOTO_FIELDS = 'created_time,link,name,reactions.limit(0).summary(true),comments.limit(0).summary(true)'
const isPhotoId = (id: string) => !String(id).includes('_')
function fbRow(postId: string, p: any): Row {
  const photo = isPhotoId(postId)
  return {
    id: 'fb:' + postId, platform: 'fb', post_id: postId, username: null, permalink: clip(p.permalink_url || p.link, 300), media_type: photo ? 'PHOTO' : null,
    caption: clip(p.message || p.name, 500), posted_at: new Date(Date.parse(p.created_time)).toISOString(),
    likes: num(p.reactions && p.reactions.summary && p.reactions.summary.total_count),
    comments: num(p.comments && p.comments.summary && p.comments.summary.total_count),
    shares: photo ? null : num(p.shares && p.shares.count), synced_at: new Date().toISOString(),
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } })

  try {
    const url = new URL(req.url)
    let body: any = {}
    if (req.method === 'POST') { try { body = await req.json() } catch { body = {} } }
    const action = body.action || url.searchParams.get('action') || 'list'

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    const pin = req.headers.get('x-admin-pin') || body.pin || ''
    const boardToken = req.headers.get('x-board-token') || ''
    const authed = (pin ? (await sha256(String(pin))) === ADMIN_PIN_SHA256 : false)
      || (boardToken ? (await sha256(String(boardToken))) === BOARD_TOKEN_SHA256 : false)

    const getCfg = async () => {
      const { data, error } = await supabase.from('campaign_social_cfg').select('*').eq('id', 1).single()
      if (error) throw error
      return data as any
    }
    // what the board may see about the key and the last run (never the key itself)
    const summary = (c: any) => ({
      has_key: !!(c && c.token), key_user: c && c.token_user, key_expires: c && c.token_expires, key_saved_at: c && c.token_saved_at,
      last_sync: c && c.last_sync, last_ok: c && c.last_ok, last_error: c && c.last_error, last_stats: c && c.last_stats,
      start: new Date(START).toISOString(), end: new Date(END).toISOString(), frozen: Date.now() > END,
      win_from: new Date(WIN).toISOString(),
    })
    const sign = async (paths: string[], seconds: number) => {
      const out: Record<string, string | null> = {}
      const uniq = [...new Set(paths.filter(Boolean))]
      if (uniq.length) {
        const { data } = await supabase.storage.from(BUCKET).createSignedUrls(uniq, seconds)
        for (const x of data ?? []) if (x.path) out[x.path] = x.error ? null : (x.signedUrl ?? null)
      }
      return out
    }

    // ---- public: the leaderboard ----
    if (action === 'list') {
      const { data, error } = await supabase.from('campaign_social_posts')
        .select('platform, username, permalink, likes, comments, shares, picture_path, posted_at')
        .eq('status', 'ok')
        .gte('posted_at', new Date(START).toISOString()).lte('posted_at', new Date(END).toISOString())
        .order('likes', { ascending: false }).order('comments', { ascending: false }).order('shares', { ascending: false })
        .order('posted_at', { ascending: true })
        .limit(60)
      if (error) throw error
      const rows = data ?? []
      const signed = await sign(rows.map((r: any) => r.picture_path), PUBLIC_URL_SECONDS)
      const c = await getCfg()
      return json({
        posts: rows.map((r: any) => ({
          platform: r.platform, username: r.platform === 'ig' ? r.username : null, permalink: r.permalink,
          likes: r.likes, comments: r.comments, shares: r.shares, url: r.picture_path ? (signed[r.picture_path] ?? null) : null,
        })),
        last_ok: c.last_ok, start: new Date(START).toISOString(), end: new Date(END).toISOString(),
      })
    }

    // ---- public: the winners, once announcement day has come ----
    if (action === 'winners') {
      if (Date.now() < WIN) return json({ winners: [], from: new Date(WIN).toISOString() })
      const { data, error } = await supabase.from('campaign_social_posts')
        .select('prize, platform, username, who, permalink, likes, picture_path')
        .not('prize', 'is', null).is('gallery_slot', null)
        .order('likes', { ascending: false }).limit(10)
      if (error) throw error
      const rows = data ?? []
      const signed = await sign(rows.map((r: any) => r.picture_path), PUBLIC_URL_SECONDS)
      return json({
        winners: rows.map((r: any) => ({
          prize: r.prize, platform: r.platform, likes: r.likes, permalink: r.permalink,
          name: r.who || (r.platform === 'ig' && r.username ? '@' + r.username : null),
          url: r.picture_path ? (signed[r.picture_path] ?? null) : null,
        })),
      })
    }

    // ---- public: counts for the homepage gallery photos ----
    if (action === 'gallery') {
      const { data, error } = await supabase.from('campaign_social_posts')
        .select('gallery_slot, platform, permalink, likes, comments, shares')
        .not('gallery_slot', 'is', null)
      if (error) throw error
      const c = await getCfg()
      return json({ items: data ?? [], last_ok: c.last_ok })
    }

    // ---- sync: anyone may poke it, it only runs when the last run is old enough ----
    if (action === 'sync') {
      if (Date.now() > END) return json({ frozen: true })
      const gap = authed && body.force ? FORCE_GAP_MS : body.soon === true ? SOON_GAP_MS : AUTO_GAP_MS
      const nowIso = new Date().toISOString()
      const cutoff = new Date(Date.now() - gap).toISOString()
      const { data: claimed, error: ce } = await supabase.from('campaign_social_cfg')
        .update({ last_sync: nowIso }).eq('id', 1)
        .or(`last_sync.is.null,last_sync.lt."${cutoff}"`)
        .select('token')
      if (ce) throw ce
      if (!claimed || !claimed.length) return json({ skipped: true })
      const userToken = claimed[0].token as string | null
      if (!userToken) {
        await supabase.from('campaign_social_cfg').update({ last_error: 'no_key' }).eq('id', 1)
        return json({ error: 'no_key', ...(authed ? summary(await getCfg()) : {}) })
      }

      const errors: string[] = []
      let rows: Row[] = [], pics: Record<string, string> = {}
      const stats: any = { ig: 0, fb: 0, fb_tagged: 0, fb_failed: 0, new: 0, pics: 0, gallery: 0 }
      const until = Math.min(Date.now(), END)
      const { data: galRows } = await supabase.from('campaign_social_posts').select('id, platform, post_id').not('gallery_slot', 'is', null)
      const gal = (galRows ?? []) as any[]
      const galIds = new Set(gal.map((r) => r.id))
      const galOut: Row[] = []
      try {
        const ig = await readInstagram(userToken, Math.min(KEEP_FROM, GALLERY_SINCE), until)
        for (const r of ig.rows) {
          if (galIds.has(r.id)) galOut.push(r)
          else if (Date.parse(r.posted_at) >= KEEP_FROM) { rows.push(r); if (ig.pics[r.id]) pics[r.id] = ig.pics[r.id] }
        }
        stats.ig = rows.length
      } catch (e) { errors.push('ig:' + reason(e)) }
      try {
        const pt = await pageToken(userToken)
        const fb = await readFacebook(pt, KEEP_FROM, until)
        // gallery posts are refreshed below by id, keeping their slot
        const fbRows = fb.rows.filter((r) => !galIds.has(r.id))
        rows = rows.concat(fbRows); Object.assign(pics, fb.pics)
        stats.fb = fbRows.length; stats.fb_tagged = fb.tagged; stats.fb_failed = fb.failed
        const fbGal = gal.filter((r) => r.platform === 'fb')
        // read with the Page key first, then with the user key; keep the reason when both fail
        const readOne = async (r: any) => {
          const fields = isPhotoId(r.post_id) ? PHOTO_FIELDS : FB_FIELDS
          try { return await graph(r.post_id, pt, { fields }) }
          catch (e1) {
            try { return await graph(r.post_id, userToken, { fields }) }
            catch (e2) { return { __err: reason(e2), __code: Number((e2 as any).code) || 0, __msg: String((e2 as any).message || '').replace(/access_token=[^&\s)"]+/g, 'access_token=x').slice(0, 140) } }
          }
        }
        const got = await pool(fbGal, 6, readOne)
        const galErr: any[] = []
        got.forEach((p: any, k) => {
          if (p && !p.__err) galOut.push(fbRow(fbGal[k].post_id, p))
          else galErr.push({ id: fbGal[k].id, ...(p || { __err: 'none' }) })
        })
        if (galErr.length) stats.gallery_errors = galErr
      } catch (e) { errors.push('fb:' + reason(e)) }
      if (galOut.length) {
        // counts only: the gallery rows keep their slot and status
        const { error: ge } = await supabase.from('campaign_social_posts').upsert(galOut, { onConflict: 'id', defaultToNull: false })
        if (!ge) stats.gallery = galOut.length
      }

      if (rows.length) {
        const ids = rows.map((r) => r.id)
        const { data: had } = await supabase.from('campaign_social_posts').select('id').in('id', ids)
        const known = new Set((had ?? []).map((r: any) => r.id))
        stats.new = ids.filter((i) => !known.has(i)).length
        const { error: ue } = await supabase.from('campaign_social_posts').upsert(rows, { onConflict: 'id', defaultToNull: false })
        if (ue) throw ue
        // keep our own copy of each picture once, Meta's picture links stop working after a few days
        const { data: noPic } = await supabase.from('campaign_social_posts').select('id, platform, post_id').in('id', ids).is('picture_path', null)
        for (const r of (noPic ?? []).slice(0, MAX_PICS) as any[]) {
          const src = pics[r.id]
          if (!src) continue
          try {
            const pr = await fetch(src, { signal: AbortSignal.timeout(15000) })
            if (!pr.ok) continue
            const type = pr.headers.get('content-type') || 'image/jpeg'
            if (!type.startsWith('image/')) continue
            const bytes = new Uint8Array(await pr.arrayBuffer())
            if (bytes.length > 8 * 1024 * 1024) continue
            const path = 'social/' + r.platform + '_' + String(r.post_id).replace(/[^0-9A-Za-z_]/g, '') + '.jpg'
            const { error: se } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: type, upsert: true })
            if (se) continue
            await supabase.from('campaign_social_posts').update({ picture_path: path }).eq('id', r.id)
            stats.pics++
          } catch { /* picture can be tried again next run */ }
        }
      }
      stats.before_start = rows.filter((r) => Date.parse(r.posted_at) < START).length
      const patch: any = { last_stats: stats, last_error: errors.length ? errors.join(' ') : null }
      if (!errors.length || rows.length) patch.last_ok = new Date().toISOString()
      await supabase.from('campaign_social_cfg').update(patch).eq('id', 1)
      return json({ ok: !errors.length, errors, stats, ...(authed ? summary(await getCfg()) : {}) })
    }

    // ---- everything below needs the board ----
    if (!authed) return json({ error: 'unauthorized' }, 401)

    const adminState = async () => {
      const { data, error } = await supabase.from('campaign_social_posts')
        .select('id, platform, username, who, prize, permalink, media_type, caption, posted_at, likes, comments, shares, picture_path, status, first_seen, synced_at')
        .is('gallery_slot', null).gte('posted_at', new Date(START).toISOString())
        .order('likes', { ascending: false }).order('posted_at', { ascending: true }).limit(500)
      if (error) throw error
      const rows = data ?? []
      const signed = await sign(rows.map((r: any) => r.picture_path), ADMIN_URL_SECONDS)
      return {
        ...summary(await getCfg()),
        posts: rows.map((r: any) => ({ ...r, url: r.picture_path ? (signed[r.picture_path] ?? null) : null })),
      }
    }

    if (action === 'admin_state') return json(await adminState())

    if (action === 'set_status') {
      const id = String(body.id || '')
      const status = String(body.status || '')
      if (!/^(ig|fb):[0-9_]+$/.test(id) || !['new', 'ok', 'hidden'].includes(status)) return json({ error: 'bad_input' }, 400)
      const { error } = await supabase.from('campaign_social_posts').update({ status }).eq('id', id)
      if (error) throw error
      return json(await adminState())
    }

    // winners: one grand prize (choosing another moves it), up to four consolation prizes; empty clears.
    // A name shown on the board can come along, kept only when the post has no name yet.
    if (action === 'set_prize') {
      const id = String(body.id || '')
      const prize = String(body.prize || '')
      if (!/^(ig|fb):[0-9_]+$/.test(id) || !['', 'grand', 'cons'].includes(prize)) return json({ error: 'bad_input' }, 400)
      if (prize === 'cons') {
        const { count } = await supabase.from('campaign_social_posts').select('id', { count: 'exact', head: true }).eq('prize', 'cons').neq('id', id)
        if ((count ?? 0) >= 4) return json({ error: 'full' }, 409)
      }
      if (prize === 'grand') await supabase.from('campaign_social_posts').update({ prize: null }).eq('prize', 'grand').neq('id', id)
      const patch: any = { prize: prize || null }
      const who = clip(String(body.who || '').replace(/[\u0000-\u001f<>]/g, ''), 60)
      if (who && prize) {
        const { data: cur } = await supabase.from('campaign_social_posts').select('who').eq('id', id).single()
        if (cur && !cur.who) patch.who = who
      }
      const { error } = await supabase.from('campaign_social_posts').update(patch).eq('id', id)
      if (error) throw error
      return json(await adminState())
    }

    // the poster's name as the team read it on the post (Facebook does not give it); empty clears it
    if (action === 'set_who') {
      const id = String(body.id || '')
      if (!/^(ig|fb):[0-9_]+$/.test(id)) return json({ error: 'bad_input' }, 400)
      const who = clip(String(body.who || '').replace(/[\u0000-\u001f<>]/g, ''), 60)
      const { error } = await supabase.from('campaign_social_posts').update({ who }).eq('id', id)
      if (error) throw error
      return json(await adminState())
    }

    if (action === 'set_key') {
      const tok = String(body.token || '').trim()
      if (tok.length < 40 || tok.length > 1000 || /\s/.test(tok)) return json({ error: 'bad_key' }, 400)
      let me: any
      try { me = await graph('me', tok, { fields: 'id,name' }) } catch (e) { return json({ error: reason(e) === 'key_expired' ? 'key_invalid' : reason(e) }, 400) }
      try { await pageToken(tok) } catch (e) { return json({ error: 'no_page' }, 400) }
      let expires: string | null = null
      try {
        const d = await graph('debug_token', tok, { input_token: tok })
        const ea = Number(d && d.data && d.data.expires_at)
        if (ea > 0) expires = new Date(ea * 1000).toISOString()
      } catch { /* expiry unknown */ }
      const { error } = await supabase.from('campaign_social_cfg').update({
        token: tok, token_user: clip(me && me.name, 80), token_expires: expires, token_saved_at: new Date().toISOString(),
        last_error: null, last_sync: null,
      }).eq('id', 1)
      if (error) throw error
      return json({ ok: true, ...(await adminState()) })
    }

    // probe: read the last 14 days without saving anything, to check the key end to end and to match the gallery photos
    if (action === 'probe') {
      const c = await getCfg()
      if (!c.token) return json({ error: 'no_key' })
      const since = Date.now() - 14 * 86400e3, until = Date.now()
      const out: any = {}
      const brief = (r: Row, pic?: string) => ({ id: r.id, username: r.username, permalink: r.permalink, posted_at: r.posted_at, likes: r.likes, comments: r.comments, shares: r.shares, pic: pic || null })
      try { const ig = await readInstagram(c.token, since, until); out.ig = { n: ig.rows.length, posts: ig.rows.map((r) => brief(r, ig.pics[r.id])) } }
      catch (e) { out.ig = { error: reason(e) } }
      try {
        const fb = await readFacebook(await pageToken(c.token), since, until)
        out.fb = { n: fb.rows.length, tagged: fb.tagged, failed: fb.failed, posts: fb.rows.map((r) => brief(r, fb.pics[r.id])) }
      } catch (e) { out.fb = { error: reason(e) } }
      return json(out)
    }

    return json({ error: 'unknown_action' }, 400)
  } catch (e) {
    // a network error can quote the request url, so never let a key in a url reach the reply
    const msg = String((e as any)?.message || e).replace(/access_token=[^&\s)"]+/g, 'access_token=x').replace(/input_token=[^&\s)"]+/g, 'input_token=x')
    return json({ error: msg.slice(0, 300) }, 500)
  }
})
```
