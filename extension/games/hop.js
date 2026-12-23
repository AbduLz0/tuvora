// Jump over the gaps between walls. One button.
export default (g, S, api) => {
  const ground = S * 0.78,
    size = S * 0.075,
    px = S * 0.18;
  let y = ground - size,
    vy = 0,
    jumps = 0,
    blocks = [],
    next = 700,
    time = 0,
    score = 0,
    turn = 0;
  const jump = () => {
    if (jumps >= 2) return;
    vy = -S * 0.00185;
    jumps++;
  };
  return {
    key(code, down) {
      if (!['Space', 'ArrowUp', 'KeyW'].includes(code)) return false;
      if (down) jump();
      return true;
    },
    press: jump,
    tick(dt) {
      dt = Math.min(dt, 32);
      time += dt;
      const speed = S * (0.00062 + Math.min(0.00055, time * 8e-9));
      vy += S * 0.0000052 * dt;
      y += vy * dt;
      if (y >= ground - size) {
        y = ground - size;
        vy = jumps = 0;
        turn = Math.round(turn / (Math.PI / 2)) * (Math.PI / 2);
      } else turn += dt * 0.006;
      if ((next -= dt) < 0) {
        const tall = Math.random() < 0.3;
        blocks.push({
          x: S,
          w: S * (tall ? 0.05 : 0.05 + Math.random() * 0.06),
          h: S * (tall ? 0.2 : 0.09 + Math.random() * 0.05),
        });
        next = 850 + Math.random() * 850 - Math.min(300, time * 0.004);
      }
      for (const b of blocks) {
        b.x -= speed * dt;
        if (!b.done && b.x + b.w < px) {
          b.done = true;
          api.score(++score);
        }
        if (b.x < px + size * 0.88 && b.x + b.w > px + size * 0.12 && y + size * 0.92 > ground - b.h) return api.over();
      }
      blocks = blocks.filter((b) => b.x > -b.w);
    },
    draw(c) {
      g.fillStyle = c.dim;
      g.fillRect(0, ground, S, 2);
      g.fillStyle = c.text;
      for (const b of blocks) g.fillRect(b.x, ground - b.h, b.w, b.h);
      g.save();
      g.translate(px + size / 2, y + size / 2);
      g.rotate(turn);
      g.fillStyle = c.accent;
      g.fillRect(-size / 2, -size / 2, size, size);
      g.restore();
    },
  };
};
