// Draws the made-up thumbnails used by the tests and the README. Needs sharp.
const sharp = require('sharp');
const W = 960,
  H = 540;
let seed = 1;
const rnd = (a = 0, b = 1) => ((seed = (seed * 16807) % 2147483647), a + ((seed % 100000) / 100000) * (b - a));
const sky = (a, b, c) =>
  `<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c || b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/>`;
const ridge = (y, amp, fill) => {
  const p = [rnd(0, 6), rnd(0, 6)];
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 12)
    d += `L${x} ${y + amp * Math.sin(x / 150 + p[0]) + amp * 0.45 * Math.sin(x / 61 + p[1])}`;
  return `<path d="${d}L${W} ${H}Z" fill="${fill}"/>`;
};
const stars = (n, y = H) =>
  Array.from(
    { length: n },
    () => `<circle cx="${rnd(0, W)}" cy="${rnd(0, y)}" r="${rnd(0.7, 2.6)}" fill="#fff" opacity="${rnd(0.3, 1)}"/>`,
  ).join('');
const scenes = {
  mountains: (a, b, c, d) =>
    sky(a, b) +
    `<circle cx="${rnd(200, 760)}" cy="${rnd(110, 200)}" r="${rnd(44, 80)}" fill="#fff" opacity=".85"/>` +
    ridge(290, 46, c) +
    ridge(360, 40, d) +
    ridge(440, 30, '#0d1420'),
  city: (a, b, c) => {
    let s = sky(a, b) + stars(50, 200);
    for (const [op, base] of [
      [0.45, 210],
      [1, 130],
    ])
      for (let x = -10; x < W;) {
        const w = rnd(48, 100),
          hh = base + rnd(20, 190);
        s += `<rect x="${x}" y="${H - hh}" width="${w}" height="${hh}" fill="${c}" opacity="${op}"/>`;
        if (op === 1)
          for (let y = H - hh + 16; y < H - 12; y += 24)
            for (let q = x + 10; q < x + w - 12; q += 19)
              if (rnd() > 0.5)
                s += `<rect x="${q}" y="${y}" width="9" height="12" fill="#ffd98a" opacity="${rnd(0.5, 1)}"/>`;
        x += w + 4;
      }
    return s;
  },
  planet: (a, b, c, d) =>
    sky(a, b) +
    stars(130) +
    `<g transform="rotate(-18 480 270)"><ellipse cx="480" cy="270" rx="300" ry="62" fill="none" stroke="${d}" stroke-width="20" opacity=".9"/><circle cx="480" cy="270" r="150" fill="${c}"/><path d="M345 205q135 50 270 0M332 290q148 58 296 0" stroke="${d}" stroke-width="16" fill="none" opacity=".45"/><path d="M180 270a300 62 0 0 0 600 0" fill="none" stroke="${d}" stroke-width="20"/></g>`,
  sea: (a, b, c, d) => {
    let s =
      sky(a, b) +
      `<circle cx="480" cy="300" r="118" fill="${d}"/><rect y="300" width="${W}" height="240" fill="${c}"/>`;
    for (let i = 0; i < 9; i++)
      s += `<rect x="${480 - 120 + i * 9 + rnd(-24, 24)}" y="${312 + i * 23}" width="${240 - i * 15}" height="8" rx="4" fill="${d}" opacity="${0.9 - i * 0.07}"/>`;
    return s + `<path d="M690 330l90 0-16 26-58 0zM733 322V226l52 92z" fill="#0d1420"/>`;
  },
  forest: (a, b, c, d) => {
    let s = sky(a, b) + `<circle cx="650" cy="150" r="56" fill="#fff" opacity=".7"/>`;
    for (const [y, k, f] of [
      [400, 0.8, c],
      [500, 1.25, d],
    ])
      for (let x = -20; x < W + 40; x += 62 * k) {
        const t = rnd(130, 220) * k,
          w = 46 * k,
          X = x + rnd(-10, 10);
        s += `<path d="M${X} ${y - t}l${w} ${t * 0.5}h-${w * 0.4}l${w * 0.7} ${t * 0.5}H${X - w * 1.3}l${w * 0.7}-${t * 0.5}h-${w * 0.4}z" fill="${f}"/>`;
      }
    return s + `<rect y="495" width="${W}" height="50" fill="${d}"/>`;
  },
  shapes: (a, b, c, d) => {
    let s = `<rect width="${W}" height="${H}" fill="${a}"/>`;
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 6; x++) {
        const X = x * 160,
          Y = y * 180,
          f = [b, c, d][Math.floor(rnd(0, 3))],
          t = Math.floor(rnd(0, 5));
        s += [
          `<circle cx="${X + 80}" cy="${Y + 90}" r="66" fill="${f}"/>`,
          `<path d="M${X} ${Y}h160v180z" fill="${f}"/>`,
          `<path d="M${X} ${Y + 180}a160 180 0 0 1 160-180v180z" fill="${f}"/>`,
          `<rect x="${X}" y="${Y}" width="160" height="90" fill="${f}"/>`,
          `<circle cx="${X + 80}" cy="${Y + 90}" r="46" fill="none" stroke="${f}" stroke-width="26"/>`,
        ][t];
      }
    return s;
  },
  waves: (a, b, c, d) => {
    let s = `<rect width="${W}" height="${H}" fill="${a}"/>`;
    const mix = [b, c, d];
    for (let i = 0; i < 9; i++) s += ridge(70 + i * 56, 38, mix[i % 3]);
    return s;
  },
  table: (a, b, c, d) =>
    `<rect width="${W}" height="${H}" fill="${a}"/><circle cx="480" cy="280" r="205" fill="${b}"/><circle cx="480" cy="280" r="160" fill="#fff" opacity=".92"/>` +
    Array.from({ length: 26 }, () => {
      const t = rnd(0, 6.28),
        r = rnd(0, 118);
      return `<circle cx="${480 + r * Math.cos(t)}" cy="${280 + r * Math.sin(t)}" r="${rnd(14, 34)}" fill="${[c, d, '#f2b84b'][Math.floor(rnd(0, 3))]}"/>`;
    }).join('') +
    `<path d="M170 110v330M140 110v90a30 30 0 0 0 60 0v-90M790 110v330M790 110q46 60 0 190" stroke="${b}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
};
const list = [
  ['mountains', '#ffb46b', '#d9574f', '#7a2b4d', '#3a1838'],
  ['sea', '#1c4a72', '#4f9cc0', '#123752', '#ffe2a8'],
  ['shapes', '#f04e3e', '#ffd23f', '#1f2a5c', '#fff3e2'],
  ['mountains', '#bfe8d4', '#62b39a', '#2c7a68', '#12463f'],
  ['table', '#d98f4e', '#7b4322', '#c8553d', '#5b8c5a'],
  ['waves', '#0f1a3d', '#2447b8', '#38c6d9', '#101f52'],
  ['shapes', '#1f3a34', '#d9a441', '#f3e6c8', '#8c4a2f'],
  ['sea', '#0c1533', '#34457f', '#0b1230', '#f4f1dc'],
  ['shapes', '#fff1d6', '#e4572e', '#17607a', '#f0b429'],
  ['city', '#30175e', '#d3568a', '#160b33'],
  ['waves', '#fbe3d3', '#f08a6c', '#c2476a', '#5b2a6b'],
  ['planet', '#070a1f', '#23134d', '#e8785a', '#ffd9a0'],
  ['forest', '#f7d9a6', '#e79b6a', '#7d6a4a', '#33402f'],
  ['shapes', '#101216', '#3d7eff', '#e9edf5', '#ff5d3b'],
  ['city', '#0c2b4a', '#4fa3c7', '#081a2e'],
  ['planet', '#04060f', '#101f4a', '#5a8df0', '#bfe0ff'],
  ['waves', '#ffe14a', '#ff5fa2', '#4a3bd1', '#22d1c4'],
  ['shapes', '#2b2b2b', '#c9c9c9', '#ef4e2b', '#7d7d7d'],
  ['waves', '#1b0f2e', '#7a2fd1', '#f0508b', '#ff9a4a'],
  ['forest', '#bfe4f2', '#7ab6cf', '#2f6d78', '#10363f'],
  ['table', '#2f6b5e', '#17403a', '#e9d8a6', '#94b447'],
  ['shapes', '#fde8ea', '#c2185b', '#333a73', '#f4a259'],
  ['sea', '#ffd3a1', '#f58f6c', '#1f6f8b', '#fff0c9'],
  ['mountains', '#e4f1fb', '#8fbce0', '#5b83ab', '#33547a'],
];
(async () => {
  for (const [i, [kind, ...c]] of list.entries()) {
    seed = 7919 * (i + 3);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${scenes[kind](...c)}</svg>`;
    await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(`tests/assets/${i}.jpg`);
  }
})();
