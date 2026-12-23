// Nothing on screen may be rebuilt just because time passes while a video plays.
const { start, check, id } = require('./harness.js');
(async () => {
  const { c, p, errs } = await start();
  const watchRedraws = (page) =>
    page.evaluate(() => {
      window.redraws = { cards: 0, dock: 0, tools: 0 };
      const count = (root, key) =>
        root &&
        new MutationObserver((list) => {
          for (const m of list) window.redraws[key] += m.removedNodes.length;
        }).observe(root, { childList: true, subtree: true });
      count(document.getElementById('tv-shell').shadowRoot.querySelector('.wrap'), 'cards');
      count(document.getElementById('tv-hud').shadowRoot, 'dock');
      count(document.getElementById('tv-tools')?.shadowRoot, 'tools');
    });
  // Home open over a playing video, plus a second tab that only shows Home
  await p.goto('https://www.youtube.com/watch?v=' + id(3));
  await p.waitForTimeout(3000);
  await p.locator('#tv-hud .dock').getByLabel('Home', { exact: true }).click();
  await p.waitForTimeout(2500);
  await watchRedraws(p);
  const other = await c.newPage();
  await other.goto('https://www.youtube.com/');
  await other.waitForTimeout(3500);
  await watchRedraws(other);
  await p.bringToFront();
  await p.waitForTimeout(20000);
  const time = await p.evaluate(() => document.querySelector('video').currentTime);
  check('video kept playing', time > 20);
  const mine = await p.evaluate(() => window.redraws);
  const theirs = await other.evaluate(() => window.redraws);
  console.log('redraws in this tab', mine, 'in the other tab', theirs);
  check(
    'no redraws while playing',
    Object.values(mine).every((n) => n === 0),
  );
  check(
    'no redraws in another tab',
    Object.values(theirs).every((n) => n === 0),
  );
  // Pinning redraws the page, but must reuse the pictures already on screen
  await other.bringToFront();
  await other.evaluate(() => {
    const root = document.getElementById('tv-shell').shadowRoot;
    window.pic = root.querySelector('.feed [data-id] .th img');
  });
  const card = other.locator('#tv-shell .feed .c').nth(2);
  await card.hover();
  await card.getByTitle('Pin to top').click();
  await other.waitForTimeout(500);
  check('pictures are reused', await other.evaluate(() => window.pic.isConnected));
  check('no page errors', errs.length === 0 || (console.log(errs), false));
  await c.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
