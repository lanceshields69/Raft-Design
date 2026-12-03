#!/usr/bin/env node
// After the redesign deploys, check every old URL: it should reach a 200 in at most one redirect.
// Usage: node scripts/check-redirects.js [base-url]   (default https://raftdesign.studio)
const fs = require('fs'), path = require('path');
const base = (process.argv[2] || 'https://raftdesign.studio').replace(/\/$/, '');
const urls = fs.readFileSync(path.join(__dirname, 'old-urls.txt'), 'utf8').split('\n').filter(Boolean);
(async () => {
  let bad = 0;
  for (const u of urls) {
    let cur = base + new URL(u).pathname, hops = 0, status;
    for (; hops < 6; hops++) {
      const res = await fetch(cur, { redirect: 'manual' }); status = res.status;
      if (status >= 300 && status < 400) cur = new URL(res.headers.get('location'), cur).href; else break;
    }
    const ok = status === 200 && hops <= 1;
    if (!ok) bad++;
    console.log((ok ? 'ok  ' : 'FAIL') + ` ${new URL(u).pathname}  ->  ${hops ? new URL(cur).pathname : '(no redirect)'}  [${status}, ${hops} hop${hops === 1 ? '' : 's'}]`);
  }
  console.log(bad ? `\n${bad} problem URL(s)` : '\nAll old URLs resolve cleanly.');
  process.exit(bad ? 1 : 0);
})();
