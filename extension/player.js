// Watch-page tools: floating player, pop-out window, loop, boost, screenshot, moments.
const P = { meta: null, floating: false, why: '', loop: null, gain: null, pip: null };
const mp = () => document.getElementById('movie_player');
const vid = () => P.pip?.video || document.querySelector('#movie_player video.html5-main-video, #movie_player video');
const onWatch = () => location.pathname === '/watch';
const curId = () => (onWatch() ? new URLSearchParams(location.search).get('v') : null);

function togglePlay() {
  const v = vid();
  if (v) v.paused ? v.play().catch(() => {}) : v.pause();
}

/* ---------- Floating window inside YouTube ---------- */
function placeFloat(x, y, w) {
  const m = mp();
  if (!m) return;
  const f = S.settings.float;
  w = clamp(w ?? f.w, 240, Math.min(innerWidth - 24, 1100));
  const hh = (w * 9) / 16;
  x = clamp(x ?? f.x ?? innerWidth, 12, Math.max(12, innerWidth - w - 24));
  y = clamp(y ?? f.y ?? innerHeight, 12, Math.max(12, innerHeight - hh - 24));
  for (const [k, v] of [
    ['left', x],
    ['top', y],
    ['width', w],
    ['height', hh],
  ])
    m.style.setProperty(k, v + 'px', 'important');
  m.style.setProperty('right', 'auto', 'important');
  m.style.setProperty('bottom', 'auto', 'important');
  return { x, y, w, h: hh };
}
function buildFloatUi(m) {
  if (m.querySelector(':scope > #tv-fc')) return;
  const host = h('div', { id: 'tv-fc' }),
    root = host.attachShadow({ mode: 'open' });
  useCss(root, CSS_FLOAT);
  const title = h('span', { dir: 'auto' }),
    pp = h('button', { class: 'pp', 'aria-label': 'Play or pause' }),
    seek = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Position' }),
    tm = h('span', {}, '0:00');
  const b = (ic, label, fn) =>
    h(
      'button',
      {
        'aria-label': label,
        title: label,
        onclick: (e) => {
          e.stopPropagation();
          fn();
        },
      },
      icon(ic, 18),
    );
  const w = h(
    'div',
    { class: 'w' },
    h(
      'div',
      { class: 'tb' },
      title,
      b('talk', 'Comments', Talk.toggle),
      b('pop', 'Pop out over other apps', popOut),
      b('back', 'Back to the video page', () => {
        unfloat();
        A.close();
      }),
      b('x', 'Stop and close', closePlayer),
    ),
    pp,
    h('div', { class: 'sk' }, tm, seek),
  );
  root.append(w, ...['nw', 'ne', 'sw', 'se'].map((c) => h('div', { class: 'rz ' + c, 'data-c': c })));
  let drag = null;
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button,input') || e.button) return;
    const r = m.getBoundingClientRect();
    drag = { c: e.target.dataset?.c, px: e.clientX, py: e.clientY, r, moved: false };
    host.setPointerCapture(e.pointerId);
    m.classList.remove('tv-snap');
    e.preventDefault();
  });
  host.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.px,
      dy = e.clientY - drag.py;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (!drag.moved) return;
    const { r, c } = drag;
    if (c) {
      const w2 = clamp(r.width + (c[1] === 'e' ? dx : -dx), 240, 1100);
      placeFloat(c[1] === 'e' ? r.left : r.right - w2, c[0] === 's' ? r.top : r.bottom - (w2 * 9) / 16, w2);
    } else placeFloat(r.left + dx, r.top + dy, r.width);
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.moved) {
      if (e.type === 'pointerup') togglePlay();
      return;
    }
    const r = m.getBoundingClientRect();
    let { left: x, top: y } = r;
    const near = 70;
    if (!d.c) {
      if (x < near) x = 24;
      else if (innerWidth - r.right < near) x = innerWidth - r.width - 24;
      if (y < near + 56) y = 68;
      else if (innerHeight - r.bottom < near) y = innerHeight - r.height - 24;
    }
    m.classList.add('tv-snap');
    placeFloat(x, y, r.width);
    S.settings.float = { x, y, w: r.width };
    save('settings');
  };
  host.addEventListener('pointerup', end);
  host.addEventListener('pointercancel', end);
  for (const ev of ['click', 'dblclick', 'mousedown', 'mouseup', 'contextmenu', 'wheel'])
    host.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  pp.addEventListener('click', togglePlay);
  seek.addEventListener('input', () => {
    const v = vid();
    if (v?.duration) v.currentTime = (seek.value / 1000) * v.duration;
  });
  P.syncFloat = () => {
    const v = vid();
    if (!v || !P.floating) return;
    title.textContent = P.meta?.title || '';
    tm.textContent = clock(v.currentTime);
    if (v.duration && root.activeElement !== seek) seek.value = (v.currentTime / v.duration) * 1000;
    const s = v.paused ? 'play' : 'pause';
    if (pp.dataset.s !== s) {
      pp.dataset.s = s;
      pp.replaceChildren(icon(s, 26));
      w.classList.toggle('keep', v.paused);
    }
  };
  m.append(host);
}
function float(why = 'user') {
  const m = mp();
  if (!m || P.floating || P.pip || document.fullscreenElement) return false;
  buildFloatUi(m);
  m.setAttribute('popover', 'manual');
  try {
    m.showPopover();
  } catch {
    m.removeAttribute('popover');
    return false;
  }
  P.floating = true;
  A.view && A.redock();
  P.why = why;
  placeFloat();
  P.syncFloat?.();
  drawTools();
  return true;
}
function closePlayer() {
  vid()?.pause();
  P.dismissed = curId();
  unfloat();
  if (A.view) A.leave(); // Home was open over the video, so leave the video for real
}
function unfloat() {
  if (!P.floating) return;
  const m = mp();
  P.floating = false;
  P.why = '';
  A.view && A.redock();
  if (m) {
    try {
      m.hidePopover();
    } catch {}
    m.removeAttribute('popover');
    m.classList.remove('tv-snap');
    for (const k of ['left', 'top', 'width', 'height', 'right', 'bottom']) m.style.removeProperty(k);
  }
  page('reflow');
  drawTools();
}
addEventListener('resize', () => {
  if (P.floating) placeFloat();
});

