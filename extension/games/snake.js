const N = 17;
const DIRS = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};
export default (g, S, api) => {
  const cell = S / N;
  let body = [
      [8, 9],
      [7, 9],
      [6, 9],
    ],
    dir = [1, 0],
    turns = [],
    food,
    wait = 0,
    score = 0;
  const place = () => {
    do food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)];
    while (body.some((b) => b[0] === food[0] && b[1] === food[1]));
  };
  place();
  return {
    key(code) {
      const d = DIRS[code],
        last = turns.at(-1) || dir;
      if (d && turns.length < 3 && d[0] !== -last[0] && d[1] !== -last[1]) turns.push(d);
      return !!d;
    },
    tick(dt) {
      wait += dt;
      const step = Math.max(70, 135 - score * 2);
      if (wait < step) return;
      wait -= step;
      dir = turns.shift() || dir;
      const head = [body[0][0] + dir[0], body[0][1] + dir[1]];
      const eats = head[0] === food[0] && head[1] === food[1];
      if (!eats) body.pop();
      if (head.some((v) => v < 0 || v >= N) || body.some((b) => b[0] === head[0] && b[1] === head[1]))
        return api.over();
      body.unshift(head);
      if (eats) {
        api.score(++score);
        place();
      }
    },
    draw(c) {
      g.fillStyle = c.accent;
      g.beginPath();
      g.arc((food[0] + 0.5) * cell, (food[1] + 0.5) * cell, cell * 0.34, 0, 7);
      g.fill();
      g.strokeStyle = c.text;
      g.lineWidth = cell * 0.72;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      body.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x + 0.5) * cell, (y + 0.5) * cell));
      g.stroke();
    },
  };
};
