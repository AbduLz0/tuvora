// Tidy menus, phone code, download options and the buttons at the top of Home.
const { start, check, id } = require('./harness.js');
const jsQR = require('jsqr');
(async () => {
  const { c, p, errs } = await start();
  const strip = p.locator('#tv-tools .tools');
  await p.goto('https://www.youtube.com/watch?v=' + id(3));
  await p.waitForTimeout(3000);
  check(
    'short tool strip',
    (await strip.locator('button').count()) === 7 && (await strip.getByText('Clip', { exact: true }).isVisible()),
  );
  await strip.getByText('More').click();
  check('the rest is in More', (await p.locator('.menu button').count()) === 5);
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'out/more-menu.png' });

  await p.locator('.menu').getByText('Continue on phone').click();
  await p.waitForTimeout(500);
  const read = async () => {
    const [data, size] = await p
      .locator('.qr')
      .evaluate((e) => [[...e.getContext('2d').getImageData(0, 0, e.width, e.height).data], e.width]);
    return jsQR(new Uint8ClampedArray(data), size, size)?.data;
  };
  const link = await read();
  check(
    'code opens this video at this second',
    new RegExp(`^https://youtu\\.be/${id(3)}\\?t=\\d+$`).test(link) && link,
  );
  await p.screenshot({ path: 'out/phone.png' });
  await p.waitForTimeout(6000);
  check('code follows the video', (await read()) !== link);
  await p.locator('.phone').getByText('Pause here').click();
  check('paused for the phone', await p.evaluate(() => document.querySelector('video').paused));

  await strip.getByText('Download').click();
  check('download choices', (await p.locator('.menu button').count()) === 3);
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'out/download-menu.png' });
  await p.locator('.menu').getByText('Whole video, with YouTube').click();
  await p.waitForTimeout(200);
  check(
    'explains when YouTube has no button',
    (await p.locator('.toast').textContent()).includes('no Download button'),
  );
  await p.evaluate(() => {
    const box = document.createElement('div');
    box.id = 'actions';
    const b = document.createElement('button');
    b.setAttribute('aria-label', 'Download');
    b.onclick = () => (window.downloaded = true);
    box.append(b);
    document.querySelector('ytd-watch-metadata').append(box);
  });
  await strip.getByText('Download').click();
  await p.locator('.menu').getByText('Whole video, with YouTube').click();
  check('uses YouTube button', await p.evaluate(() => window.downloaded === true));

  await p.keyboard.press('Shift+C');
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: 'Sound', exact: true }).click();
  await p.locator('.clip').getByLabel('Quality').selectOption('wav');
  const [wav] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.locator('.clip .go').click()]);
  await wav.saveAs('out/clip.wav');
  const size = require('fs').statSync('out/clip.wav').size;
  check('WAV sound', wav.suggestedFilename());
  check('WAV sound size', wav.suggestedFilename().endsWith('.wav') && size > 500000 && size < 620000);
  await p.screenshot({ path: 'out/clip-quality.png' });
  await p.keyboard.press('Escape');

  // The buttons at the top of Home
  await p.goto('https://www.youtube.com/');
  await p.waitForTimeout(2200);
  await p.locator('.dock').getByLabel('Studio').click();
  await p.locator('.tabs').getByRole('button', { name: 'Home', exact: true }).click();
  check('sections start folded', (await p.locator('.sheet details[open]').count()) === 0);
  await p.getByText('Tabs and length filter').click();
  const lengths = p.locator('.sheet').getByLabel('Lengths in minutes').last();
  await lengths.fill('3, 20, 120+');
  await lengths.press('Enter');
  await p.waitForTimeout(400);
  const names = () => p.locator('.head .seg').last().locator('button').allTextContents();
  check('own lengths', (await names()).join() === 'Any length,3 min,20 min,Over 2 hours');
  await p.getByRole('button', { name: 'Over 2 hours' }).dispatchEvent('click');
  await p.waitForTimeout(400);
  check(
    'own length filters',
    await p
      .locator('.feed .len')
      .evaluateAll(
        (x) => x.length > 0 && x.every((e) => e.textContent.split(':').length === 3 && +e.textContent[0] >= 2),
      ),
  );
  await p.locator('.sheet').getByLabel('Button style').selectOption('line');
  await p.waitForTimeout(900);
  check(
    'underline style',
    await p
      .locator('.head .seg button[aria-pressed=true]')
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)'),
  );
  await p.screenshot({ path: 'out/tabs-line.png' });
  await p.locator('.sheet').getByLabel('Length filter').last().selectOption('menu');
  await p.waitForTimeout(400);
  check('small menu', await p.locator('.head select').isVisible());
  await p.screenshot({ path: 'out/tabs-menu.png' });
  await p.locator('.sheet').getByLabel('Length filter').last().selectOption('off');
  await p.locator('.sheet').getByLabel('Show my spaces as tabs').click();
  await p.waitForTimeout(400);
  check(
    'both hidden',
    (await p.locator('.head .seg, .head select').count()) === 0 && (await p.locator('.feed .c').count()) > 4,
  );
  await p.keyboard.press('Escape');
  await p.keyboard.press('Control+k');
  await p.waitForTimeout(400);
  check('short command list', (await p.locator('.pal li').count()) <= 9);
  await p.screenshot({ path: 'out/palette-short.png' });
  check('no page errors', errs.length === 0 || (console.log(errs), false));
  await c.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
