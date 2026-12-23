// Slide equal tiles together.
const MOVES = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
};
export default (g, S, api) => {
  const gap = S * 0.025,
    size = (S - gap * 5) / 4,
    at = (v) => gap + v * (size + gap);
  let tiles = [],
    score = 0;
  const find = (x, y) => tiles.find((t) => t.x === x && t.y === y && !t.gone);
  const spawn = () => {
    const free = [];
    for (let i = 0; i < 16; i++) if (!find(i % 4, i >> 2)) free.push([i % 4, i >> 2]);
    if (!free.length) return;
    const [x, y] = free[Math.floor(Math.random() * free.length)];
    tiles.push({ x, y, px: x, py: y, v: Math.random() < 0.9 ? 2 : 4, pop: 0 });
  };
  const stuck = () => {
    for (let i = 0; i < 16; i++) {
      const [x, y] = [i % 4, i >> 2],
        t = find(x, y);
      if (!t || find(x + 1, y)?.v === t.v || find(x, y + 1)?.v === t.v) return false;
    }
    return true;
  };
  spawn();
  spawn();
  return {
    key(code) {
      const d = MOVES[code];
      if (!d) return false;
      let moved = false;
      const order = [0, 1, 2, 3];
      if (d[0] > 0 || d[1] > 0) order.reverse();
      const merged = new Set();
      for (const a of order)
        for (const b of [0, 1, 2, 3]) {
          const t = d[0] ? find(a, b) : find(b, a);
          if (!t) continue;
          for (;;) {
            const nx = t.x + d[0],
              ny = t.y + d[1];
            if (nx < 0 || ny < 0 || nx > 3 || ny > 3) break;
            const o = find(nx, ny);
            if (o && (o.v !== t.v || merged.has(o))) break;
            t.x = nx;
            t.y = ny;
            moved = true;
            if (o) {
              o.gone = true;
              t.v *= 2;
              t.pop = 0.4;
              merged.add(t);
              api.score((score += t.v));
              break;
            }
          }
        }
      if (moved) spawn();
      if (stuck()) api.over();
      return true;
    },
    tick(dt) {
      const k = 1 - Math.exp(-dt / 38);
      for (const t of tiles) {
        t.px += (t.x - t.px) * k;
        t.py += (t.y - t.py) * k;
        t.pop = Math.min(1, t.pop + dt / 130);
      }
      tiles = tiles.filter((t) => !t.gone);
    },
    draw(c) {
      g.fillStyle = c.panel;
      for (let i = 0; i < 16; i++) box(at(i % 4), at(i >> 2), size);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const t of tiles) {
        const s = size * (0.55 + 0.45 * t.pop),
          o = (size - s) / 2,
          level = Math.min(1, Math.log2(t.v) / 9);
        g.fillStyle = c.solid;
        box(at(t.px) + o, at(t.py) + o, s);
        g.globalAlpha = level;
        g.fillStyle = c.accent;
        box(at(t.px) + o, at(t.py) + o, s);
        g.globalAlpha = 1;
        g.fillStyle = level > 0.5 ? c.ink : c.text;
        g.font = `700 ${s * (t.v > 999 ? 0.3 : t.v > 99 ? 0.38 : 0.46)}px ${c.font}`;
        g.fillText(t.v, at(t.px) + size / 2, at(t.py) + size / 2 + s * 0.03);
      }
      function box(x, y, s) {
        g.beginPath();
        g.roundRect(x, y, s, s, S * 0.022);
        g.fill();
      }
    },
  };
};