/* ---------- Pop-out window that stays above other apps ---------- */
async function popOut() {
  const v = vid();
  if (!v) return A.toast('Play a video first');
  if (P.pip) {
    P.pip.win.close();
    return;
  }
  if (window.documentPictureInPicture) {
    let win;
    try {
      win = await documentPictureInPicture.requestWindow({ width: 480, height: 300 });
    } catch {}
    if (win) {
      unfloat();
      const home = v.parentElement,
        wasPlaying = !v.paused,
        t = themeVars(themeNow()),
        old = v.style.cssText;
      const st = win.document.createElement('style');
      st.textContent = `*{box-sizing:border-box}body{margin:0;height:100vh;display:flex;flex-direction:column;background:${t['--tv-bg']};color:${t['--tv-text']};font:600 13px system-ui}video{flex:1;min-height:0;width:100%;background:#000}.b{display:flex;gap:4px;align-items:center;padding:5px 8px}button{all:unset;cursor:pointer;height:32px;min-width:32px;padding:0 6px;display:grid;place-items:center;border-radius:8px}button:hover{background:${t['--tv-panel']}}button:focus-visible{outline:2px solid ${t['--tv-accent']}}input{flex:1;min-width:0;accent-color:${t['--tv-accent']}}svg{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}`;
      const play = h('button', { 'aria-label': 'Play or pause', onclick: togglePlay }),
        seek = h('input', { type: 'range', min: 0, max: 1000, 'aria-label': 'Position' }),
        tm = h('span', {}, '');
      seek.addEventListener('input', () => {
        if (v.duration) v.currentTime = (seek.value / 1000) * v.duration;
      });
      const jump = (d) =>
        h(
          'button',
          {
            'aria-label': `${d > 0 ? 'Forward' : 'Back'} 10 seconds`,
            onclick: () => {
              v.currentTime += d;
            },
          },
          d > 0 ? '+10' : '−10',
        );
      const rate = h(
        'button',
        {
          'aria-label': 'Speed',
          onclick: () => {
            const r = [1, 1.25, 1.5, 2, 0.75];
            v.playbackRate = r[(r.indexOf(v.playbackRate) + 1) % r.length];
            rate.textContent = v.playbackRate + '×';
          },
        },
        v.playbackRate + '×',
      );
      win.document.title = P.meta?.title || 'Tuvora';
      win.document.head.append(st);
      v.style.cssText = '';
      win.document.body.append(v, h('div', { class: 'b' }, play, jump(-10), jump(10), tm, seek, rate));
      const sync = () => {
        tm.textContent = clock(v.currentTime);
        seek.value = v.duration ? (v.currentTime / v.duration) * 1000 : 0;
        const s = v.paused ? 'play' : 'pause';
        if (play.dataset.s !== s) {
          play.dataset.s = s;
          play.replaceChildren(icon(s));
        }
      };
      const iv = setInterval(sync, 300);
      sync();
      P.pip = { win, video: v };
      if (wasPlaying) v.play().catch(() => {});
      drawTools();
      win.addEventListener('pagehide', () => {
        clearInterval(iv);
        const playing = !v.paused;
        P.pip = null;
        v.style.cssText = old;
        (home.isConnected ? home : document.querySelector('#movie_player .html5-video-container'))?.append(v);
        if (playing) v.play().catch(() => {});
        page('reflow');
        drawTools();
      });
      return;
    }
  }
  try {
    unfloat();
    document.pictureInPictureElement ? await document.exitPictureInPicture() : await v.requestPictureInPicture();
  } catch {
    A.toast('This browser blocked the pop-out window');
  }
}

