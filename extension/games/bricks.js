const COLS = 8;
export default (g, S, api) => {
  const bw = S / COLS,
    bh = S * 0.055,
    pw = S * 0.22,
    r = S * 0.017;
  let bricks = [],
    x = S / 2,
    hold = 0,
    ball,
    level = 0,
    score = 0;
  const wall = () => {
    level++;
    for (let y = 0; y < Math.min(7, 3 + level); y++)
      for (let c = 0; c < COLS; c++) bricks.push([c * bw, S * 0.09 + y * bh, y]);
    const speed = S * (0.00062 + level * 0.00006);
    ball = { x, y: S * 0.88, vx: speed * 0.6, vy: -speed, speed };
  };
  wall();
  return {
    key(code, down) {
      const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code];
      if (!d) return false;
      hold = down ? d : hold === d ? 0 : hold;
      return true;
    },
    pointer(px) {
      x = px;
    },
    tick(dt) {
      dt = Math.min(dt, 32);
      x = Math.min(S - pw / 2, Math.max(pw / 2, x + hold * S * 0.0011 * dt));
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if ((ball.x < r && ball.vx < 0) || (ball.x > S - r && ball.vx > 0)) ball.vx *= -1;
      if (ball.y < r && ball.vy < 0) ball.vy *= -1;
      if (ball.vy > 0 && ball.y > S * 0.93 - r && ball.y < S * 0.96 && Math.abs(ball.x - x) < pw / 2 + r) {
        const a = ((ball.x - x) / (pw / 2)) * 1.05;
        ball.vx = Math.sin(a) * ball.speed * 1.17;
        ball.vy = -Math.cos(a) * ball.speed * 1.17;
      }
      const hit = bricks.findIndex(
        ([bx, by]) => ball.x > bx - r && ball.x < bx + bw + r && ball.y > by - r && ball.y < by + bh + r,
      );
      if (hit >= 0) {
        const [bx, by] = bricks[hit];
        const side =
          Math.min(Math.abs(ball.x - bx), Math.abs(ball.x - bx - bw)) <
          Math.min(Math.abs(ball.y - by), Math.abs(ball.y - by - bh));
        side ? (ball.vx *= -1) : (ball.vy *= -1);
        bricks.splice(hit, 1);
        api.score(++score);
        if (!bricks.length) wall();
      }
      if (ball.y > S + r) api.over();
    },
    draw(c) {
      for (const [bx, by, y] of bricks) {
        g.globalAlpha = 1 - y * 0.11;
        g.fillStyle = c.accent;
        g.fillRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
      }
      g.globalAlpha = 1;
      g.fillStyle = c.text;
      g.beginPath();
      g.roundRect(x - pw / 2, S * 0.93, pw, S * 0.026, S * 0.013);
      g.fill();
      g.beginPath();
      g.arc(ball.x, ball.y, r, 0, 7);
      g.fill();
    },
  };
};
