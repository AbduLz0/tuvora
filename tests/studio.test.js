const { start, check, id } = require('./harness.js');
(async () => {
  const { c, p, errs } = await start();
  const ok = check;
  await p.goto('https://www.youtube.com/');
  await p.waitForTimeout(2000);
  ok('guide hidden', await p.locator('tp-yt-app-drawer').isHidden());
  ok(
    'margin 0',
    await p.evaluate(() => getComputedStyle(document.querySelector('ytd-page-manager')).marginLeft === '0px'),
  );
  const dock = (n) => p.locator('#tv-hud .dock').getByLabel(n, { exact: true });
  const tab = (n) => p.locator('.tabs').getByRole('button', { name: n, exact: true });
  for (let i = 0; i < 2; i++) {
    const k = p.locator('#tv-shell .feed .c').nth(i * 3 + 1);
    await k.hover();
    await k.getByTitle('Pin to top').click();
    await p.waitForTimeout(250);
  }
  await dock('Studio').click();
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'out/s-themes.png' });
  for (const n of ['Colors', 'Cards', 'Layout', 'Home', 'Watch', 'Filter', 'More']) {
    await tab(n).click();
    await p.waitForTimeout(150);
    await p.screenshot({ path: `out/s-${n}.png`, clip: { x: 980, y: 0, width: 460, height: 900 } });
  }
  await tab('Themes').click();
  await p.locator('.tile').filter({ hasText: 'Premiere' }).click();
  await p.waitForTimeout(1200);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(700);
  await p.screenshot({ path: 'out/prem.png' });
  // The clear top bar must stay clear after scrolling
  await p.locator('#tv-shell .scroll').evaluate((e) => (e.scrollTop = 900));
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'out/clear-scrolled.png' });
  ok(
    'clear bar stays clear',
    await p.evaluate(() => {
      const bar = getComputedStyle(document.querySelector('ytd-masthead'));
      const strip = getComputedStyle(document.querySelector('#frosted-glass'));
      return (
        bar.backgroundColor === 'rgba(0, 0, 0, 0)' &&
        bar.backgroundImage === 'none' &&
        bar.backdropFilter === 'none' &&
        strip.display === 'none'
      );
    }),
  );
  await p.locator('#tv-shell .scroll').evaluate((e) => (e.scrollTop = 0));
  ok('rows', await p.locator('.sec h2').allTextContents());
  const kc = p.locator('.rank').nth(2);
  await kc.scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await p.locator('#tv-shell .scroll').evaluate((e) => (e.scrollTop = 420));
  await p.waitForTimeout(400);
  await kc.locator('.th').hover();
  await p.waitForTimeout(1000);
  ok('expand', await p.locator('.exp').isVisible());
  await p.screenshot({ path: 'out/prem2.png' });
  await p.mouse.move(5, 400);
  const r = p.locator('.rw').first();
  const sc = p.locator('.rw .row').nth(1);
  const nx = p.locator('.rw').nth(1).getByLabel('Scroll right');
  await p.locator('.rw').nth(1).hover();
  if (await nx.isVisible()) {
    await nx.click();
    await p.waitForTimeout(800);
    ok('arrow', await sc.evaluate((e) => e.scrollLeft > 100));
  }
  await dock('Studio').click();
  await p.locator('.slop').click();
  await p.waitForTimeout(700);
  ok('slop off', await p.evaluate(() => document.documentElement.hasAttribute('data-tv-plain')));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(3500);
  await p.locator('#tv-shell .scroll').evaluate((e) => (e.scrollTop = 0));
  await p.screenshot({ path: 'out/plain-prem.png' });
  await dock('Studio').click();
  await p.locator('.tile').filter({ hasText: 'Glass' }).click();
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'out/plain-studio.png' });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(3500);
  await p.screenshot({ path: 'out/plain-glass.png' });
  await dock('Studio').click();
  await p.locator('.slop').click();
  await p.waitForTimeout(900);
  await tab('Themes').click();
  await p.getByText('Surprise me').click();
  await p.waitForTimeout(1200);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'out/shuffle.png' });
  await p.locator('.toast button').click();
  await p.waitForTimeout(500);
  await dock('Studio').click();
  await tab('Layout').click();
  await p.locator('.sheet').getByLabel('Videos per row').fill('6');
  await p.waitForTimeout(400);
  ok('cols', await p.locator('.feed').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length === 6));
  await p.locator('.sheet').getByLabel('Videos per row').fill('0');
  await tab('More').click();
  await p.locator('.sheet').getByText('Custom CSS').click();
  await p.locator('textarea').fill('.c .t{color:rgb(1,2,3)}');
  await p.getByRole('button', { name: 'Apply', exact: true }).click();
  await p.waitForTimeout(300);
  ok(
    'css',
    await p
      .locator('.feed .t')
      .first()
      .evaluate((e) => getComputedStyle(e).color === 'rgb(1, 2, 3)'),
  );
  await p.getByRole('button', { name: 'Clear' }).click();
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByText('Save a backup').click()]);
  ok('backup', d.suggestedFilename());
  await p.keyboard.press('Escape');
  await dock('Library').click();
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'out/lib.png' });
  ok('library', await p.locator('.menu').isVisible());
  await p.keyboard.press('Escape');
  // sizes, as CSS px (1920 screen at 50..300% zoom, plus wide)
  for (const th of ['Glass', 'Premiere']) {
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.waitForTimeout(300);
    await dock('Studio').click();
    await tab('Themes').click();
    await p.locator('.tile').filter({ hasText: th }).click();
    await p.waitForTimeout(900);
    await p.keyboard.press('Escape');
    for (const [w, hh] of [
      [3840, 1900],
      [2560, 1270],
      [1920, 950],
      [1536, 760],
      [1280, 633],
      [960, 475],
      [640, 317],
      [420, 700],
    ]) {
      await p.setViewportSize({ width: w, height: hh });
      await p.waitForTimeout(500);
      const m = await p.evaluate(() => {
        const s = document.getElementById('tv-shell').shadowRoot,
          sc = s.querySelector('.scroll'),
          d = document.getElementById('tv-hud').shadowRoot.querySelector('.dock').getBoundingClientRect(),
          g = s.querySelector('.feed'),
          t = s.querySelector('.head').getBoundingClientRect();
        return {
          z: document.documentElement.style.getPropertyValue('--tv-z'),
          over: sc.scrollWidth - sc.clientWidth,
          cols: getComputedStyle(g).gridTemplateColumns.split(' ').length,
          dockIn: d.left >= -1 && d.top >= -1 && d.right <= innerWidth + 1 && d.bottom <= innerHeight + 1,
          dockHitsHead: d.right > t.left && d.height > 100 && d.width < 200,
        };
      });
      ok(`${th} ${w}x${hh}`, m.over <= 1 && m.dockIn && !m.dockHitsHead && m);
      if (!(m.over <= 1 && m.dockIn && !m.dockHitsHead)) console.log(m);
      await p.screenshot({ path: `out/z-${th}-${w}.png` });
    }
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto('https://www.youtube.com/watch?v=' + id(3));
  await p.waitForTimeout(2500);
  ok('cinematics', await p.locator('#cinematics').isHidden());
  await p.screenshot({ path: 'out/watch2.png' });
  ok('no page errors', errs.length === 0 || (console.log(errs), false));
  await c.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