/* ---------- Small tools ---------- */
function frame(w) {
  const v = vid();
  if (!v?.videoWidth) return null;
  const c = document.createElement('canvas');
  c.width = w || v.videoWidth;
  c.height = Math.round((c.width * v.videoHeight) / v.videoWidth);
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  return c;
}
function screenshot() {
  const c = frame();
  if (!c) return A.toast('Play a video first');
  c.toBlob((b) => {
    download(b, `${safeName(P.meta?.title)} ${clock(vid().currentTime).replace(/:/g, '-')}.png`);
    A.toast('Screenshot saved');
  });
}
function loopStep() {
  const v = vid();
  if (!v) return;
  const t = v.currentTime;
  if (!P.loop) {
    P.loop = { a: t };
    A.toast(`Loop starts at ${clock(t)}. Press again where it should end.`);
  } else if (P.loop.b == null && t > P.loop.a + 0.3) {
    P.loop.b = t;
    v.currentTime = P.loop.a;
    A.toast(`Looping ${clock(P.loop.a)} to ${clock(t)}`);
  } else {
    P.loop = null;
    A.toast('Loop off');
  }
  drawTools();
}
function boost(x) {
  const v = vid();
  if (!v) return;
  try {
    if (!P.gain || P.gain.v !== v) {
      if (x <= 1) return;
      const ctx = new AudioContext(),
        src = ctx.createMediaElementSource(v),
        g = ctx.createGain();
      src.connect(g).connect(ctx.destination);
      P.gain = { v, g, ctx, src };
    }
    P.gain.ctx.resume();
    P.gain.g.gain.value = x;
  } catch {
    A.toast('Volume boost is not available for this video');
  }
}
function saveMoment() {
  const v = vid();
  if (!v || !P.meta) return A.toast('Play a video first');
  let img = null;
  try {
    img = frame(320)?.toDataURL('image/jpeg', 0.7);
  } catch {}
  const m = {
    key: Date.now(),
    t: v.currentTime,
    note: '',
    img,
    v: { id: P.meta.id, title: P.meta.title, channel: P.meta.channel },
  };
  S.moments.unshift(m);
  save('moments');
  P.note = m;
  drawTools();
  A.toast(`Moment saved at ${clock(m.t)}`, 'Remove', () => dropMoment(m));
}
function dropMoment(m) {
  S.moments = S.moments.filter((x) => x.key !== m.key);
  save('moments');
  if (P.note?.key === m.key) P.note = null;
  drawTools();
  A.toast('Moment removed');
}
const nowVideo = () => {
  const v = vid(),
    a = document.querySelector(
      'ytd-watch-metadata #owner a[href^="/@"], ytd-watch-metadata #owner a[href^="/channel"]',
    );
  return P.meta && { ...P.meta, len: Math.round(v?.duration) || 0, chUrl: a?.getAttribute('href') || '' };
};

/* ---------- Tool strip under the video ---------- */
let toolRoot = null,
  toolSig = '';
