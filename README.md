# AC CNY 2027 campaign website

Working sample of the Ample Couture CNY 2027 campaign (18 Jan to 22 Feb 2027): Shake, Lucky Angpau, CNY Bingo, Dress Your Story and the Grand Prosperity Challenge (Wish Wall), with the full T&C in English and 简体中文.

Plain HTML, CSS and JavaScript, with no build step. Open `index.html` through any static server.

- All dates, amounts and rules: `js/config.js`
- Campaign logic, one function per backend endpoint: `js/api.js`
- Storage adapter to replace with the AC backend: `js/store.js`
- `testMode: true` shows the test tools (test OTP `123456`, test clock, test besties). Set it to `false` before going live.

Developer handover: https://claude.ai/artifact/TEjysNix56vtfj4DznUndE

Live site: https://cny-2027-campaign.vercel.app (auto-deploys from main)
