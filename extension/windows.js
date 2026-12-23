// Small floating windows: YouTube's own comments, and the minigames.

// Lets a popover be dragged by its handle. Position and size are kept in settings[key].
function movable(el, handle, key, min = 220) {
  const box = () => S.settings[key];
  const place = () => {
    const b = box(),
      w = clamp(b.w, min, innerWidth - 16),
      hh = b.h ? clamp(b.h, min, innerHeight - 16) : el.offsetHeight;
    el.style.width = w + 'px';
    if (b.h) el.style.height = hh + 'px';
    el.style.left = clamp(b.x ?? innerWidth - w - 24, 8, Math.max(8, innerWidth - w - 8)) + 'px';
    el.style.top = clamp(b.y ?? 72, 8, Math.max(8, innerHeight - Math.min(hh, 120) - 8)) + 'px';
  };
  let from = null;
  handle.addEventListener('pointerdown', (e) => {
    if (e.button || e.composedPath()[0].closest?.('button,input,select')) return;
    from = { dx: e.clientX - el.offsetLeft, dy: e.clientY - el.offsetTop };
    handle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  handle.addEventListener('pointermove', (e) => {
    if (!from) return;
    Object.assign(box(), { x: e.clientX - from.dx, y: e.clientY - from.dy });
    place();
  });
  const end = () => {
    if (!from) return;
    from = null;
    Object.assign(box(), { x: el.offsetLeft, y: el.offsetTop });
    save('settings');
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  return place;
}
const ease = (el, frames, ms = 220) => {
  const m = themeNow().motion;
  return m < 0.1 || matchMedia('(prefers-reduced-motion:reduce)').matches
    ? Promise.resolve()
    : Promise.race([
        el.animate(frames, { duration: ms * m, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.catch(() => {}),
        new Promise((r) => setTimeout(r, ms * m + 60)), // Never wait on a slow or hidden page
      ]);
};
const GROW = [
  { opacity: 0, transform: 'translateY(16px) scale(.96)' },
  { opacity: 1, transform: 'none' },
];

/* ---------- Comments ---------- */
const Talk = { el: null, place: null, watch: null };
Talk.find = () => document.querySelector('ytd-watch-flexy ytd-comments#comments, ytd-watch-flexy ytd-comments');
Talk.style = () => {
  const c = S.settings.comments,
    r = document.documentElement.style;
  r.setProperty('--tv-co', c.opacity + '%');
  r.setProperty('--tv-ci', c.idle / 100);
  r.setProperty('--tv-cz', c.size / 100);
  r.setProperty('--tv-cb', c.blur + 'px');
};
Talk.open = () => {
  if (Talk.el) return;
  const el = Talk.find();
  if (!onWatch() || !el) return A.toast('Open a video first, then pop out its comments');
  Talk.style();
  const host = h('div', { id: 'tv-talk' }),
    sh = host.attachShadow({ mode: 'open' }),
    c = S.settings.comments;
  useCss(sh, CSS_BASE, CSS_WIN);
  const op = h('input', {
    type: 'range',
    min: 0,
    max: 100,
    value: c.opacity,
    title: 'Background',
    'aria-label': 'Background opacity',
  });
  op.addEventListener('input', () => {
    c.opacity = +op.value;
    Talk.style();
  });
  op.addEventListener('change', () => save('settings'));
  const zoom = (d) => () => {
    c.size = clamp(c.size + d, 60, 160);
    Talk.style();
    save('settings');
  };
  const bar = h(
    'header',
    { class: 'wb' },
    h('b', {}, 'Comments'),
    op,
    h('button', { class: 'ib', title: 'Smaller text', 'aria-label': 'Smaller text', onclick: zoom(-10) }, 'A−'),
    h('button', { class: 'ib', title: 'Larger text', 'aria-label': 'Larger text', onclick: zoom(10) }, 'A+'),
    btn('x', 'Close comments', () => Talk.close(true)),
  );
  sh.append(bar);
  el.prepend(host);
  el.setAttribute('popover', 'manual');
  try {
    el.showPopover();
  } catch {
    host.remove();
    el.removeAttribute('popover');
    return;
  }
  Talk.el = el;
  Talk.place = movable(el, host, 'comments', 260);
  Talk.place();
  ease(el, GROW);
  let t;
  Talk.watch = new ResizeObserver(() => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (Talk.el !== el || !el.offsetWidth) return;
      const { offsetWidth: w, offsetHeight: hh } = el;
      if (Math.abs(w - c.w) < 2 && Math.abs(hh - c.h) < 2) return;
      Object.assign(S.settings.comments, { w, h: hh });
      save('settings');
    }, 300);
  });
  Talk.watch.observe(el);
  drawTools();
};
Talk.close = async (animate) => {
  const el = Talk.el;
  if (!el) return;
  Talk.el = null;
  Talk.watch.disconnect();
  if (animate) await ease(el, [...GROW].reverse(), 150);
  try {
    el.hidePopover();
  } catch {}
  el.removeAttribute('popover');
  el.querySelector(':scope > #tv-talk')?.remove();
  for (const k of ['left', 'top', 'width', 'height']) el.style.removeProperty(k);
  drawTools();
};
Talk.toggle = () => (Talk.el ? Talk.close(true) : Talk.open());

/* ---------- Minigames ---------- */
const GAMES = {
  snake: ['Snake', 'Arrow keys'],
  merge: ['Merge', 'Arrow keys'],
  bricks: ['Bricks', 'Mouse or arrow keys'],
  hop: ['Hop', 'Space or click, twice to jump higher'],
};
const Play = { el: null, active: false };
Play.list = () => Object.keys(GAMES).filter((k) => !S.settings.games.off.includes(k));
Play.open = async (id) => {
  const g = S.settings.games,
    list = Play.list();
  id = list.includes(id) ? id : list.includes(g.last) ? g.last : list[0];
  if (!g.on || !id) return A.toast('All minigames are switched off');
  if (Play.el) return Play.start(id);
  const host = h('div', { id: 'tv-game', popover: 'manual' }),
    sh = host.attachShadow({ mode: 'open' });
  useCss(sh, CSS_BASE, CSS_WIN);
  const pick = h(
    'select',
    { 'aria-label': 'Choose a game', onchange: () => Play.start(pick.value) },
    ...list.map((k) => h('option', { value: k }, GAMES[k][0])),
  );
  const score = h('span', { class: 'sc' }),
    bar = h(
      'header',
      { class: 'wb' },
      pick,
      score,
      btn('loop', 'Start again', () => Play.start(pick.value, true)),
      btn('x', 'Close game', () => Play.close(true)),
    );
  const canvas = h('canvas', { tabindex: 0, 'aria-label': 'Game' }),
    note = h('button', { class: 'gn' }),
    probe = h('i', { hidden: true });
  sh.append(bar, h('div', { class: 'gb' }, canvas, note), probe, h('div', { class: 'gr', title: 'Resize' }));
  for (const ev of ['keydown', 'keyup', 'keypress']) host.addEventListener(ev, (e) => e.stopPropagation());
  document.body.append(host);
  host.showPopover();
  Object.assign(Play, { el: host, canvas, note, score, pick, probe });
  Play.place = movable(host, bar, 'games', 200);
  Play.place();
  ease(host, GROW);
  const grip = sh.querySelector('.gr');
  let down = null;
  grip.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, w: g.w };
    grip.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  grip.addEventListener('pointermove', (e) => {
    if (!down) return;
    S.settings.games.w = clamp(down.w + e.clientX - down.x, 200, Math.min(620, innerHeight - 110));
    Play.place();
    Play.fit();
  });
  grip.addEventListener('pointerup', () => {
    down = null;
    save('settings');
  });
  const pos = (e) => ((e.clientX - canvas.getBoundingClientRect().left) / canvas.clientWidth) * 400;
  canvas.addEventListener('pointermove', (e) => Play.active && Play.game?.pointer?.(pos(e)));
  canvas.addEventListener('pointerdown', () => Play.active && Play.game?.press?.());
  note.addEventListener('click', () => (Play.ended ? Play.start(pick.value, true) : Play.resume()));
  Play.start(id);
};
Play.fit = () => {
  const { canvas } = Play,
    px = Math.round(canvas.clientWidth * devicePixelRatio);
  if (px && canvas.width !== px) canvas.width = canvas.height = px;
  Play.paint();
};
Play.colors = () => {
  const read = (v) => {
    Play.probe.style.color = `var(${v})`;
    return getComputedStyle(Play.probe).color;
  };
  Play.c = {
    accent: read('--tv-accent'),
    text: read('--tv-text'),
    dim: read('--tv-dim'),
    solid: read('--tv-solid'),
    panel: read('--tv-panel'),
    ink: read('--tv-ink'),
    font: getComputedStyle(Play.el).fontFamily || 'sans-serif',
  };
};
Play.paint = () => {
  if (!Play.game) return;
  const g = Play.ctx,
    k = Play.canvas.width / 400;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, 400, 400);
  Play.game.draw(Play.c);
};
Play.start = async (id, go) => {
  let make;
  try {
    const { default: games } = await import(chrome.runtime.getURL('games/index.js'));
    make = (await games[id]()).default;
  } catch {
    return A.toast('That game could not be loaded');
  }
  if (!Play.el) return;
  const g = S.settings.games;
  g.last = Play.pick.value = id;
  Play.ended = false;
  Play.ctx = Play.canvas.getContext('2d');
  const show = (n) => (Play.score.textContent = `${n}  ·  best ${Math.max(n, g.best[id] || 0)}`);
  let points = 0;
  Play.game = make(Play.ctx, 400, {
    score: (n) => show((points = n)),
    over: () => {
      Play.ended = true;
      if (points > (g.best[id] || 0)) g.best = { ...g.best, [id]: points };
      save('settings');
      Play.pause(points && points === g.best[id] ? `New best: ${points}! Play again` : 'Game over. Play again');
    },
  });
  show(0);
  save('settings');
  Play.colors();
  Play.fit();
  go ? Play.resume() : Play.pause(`Play ${GAMES[id][0]}`, GAMES[id][1]);
};
Play.resume = () => {
  if (Play.ended || !Play.game) return;
  Play.active = true;
  Play.note.hidden = true;
  Play.canvas.focus({ preventScroll: true });
  let last = performance.now();
  const loop = (now) => {
    if (!Play.active) return;
    Play.game.tick(Math.min(60, now - last));
    last = now;
    if (Play.active) Play.paint();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};
Play.pause = (title = 'Paused. Click to go on', hint) => {
  if (!Play.el) return;
  const was = Play.active;
  Play.active = false;
  Play.paint();
  Play.note.replaceChildren(h('b', {}, title), hint ? h('span', {}, hint) : '');
  Play.note.hidden = false;
  Play.note.disabled = true; // A key still held down must not restart at once
  setTimeout(() => {
    if (!Play.el) return;
    Play.note.disabled = false;
    if (was && document.hasFocus()) Play.note.focus({ preventScroll: true });
  }, 350);
};
Play.close = async (animate) => {
  const el = Play.el;
  if (!el) return;
  Object.assign(Play, { el: null, active: false, game: null });
  if (animate) await ease(el, [...GROW].reverse(), 150);
  el.remove();
};
// Keys reach the game only while it is being played, so YouTube's shortcuts keep working otherwise
for (const type of ['keydown', 'keyup'])
  addEventListener(
    type,
    (e) => {
      if (!Play.active || e.ctrlKey || e.metaKey || e.altKey) return;
      if (type === 'keydown' && e.key === 'Escape') Play.pause();
      else if (!Play.game.key?.(e.code, type === 'keydown')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
addEventListener('pointerdown', (e) => Play.active && !e.composedPath().includes(Play.el) && Play.pause(), true);
addEventListener('blur', () => Play.active && Play.pause());
document.addEventListener('visibilitychange', () => document.hidden && Play.active && Play.pause());

addEventListener('resize', () => {
  Talk.el && Talk.place();
  Play.el && Play.place();
});
// Entering fullscreen covers open windows, so lift them back on top
document.addEventListener('fullscreenchange', () => {
  for (const el of [Talk.el, Play.el])
    if (el) {
      el.hidePopover();
      el.showPopover();
    }
});
