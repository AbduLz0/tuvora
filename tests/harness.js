const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const mock = require('./mock.js');
process.chdir(__dirname);
fs.mkdirSync('out', { recursive: true });
// Starts Chromium with the extension loaded and every request answered by the mock site.
exports.start = async (options = {}) => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tuvora-'));
  const ext = path.resolve(__dirname, '../extension');
  const c = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
    env: { ...process.env, LC_ALL: 'C.UTF-8' },
    ...options,
    args: [
      `--disable-extensions-except=${ext}`,
      `--load-extension=${ext}`,
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  await c.route(
    (u) => /^https?:/.test(u.href),
    (r) => {
      const u = new URL(r.request().url());
      if (u.host === 'i.ytimg.com') {
        const n = +(/vid(\d+)/.exec(u.pathname) || [0, 0])[1];
        return r.fulfill({ path: `assets/${n % 24}.jpg` });
      }
      if (u.host === 'yt3.ggpht.com') return r.fulfill({ path: `assets/${(+u.pathname[2] * 3) % 24}.jpg` });
      if (u.pathname === '/v.webm') return r.fulfill({ path: 'assets/sample.webm', contentType: 'video/webm' });
      if (u.pathname.startsWith('/youtubei/'))
        return r.fulfill({ json: { onResponseReceivedCommands: mock.data('https://x/feed/subscriptions').contents } });
      if (u.host === 'www.youtube.com')
        return r.fulfill({ contentType: 'text/html; charset=utf-8', body: mock.html(u.href) });
      return r.abort();
    },
  );
  const p = c.pages()[0] || (await c.newPage());
  const errs = [];
  p.on('pageerror', (e) => errs.push('PE ' + e.message));
  p.on('console', (m) => /error/.test(m.type()) && errs.push('C ' + m.text().slice(0, 300)));
  return { c, p, errs };
};
exports.id = mock.id;

// Prints a result and marks the run as failed when a check does not hold.
exports.check = (name, value) => {
  console.log(value ? 'PASS' : 'FAIL', name, value === true ? '' : JSON.stringify(value));
  if (!value) process.exitCode = 1;
};
exports.video = mock.video;
