// Takes the README screenshots from the real extension, with made-up videos. Output: tests/out/shots
const { start, id, video } = require('../tests/harness.js');
const fs = require('fs');
const out = 'out/shots';
(async () => {
  const { c, p } = await start({ deviceScaleFactor: 2, viewport: { width: 1440, height: 860 } });
  fs.mkdirSync(out, { recursive: true });
  const dress = () =>
    p.evaluate(() => {
      const svg = (d, s) => {
        const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        for (const [k, v] of Object.entries({
          viewBox: '0 0 24 24',
          width: s,
          height: s,
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.8,
          'stroke-linecap': 'round',
        }))
          e.setAttribute(k, v);
        const q = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        q.setAttribute('d', d);
        e.append(q);
        return e;
      };
      const end = document.querySelector('#end');
      const me = document.createElement('span');
      me.textContent = 'T';
      me.style.cssText =
        'display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#2f7fd1;color:#fff;font:600 15px system-ui';
      end.style.cssText = 'display:flex;gap:22px;align-items:center;justify-content:flex-end;padding-right:22px';
      end.replaceChildren(svg('M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4', 24), me);
      const go = document.querySelector('.ytSearchboxComponentSearchButton');
      go.replaceChildren(svg('M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500 20 20', 21));
      const by = document.querySelector('#owner a');
      if (by) by.style.cssText = 'color:var(--tv-dim);font:15px system-ui;text-decoration:none';
      document.querySelector('.ytp-chrome-bottom')?.remove();
      const side = document.querySelector('ytd-watch-flexy')?.lastElementChild;
      if (side) side.textContent = '';
    });
  await p.goto('https://www.youtube.com/');
  const ext = await c.newPage();
  await ext.goto('chrome://extensions');
  const eid = await ext.evaluate(
    () => new Promise((r) => chrome.developerPrivate.getExtensionsInfo((x) => r(x[0].id))),
  );
  await ext.goto(`chrome-extension://${eid}/popup.html`);
  const day = 864e5;
  const put = (data) => ext.evaluate((d) => chrome.storage.local.set(d), data);
  const later = [
    [15, 'todo'],
    [4, 'todo'],
    [18, 'todo'],
    [11, 'todo'],
    [9, 'doing'],
    [22, 'doing'],
    [13, 'done'],
    [2, 'done'],
  ];
  await put({
    pins: [15, 9, 1, 11].map((i) => video(i)),
    progress: Object.fromEntries(
      [14, 22, 6, 20].map((i, k) => [id(i), video(i, { t: 260 + k * 190, dur: 1300, at: Date.now() - k * 1e6 })]),
    ),
    later: Object.fromEntries(later.map(([i, col], k) => [id(i), video(i, { col, at: Date.now() - k * 6 * day })])),
    dropped: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [id(i), 1])),
    spaces: [
      { id: 'l', name: 'Learn', channels: [] },
      { id: 'c', name: 'Chill', channels: [] },
    ],
  });
  const theme = async (key, more = {}) => {
    await ext.evaluate(
      ([k, m]) => {
        Object.assign(S.settings, { theme: k, noSlop: false }, m);
        save('settings');
      },
      [key, more],
    );
    await p.bringToFront();
  };
  const shot = (name) => p.screenshot({ path: `${out}/${name}.png` });
  const load = async (url) => {
    await p.goto('https://www.youtube.com' + url);
    await p.waitForTimeout(1200);
    await dress();
    await p.mouse.move(700, 5);
    await p.waitForTimeout(2300);
  };
  for (const t of ['glass', 'premiere', 'cinema', 'aura', 'desert', 'paper', 'mono', 'arcade', 'terminal']) {
    await theme(t);
    await load('/');
    await shot('theme-' + t);
  }
  await theme('premiere');
  await load('/');
  await p.locator('#tv-shell .scroll').evaluate((e) => (e.scrollTop = 640));
  await p.waitForTimeout(400);
  await p.locator('.rank').nth(2).locator('.th').hover();
  await p.waitForTimeout(1200);
  await shot('rows');
  await theme('glass', { noSlop: true });
  await load('/');
  await shot('plain');
  await theme('desert');
  await load('/playlist?list=WL');
  await shot('later');
  await theme('glass');
  await load('/');
  await p.locator('.dock').getByLabel('Studio', { exact: true }).click();
  await p.waitForTimeout(900);
  await p.mouse.move(400, 600);
  await shot('studio');
  await theme('aura');
  await load('/watch?v=' + id(11));
  await p.waitForTimeout(1500);
  await p.keyboard.press('Shift+C');
  await p.waitForTimeout(900);
  await shot('clip');
  await p.keyboard.press('Escape');
  await p
    .locator('video')
    .first()
    .evaluate((v) => v.play());
  await theme('glass');
  await p.waitForTimeout(500);
  await p.locator('.dock').getByLabel('Home', { exact: true }).click();
  await p.waitForTimeout(2200);
  const b = await p.locator('#movie_player').boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + 60);
  await p.waitForTimeout(500);
  await shot('float');
  await p.keyboard.press('Shift+T');
  await p.waitForTimeout(1500);
  await p.evaluate(() => (document.querySelector('ytd-comments').style.font = '15px var(--tv-body)'));
  await p.mouse.move(400, 500);
  await shot('comments');
  await theme('arcade');
  await ext.evaluate(() => {
    S.settings.games.on = true;
    save('settings');
  });
  await load('/watch?v=' + id(11));
  await p.keyboard.press('Control+k');
  await p.locator('.pal input').fill('play bricks');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(900);
  await p.locator('#tv-game .gn').click();
  await p.waitForTimeout(500);
  await shot('games');
  await c.close();
})();
