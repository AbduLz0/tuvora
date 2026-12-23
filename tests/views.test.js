const { start, check, id } = require('./harness.js');
(async () => {
  const { c, p, errs } = await start();
  const ok = check;
  const sw = c.serviceWorkers();
  const extId = await (async () => {
    const q = await c.newPage();
    await q.goto('chrome://extensions');
    const i = await q.evaluate(() => new Promise((r) => chrome.developerPrivate.getExtensionsInfo((x) => r(x[0].id))));
    await q.close();
    return i;
  })();
  await p.goto('https://www.youtube.com/');
  await p.waitForTimeout(1500);
  const pop = await c.newPage();
  await pop.setViewportSize({ width: 320, height: 480 });
  await pop.goto(`chrome-extension://${extId}/popup.html`);
  await pop.waitForTimeout(500);
  await pop.screenshot({ path: 'out/popup.png' });
  const card = (i, z = {}) => ({
    id: id(i),
    title: [
      'Desert stars timelapse in 4K',
      'How bridges are built underwater',
      'Street food in Muscat: 12 stops in one night',
    ][i % 3],
    channel: 'Deep Works',
    chUrl: '/@ch' + (i % 8),
    avatar: 'https://yt3.ggpht.com/a' + (i % 8),
    len: 900 + i * 60,
    ...z,
  });
  await pop.evaluate((a) => chrome.storage.local.set(a), {
    pins: [card(15), card(1), card(9)],
    progress: Object.fromEntries(
      [4, 7, 12].map((i, k) => [id(i), card(i, { t: 300 + k * 200, dur: 1500, at: Date.now() - k * 1e6 })]),
    ),
    moments: [
      { key: 1, t: 754, note: 'The bit about cable tension', v: card(1) },
      { key: 2, t: 92, note: '', v: card(9) },
    ],
    spaces: [
      {
        id: 'learn',
        name: 'Learn',
        channels: [1, 2, 5].map((i) => ({
          id: 'UC' + i,
          name: 'Channel ' + i,
          url: '/@ch' + i,
          avatar: 'https://yt3.ggpht.com/a' + i,
        })),
      },
    ],
  });
  for (const t of ['glass', 'cinema', 'aura', 'desert', 'mono', 'paper', 'arcade', 'terminal']) {
    await p.bringToFront();
    await pop.evaluate((t) => {
      S.settings.theme = t;
      save('settings');
    }, t);
    await p.waitForTimeout(400);
    await p.reload();
    await p.waitForTimeout(2600);
    if (t === 'aura') {
      await p.locator('.pins .c').nth(1).hover();
      await p.waitForTimeout(1300);
      await p.mouse.move(5, 300);
    }
    await p.screenshot({ path: `out/th-${t}.png` });
    if (['paper', 'aura', 'cinema'].includes(t)) {
      await p.locator('#tv-shell .scroll').evaluate((e) => (e.scrollTop = t = 700));
      await p.waitForTimeout(700);
      await p.screenshot({ path: `out/th-${t}2.png` });
    }
  }
  await pop.evaluate(() => {
    S.settings.theme = 'glass';
    save('settings');
  });
  await p.waitForTimeout(300);
  await p.keyboard.press('Control+k');
  await p.waitForTimeout(300);
  await p.keyboard.type('des');
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'out/palette.png' });
  await p.keyboard.press('Escape');
  await p.locator('.dock').getByLabel('Later').click();
  await p.waitForTimeout(2500);
  ok('imported', await p.locator('.col .c').count());
  await p.locator('.col').nth(0).locator('.c').nth(0).dragTo(p.locator('.col').nth(1));
  await p.waitForTimeout(400);
  ok('moved', (await p.locator('.col').nth(1).locator('.c').count()) === 1);
  await p.screenshot({ path: 'out/later.png' });
  await p.getByText('Pick for me').click();
  await p.waitForTimeout(4500);
  await p.screenshot({ path: 'out/pick.png' });
  await p.keyboard.press('Escape');
  await p.locator('.dock').getByLabel('Library').click();
  await p.locator('.menu').getByText('Moments').click();
  await p.waitForTimeout(700);
  await p.screenshot({ path: 'out/moments.png' });
  await p.locator('.dock').getByLabel('Home', { exact: true }).click();
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: 'Learn', exact: true }).click();
  await p.waitForTimeout(1200);
  ok('space', await p.locator('.feed .c').count());
  await p.locator('.dock').getByLabel('Studio').click();
  await p.waitForTimeout(700);
  await p.screenshot({ path: 'out/studio.png' });
  await p.locator('.tile').filter({ hasText: 'Cinema' }).click();
  await p.waitForTimeout(1200);
  ok('theme switch', await p.evaluate(() => document.documentElement.style.getPropertyValue('--tv-accent')));
  await p.keyboard.press('Escape');
  await p.locator('.dock').getByLabel('Home', { exact: true }).click();
  await p.waitForTimeout(800);
  await p.locator('.feed .c').nth(2).hover();
  await p.locator('.feed .c').nth(2).getByTitle('More').click();
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'out/menu.png' });
  await p.getByText('Not interested').click();
  await p.goto('https://www.youtube.com/results?search_query=bridges');
  await p.waitForTimeout(1500);
  ok('search', await p.locator('.feed .c').count());
  await p.screenshot({ path: 'out/search.png' });
  await p.goto('https://www.youtube.com/watch?v=' + id(3));
  await p.waitForTimeout(2500);
  await p.locator('input[name=search_query]').fill('muscat');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(1500);
  ok(
    'search while playing',
    await p.evaluate(
      () =>
        location.pathname === '/watch' &&
        document.documentElement.dataset.tvView === 'search' &&
        !document.querySelector('video').paused,
    ),
  );
  ok(
    'muted capture',
    await p.evaluate(async () => {
      const v = document.querySelector('video');
      v.muted = true;
      const s = v.captureStream(),
        x = new AudioContext(),
        a = x.createAnalyser();
      x.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(a);
      await new Promise((r) => setTimeout(r, 600));
      const d = new Float32Array(2048);
      a.getFloatTimeDomainData(d);
      v.muted = false;
      return { peak: Math.max(...d) };
    }),
  );
  await pop.evaluate(() => {
    S.settings.on = false;
    save('settings');
  });
  await p.waitForTimeout(600);
  ok(
    'off',
    await p.evaluate(
      () =>
        !document.documentElement.hasAttribute('data-tv') &&
        !document.documentElement.hasAttribute('data-tv-bar') &&
        !document.documentElement.dataset.tvView &&
        !document.querySelector('#movie_player').matches(':popover-open') &&
        !document.getElementById('tv-tools'),
    ),
  );
  await p.goto('https://www.youtube.com/');
  await p.waitForTimeout(800);
  ok('off home native', await p.locator('#native').isVisible());
  ok('no page errors', errs.length === 0 || (console.log(errs), false));
  await c.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
