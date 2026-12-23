// Storage, DOM helper, icons, small utilities. Shared by all content files.
const DEFAULTS = {
  settings: {
    on: true,
    theme: 'glass',
    custom: {},
    sections: ['pins', 'continue', 'later', 'subs', 'feed'],
    hiddenSections: ['later', 'subs'],
    zoomMode: 'smart',
    noSlop: false,
    css: '',
    presets: [],
    hiddenTools: ['pop', 'moments', 'loop', 'phone', 'boost'],
    tidy: 1,
    spaceTabs: true,
    lengthStyle: 'buttons',
    lengths: '5, 15, 30, 60+',
    tabStyle: 'filled',
    clip: { video: 'high', sound: '192', gif: '480' },
    toolLabels: true,
    hideRelated: false,
    hideComments: false,
    hideDesc: false,
    hideShorts: true,
    hideWatched: false,
    hideTopics: true,
    hideViews: false,
    calmTitles: false,
    blockWords: [],
    autoFloat: true,
    homeAction: 'float',
    showBack: false,
    tellYouTube: true,
    rows: ['top', 'spaces', 'new', 'quick', 'long', 'channels', 'rest'],
    hiddenRows: [],
    banner: true,
    bannerSpin: true,
    hiddenDock: ['moments'],
    comments: { x: null, y: null, w: 400, h: 520, opacity: 82, idle: 100, size: 100, blur: 14, auto: false },
    games: { on: false, off: [], last: 'snake', best: {}, x: null, y: null, w: 320, opacity: 96 },
    float: { x: null, y: null, w: 420 },
  },
  pins: [],
  later: {},
  dropped: {},
  progress: {},
  moments: [],
  spaces: [],
  blockedChannels: [],
  hiddenVideos: [],
  photo: null,
};
const S = structuredClone(DEFAULTS);
const T = { subs: new Set() };
const alive = () => {
  try {
    return !!chrome.runtime?.id;
  } catch {
    return false;
  }
};
const save = (...keys) => {
  if (alive()) chrome.storage.local.set(Object.fromEntries(keys.map((k) => [k, S[k]]))).catch(() => {});
};
// Storage returns object keys in its own order, so compare contents and ignore order.
const sorted = (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
    : v;
const same = (a, b) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted);
const loadState = async () => {
  const got = await chrome.storage.local.get(Object.keys(DEFAULTS));
  for (const k in got) S[k] = k === 'settings' ? { ...structuredClone(DEFAULTS.settings), ...got[k] } : got[k];
  // Version 1.2 moved rarely used buttons into menus; do that once for people who are updating
  if (got.settings && !got.settings.tidy) {
    S.settings.hiddenTools = [...new Set([...S.settings.hiddenTools, ...DEFAULTS.settings.hiddenTools])];
    S.settings.tidy = 1;
  }
  for (const k of DEFAULTS.settings.sections)
    if (!S.settings.sections.includes(k)) {
      S.settings.sections.splice(-1, 0, k);
      if (!S.settings.hiddenSections.includes(k)) S.settings.hiddenSections.push(k);
    }
  chrome.storage.onChanged.addListener((ch) => {
    for (const k in ch)
      if (k in DEFAULTS) {
        if (same(S[k], ch[k].newValue)) continue;
        S[k] = ch[k].newValue ?? structuredClone(DEFAULTS[k]);
        T.subs.forEach((f) => f(k));
      }
  });
};

let reqId = 0;
const waiting = new Map();
document.addEventListener('tuvora:res', (e) => {
  try {
    const m = JSON.parse(e.detail);
    waiting.get(m.id)?.(m.data);
    waiting.delete(m.id);
  } catch {}
});
const page = (fn, arg) =>
  new Promise((res) => {
    const id = ++reqId;
    waiting.set(id, res);
    document.dispatchEvent(new CustomEvent('tuvora:req', { detail: JSON.stringify({ id, fn, arg }) }));
    setTimeout(() => {
      if (waiting.delete(id)) res(null);
    }, 15000);
  });