const TOOLS = {
  pin: 'Pin',
  later: 'Later',
  float: 'Float',
  talk: 'Comments',
  scissors: 'Clip',
  save: 'Download',
  pop: 'Pop out',
  moments: 'Moment',
  loop: 'Loop',
  phone: 'Phone',
  boost: 'Volume boost',
};
// Everything the strip can do. Tools listed in settings.hiddenTools live in its More menu instead.
function toolList({ pinned, later }) {
  const withVideo = (fn) => () => nowVideo() && fn(nowVideo());
  const loop = !P.loop ? 'Loop' : P.loop.b == null ? 'Set loop end' : `Stop loop ${clock(P.loop.a)}–${clock(P.loop.b)}`;
  const gain = P.gain?.g.gain.value || 1;
  return [
    { key: 'pin', ic: 'pin', label: pinned ? 'Pinned' : 'Pin', fn: withVideo(A.pin), on: pinned },
    { key: 'later', ic: 'later', label: later ? 'Saved' : 'Later', fn: withVideo(A.later), on: !!later },
    {
      key: 'float',
      ic: 'float',
      label: P.floating ? 'Dock' : 'Float',
      fn: () => (P.floating ? unfloat() : float()),
      on: P.floating,
      keys: 'Shift+F',
    },
    { key: 'talk', ic: 'talk', label: 'Comments', fn: Talk.toggle, on: !!Talk.el, keys: 'Shift+T' },
    { key: 'scissors', ic: 'scissors', label: 'Clip', fn: () => Clip.open(), keys: 'Shift+C' },
    { key: 'save', ic: 'save', label: 'Download', fn: (e) => A.menuAt(e?.currentTarget, SAVES), on: false },
    { key: 'pop', ic: 'pop', label: 'Pop out', fn: popOut, on: !!P.pip, keys: 'Shift+O' },
    { key: 'moments', ic: 'moments', label: 'Save moment', fn: saveMoment, keys: 'Shift+M' },
    { key: 'loop', ic: 'loop', label: loop, fn: loopStep, on: !!P.loop, keys: 'Shift+L' },
    { key: 'phone', ic: 'phone', label: 'Continue on phone', fn: () => A.phone() },
    {
      key: 'boost',
      ic: 'boost',
      label: `Volume boost: ${Math.round(gain * 100)}%`,
      fn: () => {
        const next = { 1: 1.5, 1.5: 2, 2: 3 }[gain] || 1;
        boost(next);
        A.toast(`Volume at ${next * 100}%`);
        drawTools();
      },
    },
  ];
}
const SAVES = [
  ['scissors', 'Save a section: video, MP3 or GIF', () => Clip.open(), 'Shift+C'],
  ['camera', 'Save this frame as a picture', () => screenshot(), 'Shift+S'],
  ['save', 'Whole video, with YouTube', () => youtubeDownload()],
];
// Presses YouTube's own Download button, which decides what this account and video allow
function youtubeDownload() {
  const all = [...document.querySelectorAll('ytd-watch-metadata #actions button')];
  const own =
    document.querySelector('ytd-watch-metadata ytd-download-button-renderer button') ||
    all.find((x) =>
      /download|تنزيل|télécharger|descargar|herunterladen|скачать|indir/i.test(
        (x.getAttribute('aria-label') || '') + x.textContent,
      ),
    );
  if (!own)
    return A.toast('YouTube has no Download button for this video. Look under its "…" menu, or save a section.');
  own.click();
}
function boostSlider() {
  const range = h('input', {
      type: 'range',
      min: 100,
      max: 300,
      step: 10,
      value: (P.gain?.g.gain.value || 1) * 100,
      'aria-label': 'Volume boost',
      title: 'Volume boost',
    }),
    pct = h('span', {}, range.value + '%');
  range.addEventListener('input', () => {
    boost(range.value / 100);
    pct.textContent = range.value + '%';
  });
  return h('label', {}, icon('boost', 18), range, pct);
}
function drawTools() {
  if (!S.settings.on || !onWatch()) return;
  const below = document.querySelector('ytd-watch-flexy #below');
  if (!below) return;
  let host = document.getElementById('tv-tools');
  if (!host) {
    host = h('div', { id: 'tv-tools' });
    toolSig = '';
    toolRoot = host.attachShadow({ mode: 'open' });
    useCss(toolRoot, CSS_BASE, CSS_TOOLS);
    host.addEventListener('keydown', (e) => typing(e) && e.stopPropagation());
  }
  if (host.parentElement !== below) below.prepend(host);
  const nv = nowVideo(),
    id = curId(),
    pinned = S.pins.some((p) => p.id === id),
    later = S.later[id];
  host.toggleAttribute('data-icons', !S.settings.toolLabels);
  host.toggleAttribute('data-plain', S.settings.noSlop);
  const off = S.settings.hiddenTools;
  // Redraw only when something on the strip changed, so typing a note is never interrupted
  const sig = JSON.stringify([
    id,
    nv?.id,
    pinned,
    !!later,
    P.floating,
    !!P.pip,
    !!Talk.el,
    P.loop,
    P.note?.key,
    P.gain?.g.gain.value,
    off,
  ]);
  if (sig === toolSig) return;
  toolSig = sig;
  const b = (ic, label, fn, on, key) =>
    h(
      'button',
      { 'aria-label': label, onclick: fn, class: on ? 'on' : '', title: key ? `${label} (${key})` : label },
      icon(ic, 18),
      h('span', {}, label),
    );
  const tools = toolList({ pinned, later });
  const inMenu = tools.filter((t) => off.includes(t.key));
  const kids = [
    h(
      'div',
      { class: 'tools' },
      ...tools
        .filter((t) => !off.includes(t.key))
        .map((t) => (t.key === 'boost' ? boostSlider() : b(t.ic, t.label, t.fn, t.on, t.keys))),
      inMenu.length &&
        b('more', 'More', (e) =>
          A.menuAt(
            e.currentTarget,
            inMenu.map((t) => [t.ic, t.label, t.fn, t.keys]),
          ),
        ),
    ),
  ];
  if (P.note) {
    const inp = h('input', {
        class: 'in',
        placeholder: 'What happens here?',
        'aria-label': 'Note for this moment',
        dir: 'auto',
      }),
      done = () => {
        P.note.note = inp.value.trim();
        save('moments');
        P.note = null;
        drawTools();
      };
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') done();
    });
    kids.push(
      h(
        'div',
        { class: 'note' },
        P.note.img && h('img', { src: P.note.img, alt: '' }),
        inp,
        h('button', { class: 'b p', onclick: done }, 'Save note'),
        h('button', { class: 'b', onclick: () => dropMoment(P.note) }, 'Remove'),
      ),
    );
    setTimeout(() => inp.focus());
  }
  toolRoot.replaceChildren(...kids);
}

