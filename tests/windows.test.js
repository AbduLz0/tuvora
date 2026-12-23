// Floating player rules, comments window, quick remove, rows, notifications and minigames.
const { start, check, id } = require('./harness.js');
(async () => {
  const { c, p, errs } = await start();
  const dock = (n) => p.locator('#tv-hud .dock').getByLabel(n, { exact: true });
  const float = () => p.evaluate(() => document.getElementById('movie_player').matches(':popover-open'));
  const run = async (text) => {
    await p.keyboard.press('Control+k');
    await p.locator('.pal input').fill(text);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(500);
  };
  await p.goto('https://www.youtube.com/watch?v=' + id(3));
  await p.waitForTimeout(3000);

  // Moments can be removed right after saving
  await p.keyboard.press('Shift+M');
  await p.locator('.toast').getByText('Remove').click();
  await p.waitForTimeout(300);
  check('moment removed', !(await p.locator('#tv-tools .note').count()));

  // Comments window
  await p.keyboard.press('Shift+T');
  await p.waitForTimeout(1200);
  const talk = p.locator('ytd-comments');
  check('comments float', await talk.evaluate((e) => e.matches(':popover-open') && e.offsetWidth === 400));
  const b = await talk.boundingBox();
  await p.mouse.move(b.x + 100, b.y + 20);
  await p.mouse.down();
  await p.mouse.move(b.x - 200, b.y + 120, { steps: 6 });
  await p.mouse.up();
  const b2 = await talk.boundingBox();
  check('comments drag', Math.abs(b2.x - b.x + 300) < 4 && Math.abs(b2.y - b.y - 100) < 4);
  await p.locator('#tv-talk input').fill('30');
  check(
    'comments opacity',
    await p.evaluate(() => document.documentElement.style.getPropertyValue('--tv-co') === '30%'),
  );
  await p.locator('#tv-talk input').fill('82');

  // Home floats the player even when paused, and it stays until closed
  await p.evaluate(() => document.querySelector('video').pause());
  await dock('Home').click();
  await p.waitForTimeout(1500);
  check('paused player still floats', await float());
  check('no back button in dock', (await dock('Back to the video').count()) === 0);
  check(
    'comments stay over Home',
    await talk.evaluate((e) => getComputedStyle(e).visibility === 'visible' && e.matches(':popover-open')),
  );
  await p.screenshot({ path: 'out/home-windows.png' });
  await p.keyboard.press('Escape');
  await dock('Subscriptions').click();
  await p.waitForTimeout(800);
  check('player stays between pages', await float());
  await dock('Home').click();
  await p.waitForTimeout(600);
  // The next video starting by itself must not close Home
  await p.evaluate((v) => {
    history.pushState({}, '', '/watch?v=' + v);
    document.dispatchEvent(new CustomEvent('yt-navigate-finish'));
  }, id(4));
  await p.waitForTimeout(1300);
  check(
    'Home survives autoplay',
    (await float()) && (await p.evaluate(() => document.documentElement.dataset.tvView === 'home')),
  );
  const f = await p.locator('#movie_player').boundingBox();
  await p.mouse.move(f.x + f.width / 2, f.y + 40);
  await p.locator('#tv-shell .scroll').evaluate((e) => (e.scrollTop = 300));
  await p.locator('#tv-fc').getByLabel('Stop and close').click();
  await p.waitForTimeout(1500);
  check(
    'closing leaves the video, Home stays put',
    await p.evaluate(
      () =>
        location.pathname === '/' &&
        document.querySelector('video').paused &&
        document.getElementById('tv-shell').shadowRoot.querySelector('.scroll').scrollTop === 300,
    ),
  );
  check('comments closed with the video', !(await talk.evaluate((e) => e.hasAttribute('popover'))));

  // Quick remove
  await run('quick remove');
  check('quick bar', await p.locator('.quick').isVisible());
  const first = p.locator('#tv-shell .feed .c').nth(1);
  const gone = await first.getAttribute('data-id');
  const before = await p.locator('#tv-shell .feed .c').count();
  await first.locator('.th').click();
  await p.waitForTimeout(700);
  check(
    'card removed, not opened',
    (await p.locator(`#tv-shell [data-id=${gone}]`).count()) === 0 &&
      (await p.evaluate(() => location.pathname === '/')),
  );
  check('one card less', (await p.locator('#tv-shell .feed .c').count()) >= before - 1);
  check('YouTube told', (await p.evaluate(() => window.sent)).join() === 'no-' + +gone.slice(3));
  await p.screenshot({ path: 'out/quick.png' });
  await p.locator('.toast button').click();
  await p.waitForTimeout(500);
  check('undo brings it back', (await p.locator(`#tv-shell [data-id=${gone}]`).count()) > 0);
  await p.locator('.quick button').click();

  // Notifications from the dock
  check('bell in dock', await dock('Notifications').isVisible());
  await dock('Notifications').click();
  check('bell opens YouTube panel', await p.evaluate(() => window.rang === 1));

  // Hide a row in the streaming layout
  await run('premiere theme');
  await p.waitForTimeout(1500);
  const heads = () => p.locator('#tv-shell .sec h2').allTextContents();
  check('top 10 there', (await heads()).includes('Top 10 in your feed'));
  await p.locator('.sec:has(> header)').filter({ hasText: 'Top 10 in your feed' }).hover();
  await p.locator('.sec:has(> header)').filter({ hasText: 'Top 10 in your feed' }).getByText('Hide this row').click();
  await p.waitForTimeout(700);
  check('top 10 hidden', !(await heads()).includes('Top 10 in your feed'));
  await dock('Studio').click();
  await p.locator('.tabs').getByRole('button', { name: 'Home', exact: true }).click();
  await p.locator('.sheet').getByText('Banner and rows').click();
  await p.locator('.sheet').getByLabel('Show Everything else').click();
  await p.locator('.sheet').getByLabel('Big banner').click();
  await p.waitForTimeout(700);
  check('rest and banner hidden', !(await heads()).includes('Everything else') && !(await p.locator('.bill').count()));
  await p.screenshot({ path: 'out/rows-studio.png' });
  await p.locator('.sheet').getByLabel('Move Quick watches up').click();
  await p.locator('.sheet').getByLabel('Move Quick watches up').click();
  await p.waitForTimeout(500);
  const now = await heads();
  check('rows reordered', now.indexOf('Quick watches') < now.indexOf('New this week'));

  // Minigames
  check('games off by default', (await dock('Minigames').count()) === 0);
  await p.keyboard.press('Escape');
  await run('enable minigames');
  check('games in dock', await dock('Minigames').isVisible());
  await p.goto('https://www.youtube.com/watch?v=' + id(3));
  await p.waitForTimeout(2500);
  for (const [name, keys] of [
    ['Merge', ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowDown']],
    ['Bricks', ['ArrowRight']],
    ['Hop', ['Space', 'Space']],
    ['Snake', ['ArrowDown', 'ArrowLeft']],
  ]) {
    await run('play ' + name);
    await p.waitForTimeout(450);
    await p.locator('#tv-game .gn').click();
    for (const k of keys) {
      await p.keyboard.press(k);
      await p.waitForTimeout(160);
    }
    const ink = await p.locator('#tv-game canvas').evaluate((e) =>
      e
        .getContext('2d')
        .getImageData(0, 0, e.width, e.height)
        .data.some((v, i) => i % 4 === 3 && v > 0),
    );
    check(`${name} plays`, ink && (await p.locator('#tv-game .gn').isHidden()));
    await p.locator('#tv-game').screenshot({ path: `out/game-${name}.png` });
    if (name !== 'Snake') await p.mouse.click(300, 700);
  }
  check('video keeps playing', await p.evaluate(() => !document.querySelector('video').paused));
  check('game keys stay in the game', await p.evaluate(() => !window.keysSeen));
  await p.waitForTimeout(2600);
  check('game over shows', await p.locator('#tv-game .gn').isVisible());
  await p.waitForTimeout(500);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(200);
  check('restart with a key', await p.locator('#tv-game .gn').isHidden());
  await p.screenshot({ path: 'out/game-watch.png' });
  await run('disable minigames');
  check('games gone', !(await p.locator('#tv-game').count()));
  check('no page errors', errs.length === 0 || (console.log(errs), false));
  await c.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