const ICONS = {
  save: 'M12 4v11M7 10.500l5 5 5-5M5 19h14',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  talk: 'M5 5h14v10h-8l-4 4v-4H5z',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4',
  game: 'M7 8h10a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.600h-4A4 4 0 0 1 3 13v-1a4 4 0 0 1 4-4zM8 10.300v3.400M6.300 12h3.400M16.500 12h.01',
  no: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM6.500 17.500l11-11',
  home: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z',
  subs: 'M5 9h14v10H5zM7 6h10M9 3h6M10.5 11.5v5l4-2.5z',
  later: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v5h-4z',
  moments: 'M7 4h10v16l-5-4-5 4zM12 7v5M9.5 9.5h5',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8 5v14M16 5v14',
  studio: 'M5 7h7M16 7h3M5 12h2M11 12h8M5 17h9M18 17h1M14 5v4M9 10v4M16 15v4',
  search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20 20',
  pin: 'M9 4h6l-1 6 3 3v2H7v-2l3-3zM12 15v6',
  check: 'M5 12.5 10 17l9-10',
  plus: 'M12 5v14M5 12h14',
  clock: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.5l3 2',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  x: 'M6 6l12 12M18 6 6 18',
  float: 'M4 5h16v14H4zM12 12h6v5h-6z',
  pop: 'M11 6H5v13h13v-6M14 4h6v6M20 4l-9 9',
  scissors:
    'M7 5a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 7 5zM7 14.6A2.2 2.2 0 1 1 7 19a2.2 2.2 0 0 1 0-4.4zM8.8 8.5 20 17M8.8 15.5 20 7',
  loop: 'M7 7h10a3 3 0 0 1 3 3v1M17 17H7a3 3 0 0 1-3-3v-1M14 4l3 3-3 3M10 14l-3 3 3 3',
  camera: 'M4 8h4l1.5-2.5h5L16 8h4v11H4zM12 10.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  boost: 'M4 10v4h3l5 4V6L7 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
  dice: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01',
  back: 'M10 6 4 12l6 6M4 12h16',
  tab: 'M4 6h16v12H4zM4 10h16',
  hide: 'M4 4l16 16M9.5 9.6A3.2 3.2 0 0 0 14.4 14.4M6 7.5C4.2 8.8 3 10.6 2.5 12c1.3 3.200 5 6 9.500 6 1.500 0 2.900-.3 4.100-.8M10 6.200c.6-.1 1.300-.2 2-.2 4.500 0 8.200 2.800 9.500 6-.4 1-1.100 2.100-2.100 3.100',
  left: 'M14 6l-6 6 6 6',
  right: 'M10 6l6 6-6 6',
  library: 'M4 5v14M8 5v14M12 5.5 17 19M20 19H4',
  shuffle: 'M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4.500l2.500 2.500L18 9.500M18 14.500l2.500 2.500-2.500 2.500',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  bolt: 'M13 3 5 14h6l-1 7 8-11h-6z',
  classic: 'M4 6h16v12H4zM8 6v12',
};
const icon = (name, size = 20) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', size);
  s.setAttribute('height', size);
  s.setAttribute('class', 'i i-' + name);
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICONS[name]);
  s.append(p);
  return s;
};
const h = (tag, props, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'value' || k === 'checked') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((k) => k != null && k !== false));
  return e;
};
const btn = (ic, label, onclick, cls = '') =>
  h('button', { class: 'ib ' + cls, 'aria-label': label, title: label, onclick }, icon(ic));

const clock = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const H = Math.floor(s / 3600),
    m = Math.floor(s / 60) % 60,
    x = String(s % 60).padStart(2, '0');
  return H ? `${H}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};
const secs = (t) => (/^\d+(:\d\d)+$/.test(t || '') ? t.split(':').reduce((a, b) => a * 60 + +b, 0) : 0);
const ago = (ts) => {
  const d = Math.floor((Date.now() - ts) / 864e5);
  return d < 1
    ? 'today'
    : d < 2
      ? 'yesterday'
      : d < 30
        ? `${d} days ago`
        : d < 60
          ? 'a month ago'
          : d < 365
            ? `${Math.floor(d / 30)} months ago`
            : 'over a year ago';
};
const ageDays = (t) => {
  const m = /(\d+)\s*(s|mo|m|h|d|w|y)/i.exec((t || '').replace(/streamed|premiered/i, '').trim());
  if (!m) return 1e6;
  const u = m[2].toLowerCase();
  return (
    m[1] *
    (u.startsWith('mo')
      ? 30
      : u[0] === 'm'
        ? 1 / 1440
        : u[0] === 's'
          ? 0
          : u[0] === 'h'
            ? 1 / 24
            : u[0] === 'd'
              ? 1
              : u[0] === 'w'
                ? 7
                : 365)
  );
};
const slim = (v) => ({
  id: v.id,
  title: v.title,
  channel: v.channel,
  chId: v.chId,
  chUrl: v.chUrl,
  avatar: v.avatar,
  views: v.views,
  age: v.age,
  len: v.len,
});
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const typing = (e) => {
  const t = e.composedPath()[0];
  return t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName || '');
};
const calm = (t) =>
  S.settings.calmTitles &&
  t &&
  t.replace(/[^A-Za-z]/g, '').length > 6 &&
  t.replace(/[^A-Z]/g, '').length / t.replace(/[^A-Za-z]/g, '').length > 0.45
    ? t
        .toLowerCase()
        .replace(/(^|[.!?]\s+)([a-z])/g, (m) => m.toUpperCase())
        .replace(/([!?])[!?]+/g, '$1')
    : t;
const videoUrl = (id, t) => `/watch?v=${id}${t ? `&t=${Math.floor(t)}s` : ''}`;
const download = (blob, name) => {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
};
const safeName = (s) =>
  (s || 'video')
    .replace(/[\\/:*?"<>|#%&{}$!'@+`=]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 70);
