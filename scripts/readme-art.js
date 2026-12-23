// Builds the banner and feature images in docs/ from the screenshots. Run scripts/screenshots.js first. Needs ffmpeg.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const shots = path.resolve('tests/out/shots');
const url = (n) => `file://${shots}/${n}.png`;
const font = (n) => `file://${path.resolve('extension/fonts')}/${n}.woff2`;
const css = `@font-face{font-family:B;src:url(${font('bricolage')});font-weight:200 800}@font-face{font-family:F;src:url(${font('figtree')});font-weight:300 900}*{box-sizing:border-box;margin:0}body{font-family:F;color:#f3f6f5}`;
const slices = [
  'theme-glass',
  'theme-arcade',
  'theme-desert',
  'theme-paper',
  'theme-aura',
  'theme-terminal',
  'theme-cinema',
];
const banner = () => {
  const W = 1280,
    n = slices.length,
    lean = 70,
    w = (W + lean) / n;
  const cut = (s, i) => {
    const a = i * w,
      b = (i + 1) * w - 5;
    return `<div style="position:absolute;inset:0;background:url(${url(s)}) 0 -58px/${W}px auto;clip-path:polygon(${a}px 0,${b}px 0,${b - lean}px 100%,${a - lean}px 100%)"></div>`;
  };
  return `<style>${css}body{width:1280px;height:640px;background:#0b1014;overflow:hidden;position:relative}.top{height:212px;display:flex;align-items:center;gap:26px;padding:0 56px}h1{font:750 92px/1 B;letter-spacing:-.045em}p{margin-left:auto;font:500 27px/1.32 F;text-align:right;color:#c4cfcd}.art{position:absolute;left:0;right:0;top:212px;bottom:0}</style><div class="top"><img src="file://${path.resolve('docs/logo.svg')}" width="100"><h1>Tuvora</h1><p>A new home for YouTube.<br>Pick a look, or make your own.</p></div><div class="art">${slices.map(cut).join('')}</div>`;
};
const frame = (inner, w, h, bg = '#0b1014') =>
  `<style>${css}body{width:${w}px;height:${h}px;background:${bg};overflow:hidden;position:relative}</style>${inner}`;
const crop = (n, x, y, w, h, out) =>
  frame(
    `<div style="position:absolute;inset:0;background:url(${url(n)}) ${(-x * out) / w}px ${(-y * out) / w}px/${(1440 * out) / w}px auto"></div>`,
    out,
    Math.round((h * out) / w),
  );
(async () => {
  const b = await chromium.launch({ channel: 'chromium' });
  const p = await b.newPage({ deviceScaleFactor: 2 });
  const fs = require('fs');
  const make = async (html, w, h, name) => {
    fs.writeFileSync('tests/out/art.html', html);
    await p.setViewportSize({ width: w, height: h });
    await p.goto('file://' + path.resolve('tests/out/art.html'));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: `docs/${name}.jpg`, type: 'jpeg', quality: 86 });
  };
  await make(banner(), 1280, 640, 'banner');
  const s = 760,
    r = (w, h) => Math.round((h * s) / w);
  for (const [name, shot, x, y, w, h] of [
    ['streaming', 'theme-premiere', 0, 0, 1440, 860],
    ['rows', 'rows', 0, 0, 1440, 860],
    ['floating', 'float', 640, 382, 800, 478],
    ['clip', 'clip', 0, 130, 1200, 717],
    ['later', 'later', 0, 0, 1440, 860],
    ['comments', 'comments', 0, 0, 1440, 860],
    ['games', 'games', 300, 40, 1140, 681],
    ['studio', 'studio', 0, 0, 1440, 860],
  ])
    await make(crop(shot, x, y, w, h, s), s, r(w, h), name);
  const half = (n, clip, label, side) =>
    `<div style="position:absolute;inset:0;background:url(${url(n)}) 0 0/1280px auto;clip-path:${clip}"></div><b style="position:absolute;bottom:26px;${side}:30px;font:700 24px F;padding:9px 16px;background:#fff;color:#111">${label}</b>`;
  await make(
    frame(
      half('theme-glass', 'polygon(0 0,680px 0,600px 100%,0 100%)', 'Before', 'left') +
        half('plain', 'polygon(685px 0,100% 0,100% 100%,605px 100%)', 'Disable SLOP!!!', 'right'),
      1280,
      560,
    ),
    1280,
    560,
    'no-slop',
  );
  await b.close();
  const order = ['arcade', 'paper', 'desert', 'terminal', 'glass', 'mono', 'aura', 'premiere', 'cinema'];
  fs.writeFileSync(
    'tests/out/tour.txt',
    order.map((t) => `file '${shots}/theme-${t}.png'\nduration 1.3\n`).join('') + `file '${shots}/theme-cinema.png'\n`,
  );
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      'tests/out/tour.txt',
      '-vf',
      'fps=10,scale=960:-1:flags=lanczos,mpdecimate,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
      '-fps_mode',
      'vfr',
      '-loop',
      '0',
      'docs/themes.gif',
    ],
    { stdio: 'inherit' },
  );
})();