/* ---------- Heartbeat: progress, loop, auto-float ---------- */
let lastSaved = 0,
  lastTools = '';
async function beat() {
  if (!alive() || !S.settings.on) return;
  if (!onWatch()) {
    if (P.floating) unfloat();
    Talk.close();
    return;
  }
  const v = vid(),
    m = await page('meta');
  if (!v || !m) return;
  if (m.id !== P.meta?.id) {
    P.loop = null;
    P.note = null;
  }
  if (m.id !== P.meta?.id && S.settings.comments.auto && Talk.find()) Talk.open();
  P.meta = m;
  P.syncFloat?.();
  const k =
    m.id + m.title + document.querySelector('ytd-watch-flexy #below')?.contains(document.getElementById('tv-tools'));
  if (k !== lastTools) {
    lastTools = k;
    drawTools();
  }
  if (m.ad || m.live || m.id !== curId() || v.paused || !v.duration || Date.now() - lastSaved < 5000 || Clip.busy)
    return;
  lastSaved = Date.now();
  const pct = v.currentTime / v.duration;
  if (v.currentTime > 10) {
    S.progress[m.id] = { ...slim(nowVideo()), t: v.currentTime, dur: v.duration, at: Date.now() };
    const keys = Object.keys(S.progress);
    if (keys.length > 600)
      keys
        .sort((a, b) => S.progress[a].at - S.progress[b].at)
        .slice(0, keys.length - 600)
        .forEach((x) => delete S.progress[x]);
    save('progress');
    const l = S.later[m.id];
    if (l) {
      const c = pct > 0.92 ? 'done' : l.col === 'todo' ? 'doing' : l.col;
      if (c !== l.col) {
        l.col = c;
        save('later');
      }
    }
  }
}
function loopTick() {
  const v = vid();
  if (P.loop?.b != null && v && !Clip.busy && (v.currentTime >= P.loop.b || v.currentTime < P.loop.a - 1))
    v.currentTime = P.loop.a;
  requestAnimationFrame(loopTick);
}
function autoFloat() {
  if (!S.settings.on || !S.settings.autoFloat || !onWatch() || A.view || Clip.isOpen || P.pip) return;
  const box =
    document.querySelector('ytd-watch-flexy #player-container-outer') ||
    document.querySelector('ytd-watch-flexy #player');
  if (!box) return;
  const gone = box.getBoundingClientRect().bottom < 90,
    v = vid();
  if (gone && !P.floating && v && !v.paused && P.dismissed !== curId()) float('scroll');
  else if (!gone && P.floating && P.why === 'scroll') unfloat();
  if (!gone) P.dismissed = null;
}
