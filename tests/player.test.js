const { start, check, id } = require('./harness.js');
(async () => {
  const { c, p, errs } = await start();
  const ok = check;
  await p.goto('https://www.youtube.com/');
  await p.waitForTimeout(3000);
  await p.screenshot({ path: 'out/home0.png' });
  ok('cards', await p.locator('#tv-shell .c').count());
  ok('ad skipped', (await p.locator('#tv-shell [data-id=vid00000999]').count()) === 0);
  for (const i of [9, 1, 15]) {
    const k = p.locator(`#tv-shell .feed [data-id=${id(i)}]`).first();
    await k.scrollIntoViewIfNeeded();
    await k.hover();
    await k.getByTitle('Pin to top').click();
    await p.waitForTimeout(200);
  }
  await p.reload();
  await p.waitForTimeout(2500);
  ok('pins persist', (await p.locator('#tv-shell .pins .c').count()) === 3);
  await p.screenshot({ path: 'out/glass.png' });
  const a = p.locator('.pins .c');
  await a.nth(0).dragTo(a.nth(2));
  await p.waitForTimeout(400);
  ok('reorder', await a.evaluateAll((x) => x.map((e) => e.dataset.id)));
  // scroll loads more
  const n = await p.locator('#tv-shell .c').count();
  await p.locator('#tv-shell .scroll').evaluate((e) => (e.scrollTop = e.scrollHeight));
  await p.waitForTimeout(1500);
  ok('infinite', (await p.locator('#tv-shell .c').count()) > n);
  await p.getByRole('button', { name: '15 min', exact: true }).click();
  await p.waitForTimeout(500);
  ok(
    'limit',
    await p.locator('#tv-shell .feed .len').evaluateAll((x) =>
      x.every((e) => {
        const s = e.textContent.split(':').map(Number);
        return s.length === 2 && s[0] <= 15;
      }),
    ),
  );
  // watch
  await p.reload();
  await p.waitForTimeout(2000);
  await p.locator('#tv-shell .feed .th').nth(3).click();
  await p.waitForTimeout(2500);
  ok('spa nav', await p.evaluate(() => window.rawNav === 1 && location.pathname === '/watch'));
  ok('tools', await p.locator('#tv-tools button').count());
  await p.screenshot({ path: 'out/watch.png' });
  await p.keyboard.press('Shift+F');
  await p.waitForTimeout(400);
  ok(
    'float',
    await p.evaluate(() => {
      const m = document.getElementById('movie_player');
      return m.matches(':popover-open') && m.getBoundingClientRect().width >= 419 && !m.querySelector('video').paused;
    }),
  );
  ok('no key leak', await p.evaluate(() => !window.leak));
  await p.keyboard.press('Shift+F');
  await p.locator('#tv-hud .dock').getByLabel('Home', { exact: true }).click();
  await p.waitForTimeout(1500);
  ok(
    'home over playing video',
    await p.evaluate(() => {
      const v = document.querySelector('video');
      return (
        location.pathname === '/watch' && !v.paused && document.getElementById('movie_player').matches(':popover-open')
      );
    }),
  );
  const bb = await p.locator('#movie_player').boundingBox();
  await p.mouse.move(bb.x + 200, bb.y + 80);
  await p.mouse.down();
  await p.mouse.move(500, 400, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(600);
  const b2 = await p.locator('#movie_player').boundingBox();
  ok('dragged', { bb, b2 });
  await p.mouse.move(b2.x + b2.width - 5, b2.y + b2.height - 5);
  await p.mouse.down();
  await p.mouse.move(b2.x + b2.width + 150, b2.y + b2.height + 80, { steps: 6 });
  await p.mouse.up();
  await p.waitForTimeout(500);
  ok('resized', (await p.locator('#movie_player').boundingBox()).width > b2.width + 100);
  await p.mouse.move(b2.x + 100, b2.y + 100);
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'out/floating.png' });
  {
    const f = await p.locator('#movie_player').boundingBox();
    await p.mouse.move(f.x + f.width / 2, f.y + 40);
    await p.locator('#tv-fc').getByLabel('Back to the video page').click();
  }
  await p.waitForTimeout(500);
  ok(
    'back to the video',
    await p.evaluate(
      () =>
        !document.documentElement.dataset.tvView && !document.getElementById('movie_player').matches(':popover-open'),
    ),
  );
  await p.mouse.wheel(0, 900);
  await p.waitForTimeout(700);
  ok('auto float', await p.evaluate(() => document.getElementById('movie_player').matches(':popover-open')));
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(500);
  ok('auto dock', await p.evaluate(() => !document.getElementById('movie_player').matches(':popover-open')));
  // moment
  await p.keyboard.press('Shift+M');
  await p.waitForTimeout(300);
  await p.keyboard.type('Best view of the trip');
  await p.keyboard.press('Enter');
  // clips
  await p.keyboard.press('Shift+C');
  await p.waitForTimeout(700);
  await p.screenshot({ path: 'out/clip.png' });
  for (const [k, ext] of [
    ['Video', 'webm'],
    ['Sound', 'mp3'],
    ['GIF', 'gif'],
  ]) {
    await p.getByRole('button', { name: k, exact: true }).click();
    const s = p.locator('.clip .tm');
    await s.nth(0).fill('0:10.00');
    await s.nth(0).press('Enter');
    await s.nth(1).fill('0:13.00');
    await s.nth(1).press('Enter');
    const [d] = await Promise.all([
      p.waitForEvent('download', { timeout: 40000 }).catch((e) => null),
      p.locator('.clip .go').click(),
    ]);
    if (!d) {
      ok('clip ' + k, false);
      console.log(await p.locator('.toast').allTextContents());
      continue;
    }
    const f = `out/clip.${d.suggestedFilename().split('.').pop()}`;
    await d.saveAs(f);
    ok('clip ' + k, d.suggestedFilename());
  }
  await p.keyboard.press('Escape');
  // popout
  await p
    .locator('video')
    .first()
    .evaluate((v) => v.play());
  const [w] = await Promise.all([
    c.waitForEvent('page', { timeout: 5000 }).catch(() => null),
    p.keyboard.press('Shift+O'),
  ]);
  await p.waitForTimeout(1200);
  ok(
    'popout moved video',
    await p.evaluate(() => !document.querySelector('#movie_player video') && !!documentPictureInPicture.window),
  );
  const t0 = await p.evaluate(() => documentPictureInPicture.window?.document.querySelector('video')?.currentTime);
  await p.waitForTimeout(800);
  ok(
    'popout playing',
    await p.evaluate((t) => documentPictureInPicture.window?.document.querySelector('video')?.currentTime > t, t0),
  );
  await p.evaluate(() => documentPictureInPicture.window?.close());
  await p.waitForTimeout(600);
  ok('popout back', await p.evaluate(() => !!document.querySelector('#movie_player video')));
  ok('no page errors', errs.length === 0 || (console.log(errs), false));
  await c.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
