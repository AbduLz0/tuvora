// The Tuvora shell: home, subscriptions, search, Later board, moments, spaces, dock, Studio, command bar.
const A = { view: null, arg: null, classic: false, limit: 0, feeds: {}, hud: null };
(() => {
  const root = document.documentElement,
    set = () => S.settings;
  let back,
    shell,
    scroll,
    stage,
    wrap,
    expEl,
    billT,
    dockEl,
    sheetEl,
    modal,
    menuEl,
    toastEl,
    io,
    shownPath = '';
  const firstUrl = location.pathname + location.search;

  /* ---------- Setup ---------- */
  const host = (id) => {
    const e = h('div', { id }),
      r = e.attachShadow({ mode: 'open' });
    return [e, r];
  };
  function mount() {
    const [b, br] = host('tv-back'),
      [s, sr] = host('tv-shell'),
      [u, ur] = host('tv-hud');
    useCss(br, CSS_BACK);
    useCss(sr, CSS_BASE, CSS_SHELL);
    useCss(ur, CSS_BASE, CSS_HUD);
    back = h(
      'div',
      { class: 'bg' },
      h('div', { class: 'a a1' }),
      h('div', { class: 'a a2' }),
      h('div', { class: 'a a3' }),
      h('img', { alt: '' }),
      h('img', { alt: '' }),
      h('canvas', { width: 32, height: 18 }),
    );
    br.append(back);
    stage = h('div', { class: 'stage' });
    wrap = h('div', { class: 'wrap' });
    scroll = h('main', { class: 'scroll', tabindex: -1 }, stage, wrap);
    scroll.addEventListener(
      'scroll',
      () => {
        closeExp();
      },
      { passive: true },
    );
    sr.append(scroll);
    shell = s;
    A.hud = ur;
    A.hudHost = u;
    document.body.append(b, s, u);
    for (const x of [s, u])
      for (const ev of ['keydown', 'keyup', 'keypress'])
        x.addEventListener(ev, (e) => {
          if (typing(e) || [' ', 'Enter', 'Tab'].includes(e.key) || e.key.startsWith('Arrow')) e.stopPropagation();
        });
    io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && A.more?.(), {
      root: scroll,
      rootMargin: '900px',
    });
  }
  let applied = '',
    cssEl,
    sheet = null;
  function applyTheme() {
    const t = themeNow(),
      st = set(),
      on = st.on,
      flag = (e, k, v) => e.toggleAttribute(k, !!v);
    flag(root, 'data-tv', on);
    flag(root, 'data-tv-topics', on && st.hideTopics);
    flag(root, 'data-tv-noshorts', on && st.hideShorts);
    flag(root, 'data-tv-plain', on && st.noSlop);
    flag(root, 'data-tv-norelated', on && st.hideRelated);
    flag(root, 'data-tv-nocomments', on && st.hideComments);
    flag(root, 'data-tv-nodesc', on && st.hideDesc);
    if (on) root.dataset.tvBar = t.bar;
    else delete root.dataset.tvBar;
    for (const [k, v] of Object.entries(themeVars(t))) root.style.setProperty(k, v);
    if (!back) return;
    Talk.style();
    root.style.setProperty('--tv-go', st.games.opacity + '%');
    if (Play.el) {
      Play.colors();
      Play.paint();
    }
    if (st.css && on) {
      cssEl ||= h('style', { id: 'tv-css' });
      cssEl.textContent = st.css;
      if (!cssEl.isConnected) document.head.append(cssEl);
    } else cssEl?.remove();
    if (!sheet) {
      sheet = new CSSStyleSheet();
      for (const e of [back.getRootNode(), shell.shadowRoot, A.hud])
        e.adoptedStyleSheets = [...e.adoptedStyleSheets, sheet];
    }
    sheet.replaceSync(st.css || '');
    for (const e of [back.getRootNode().host, shell, A.hudHost]) {
      e.style.display = on ? '' : 'none';
      Object.assign(e.dataset, {
        theme: t.key,
        layout: t.layout,
        bar: t.bar,
        dock: dockPos(t),
        card: t.card,
        hover: t.hover,
        view: A.view || '',
      });
      e.dataset.tabs = st.tabStyle;
      flag(e, 'data-plain', st.noSlop);
      flag(e, 'data-noav', !t.avatars);
      flag(e, 'data-nometa', !t.meta);
      flag(e, 'data-nolen', !t.lengths);
      flag(e, 'data-center', t.center);
      flag(e, 'data-cols', t.cols);
      flag(e, 'data-dlabels', t.dockLabels);
    }
    back.className = 'bg ' + (t.backdrop === 'photo' && !S.photo ? 'none' : t.backdrop);
    back.style.setProperty('--tv-photo', S.photo && t.backdrop === 'photo' ? `url("${S.photo}")` : 'none');
    const sig = t.layout + st.noSlop;
    if (applied && sig !== applied && A.view) render();
    applied = sig;
    drawDock();
    drawTools();
  }
  // Panels scale gently and always fit the window; a side dock moves to the bottom on narrow windows
  const dockPos = (t) => (t.dock === 'left' && innerWidth < 720 ? 'bottom' : t.dock);
  let sizeT;
  addEventListener('resize', () => {
    root.style.setProperty('--tv-z', scaleNow(themeNow()).toFixed(3));
    clearTimeout(sizeT);
    sizeT = setTimeout(() => {
      if (shell?.dataset.dock !== dockPos(themeNow())) applyTheme();
      else drawDock();
      syncRows();
      closeExp();
    }, 120);
  });
  function reveal(e, fn) {
    if (
      !document.startViewTransition ||
      themeNow().motion < 0.1 ||
      matchMedia('(prefers-reduced-motion:reduce)').matches
    )
      return fn();
    root.style.setProperty('--tv-x', (e?.clientX ?? innerWidth / 2) + 'px');
    root.style.setProperty('--tv-y', (e?.clientY ?? innerHeight / 2) + 'px');
    root.dataset.tvVt = '';
    const v = document.startViewTransition(fn);
    v.ready.catch(() => {});
    v.finished.catch(() => {}).finally(() => delete root.dataset.tvVt);
  }
  A.setTheme = (k, e) =>
    reveal(e, () => {
      set().theme = k;
      save('settings');
      applyTheme();
      if (sheetEl) A.studio(true);
    });

  /* ---------- Backdrop follows the video ---------- */
  let glowUrl = '',
    glowI = 0;
  const glow = (v) => {
    if (themeNow().backdrop !== 'video' || !v) return;
    const u = `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;
    if (u === glowUrl) return;
    glowUrl = u;
    const im = back.querySelectorAll('img'),
      n = im[(glowI ^= 1)];
    n.onload = () => {
      n.classList.add('show');
      im[glowI ^ 1].classList.remove('show');
    };
    n.src = u;
  };
  const liveGlow = () => {
    const v = vid(),
      on = themeNow().backdrop === 'video' && onWatch() && !A.view && v?.videoWidth;
    back.classList.toggle('live', !!on);
    if (on && !v.paused && !document.hidden)
      try {
        const g = back.querySelector('canvas').getContext('2d');
        g.globalAlpha = 0.15; // Blend each frame in, so the glow drifts instead of jumping
        g.drawImage(v, 0, 0, 32, 18);
      } catch {}
  };

  /* ---------- Actions ---------- */
  A.redock = () => drawDock();
  A.toast = (msg, action, fn) => {
    toastEl?.remove();
    const t = (toastEl = h(
      'div',
      { class: 'toast', role: 'status' },
      msg,
      action &&
        h(
          'button',
          {
            onclick: () => {
              fn();
              t.remove();
            },
          },
          action,
        ),
    ));
    A.hud.append(t);
    setTimeout(() => t.remove(), action ? 6000 : 3200);
  };
  A.pin = (v) => {
    const i = S.pins.findIndex((p) => p.id === v.id);
    if (i >= 0) {
      const [x] = S.pins.splice(i, 1);
      A.toast('Unpinned', 'Undo', () => {
        S.pins.splice(i, 0, x);
        save('pins');
        refresh();
      });
    } else {
      S.pins.unshift(slim(v));
      A.toast('Pinned to the top of Home');
    }
    save('pins');
    refresh();
  };
  A.later = (v) => {
    if (S.later[v.id]) {
      const x = S.later[v.id];
      delete S.later[v.id];
      S.dropped[v.id] = 1;
      A.toast('Removed from Later', 'Undo', () => {
        S.later[v.id] = x;
        delete S.dropped[v.id];
        save('later', 'dropped');
        refresh();
      });
    } else {
      delete S.dropped[v.id];
      S.later[v.id] = { ...slim(v), col: 'todo', at: Date.now() };
      A.toast('Saved to Later');
    }
    save('later', 'dropped');
    refresh();
  };
  const open = (v, t) => {
    if (v.id === curId()) {
      if (t != null && vid()) vid().currentTime = t;
      A.close();
      unfloat();
      return;
    }
    unfloat();
    A.opening = true;
    page('nav', { url: videoUrl(v.id, t), videoId: v.id, t });
  };
  const resume = (v) => {
    const p = S.progress[v.id];
    return p && p.t / p.dur < 0.92 ? p.t : 0;
  };
  const go = (url) => page('nav', { url });
  const pageOf = { home: '/', subs: '/feed/subscriptions', later: '/playlist?list=WL' };
  A.go = (view, arg) => {
    A.closeAll();
    A.classic = false;
    if (onWatch() && !A.view && set().homeAction === 'leave') return A.leave(view, arg);
    const url = pageOf[view];
    if (url && !onWatch() && location.pathname + (view === 'later' ? location.search : '') !== url) return go(url);
    show(view, arg);
  };
  // Leaves the video page, landing on the view that is already open, without a visible reload
  let landing = null;
  A.leave = (view = A.view || 'home', arg = A.arg) => {
    vid()?.pause();
    landing = { view, arg, same: view === A.view };
    go(view === 'search' ? '/results?search_query=' + encodeURIComponent(arg) : pageOf[view] || '/');
  };
  A.close = () => {
    if (!onWatch() || !A.view) return;
    hideShell();
    if (P.floating && P.why !== 'scroll') unfloat();
  };
  function hideShell() {
    A.view = null;
    clearInterval(billT);
    closeExp();
    shell.dataset.view = '';
    delete root.dataset.tvView;
    drawDock();
  }
  function show(view, arg) {
    const from = A.view,
      act = set().homeAction;
    A.view = view;
    A.arg = arg;
    A.limit = 0;
    root.dataset.tvView = view;
    if (!onWatch()) unfloat();
    else if (!from && !P.pip) {
      if (act === 'float' || act === 'leave') P.floating ? (P.why = 'user') : float();
      else {
        unfloat();
        if (act === 'pause') vid()?.pause();
      }
    }
    scroll.scrollTop = 0;
    shell.dataset.view = view;
    drawDock();
    render();
  }
  function route() {
    if (!set().on) {
      if (A.view) hideShell();
      return;
    }
    const p = location.pathname,
      q = new URLSearchParams(location.search),
      key = p + location.search;
    if (key !== shownPath) {
      shownPath = key;
      A.classic = false;
      A.closeAll();
    }
    if (landing && !onWatch()) {
      const l = landing;
      landing = null;
      unfloat();
      if (!l.same) return show(l.view, l.arg);
      return drawDock();
    }
    // The next video started by itself while Home is open: keep Home where it is
    if (onWatch() && A.view && !A.opening) return drawDock();
    A.opening = false;
    const view = A.classic
      ? null
      : p === '/'
        ? 'home'
        : p === '/feed/subscriptions'
          ? 'subs'
          : p === '/results' && !q.get('sp')
            ? 'search'
            : p === '/playlist' && q.get('list') === 'WL'
              ? 'later'
              : null;
    view ? show(view, view === 'search' ? q.get('search_query') || '' : undefined) : hideShell();
  }
  // Watch progress changes every few seconds, so move the bars in place instead of redrawing the page.
  function syncProgress() {
    if (!A.view) return;
    for (const c of wrap.querySelectorAll('.c[data-id]')) {
      const p = S.progress[c.dataset.id],
        bar = c.querySelector('.th .bar i');
      if (p && bar) bar.style.width = Math.min(100, (p.t / p.dur) * 100) + '%';
    }
  }
  let rt;
  const refresh = () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (A.view) {
        const y = scroll.scrollTop,
          rows = [...wrap.querySelectorAll('.row')].map((r) => r.scrollLeft);
        render(true);
        scroll.scrollTop = y;
        wrap.querySelectorAll('.row').forEach((r, i) => rows[i] && (r.scrollLeft = rows[i]));
      }
      drawTools();
    }, 30);
  };

  /* ---------- Removing videos ---------- */
  // Cards that stay behind glide into the gap instead of jumping
  function glide(change) {
    const cards = [...wrap.querySelectorAll('.c')].filter((c) => {
        const r = c.getBoundingClientRect();
        return r.bottom > -200 && r.top < innerHeight + 500;
      }),
      before = cards.map((c) => c.getBoundingClientRect());
    change();
    if (themeNow().motion < 0.1) return;
    cards.forEach((c, i) => {
      if (!c.isConnected) return;
      const r = c.getBoundingClientRect(),
        x = before[i].left - r.left,
        y = before[i].top - r.top;
      if (x || y)
        c.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], {
          duration: 320 * themeNow().motion,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        });
    });
  }
  const tell = (v, kind) => {
    const f = v.feedback?.[kind];
    if (f && set().tellYouTube) page('feedback', f);
    return !!f && set().tellYouTube;
  };
  A.dismiss = async (v) => {
    if (S.hiddenVideos.includes(v.id)) return;
    S.hiddenVideos = [...S.hiddenVideos, v.id].slice(-2000);
    save('hiddenVideos');
    const told = tell(v, 'video');
    A.removed = (A.removed || 0) + 1;
    drawQuick();
    const gone = [...wrap.querySelectorAll('.c')].filter((c) => c.dataset.id === v.id);
    await Promise.all(gone.map((c) => ease(c, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.86)' }], 170)));
    glide(() => gone.forEach((c) => c.remove()));
    syncRows();
    A.toast(told ? 'Removed, and YouTube was told' : 'Removed', 'Undo', () => {
      S.hiddenVideos = S.hiddenVideos.filter((x) => x !== v.id);
      A.removed--;
      save('hiddenVideos');
      drawQuick();
      refresh();
    });
  };
  let quickEl;
  function drawQuick() {
    shell.toggleAttribute('data-quick', !!A.quick);
    if (!A.quick) {
      quickEl?.remove();
      quickEl = null;
      return;
    }
    const text = A.removed ? `${A.removed} removed. Click more, or` : 'Click any video you do not want';
    if (quickEl) return void (quickEl.firstChild.textContent = text);
    quickEl = h(
      'div',
      { class: 'quick', role: 'status' },
      h('span', {}, text),
      h('button', { onclick: () => A.setQuick(false) }, 'Done'),
    );
    A.hud.append(quickEl);
  }
  A.setQuick = (on) => {
    A.quick = on;
    A.removed = 0;
    closeExp();
    drawQuick();
    if (on && !A.view) A.go('home');
  };

  /* ---------- Filtering ---------- */
  const watched = (v) => {
    const p = S.progress[v.id];
    return (p && p.t / p.dur > 0.9) || v.pct >= 90;
  };
  const keep = (v) => {
    const s = set(),
      t = (v.title + ' ' + v.channel).toLowerCase();
    return (
      !S.hiddenVideos.includes(v.id) &&
      !S.blockedChannels.some((c) => (c.id ? c.id === v.chId : c.name === v.channel)) &&
      !s.blockWords.some((w) => t.includes(w.toLowerCase())) &&
      !(s.hideWatched && watched(v))
    );
  };
  // "5, 15, 60+" becomes: up to 5 minutes, up to 15 minutes, over an hour (stored as a negative number)
  const limits = () => {
    const long = (n) => (n % 60 ? `${n} min` : n === 60 ? '1 hour' : `${n / 60} hours`);
    const own = set()
      .lengths.split(/[,،\s]+/)
      .map((x) => /^(\d{1,4})(\+?)$/.exec(x))
      .filter((m) => m && +m[1])
      .map((m) => (m[2] ? [-m[1], 'Over ' + long(+m[1])] : [+m[1], long(+m[1])]));
    return [[0, 'Any length'], ...own.slice(0, 8)];
  };
  const fits = (v) => !A.limit || (v.len && (A.limit < 0 ? v.len >= -A.limit * 60 : v.len <= A.limit * 60 + 30));

  /* ---------- Cards ---------- */
  // While the page redraws, pictures already on screen are moved into the new cards, so nothing blinks.
  const pool = new Map();
  const reuse = (key, make) => {
    const im = pool.get(key)?.pop() || make();
    im.dataset.k = key;
    return im;
  };
  const collect = (...boxes) => {
    pool.clear();
    for (const b of boxes)
      for (const im of b.querySelectorAll('img[data-k]'))
        pool.has(im.dataset.k) ? pool.get(im.dataset.k).push(im) : pool.set(im.dataset.k, [im]);
  };
  const thumb = (v, big) => reuse(v.id + (big ? '|big' : ''), () => newThumb(v, big));
  const newThumb = (v, big) => {
    const im = h('img', { alt: '', loading: big ? 'eager' : 'lazy', decoding: 'async' }),
      base = `https://i.ytimg.com/vi/${v.id}/`,
      list = big
        ? [base + 'maxresdefault.jpg', base + 'hq720.jpg', base + 'mqdefault.jpg']
        : [base + 'hq720.jpg', base + 'mqdefault.jpg'];
    let i = 0;
    const next = () => {
      if (++i < list.length) im.src = list[i];
    };
    im.onload = () => {
      if (im.naturalWidth <= 120) next();
    };
    im.onerror = next;
    im.src = list[0];
    return im;
  };
  function card(v, n = 0, o = {}) {
    const p = S.progress[v.id],
      pct = p ? (p.t / p.dur) * 100 : v.pct,
      pinned = S.pins.some((x) => x.id === v.id),
      t = resume(v),
      left = p && o.left ? `${Math.max(1, Math.round((p.dur - p.t) / 60))} min left` : '';
    let an;
    const th = h(
      'a',
      { class: 'th', href: videoUrl(v.id, t), tabindex: -1, 'aria-hidden': 'true', draggable: 'false' },
      thumb(v),
      pinned && !o.noPin && h('span', { class: 'pinned' }, icon('pin', 15)),
      v.live ? h('span', { class: 'len live' }, 'LIVE') : v.len ? h('span', { class: 'len' }, clock(v.len)) : null,
      pct > 1 && h('span', { class: 'bar' }, h('i', { style: `width:${Math.min(100, pct)}%` })),
    );
    const meta = [!set().hideViews && v.views, o.saved || v.age].filter(Boolean).join('  ·  ');
    const el = h(
      'article',
      { class: 'c', style: `--n:${n % 24}`, 'data-id': v.id },
      th,
      h(
        'div',
        { class: 'act' },
        btn('pin', pinned ? 'Unpin' : 'Pin to top', () => A.pin(v), pinned ? 'on' : ''),
        btn(
          'later',
          S.later[v.id] ? 'Remove from Later' : 'Save to Later',
          () => A.later(v),
          S.later[v.id] ? 'on' : '',
        ),
        btn('more', 'More', (e) => menu(e, v)),
      ),
      h(
        'div',
        { class: 'tx' },
        v.avatar && reuse('av|' + v.avatar, () => h('img', { class: 'av', src: v.avatar, alt: '', loading: 'lazy' })),
        h(
          'div',
          {},
          h('a', { class: 't', href: videoUrl(v.id, t), dir: 'auto', title: v.title }, calm(v.title)),
          h(
            'p',
            { class: 'm' + (left ? '' : ' x') },
            left || (v.chUrl ? h('a', { href: v.chUrl }, v.channel) : v.channel),
          ),
          left ? h('p', { class: 'm' }, v.channel) : meta && h('p', { class: 'm x' }, meta),
        ),
      ),
    );
    el.addEventListener('click', (e) => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      const isVideo = a.classList.contains('th') || a.classList.contains('t');
      if (A.quick && isVideo && A.view !== 'later') return S.pins.some((x) => x.id === v.id) ? A.pin(v) : A.dismiss(v);
      isVideo ? open(v, t) : go(a.getAttribute('href'));
    });
    el.addEventListener('pointerenter', () => {
      glow(v);
      if (A.quick) return;
      if (themeNow().hover === 'expand' && themeNow().layout !== 'list' && !o.noExp)
        return void (an = setTimeout(() => expand(v, th, t), 420));
      if (v.anim && themeNow().motion > 0.1)
        an = setTimeout(() => {
          const i = h('img', { class: 'an', src: v.anim, alt: '' });
          i.onerror = () => i.remove();
          th.append(i);
        }, 450);
    });
    el.addEventListener('pointerleave', () => {
      clearTimeout(an);
      th.querySelector('.an')?.remove();
    });
    return el;
  }
  const closeExp = () => {
    expEl?.remove();
    expEl = null;
  };
  function expand(v, th, t) {
    closeExp();
    const r = th.getBoundingClientRect();
    if (!th.isConnected || r.width < 60) return;
    const w = clamp(r.width * 1.32, 280, Math.min(460, innerWidth - 24)),
      pct = resume(v) ? (resume(v) / S.progress[v.id].dur) * 100 : 0;
    const link = (cls, ...k) =>
      h(
        'a',
        {
          class: cls,
          href: videoUrl(v.id, t),
          dir: 'auto',
          onclick: (e) => {
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            closeExp();
            open(v, t);
          },
        },
        ...k,
      );
    const pic = link(
      'pic',
      thumb(v),
      v.len ? h('span', { class: 'len' }, clock(v.len)) : null,
      pct ? h('span', { class: 'bar' }, h('i', { style: `width:${pct}%` })) : null,
    );
    if (v.anim && themeNow().motion > 0.1) {
      const i = h('img', { src: v.anim, alt: '' });
      i.onerror = () => i.remove();
      pic.append(i);
    }
    const pin = S.pins.some((x) => x.id === v.id),
      act = (fn) => (e) => {
        fn(e);
        closeExp();
      };
    const e = (expEl = h(
      'div',
      { class: 'exp', style: `width:${w}px` },
      pic,
      h(
        'div',
        { class: 'bd' },
        h(
          'div',
          { class: 'bs' },
          btn(
            'play',
            t ? 'Resume' : 'Play',
            act(() => open(v, t)),
            'p',
          ),
          btn(
            'pin',
            pin ? 'Unpin' : 'Pin to top',
            act(() => A.pin(v)),
            pin ? 'on' : '',
          ),
          btn(
            'later',
            S.later[v.id] ? 'Remove from Later' : 'Save to Later',
            act(() => A.later(v)),
            S.later[v.id] ? 'on' : '',
          ),
          btn('more', 'More', (ev) => menu(ev, v)),
        ),
        link('t', calm(v.title)),
        h('p', { class: 'm' }, [v.channel, !set().hideViews && v.views, v.age].filter(Boolean).join('  ·  ')),
      ),
    ));
    e.addEventListener('pointerleave', closeExp);
    shell.shadowRoot.append(e);
    const hh = e.offsetHeight;
    e.style.left = clamp(r.left + r.width / 2 - w / 2, 10, innerWidth - w - 10) + 'px';
    e.style.top = clamp(r.top + r.height / 2 - hh / 2, 64, Math.max(64, innerHeight - hh - 10)) + 'px';
  }
  const syncRows = () => wrap?.querySelectorAll('.rw').forEach((x) => x.sync());
  const rowOf = (kids, cls = '') => {
    const r = h('div', { class: 'row ' + cls }, ...kids),
      step = (d) => () =>
        r.scrollBy({ left: d * r.clientWidth * 0.85, behavior: themeNow().motion < 0.1 ? 'auto' : 'smooth' }),
      a = h('button', { class: 'pv', 'aria-label': 'Scroll left', hidden: true, onclick: step(-1) }, icon('left', 28)),
      b = h('button', { class: 'nx', 'aria-label': 'Scroll right', hidden: true, onclick: step(1) }, icon('right', 28)),
      x = h('div', { class: 'rw' }, r, a, b);
    x.sync = () => {
      a.hidden = r.scrollLeft < 8;
      b.hidden = r.scrollLeft + r.clientWidth > r.scrollWidth - 12;
    };
    r.addEventListener(
      'scroll',
      () => {
        closeExp();
        x.sync();
      },
      { passive: true },
    );
    requestAnimationFrame(x.sync);
    return x;
  };
  function billboard(list) {
    clearInterval(billT);
    let i = 0;
    const cp = h('div', { class: 'cp' }),
      sl = list.map((v) => h('div', { class: 'sl' }, thumb(v, true))),
      dt = h(
        'div',
        { class: 'dt' },
        ...list.map((_, j) =>
          h(
            'button',
            {
              'aria-label': `Show video ${j + 1}`,
              onclick: () => {
                go(j);
                clearInterval(billT);
              },
            },
            h('i'),
          ),
        ),
      );
    const go = (j) => {
      i = j;
      const v = list[i],
        t = resume(v);
      sl.forEach((x, k) => x.classList.toggle('on', k === i));
      [...dt.children].forEach((x, k) => x.setAttribute('aria-current', String(k === i)));
      glow(v);
      cp.replaceChildren(
        h('h2', { dir: 'auto' }, calm(v.title)),
        h(
          'p',
          { class: 'm' },
          [v.channel, v.len && clock(v.len), !set().hideViews && v.views, v.age].filter(Boolean).join('  ·  '),
        ),
        h(
          'div',
          { class: 'bs' },
          h('button', { class: 'b p', onclick: () => open(v, t) }, icon('play', 20), t ? 'Resume' : 'Play'),
          h(
            'button',
            { class: 'b', onclick: () => A.later(v) },
            icon(S.later[v.id] ? 'check' : 'plus', 20),
            S.later[v.id] ? 'Saved' : 'Later',
          ),
        ),
      );
    };
    const el = h('section', { class: 'bill' }, ...sl, cp, list.length > 1 && dt);
    go(0);
    el.ids = list.map((v) => v.id).join();
    el.sync = () => go(i);
    if (list.length > 1 && set().bannerSpin && themeNow().motion > 0.1)
      billT = setInterval(() => {
        if (!document.hidden && !el.matches(':hover') && scroll.scrollTop < 200) go((i + 1) % list.length);
      }, 9000);
    return el;
  }
  const count = (s) => {
    const m = /([\d.,]+)\s*([KMB])?/i.exec(s || '');
    return m ? parseFloat(m[1].replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[m[2]?.toUpperCase()] || 1) : 0;
  };
  const skeleton = (n = 8) =>
    Array.from({ length: n }, () => h('div', { class: 'c sk' }, h('div', { class: 'th' }), h('div', { class: 't' })));
  const sec = (title, sub, ...body) =>
    h(
      'section',
      { class: 'sec' },
      title && h('header', {}, h('h2', {}, title), sub && h('span', { class: 'dim' }, sub)),
      ...body,
    );
  const feature = (v) =>
    h(
      'section',
      { class: 'feat' },
      thumb(v, true),
      h(
        'div',
        { class: 'in2' },
        h('h2', { dir: 'auto' }, calm(v.title)),
        h('p', { class: 'm' }, [v.channel, v.len && clock(v.len)].filter(Boolean).join('  ·  ')),
        h(
          'div',
          { class: 'bs' },
          h(
            'button',
            { class: 'b p', onclick: () => open(v, resume(v)) },
            icon('play', 18),
            resume(v) ? 'Resume' : 'Watch',
          ),
          h(
            'button',
            { class: 'b', onclick: () => A.pin(v) },
            icon('pin', 18),
            S.pins.some((p) => p.id === v.id) ? 'Unpin' : 'Pin',
          ),
        ),
      ),
    );
  function menu(e, v) {
    menuEl?.remove();
    const it = (ic, label, fn) =>
        h(
          'button',
          {
            onclick: () => {
              menuEl.remove();
              menuEl = null;
              fn();
            },
          },
          icon(ic, 18),
          h('span', {}, label),
        ),
      r = e.currentTarget.getBoundingClientRect(),
      ch = { id: v.chId, name: v.channel, url: v.chUrl, avatar: v.avatar };
    menuEl = h(
      'div',
      { class: 'menu', role: 'menu' },
      it('tab', 'Open in a new tab', () => window.open(videoUrl(v.id), '_blank')),
      A.view !== 'later' && it('no', 'Not interested', () => A.dismiss(v)),
      v.channel &&
        it('hide', `Never show ${v.channel}`, () => {
          S.blockedChannels.push(ch);
          save('blockedChannels');
          tell(v, 'channel');
          refresh();
          A.toast(`${v.channel} hidden`, 'Undo', () => {
            S.blockedChannels = S.blockedChannels.filter((c) => c.name !== ch.name);
            save('blockedChannels');
            refresh();
          });
        }),
      ...(v.chUrl
        ? S.spaces.map((sp) => {
            const has = sp.channels.some((c) => c.url === v.chUrl);
            return it(has ? 'check' : 'plus', `${has ? 'Remove from' : 'Add to'} ${sp.name}`, () => {
              sp.channels = has ? sp.channels.filter((c) => c.url !== v.chUrl) : [...sp.channels, ch];
              delete A.feeds['space:' + sp.id];
              save('spaces');
              A.toast(has ? `Removed from ${sp.name}` : `${v.channel} added to ${sp.name}`);
            });
          })
        : []),
      v.chUrl && it('plus', 'New space with this channel', () => editSpace(null, ch)),
    );
    A.hud.append(menuEl);
    const z = parseFloat(getComputedStyle(A.hudHost).getPropertyValue('--tv-hz')) || 1,
      mb = menuEl.getBoundingClientRect();
    menuEl.style.left = clamp(r.right - mb.width, 8, innerWidth) / z + 'px';
    menuEl.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - mb.height - 8)) / z + 'px';
    menuEl.querySelector('button').focus();
    outside(menuEl);
  }
  function sortable(box, onDrop) {
    let from = null;
    box.addEventListener('dragstart', (e) => {
      from = e.target.closest?.('.c');
      if (!from) return;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', from.dataset.id);
      setTimeout(() => from?.classList.add('lift'));
    });
    box.addEventListener('dragover', (e) => {
      if (!from) return;
      e.preventDefault();
      const o = e.target.closest('.c');
      box.querySelectorAll('.drag').forEach((x) => x.classList.remove('drag'));
      if (o && o !== from) o.classList.add('drag');
    });
    box.addEventListener('drop', (e) => {
      e.preventDefault();
      const o = e.target.closest('.c');
      if (from && o && o !== from) onDrop(from.dataset.id, o.dataset.id);
    });
    box.addEventListener('dragend', () => {
      from?.classList.remove('lift');
      from = null;
      box.querySelectorAll('.drag').forEach((x) => x.classList.remove('drag'));
    });
  }

  /* ---------- Feeds ---------- */
  const merge = (f, r) => {
    const ids = new Set(f.videos.map((v) => v.id)),
      add = r.videos.filter((v) => !ids.has(v.id));
    f.videos.push(...add);
    f.shorts.push(...r.shorts.filter((s) => !f.shorts.some((x) => x.id === s.id)));
    f.channels.push(...r.channels);
    return add.length;
  };
  const newFeed = () => ({
    videos: [],
    shorts: [],
    channels: [],
    token: null,
    busy: false,
    end: false,
    error: false,
    loaded: false,
  });
  const pageUrl = {
    home: '/',
    subs: '/feed/subscriptions',
    search: (q) => '/results?search_query=' + encodeURIComponent(q),
    later: '/playlist?list=WL',
  };
  let usedInitial = false;
  async function load(key, kind, arg) {
    const f = (A.feeds[key] ||= newFeed());
    if (f.busy || f.end) return f;
    f.busy = true;
    try {
      let r;
      const url = typeof pageUrl[kind] === 'function' ? pageUrl[kind](arg) : pageUrl[kind];
      if (!f.loaded) {
        if (!usedInitial && firstUrl === url) {
          usedInitial = true;
          const d = await page('initial');
          if (d) r = parsePage(d);
        }
        if (!r?.videos.length) r = await fetchPage(url);
        f.loaded = true;
        f.at = Date.now();
        merge(f, r);
        f.token = r.token;
        if (kind !== 'home' && !f.token) f.end = true;
      } else if (kind === 'home') {
        if (!merge(f, await fetchPage('/')) || f.videos.length > 400) f.end = true;
      } else {
        const d = await page('more', { token: f.token, kind: kind === 'search' ? 'search' : 'browse' });
        r = d && parsePage(d);
        if (!r || !merge(f, r) || !r.token) f.end = true;
        else f.token = r.token;
      }
      f.error = false;
    } catch {
      f.error = !f.videos.length;
      f.end = !f.error;
      f.loaded = !f.error;
    }
    f.busy = false;
    return f;
  }
  async function loadSpace(sp) {
    const f = (A.feeds['space:' + sp.id] ||= newFeed());
    if (f.loaded || f.busy) return f;
    f.busy = true;
    const got = await Promise.all(
      sp.channels.slice(0, 20).map((c) =>
        fetchPage(`${c.url}/videos`)
          .then((r) =>
            r.videos.slice(0, 12).map((v) => ({ ...v, channel: c.name, chId: c.id, chUrl: c.url, avatar: c.avatar })),
          )
          .catch(() => []),
      ),
    );
    f.videos = got
      .flat()
      .map((v, i) => ({ v, d: ageDays(v.age), i }))
      .sort((x, y) => x.d - y.d || x.i - y.i)
      .map((x) => x.v);
    f.loaded = f.end = true;
    f.error = !f.videos.length && !!sp.channels.length;
    f.busy = false;
    return f;
  }

  /* ---------- Views ---------- */
  const seg = (items, cur, fn) =>
    h(
      'div',
      { class: 'seg' },
      ...items.map(([k, n]) => h('button', { 'aria-pressed': String(k === cur), onclick: () => fn(k) }, n)),
    );
  const limiter = () => {
    const pick = (k) => {
        A.limit = k;
        render(true);
      },
      items = limits(),
      how = set().lengthStyle;
    if (how === 'off' || !items.some(([k]) => k === A.limit)) A.limit = 0;
    if (how === 'off') return null;
    if (how === 'buttons') return seg(items, A.limit, pick);
    const e = h(
      'select',
      { class: 'in', 'aria-label': 'Video length', onchange: () => pick(+e.value) },
      ...items.map(([k, n]) => h('option', { value: k }, n)),
    );
    e.value = A.limit;
    return e;
  };
  const spaceTabs = () =>
    set().spaceTabs &&
    h(
      'div',
      { class: 'seg' },
      h('button', { 'aria-pressed': String(A.view === 'home'), onclick: () => A.go('home') }, 'For you'),
      ...S.spaces.map((sp) =>
        h(
          'button',
          { 'aria-pressed': String(A.view === 'space' && A.arg === sp.id), onclick: () => show('space', sp.id) },
          sp.name,
        ),
      ),
      h('button', { onclick: () => editSpace(), title: 'Group your favorite channels' }, '+ Space'),
    );
  const errorBox = (again) =>
    h(
      'div',
      { class: 'empty' },
      h('b', {}, 'YouTube did not send any videos'),
      'Check your connection, or use the classic page for now.',
      h(
        'div',
        {},
        h('button', { class: 'b p', onclick: again }, 'Try again'),
        ' ',
        h('button', { class: 'b', onclick: A.goClassic }, 'Classic page'),
      ),
    );
  A.goClassic = () => {
    A.classic = true;
    hideShell();
    A.toast('Classic YouTube', 'Back to Tuvora', () => {
      A.classic = false;
      route();
    });
  };
  let gen = 0;
  function feedView(box, key, get, kind, arg, opts = {}) {
    const my = gen,
      lay = themeNow().layout,
      grid = h('div', { class: 'grid feed' }),
      tail = h('div', { class: 'tail' });
    let n = 0,
      dry = 0;
    const shown = new Set();
    if (opts.noGrid) grid.style.display = tail.style.display = 'none';
    box.append(opts.above || '', opts.title && !opts.noGrid ? sec(opts.title, null, grid) : grid, tail);
    const put = (f) => {
      const list = f.videos.filter((v) => keep(v) && fits(v) && !opts.skip?.has(v.id));
      if (!n) grid.replaceChildren();
      const fresh = list.filter((v) => !shown.has(v.id));
      if (!opts.noGrid) fresh.forEach((v, i) => grid.append(card(v, i)));
      fresh.forEach((v) => shown.add(v.id));
      const grew = !!fresh.length;
      n = shown.size;
      tail.textContent = f.end ? (n ? 'You reached the end' : '') : 'Loading more…';
      if (f.error) {
        grid.replaceChildren();
        tail.replaceChildren(errorBox(() => render()));
      } else if (!n && f.end)
        grid.replaceChildren(
          h(
            'div',
            { class: 'empty' },
            h('b', {}, f.videos.length ? 'Nothing matches your filters' : opts.emptyTitle || 'Nothing here yet'),
            f.videos.length ? 'Try another length, or loosen the feed cleaner in Studio.' : opts.empty || '',
          ),
        );
      return grew;
    };
    const f = A.feeds[key];
    if (f?.loaded) put(f);
    else grid.append(...skeleton());
    const step = async () => {
      if (my !== gen) return;
      const x = A.feeds[key];
      if (opts.noGrid && n >= 60) return;
      if (x?.busy || x?.end || (x?.error && x.loaded)) return;
      const r = await get();
      if (my !== gen) return;
      dry = put(r) ? 0 : dry + 1;
      if (opts.onload) {
        opts.onload(r);
        if (!opts.noGrid) opts.onload = null;
      }
      if (opts.noGrid) return void (n < 60 && !r.end && dry < 3 && setTimeout(step, 250));
      if (!r.end && !r.error && dry < 6 && tail.getBoundingClientRect().top < innerHeight + 900) setTimeout(step, 250);
    };
    A.more = step;
    io.disconnect();
    io.observe(tail);
    if (!f?.loaded || opts.noGrid) step();
  }
  const ROWS = {
    top: 'Top 10 in your feed',
    spaces: 'Your spaces',
    new: 'New this week',
    quick: 'Quick watches',
    long: 'Settle in',
    channels: 'More from channels you see often',
    rest: 'Everything else',
  };
  const rowOn = (k) => !set().hiddenRows.includes(k);
  const hideRow = (k) => {
    set().hiddenRows = [...set().hiddenRows, k];
    save('settings');
    refresh();
    A.toast(`${ROWS[k]} is hidden. Bring it back in Studio, under Home.`, 'Undo', () => {
      set().hiddenRows = set().hiddenRows.filter((x) => x !== k);
      save('settings');
      refresh();
    });
  };
  const rowSec = (k, title, sub, body) => {
    const x = sec(title, sub, body);
    x.firstChild.append(h('button', { class: 'hr', onclick: () => hideRow(k) }, 'Hide this row'));
    return x;
  };
  function streamRows(f, box, only) {
    const l = f.videos.filter((v) => keep(v) && !S.pins.some((p) => p.id === v.id)),
      my = gen,
      row = (k, t, x, n = 3) => x.length >= n && rowSec(k, t, null, rowOf(x.slice(0, 20).map((v, i) => card(v, i))));
    const make = {
      top: () => {
        const top = [...l].sort((a, b) => count(b.views) - count(a.views)).slice(0, 10);
        if (l.length < 6) return;
        const ranked = top.map((v, i) => {
          const c = card(v, i);
          c.classList.add('rank');
          c.prepend(h('span', { class: 'no', 'aria-hidden': 'true' }, String(i + 1)));
          return c;
        });
        return rowSec('top', ROWS.top, 'by views', rowOf(ranked));
      },
      spaces: () => {
        const all = h('div');
        for (const sp of S.spaces.slice(0, 4)) {
          const slot = h('div');
          all.append(slot);
          loadSpace(sp).then((r) => {
            const x = my === gen && row('spaces', sp.name, r.videos.filter(keep), 1);
            if (x) slot.append(x);
          });
        }
        return all;
      },
      new: () =>
        row(
          'new',
          ROWS.new,
          l.filter((v) => ageDays(v.age) <= 7),
        ),
      quick: () =>
        row(
          'quick',
          ROWS.quick,
          l.filter((v) => v.len && v.len < 600),
        ),
      long: () =>
        row(
          'long',
          ROWS.long,
          l.filter((v) => v.len >= 1800),
        ),
      channels: () => {
        const by = new Map();
        for (const v of l) if (v.channel) by.set(v.channel, [...(by.get(v.channel) || []), v]);
        return [...by]
          .filter(([, x]) => x.length > 2)
          .slice(0, 3)
          .map(([c, x]) => row('channels', 'More from ' + c, x));
      },
    };
    const kids = set()
      .rows.filter((k) => make[k] && rowOn(k) && (!only || only.includes(k)))
      .flatMap((k) => make[k]());
    box.replaceChildren(...kids.filter(Boolean));
  }
  const views = {
    home() {
      const s = set(),
        lay = themeNow().layout,
        on = (k) => !s.hiddenSections.includes(k),
        cont = Object.values(S.progress)
          .filter((p) => {
            const q = p.t / p.dur;
            return q > 0.03 && q < 0.92 && p.dur > 60 && !S.hiddenVideos.includes(p.id);
          })
          .sort((a, b) => b.at - a.at)
          .slice(0, 14);
      const stream = lay === 'stream' && s.banner;
      if (stream) wrap.classList.add('st');
      wrap.append(h('div', { class: 'head' + (stream ? ' fl' : '') }, h('h1', {}, 'Home'), spaceTabs(), limiter()));
      const pins = S.pins.filter(fits);
      let top = null;
      const skip = new Set(S.pins.map((p) => p.id));
      if (stream) {
        const fill = (f) => {
          const l = [...S.pins.slice(0, 2), ...(f?.videos || []).filter((v) => keep(v) && !skip.has(v.id))].slice(0, 5);
          const now = stage.firstChild;
          if (l.length && now?.ids === l.map((v) => v.id).join()) now.sync();
          else stage.replaceChildren(l.length ? billboard(l) : h('div', { class: 'bill' }));
        };
        fill(A.feeds.home);
        this.fill = fill;
      }
      const slot = h('div');
      if (lay === 'cinema') {
        wrap.append(slot);
        if (s.banner && on('pins') && pins[0]) {
          top = pins[0];
          slot.append(feature(top));
        }
      }
      for (const k of s.sections.filter(on)) {
        if (k === 'pins') {
          const rest = pins.filter((p) => p !== top);
          if (!rest.length) {
            if (!S.pins.length)
              wrap.append(
                sec(
                  'Pinned',
                  null,
                  h(
                    'div',
                    { class: 'empty' },
                    h('b', {}, 'Your pins stay here, always on top'),
                    'Hover over any video and press the pin. It will be waiting after every refresh.',
                  ),
                ),
              );
            continue;
          }
          const row = rowOf(
            rest.map((v, i) => {
              const c = card(v, i, { noPin: true });
              c.draggable = true;
              return c;
            }),
            'pins',
          );
          sortable(row, (a, b) => {
            const i = S.pins.findIndex((p) => p.id === a),
              [x] = S.pins.splice(i, 1);
            const j = S.pins.findIndex((p) => p.id === b);
            S.pins.splice(j + (i <= j ? 1 : 0), 0, x);
            save('pins');
            refresh();
          });
          wrap.append(sec('Pinned', rest.length > 1 ? 'Drag to reorder' : null, row));
        }
        if (k === 'continue' && cont.length)
          wrap.append(sec('Continue watching', null, rowOf(cont.map((v, i) => card(v, i, { left: true })))));
        if (k === 'later') {
          const l = Object.values(S.later)
            .filter((v) => v.col !== 'done' && fits(v))
            .sort((a, b) => b.at - a.at)
            .slice(0, 20);
          if (l.length) wrap.append(sec('From your Later list', null, rowOf(l.map((v, i) => card(v, i)))));
        }
        if (k === 'subs') {
          const box = h('div'),
            my = gen;
          wrap.append(box);
          load('subs', 'subs').then((f) => {
            const l = f.videos.filter((v) => keep(v) && fits(v)).slice(0, 20);
            if (my === gen && l.length) {
              box.append(sec('New from subscriptions', null, rowOf(l.map((v, i) => card(v, i)))));
            }
          });
        }
        if (k === 'feed') {
          const box = sec(lay === 'stream' ? null : 'For you', null),
            rows = h('div');
          wrap.append(box);
          const draw = (f) => {
            if (stream) {
              this.fill(f);
            }
            if (lay === 'stream' && !A.limit) streamRows(f, rows);
            if (lay === 'cinema') {
              const l = f.videos.filter((v) => keep(v) && !skip.has(v.id));
              if (s.banner && !top && l[0]) slot.replaceChildren(feature(l[0]));
              if (!A.limit) streamRows(f, rows, ['quick', 'long']);
            }
            if (!s.hideShorts && f.shorts.length)
              rows.append(
                sec(
                  'Shorts',
                  null,
                  rowOf(
                    f.shorts.slice(0, 20).map((v, i) =>
                      h(
                        'a',
                        { class: 'c', href: '/shorts/' + v.id, style: `--n:${i}` },
                        h(
                          'div',
                          { class: 'th' },
                          h('img', {
                            src: `https://i.ytimg.com/vi/${v.id}/hq720_2.jpg`,
                            alt: '',
                            loading: 'lazy',
                            onerror: (e) => {
                              e.target.onerror = null;
                              e.target.src = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
                            },
                          }),
                        ),
                        h('div', { class: 'tx' }, h('span', { class: 't', dir: 'auto' }, v.title)),
                      ),
                    ),
                    'shorts',
                  ),
                ),
              );
            if (themeNow().backdrop === 'video') glow(top || S.pins[0] || f.videos[0]);
          };
          if (A.feeds.home?.loaded) draw(A.feeds.home);
          feedView(box, 'home', () => load('home', 'home'), 'home', null, {
            above: rows,
            skip,
            title: lay === 'stream' && !A.limit ? ROWS.rest : null,
            noGrid: ['stream', 'cinema'].includes(lay) && !A.limit && !rowOn('rest'),
            onload: draw,
            emptyTitle: 'YouTube has nothing to suggest yet',
            empty: 'Watch or search for a few videos and your feed will fill up.',
          });
        }
      }
    },
    subs() {
      wrap.append(h('div', { class: 'head' }, h('h1', {}, 'Subscriptions'), limiter()));
      feedView(wrap, 'subs', () => load('subs', 'subs'), 'subs', null, {
        emptyTitle: 'No new videos',
        empty: 'Subscribe to some channels and their newest videos show up here.',
      });
    },
    search(q) {
      wrap.append(h('div', { class: 'head' }, h('h1', { dir: 'auto' }, q || 'Search'), limiter()));
      const ch = h('div');
      const draw = (f) =>
        ch.replaceChildren(
          f.channels.length
            ? h(
                'div',
                { class: 'chs' },
                ...f.channels.slice(0, 4).map((c) =>
                  h(
                    'a',
                    {
                      class: 'ch',
                      href: c.chUrl,
                      onclick: (e) => {
                        if (e.ctrlKey || e.metaKey) return;
                        e.preventDefault();
                        go(c.chUrl);
                      },
                    },
                    h('img', { class: 'av', src: c.avatar, alt: '' }),
                    h('div', {}, h('b', {}, c.name), h('div', { class: 'dim' }, c.info)),
                  ),
                ),
              )
            : '',
        );
      const key = 'q:' + q;
      if (A.feeds[key]?.loaded) draw(A.feeds[key]);
      feedView(wrap, key, () => load(key, 'search', q), 'search', q, {
        above: ch,
        onload: draw,
        emptyTitle: 'No videos found',
        empty: 'Try fewer or different words.',
      });
    },
    space(id) {
      const sp = S.spaces.find((x) => x.id === id);
      if (!sp) return show('home');
      wrap.append(
        h(
          'div',
          { class: 'head' },
          h('h1', { dir: 'auto' }, sp.name),
          spaceTabs(),
          h('button', { class: 'b', onclick: () => editSpace(sp) }, 'Edit space'),
          limiter(),
        ),
      );
      feedView(wrap, 'space:' + id, () => loadSpace(sp), 'space', null, {
        emptyTitle: 'This space is empty',
        empty: 'Add channels from any video menu, or press Edit space.',
      });
    },
    later() {
      const all = Object.values(S.later),
        q = (A.q || '').toLowerCase(),
        sorts = {
          new: ['Newest saved', (a, b) => b.at - a.at],
          old: ['Oldest saved', (a, b) => a.at - b.at],
          short: ['Shortest', (a, b) => (a.len || 1e9) - (b.len || 1e9)],
          long: ['Longest', (a, b) => (b.len || 0) - (a.len || 0)],
          ch: ['Channel', (a, b) => a.channel.localeCompare(b.channel)],
        },
        sort = A.sort || 'new';
      const box = h('div', { class: 'board' }),
        inp = h('input', {
          class: 'in',
          type: 'search',
          placeholder: 'Find a saved video',
          value: A.q || '',
          'aria-label': 'Find a saved video',
        });
      const fill = () =>
        box.replaceChildren(
          ...[
            ['todo', 'To watch'],
            ['doing', 'Watching'],
            ['done', 'Done'],
          ].map(([k, name]) => {
            const l = all
                .filter(
                  (v) =>
                    v.col === k && fits(v) && (!A.q || (v.title + v.channel).toLowerCase().includes(A.q.toLowerCase())),
                )
                .sort(sorts[A.sort || 'new'][1]),
              total = l.reduce((a, v) => a + (v.len || 0), 0);
            const col = h(
              'section',
              { class: 'col' },
              h(
                'header',
                {},
                h('h2', {}, name),
                h(
                  'span',
                  { class: 'dim' },
                  l.length
                    ? `${l.length}${total ? ` · ${total >= 3600 ? Math.round(total / 360) / 10 + ' h' : Math.ceil(total / 60) + ' min'}` : ''}`
                    : '',
                ),
              ),
              ...(l.length
                ? l.map((v, i) => {
                    const c = card(v, i, { noExp: true, saved: 'saved ' + ago(v.at) });
                    c.draggable = true;
                    c.addEventListener('dragstart', (e) => {
                      e.dataTransfer.setData('text/plain', v.id);
                      e.dataTransfer.effectAllowed = 'move';
                      setTimeout(() => c.classList.add('lift'));
                    });
                    c.addEventListener('dragend', () => c.classList.remove('lift'));
                    return c;
                  })
                : [
                    h(
                      'p',
                      { class: 'none' },
                      k === 'todo'
                        ? 'Save a video and it lands here.'
                        : k === 'doing'
                          ? 'Videos move here once you start them.'
                          : 'Finished videos end up here.',
                    ),
                  ]),
            );
            col.addEventListener('dragover', (e) => {
              e.preventDefault();
              col.classList.add('over');
            });
            col.addEventListener('dragleave', (e) => {
              if (!col.contains(e.relatedTarget)) col.classList.remove('over');
            });
            col.addEventListener('drop', (e) => {
              e.preventDefault();
              col.classList.remove('over');
              const v = S.later[e.dataTransfer.getData('text/plain')];
              if (v && v.col !== k) {
                v.col = k;
                save('later');
                refresh();
              }
            });
            return col;
          }),
        );
      inp.addEventListener('input', () => {
        A.q = inp.value;
        fill();
      });
      wrap.append(
        h(
          'div',
          { class: 'head' },
          h('h1', {}, 'Later'),
          inp,
          seg(
            Object.entries(sorts).map(([k, v]) => [k, v[0]]),
            sort,
            (k) => {
              A.sort = k;
              render(true);
            },
          ),
          limiter(),
          h(
            'button',
            { class: 'b p', onclick: () => pickOne(all.filter((v) => v.col !== 'done' && fits(v))) },
            icon('dice', 18),
            'Pick for me',
          ),
        ),
        box,
      );
      fill();
      if (!A.feeds.later?.loaded && !A.feeds.later?.busy)
        load('later', 'later').then((f) => {
          let n = 0;
          f.videos.forEach((v, i) => {
            if (!S.later[v.id] && !S.dropped[v.id]) {
              S.later[v.id] = {
                ...slim(v),
                col: v.pct > 92 ? 'done' : v.pct > 3 ? 'doing' : 'todo',
                at: Date.now() - i * 1000,
              };
              n++;
            }
          });
          if (n) {
            save('later');
            A.toast(`${n} video${n > 1 ? 's' : ''} added from your YouTube Watch Later`);
            if (A.view === 'later') refresh();
          }
        });
    },
    moments() {
      wrap.append(h('div', { class: 'head' }, h('h1', {}, 'Moments')));
      if (!S.moments.length)
        return wrap.append(
          h(
            'div',
            { class: 'empty' },
            h('b', {}, 'Bookmark the exact second'),
            'While a video plays, press Shift+M to save the moment with a note. Every moment is kept here.',
          ),
        );
      wrap.append(
        h(
          'div',
          { class: 'grid' },
          ...S.moments.map((m, i) => {
            const go = (e) => {
              if (e.ctrlKey || e.metaKey) return;
              e.preventDefault();
              open(m.v, m.t);
            };
            return h(
              'article',
              { class: 'c mo', style: `--n:${i % 24}` },
              h(
                'a',
                { class: 'th', href: videoUrl(m.v.id, m.t), onclick: go },
                h('img', { src: m.img || `https://i.ytimg.com/vi/${m.v.id}/mqdefault.jpg`, alt: '' }),
                h('span', { class: 'at' }, clock(m.t)),
              ),
              h(
                'div',
                { class: 'act' },
                btn('x', 'Delete moment', () => {
                  S.moments = S.moments.filter((x) => x.key !== m.key);
                  save('moments');
                  refresh();
                  A.toast('Moment deleted', 'Undo', () => {
                    S.moments.splice(i, 0, m);
                    save('moments');
                    refresh();
                  });
                }),
              ),
              m.note && h('p', { class: 'note', dir: 'auto' }, m.note),
              h('p', { class: 'm', dir: 'auto' }, m.v.title),
              h('p', { class: 'm' }, m.v.channel),
            );
          }),
        ),
      );
    },
  };
  function render(quiet) {
    gen++;
    io.disconnect();
    A.more = null;
    closeExp();
    const keepBill = quiet && A.view === 'home' && themeNow().layout === 'stream' && set().banner;
    if (quiet) collect(wrap, ...(keepBill ? [] : [stage]));
    else pool.clear();
    if (!keepBill) {
      clearInterval(billT);
      stage.replaceChildren();
    }
    wrap.classList.remove('st');
    wrap.replaceChildren();
    wrap.style.setProperty('--n', 0);
    shell.toggleAttribute('data-quiet', !!quiet);
    views[A.view]?.(A.arg);
    if (quiet) wrap.querySelectorAll('.c').forEach((c) => (c.style.animation = 'none'));
    pool.clear();
  }

  /* ---------- Dock ---------- */
  const LIB = [
    ['clock', 'History', '/feed/history'],
    ['library', 'Playlists', '/feed/playlists'],
    ['check', 'Liked videos', '/playlist?list=LL'],
    ['play', 'Your videos and account', '/feed/you'],
    ['bolt', 'Shorts', '/shorts'],
    ['subs', 'All subscribed channels', '/feed/channels'],
  ];
  A.menuAt = (anchor, items) => popMenu(anchor || dockEl, items);
  function popMenu(anchor, items) {
    menuEl?.remove();
    const r = anchor.getBoundingClientRect(),
      m = (menuEl = h(
        'div',
        { class: 'menu', role: 'menu' },
        ...items.map(([ic, n, fn, keys]) =>
          h(
            'button',
            {
              onclick: () => {
                menuEl?.remove();
                menuEl = null;
                fn();
              },
            },
            icon(ic, 18),
            h('span', {}, n),
            keys && h('kbd', {}, keys),
          ),
        ),
      ));
    A.hud.append(m);
    const z = parseFloat(getComputedStyle(A.hudHost).getPropertyValue('--tv-hz')) || 1,
      b = m.getBoundingClientRect(),
      pos = dockEl.classList;
    const x = pos.contains('left') ? r.right + 12 : r.left,
      y = pos.contains('bottom') ? r.top - b.height - 12 : pos.contains('left') ? r.top : r.bottom + 8;
    m.style.left = clamp(x, 8, innerWidth - b.width - 8) / z + 'px';
    m.style.top = clamp(y, 8, innerHeight - b.height - 8) / z + 'px';
    m.querySelector('button').focus();
    outside(m);
  }
  const outside = (m) =>
    setTimeout(() => {
      const f = (ev) => {
        if (ev.composedPath().includes(m)) return;
        removeEventListener('pointerdown', f, true);
        if (menuEl === m) {
          m.remove();
          menuEl = null;
        }
      };
      addEventListener('pointerdown', f, true);
    });
  const nativeBell = () => document.querySelector('ytd-masthead ytd-notification-topbar-button-renderer button');
  function syncBell() {
    const b = dockEl?.querySelector('.bell');
    if (!b) return nativeBell() && drawnWithoutBell && drawDock();
    const n = /^\((\d+)\+?\)/.exec(document.title)?.[1] || '';
    let em = b.querySelector('em');
    if (!n) return em?.remove();
    if (!em) b.append((em = h('em')));
    if (em.textContent !== n) em.textContent = n > 99 ? '99+' : n;
  }
  let drawnWithoutBell = false;
  function drawDock() {
    if (!A.hud) return;
    dockEl?.remove();
    if (!set().on) return;
    const t = themeNow(),
      pos = A.view ? dockPos(t) : 'top',
      b = (ic, label, fn, cur, cls = '') =>
        h(
          'button',
          { class: cls, 'aria-label': label, 'aria-current': cur ? 'true' : null, onclick: fn },
          icon(ic, Math.round(t.dockSize * 0.47)),
          t.dockLabels && h('span', {}, label.replace(/ \(.*/, '')),
        );
    const has = (k) => !set().hiddenDock.includes(k),
      bell = has('bell') && pos !== 'top' && !!nativeBell();
    root.toggleAttribute('data-tv-dockbell', bell);
    drawnWithoutBell = has('bell') && pos !== 'top' && !bell;
    dockEl = h(
      'nav',
      {
        class: 'dock ' + pos + (t.dockLabels && A.view ? ' lab' : '') + (t.dockHide && pos !== 'top' ? ' hide' : ''),
        'aria-label': 'Tuvora',
      },
      b('home', 'Home', () => A.go('home'), A.view === 'home' || A.view === 'space', 'key'),
      has('subs') && b('subs', 'Subscriptions', () => A.go('subs'), A.view === 'subs'),
      has('later') && b('later', 'Later', () => A.go('later'), A.view === 'later'),
      has('moments') && b('moments', 'Moments', () => A.go('moments'), A.view === 'moments'),
      has('library') &&
        b('library', 'Library', (e) =>
          popMenu(e.currentTarget, [
            ['moments', 'Moments', () => A.go('moments')],
            ...LIB.map(([ic, n, u]) => [ic, n, () => (location.href = u)]),
            ...(A.view && !onWatch() ? [['classic', 'Classic YouTube page', A.goClassic]] : []),
          ]),
        ),
      bell && b('bell', 'Notifications', () => nativeBell()?.click(), false, 'bell'),
      has('games') && set().games.on && b('game', 'Minigames', () => (Play.el ? Play.close(true) : Play.open())),
      b('bolt', 'Commands (Ctrl+K)', () => A.palette(), false, 'key'),
      b('studio', 'Studio', () => (sheetEl ? A.closeAll() : A.studio()), false, 'key'),
      A.view &&
        onWatch() &&
        (set().showBack || !P.floating) &&
        b(
          'play',
          'Back to the video',
          () => {
            A.close();
            unfloat();
          },
          false,
          'now key',
        ),
    );
    A.hud.prepend(dockEl);
    syncBell();
    const hz = clamp(scaleNow(t), 0.7, 1.5);
    A.hudHost.style.setProperty('--tv-hz', hz);
    if (pos !== 'top') {
      const n = dockEl.childElementCount,
        need =
          pos === 'left' ? n * (t.dockSize + 4) + 24 : t.dockLabels ? dockEl.offsetWidth : n * (t.dockSize + 4) + 24,
        room = pos === 'left' ? innerHeight - 76 : innerWidth - 20;
      dockEl.style.zoom = Math.min(hz, room / need);
      if (pos === 'left' && !set().noSlop) dockEl.style.marginTop = '20px';
    }
  }

  /* ---------- Studio ---------- */
  A.closeAll = () => {
    sheetEl?.remove();
    sheetEl = null;
    modal?.forEach((x) => x.remove());
    modal = null;
    menuEl?.remove();
    menuEl = null;
  };
  const cust = (k, v) => {
    const s = set();
    s.custom = { ...s.custom, [s.theme]: { ...s.custom[s.theme], [k]: v } };
    save('settings');
    applyTheme();
  };
  A.slop = (e) =>
    reveal(e, () => {
      set().noSlop = !set().noSlop;
      save('settings');
      applyTheme();
      if (sheetEl) A.studio(true);
      A.toast(set().noSlop ? 'Slop disabled. Plain, flat and fast.' : 'Decoration is back');
    });
  const hsl = (H, s, l) => {
    const f = (n) => {
      const k = (n + H / 30) % 12;
      return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
        .toString(16)
        .padStart(2, '0');
    };
    return '#' + f(0) + f(8) + f(4);
  };
  A.shuffle = (e) =>
    reveal(e, () => {
      const s = set(),
        any = (a) => a[Math.floor(Math.random() * a.length)],
        old = JSON.stringify([s.theme, s.custom, s.noSlop]);
      s.noSlop = false;
      s.theme = any(Object.keys(THEMES));
      const light = THEMES[s.theme].light,
        H = Math.random() * 360;
      s.custom = {
        ...s.custom,
        [s.theme]: {
          bg: hsl(H, 0.15 + Math.random() * 0.4, light ? 0.93 : 0.07 + Math.random() * 0.08),
          accent: hsl((H + any([30, 150, 180, 210])) % 360, 0.75, light ? 0.4 : 0.64),
          radius: any([0, 4, 10, 18, 28]),
          layout: any(Object.keys(LAYOUTS)),
          dock: any(['left', 'bottom', 'top']),
          display: any(['bric', 'fig', 'frau', 'news', 'mono']),
          card: any(Object.keys(CARDS)),
          hover: any(['lift', 'zoom', 'tilt', 'expand']),
          backdrop: any(['none', 'video', 'dots', 'none']),
        },
      };
      save('settings');
      applyTheme();
      if (sheetEl) A.studio(true);
      A.toast('New look', 'Undo', () => {
        [s.theme, s.custom, s.noSlop] = JSON.parse(old);
        save('settings');
        applyTheme();
        if (sheetEl) A.studio(true);
      });
    });
  const pickFile = (accept, fn) => {
    const i = h('input', { type: 'file', accept, onchange: () => i.files[0] && fn(i.files[0]) });
    i.click();
  };
  const usePhoto = () =>
    pickFile('image/*', async (f) => {
      try {
        const b = await createImageBitmap(f),
          k = Math.min(1, 2560 / b.width),
          c = document.createElement('canvas');
        c.width = b.width * k;
        c.height = b.height * k;
        c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
        S.photo = c.toDataURL('image/jpeg', 0.86);
        save('photo');
        cust('backdrop', 'photo');
        A.studio(true);
      } catch {
        A.toast('That picture could not be opened');
      }
    });
  const exportLook = () =>
    download(
      new Blob(
        [
          JSON.stringify(
            {
              tuvora: 1,
              settings: S.settings,
              spaces: S.spaces,
              pins: S.pins,
              later: S.later,
              moments: S.moments,
              blockedChannels: S.blockedChannels,
            },
            null,
            1,
          ),
        ],
        { type: 'application/json' },
      ),
      'tuvora-backup.json',
    );
  const importLook = () =>
    pickFile('.json,application/json', async (f) => {
      try {
        const d = JSON.parse(await f.text());
        if (!d.tuvora || typeof d.settings !== 'object') throw 0;
        const ks = ['settings', 'spaces', 'pins', 'later', 'moments', 'blockedChannels'].filter(
          (k) => d[k] && Array.isArray(d[k]) === Array.isArray(DEFAULTS[k]),
        );
        for (const k of ks) S[k] = k === 'settings' ? { ...structuredClone(DEFAULTS.settings), ...d[k] } : d[k];
        save(...ks);
        applyTheme();
        refresh();
        A.studio(true);
        A.toast('Backup restored');
      } catch {
        A.toast('That file is not a Tuvora backup');
      }
    });
  let tab = 'themes';
  A.folds = new Set(['Your saved looks', 'Backdrop', 'Backup', 'My games', 'Hide videos with these words']);
  A.studio = (keepScroll) => {
    const y = keepScroll ? sheetEl?.scrollTop : 0;
    A.closeAll();
    const t = themeNow(),
      s = set(),
      f = (label, ...c) => h('label', { class: 'f' }, h('span', {}, label), ...c),
      // Sections fold away, so each tab starts with only what matters most
      sect = (n, ...k) => [
        h(
          'details',
          { open: A.folds.has(n), ontoggle: (e) => A.folds[e.target.open ? 'add' : 'delete'](n) },
          h('summary', {}, n),
          ...k.flat(9).filter(Boolean),
        ),
      ];
    const slide = (label, k, min, max, step, unit = '', show = (v) => v + unit) => {
      const out = h('span', { class: 'val' }, show(t[k]));
      return f(
        label,
        h('input', {
          type: 'range',
          min,
          max,
          step,
          value: t[k],
          oninput: (e) => {
            out.textContent = show(+e.target.value);
            cust(k, +e.target.value);
          },
        }),
        out,
      );
    };
    const pick = (label, k, o, cb) => {
      const e = h(
        'select',
        { onchange: (e) => (cb ? cb(e.target.value) : cust(k, e.target.value)) },
        ...Object.entries(o).map(([v, n]) => h('option', { value: v }, Array.isArray(n) ? n[0] : n)),
      );
      e.value = cb ? s[k] : t[k];
      return f(label, e);
    };
    const box = (label, on, fn) =>
        f(label, h('input', { type: 'checkbox', class: 'sw', checked: on, onchange: (e) => fn(e.target.checked) })),
      own = (k, label) => box(label, t[k], (v) => cust(k, v)),
      sw = (k, label) =>
        box(label, s[k], (v) => {
          s[k] = v;
          save('settings');
          applyTheme();
          refresh();
        }),
      color = (label, k) =>
        f(
          label,
          h('input', {
            type: 'color',
            value: /^#[0-9a-f]{6}$/i.test(t[k]) ? t[k] : '#888888',
            oninput: (e) => cust(k, e.target.value),
          }),
        );
    const font = (label, k) => {
      const known = FONTS[t[k]],
        e = h(
          'select',
          {
            onchange: (e) => {
              if (e.target.value !== '*') cust(k, e.target.value);
              else {
                const n = prompt('Name of a font installed on your computer');
                if (n) cust(k, n.trim());
                A.studio(true);
              }
            },
          },
          ...Object.entries(FONTS).map(([v, n]) => h('option', { value: v }, n[0])),
          !known && h('option', { value: t[k] }, t[k]),
          h('option', { value: '*' }, 'Another font…'),
        );
      e.value = t[k];
      return f(label, e);
    };
    // A list of parts that can be reordered and switched off
    const ordered = (key, off, names) =>
      s[key].map((k, i) => {
        const move = (d) => () => {
          const a = s[key],
            j = i + d;
          if (j < 0 || j >= a.length) return;
          [a[i], a[j]] = [a[j], a[i]];
          save('settings');
          refresh();
          A.studio(true);
        };
        const toggle = h('input', {
          type: 'checkbox',
          class: 'sw',
          'aria-label': `Show ${names[k]}`,
          checked: !s[off].includes(k),
          onchange: (e) => {
            s[off] = e.target.checked ? s[off].filter((x) => x !== k) : [...s[off], k];
            save('settings');
            refresh();
          },
        });
        return h(
          'div',
          { class: 'f' },
          h('span', {}, names[k]),
          btn('up', `Move ${names[k]} up`, move(-1)),
          btn('down', `Move ${names[k]} down`, move(1)),
          toggle,
        );
      });
    // A slider for a value inside a group of settings, such as the comments window
    const part = (group, label, k, min, max, step, unit) => {
      const out = h('span', { class: 'val' }, s[group][k] + unit);
      const input = h('input', { type: 'range', min, max, step, value: s[group][k] });
      input.addEventListener('input', () => {
        s[group][k] = +input.value;
        out.textContent = input.value + unit;
        applyTheme();
      });
      input.addEventListener('change', () => save('settings'));
      return f(label, input, out);
    };
    const inList = (key, k, label, after) =>
      box(label, !s[key].includes(k), (on) => {
        s[key] = on ? s[key].filter((x) => x !== k) : [...s[key], k];
        save('settings');
        after();
      });
    const NAMES = {
        pins: 'Pinned',
        continue: 'Continue watching',
        later: 'From your Later list',
        subs: 'New from subscriptions',
        feed: 'For you',
      },
      locked = s.noSlop && h('p', { class: 'hint' }, 'Colors, fonts and effects are paused while slop is disabled.');
    const tabs = {
      themes: [
        'Themes',
        () => [
          h(
            'div',
            { class: 'themes' },
            ...Object.entries(THEMES).map(([k, d]) =>
              h(
                'button',
                { class: 'tile', title: d.note, 'aria-pressed': String(k === t.key), onclick: (e) => A.setTheme(k, e) },
                h(
                  'div',
                  { class: 'pv', style: `background:${d.bg}` },
                  ...[0, 1, 2].map((i) =>
                    h('i', {
                      style: `border-radius:${Math.min(6, d.radius / 2)}px;background:${i === 0 ? d.accent : d.light ? '#b9c3c4' : 'rgba(255,255,255,.2)'}`,
                    }),
                  ),
                ),
                h('b', {}, d.name),
                h('small', {}, d.note),
              ),
            ),
          ),
          h(
            'div',
            { class: 'two' },
            h('button', { class: 'b', onclick: A.shuffle }, icon('shuffle', 18), 'Surprise me'),
            h(
              'button',
              {
                class: 'b',
                onclick: () => {
                  delete s.custom[t.key];
                  save('settings');
                  applyTheme();
                  A.studio(true);
                },
              },
              `Reset ${THEMES[t.key].name}`,
            ),
          ),
          ...sect(
            'Your saved looks',
            s.presets.length
              ? h(
                  'div',
                  { class: 'tags' },
                  ...s.presets.map((p, i) =>
                    h(
                      'button',
                      {
                        onclick: (e) => {
                          if (e.target.closest('svg')) {
                            s.presets.splice(i, 1);
                            save('settings');
                            return A.studio(true);
                          }
                          reveal(e, () => {
                            s.theme = p.theme;
                            s.custom = { ...s.custom, [p.theme]: structuredClone(p.custom) };
                            s.noSlop = false;
                            save('settings');
                            applyTheme();
                            A.studio(true);
                          });
                        },
                      },
                      p.name,
                      icon('x', 13),
                    ),
                  ),
                )
              : h('p', { class: 'hint' }, 'Tune a theme, then save it here with a name.'),
            (() => {
              const i = h('input', {
                  class: 'in',
                  style: 'flex:1',
                  placeholder: 'Name this look',
                  'aria-label': 'Name this look',
                  maxlength: 24,
                }),
                go = () => {
                  const n = i.value.trim();
                  if (!n) return i.focus();
                  s.presets.push({ name: n, theme: t.key, custom: structuredClone(s.custom[t.key] || {}) });
                  save('settings');
                  A.studio(true);
                };
              i.addEventListener('keydown', (e) => e.key === 'Enter' && go());
              return h(
                'div',
                { class: 'two' },
                i,
                h('button', { class: 'b', style: 'flex:none', onclick: go }, 'Save look'),
              );
            })(),
          ),
        ],
      ],
      colors: [
        'Colors',
        () => [
          locked,
          color('Accent', 'accent'),
          color('Background', 'bg'),
          color('Text', 'text'),
          slide('Picture color', 'sat', 0, 180, 5, '%'),
          ...sect(
            'Backdrop',
            pick('Style', 'backdrop', BACKDROPS),
            h(
              'div',
              { class: 'two' },
              h('button', { class: 'b', onclick: usePhoto }, S.photo ? 'Change my picture' : 'Use my own picture'),
              S.photo &&
                h(
                  'button',
                  {
                    class: 'b',
                    onclick: () => {
                      S.photo = null;
                      save('photo');
                      cust('backdrop', 'none');
                      A.studio(true);
                    },
                  },
                  'Remove it',
                ),
            ),
            S.photo && [
              slide('Picture dimming', 'photoDim', 0, 95, 5, '%'),
              slide('Picture blur', 'photoBlur', 0, 40, 1, 'px'),
            ],
          ),
          ...sect('Fonts', font('Headings', 'display'), font('Text', 'body')),
          ...sect('Top bar', pick('Style', 'bar', { blur: 'Frosted', solid: 'Solid', clear: 'Clear over pictures' })),
        ],
      ],
      cards: [
        'Cards',
        () => [
          locked,
          pick('Style', 'card', CARDS),
          pick('On hover', 'hover', HOVERS),
          slide('Corners', 'radius', 0, 40, 1, 'px'),
          slide('Animation', 'motion', 0, 2, 0.1, '×'),
          ...sect(
            'Picture and title',
            pick('Picture shape', 'ratio', {
              '16/9': 'Wide 16:9',
              '4/3': 'Classic 4:3',
              '1/1': 'Square',
              '21/9': 'Ultra wide',
            }),
            slide('Title size', 'titleSize', 11, 24, 1, 'px'),
            slide('Title lines', 'lines', 1, 4, 1),
            own('center', 'Center the text'),
            sw('calmTitles', 'Calm down ALL-CAPS titles'),
          ),
          ...sect(
            'What cards show',
            own('avatars', 'Channel pictures'),
            own('meta', 'Channel, views and date'),
            own('lengths', 'Video length'),
            sw('hideViews', 'Hide view counts'),
          ),
        ],
      ],
      layout: [
        'Layout',
        () => [
          pick('Layout', 'layout', LAYOUTS),
          slide('Videos per row', 'cols', 0, 10, 1, '', (v) => v || 'Auto'),
          slide('Overall size', 'scale', 0.6, 1.8, 0.05, '', (v) => Math.round(v * 100) + '%'),
          pick('Dock position', 'dock', { left: 'Left', bottom: 'Bottom', top: 'Top' }),
          ...sect(
            'Sizes and spacing',
            slide('Card size', 'size', 160, 560, 10, 'px'),
            slide('Space between', 'gap', 4, 56, 2, 'px'),
            slide('Page width', 'width', 900, 2600, 50, '', (v) => (v >= 2600 ? 'Full' : v)),
            h('p', { class: 'hint' }, 'Card size applies when videos per row is Auto.'),
          ),
          ...sect(
            'Zoom',
            pick(
              'When I zoom or resize',
              'zoomMode',
              { smart: 'Adapt smoothly', lock: 'Keep the same layout', plain: 'Zoom everything' },
              (v) => {
                s.zoomMode = v;
                save('settings');
                applyTheme();
              },
            ),
            h(
              'p',
              { class: 'hint' },
              'Keep the same layout scales the page to fit, so browser zoom will not make it larger.',
            ),
          ),
          ...sect(
            'Dock buttons',
            slide('Size', 'dockSize', 34, 68, 2, 'px'),
            own('dockLabels', 'Show names'),
            own('dockHide', 'Hide until I point at the edge'),
            sw('showBack', 'Back to the video button'),
            ...Object.entries({
              subs: 'Subscriptions',
              later: 'Later',
              moments: 'Moments',
              library: 'Library',
              bell: 'Notifications',
              games: 'Minigames',
            }).map(([k, n]) => inList('hiddenDock', k, n + ' button', drawDock)),
          ),
        ],
      ],
      home: [
        'Home',
        () => [
          h('p', { class: 'hint' }, 'Choose what Home shows, and in what order.'),
          ...ordered('sections', 'hiddenSections', NAMES),
          ...sect(
            'Tabs and length filter',
            sw('spaceTabs', 'Show my spaces as tabs'),
            pick('Length filter', 'lengthStyle', { buttons: 'Buttons', menu: 'Small menu', off: 'Hidden' }, (v) => {
              s.lengthStyle = v;
              save('settings');
              refresh();
            }),
            (() => {
              const i = h('input', {
                class: 'in',
                style: 'width:150px',
                value: s.lengths,
                'aria-label': 'Lengths in minutes',
              });
              i.addEventListener('change', () => {
                s.lengths = i.value.trim() || DEFAULTS.settings.lengths;
                i.value = s.lengths;
                save('settings');
                refresh();
              });
              return f('Lengths in minutes', i);
            })(),
            h('p', { class: 'hint' }, 'Separate them with commas. Add + for longer than, like 60+.'),
            pick(
              'Button style',
              'tabStyle',
              { filled: 'Filled', outline: 'Outline', line: 'Underline', text: 'Just text' },
              (v) => {
                s.tabStyle = v;
                save('settings');
                applyTheme();
              },
            ),
          ),
          ...sect(
            'Banner and rows',
            h(
              'p',
              { class: 'hint' },
              'For the Streaming layout. Feature and rows uses Quick watches, Settle in and the banner.',
            ),
            sw('banner', 'Big banner'),
            sw('bannerSpin', 'Change the banner by itself'),
            ...ordered('rows', 'hiddenRows', ROWS),
          ),
        ],
      ],
      watch: [
        'Watch',
        () => [
          pick(
            'When I open Home',
            'homeAction',
            {
              float: 'Float the player until I close it',
              sound: 'Keep only the sound',
              pause: 'Pause the video',
              leave: 'Leave the video',
            },
            (v) => {
              s.homeAction = v;
              save('settings');
            },
          ),
          sw('autoFloat', 'Float the video when I scroll down'),
          ...sect(
            'Hide parts of the page',
            sw('hideRelated', 'Suggested videos'),
            sw('hideComments', 'Comments'),
            sw('hideDesc', 'Description'),
          ),
          ...sect(
            'Comments window',
            h('p', { class: 'hint' }, 'Open it with Shift+T, the Comments tool, or the floating player.'),
            part('comments', 'Background', 'opacity', 0, 100, 2, '%'),
            part('comments', 'When I look away', 'idle', 5, 100, 5, '%'),
            part('comments', 'Blur behind it', 'blur', 0, 40, 2, 'px'),
            part('comments', 'Text size', 'size', 60, 160, 5, '%'),
            box('Open with every video', s.comments.auto, (v) => {
              s.comments.auto = v;
              save('settings');
              if (v) onWatch() && Talk.open();
            }),
          ),
          ...sect(
            'Tools under the video',
            h('p', { class: 'hint' }, 'Tools you switch off move into the More menu.'),
            sw('toolLabels', 'Show names'),
            ...Object.entries(TOOLS).map(([k, n]) => inList('hiddenTools', k, n, drawTools)),
          ),
        ],
      ],
      filter: [
        'Filter',
        () => {
          const words = h('input', {
            class: 'in',
            style: 'width:100%',
            placeholder: 'Type a word and press Enter',
            'aria-label': 'Word to hide',
          });
          words.addEventListener('keydown', (e) => {
            const w = words.value.trim();
            if (e.key === 'Enter' && w) {
              s.blockWords = [...new Set([...s.blockWords, w])];
              save('settings');
              refresh();
              A.studio(true);
              A.hud.querySelector('[aria-label="Word to hide"]')?.focus();
            }
          });
          return [
            h(
              'button',
              {
                class: 'b',
                style: 'width:100%;justify-content:center',
                onclick: () => {
                  A.closeAll();
                  A.setQuick(!A.quick);
                },
              },
              icon('no', 18),
              A.quick ? 'Turn off quick remove' : 'Quick remove: click to clean my feed',
            ),
            sw('tellYouTube', 'Also tell YouTube what I remove'),
            sw('hideTopics', 'Hide topic tags'),
            sw('hideShorts', 'Hide Shorts'),
            sw('hideWatched', 'Hide watched videos'),
            ...sect(
              'Hide videos with these words',
              words,
              h(
                'div',
                { class: 'tags' },
                ...s.blockWords.map((w) =>
                  h(
                    'button',
                    {
                      title: 'Remove',
                      onclick: () => {
                        s.blockWords = s.blockWords.filter((x) => x !== w);
                        save('settings');
                        refresh();
                        A.studio(true);
                      },
                    },
                    w,
                    icon('x', 13),
                  ),
                ),
              ),
            ),
            ...sect(
              'Hidden channels',
              S.blockedChannels.length
                ? h(
                    'div',
                    { class: 'tags' },
                    ...S.blockedChannels.map((c) =>
                      h(
                        'button',
                        {
                          title: 'Show again',
                          onclick: () => {
                            S.blockedChannels = S.blockedChannels.filter((x) => x !== c);
                            save('blockedChannels');
                            refresh();
                            A.studio(true);
                          },
                        },
                        c.name,
                        icon('x', 13),
                      ),
                    ),
                  )
                : h('p', { class: 'hint' }, 'Hide a channel from the menu on any video.'),
            ),
          ];
        },
      ],
      games: [
        'Games',
        () => [
          box('Minigames', s.games.on, A.setGames),
          h('p', { class: 'hint' }, 'Small games to play over a video. Nothing loads until you open one.'),
          s.games.on && [
            h(
              'div',
              { class: 'two' },
              h('button', { class: 'b p', onclick: () => Play.open() }, icon('game', 18), 'Play'),
            ),
            ...sect(
              'My games',
              ...Object.entries(GAMES).map(([k, [n]]) =>
                box(s.games.best[k] ? `${n}, best ${s.games.best[k]}` : n, !s.games.off.includes(k), (on) => {
                  s.games.off = on ? s.games.off.filter((x) => x !== k) : [...s.games.off, k];
                  save('settings');
                  Play.close();
                }),
              ),
            ),
            ...sect('Window', part('games', 'Background', 'opacity', 0, 100, 2, '%')),
          ],
        ],
      ],
      more: [
        'More',
        () => {
          const css = h('textarea', {
            'aria-label': 'Custom CSS',
            spellcheck: 'false',
            placeholder: '.c .t { text-transform: uppercase }',
          });
          css.value = s.css;
          return [
            ...sect(
              'Backup',
              h('p', { class: 'hint' }, 'Saves your look, pins, Later board, spaces and moments to one file.'),
              h(
                'div',
                { class: 'two' },
                h('button', { class: 'b', onclick: exportLook }, 'Save a backup'),
                h('button', { class: 'b', onclick: importLook }, 'Restore'),
              ),
            ),
            ...sect(
              'Custom CSS',
              h('p', { class: 'hint' }, 'For full control. Applies to Tuvora and to YouTube itself.'),
              css,
              h(
                'div',
                { class: 'two' },
                h(
                  'button',
                  {
                    class: 'b',
                    onclick: () => {
                      s.css = css.value;
                      save('settings');
                      applyTheme();
                      A.toast('Custom CSS applied');
                    },
                  },
                  'Apply',
                ),
                h(
                  'button',
                  {
                    class: 'b',
                    onclick: () => {
                      s.css = '';
                      css.value = '';
                      save('settings');
                      applyTheme();
                    },
                  },
                  'Clear',
                ),
              ),
            ),
          ];
        },
      ],
    };
    sheetEl = h(
      'aside',
      { class: 'sheet', role: 'dialog', 'aria-label': 'Studio', style: keepScroll ? 'animation:none' : null },
      h('header', {}, h('h2', {}, 'Studio'), btn('x', 'Close', A.closeAll)),
      h(
        'button',
        { class: 'slop', 'aria-pressed': String(s.noSlop), onclick: A.slop },
        s.noSlop ? 'Slop is disabled. Undo' : 'Disable SLOP!!!',
      ),
      h(
        'div',
        { class: 'seg tabs' },
        ...Object.entries(tabs).map(([k, [n]]) =>
          h(
            'button',
            {
              'aria-pressed': String(k === tab),
              onclick: () => {
                tab = k;
                A.studio(true);
                sheetEl.scrollTop = 0;
              },
            },
            n,
          ),
        ),
      ),
      ...tabs[tab][1]().flat(9).filter(Boolean),
    );
    A.hud.append(sheetEl);
    sheetEl.scrollTop = y || 0;
  };

  /* ---------- Dialogs ---------- */
  const dialog = (cls, ...kids) => {
    A.closeAll();
    const d = h('div', { class: cls, role: 'dialog', 'aria-modal': 'true' }, ...kids),
      sc = h('div', { class: 'scrim', onclick: A.closeAll });
    modal = [sc, d];
    A.hud.append(sc, d);
    return d;
  };
  function editSpace(sp, seed) {
    const all = new Map();
    for (const c of [...(sp?.channels || []), ...(seed ? [seed] : [])]) all.set(c.url, c);
    const on = new Set(all.keys());
    for (const v of [
      ...Object.values(A.feeds).flatMap((f) => f.videos),
      ...S.pins,
      ...Object.values(S.later),
      ...Object.values(S.progress),
    ])
      if (v.chUrl && v.channel && !all.has(v.chUrl) && all.size < 80)
        all.set(v.chUrl, { id: v.chId, name: v.channel, url: v.chUrl, avatar: v.avatar });
    const name = h('input', {
        class: 'in',
        placeholder: 'Name, like Learn or Gym',
        value: sp?.name || '',
        'aria-label': 'Space name',
        maxlength: 24,
        dir: 'auto',
      }),
      find = h('input', {
        class: 'in',
        style: 'margin-top:10px',
        placeholder: 'Filter channels',
        'aria-label': 'Filter channels',
      }),
      list = h(
        'div',
        { class: 'pick' },
        ...[...all.values()].map((c) =>
          h(
            'label',
            { 'data-n': c.name.toLowerCase() },
            c.avatar && h('img', { src: c.avatar, alt: '' }),
            h('span', { dir: 'auto' }, c.name),
            h('input', {
              type: 'checkbox',
              class: 'sw',
              checked: on.has(c.url),
              onchange: (e) => (e.target.checked ? on.add(c.url) : on.delete(c.url)),
            }),
          ),
        ),
      );
    find.addEventListener('input', () =>
      list
        .querySelectorAll('label')
        .forEach((l) => (l.style.display = l.dataset.n.includes(find.value.toLowerCase()) ? '' : 'none')),
    );
    const ok = () => {
      const n = name.value.trim();
      if (!n) return name.focus();
      const x = sp || { id: Date.now().toString(36) };
      x.name = n;
      x.channels = [...on].map((u) => all.get(u));
      if (!sp) S.spaces.push(x);
      delete A.feeds['space:' + x.id];
      save('spaces');
      A.closeAll();
      show('space', x.id);
    };
    name.addEventListener('keydown', (e) => e.key === 'Enter' && ok());
    dialog(
      'dlg',
      h('h2', {}, sp ? 'Edit space' : 'New space'),
      name,
      find,
      list,
      h(
        'div',
        { class: 'bs' },
        sp &&
          h(
            'button',
            {
              class: 'b',
              style: 'margin-right:auto',
              onclick: () => {
                const i = S.spaces.indexOf(sp);
                S.spaces.splice(i, 1);
                save('spaces');
                A.go('home');
                A.toast(`${sp.name} deleted`, 'Undo', () => {
                  S.spaces.splice(i, 0, sp);
                  save('spaces');
                  refresh();
                });
              },
            },
            'Delete space',
          ),
        h('button', { class: 'b', onclick: A.closeAll }, 'Cancel'),
        h('button', { class: 'b p', onclick: ok }, sp ? 'Save' : 'Create space'),
      ),
    );
    name.focus();
  }
  // A code to scan that opens this video at this second. It is drawn here, not by an online service.
  A.phone = async () => {
    const v = nowVideo();
    if (!v || !onWatch()) return A.toast('Open a video first');
    const { encode } = await import(chrome.runtime.getURL('lib/uqr.js'));
    const code = h('canvas', { class: 'qr', role: 'img', 'aria-label': 'QR code for this video' }),
      at = h('b', {}),
      keepUp = v.live ? null : setInterval(() => (code.isConnected ? draw() : clearInterval(keepUp)), 5000);
    let link;
    const draw = () => {
      const t = v.live ? 0 : Math.floor(vid()?.currentTime || 0);
      link = `https://youtu.be/${v.id}${t ? '?t=' + t : ''}`;
      at.textContent = v.live ? 'live' : clock(t);
      const { data, size } = encode(link, { border: 2 }),
        g = ((code.width = code.height = size * 8), code.getContext('2d'));
      g.fillStyle = '#fff';
      g.fillRect(0, 0, size * 8, size * 8);
      g.fillStyle = '#000';
      data.forEach((row, y) => row.forEach((on, x) => on && g.fillRect(x * 8, y * 8, 8, 8)));
    };
    draw();
    dialog(
      'dlg phone',
      h('h2', {}, 'Continue on your phone'),
      code,
      h('p', {}, 'Point your camera at the code. The video opens at ', at, '.'),
      h(
        'div',
        { class: 'bs' },
        h(
          'button',
          {
            class: 'b',
            onclick: () =>
              navigator.clipboard.writeText(link).then(
                () => A.toast('Link copied'),
                () => A.toast('The link could not be copied'),
              ),
          },
          'Copy link',
        ),
        h(
          'button',
          {
            class: 'b p',
            onclick: () => {
              vid()?.pause();
              A.closeAll();
            },
          },
          'Pause here',
        ),
      ),
    );
  };
  function pickOne(list) {
    if (!list.length) return A.toast('Nothing to pick from. Save a video or change the length.');
    let won;
    const reel = h('div', { class: 'reel' }),
      title = h('div', { class: 'won', dir: 'auto' }),
      watch = h(
        'button',
        {
          class: 'b p',
          disabled: true,
          onclick: () => {
            A.closeAll();
            open(won, resume(won));
          },
        },
        icon('play', 18),
        'Watch',
      ),
      again = h('button', { class: 'b', disabled: true, onclick: () => spin() }, 'Spin again');
    const spin = async () => {
      watch.disabled = again.disabled = true;
      title.textContent = '';
      const n = themeNow().motion < 0.1 ? 1 : 16,
        last = won;
      for (let i = 0; i < n; i++) {
        do won = list[Math.floor(Math.random() * list.length)];
        while (i === n - 1 && list.length > 1 && won === last);
        reel.replaceChildren(h('img', { alt: '', src: `https://i.ytimg.com/vi/${won.id}/mqdefault.jpg` }));
        await new Promise((r) => setTimeout(r, 60 + i * i * 1.3));
        if (!reel.isConnected) return;
      }
      title.textContent = won.title;
      watch.disabled = again.disabled = false;
      watch.focus();
    };
    dialog('dlg', h('h2', {}, 'Tonight you watch'), reel, title, h('div', { class: 'bs' }, again, watch));
    spin();
  }
  A.setGames = (on) => {
    set().games.on = on;
    save('settings');
    if (!on) Play.close(true);
    drawDock();
    if (sheetEl) A.studio(true);
    A.toast(on ? 'Minigames are on' : 'Minigames are off', on ? 'Play now' : null, () => Play.open());
  };
  A.palette = () => {
    if (modal?.[1].classList.contains('pal')) return A.closeAll();
    const c = (ic, name, hint, fn) => ({ ic, name, hint, fn }),
      v = (x, hint, t) => ({ id: x.id, name: x.title, hint, fn: () => open(x, t ?? resume(x)) });
    const base = [
      c('home', 'Home', 'Go', () => A.go('home')),
      c('subs', 'Subscriptions', 'Go', () => A.go('subs')),
      c('later', 'Later', 'Go', () => A.go('later')),
      c('moments', 'Moments', 'Go', () => A.go('moments')),
      ...S.spaces.map((s) => c('home', s.name, 'Space', () => show('space', s.id))),
      ...(onWatch()
        ? [
            c('float', P.floating ? 'Dock the player' : 'Float the player', 'Shift+F', () =>
              P.floating ? unfloat() : float(),
            ),
            c('talk', Talk.el ? 'Close the comments window' : 'Float the comments', 'Shift+T', Talk.toggle),
            ...(A.view
              ? [
                  c('play', 'Back to the video', 'Go', () => {
                    A.close();
                    unfloat();
                  }),
                ]
              : []),
            c('pop', 'Pop out the player', 'Shift+O', popOut),
            c('phone', 'Continue on phone', 'QR code', () => A.phone()),
            c('scissors', 'Clip Studio: save a section', 'Shift+C', () => Clip.open()),
            c('save', 'Download with YouTube', 'Download', youtubeDownload),
            c('moments', 'Save this moment', 'Shift+M', saveMoment),
            c('camera', 'Screenshot', 'Shift+S', screenshot),
          ]
        : []),
      c(
        'no',
        A.quick ? 'Turn off quick remove' : 'Quick remove: click videos you do not want',
        A.quick ? 'On' : 'Off',
        () => A.setQuick(!A.quick),
      ),
      ...(nativeBell() ? [c('bell', 'Notifications', 'Go', () => nativeBell().click())] : []),
      c('game', set().games.on ? 'Disable minigames' : 'Enable minigames', set().games.on ? 'On' : 'Off', () =>
        A.setGames(!set().games.on),
      ),
      ...(set().games.on
        ? Play.list().map((k) => c('game', `Play ${GAMES[k][0]}`, 'Minigame', () => Play.open(k)))
        : []),
      c('studio', 'Open Studio', 'Customize', () => A.studio()),
      c('hide', set().noSlop ? 'Bring the decoration back' : 'Disable SLOP!!!', 'Style', () => A.slop()),
      c('shuffle', 'Surprise me with a new look', 'Style', () => A.shuffle()),
      ...Object.entries(THEMES).map(([k, t]) => c('studio', `${t.name} theme`, 'Theme', () => A.setTheme(k))),
    ];
    const vids = [
      ...S.pins.map((x) => v(x, 'Pinned')),
      ...S.moments.map((m) => v({ ...m.v, title: m.note || m.v.title }, clock(m.t), m.t)),
      ...Object.values(S.later).map((x) => v(x, 'Later')),
      ...Object.values(S.progress)
        .sort((a, b) => b.at - a.at)
        .slice(0, 200)
        .map((x) => v(x, 'Watched')),
    ];
    let list = [],
      i = 0;
    const ul = h('ul', { role: 'listbox' }),
      inp = h('input', {
        placeholder: 'Search your videos or type a command',
        'aria-label': 'Command bar',
        dir: 'auto',
      });
    const run = (x) => {
        A.closeAll();
        x.fn();
      },
      mark = () =>
        [...ul.children].forEach((l, j) => {
          l.setAttribute('aria-selected', String(j === i));
          if (j === i) l.scrollIntoView({ block: 'nearest' });
        });
    const draw = () => {
      const q = inp.value.trim().toLowerCase(),
        hit = (x) => q.split(/\s+/).every((w) => x.name.toLowerCase().includes(w)),
        seen = new Set();
      list = q
        ? [
            ...base.filter(hit),
            ...vids.filter((x) => hit(x) && !seen.has(x.id + x.hint) && seen.add(x.id + x.hint)).slice(0, 12),
            c('search', `Search YouTube for “${inp.value.trim()}”`, '', () => A.search(inp.value.trim())),
          ]
        : base.filter((x) => !['Theme', 'Minigame', 'Style'].includes(x.hint) || x.name.includes('SLOP'));
      i = 0;
      ul.replaceChildren(
        ...list.map((x, j) =>
          h(
            'li',
            {
              role: 'option',
              onclick: () => run(x),
              onpointermove: () => {
                if (i !== j) {
                  i = j;
                  mark();
                }
              },
            },
            x.id ? h('img', { src: `https://i.ytimg.com/vi/${x.id}/default.jpg`, alt: '' }) : icon(x.ic, 19),
            h('span', { dir: 'auto' }, x.name),
            h('span', { class: 'dim' }, x.hint),
          ),
        ),
      );
      mark();
    };
    inp.addEventListener('input', draw);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        i = (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
        mark();
      }
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        run(list[i]);
      }
    });
    dialog('pal', inp, ul);
    draw();
    inp.focus();
  };
  A.search = (q) => {
    if (!q) return;
    onWatch() ? show('search', q) : go('/results?search_query=' + encodeURIComponent(q));
  };

  /* ---------- Events ---------- */
  addEventListener(
    'keydown',
    (e) => {
      if (!set().on || !alive()) return;
      const hit = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyK') {
        hit();
        return A.palette();
      }
      if (e.key === 'Escape') {
        if (sheetEl || modal || menuEl) {
          hit();
          return A.closeAll();
        }
        if (Clip.isOpen) {
          hit();
          return Clip.close();
        }
        return;
      }
      const box = e.composedPath()[0];
      if (
        e.key === 'Enter' &&
        onWatch() &&
        box?.name === 'search_query' &&
        box.value.trim() &&
        !document.querySelector('.ytSearchboxComponentSuggestionsContainer [aria-selected=true]')
      ) {
        hit();
        box.blur();
        return A.search(box.value.trim());
      }
      if (typing(e) || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || !onWatch()) return;
      const fn = {
        KeyF: () => (P.floating ? unfloat() : float()),
        KeyO: popOut,
        KeyC: () => (Clip.isOpen ? Clip.close() : Clip.open()),
        KeyM: saveMoment,
        KeyL: loopStep,
        KeyT: Talk.toggle,
        KeyS: screenshot,
      }[e.code];
      if (fn) {
        hit();
        fn();
      }
    },
    true,
  );
  document.addEventListener(
    'click',
    (e) => {
      if (set().on && onWatch() && e.target.closest?.('.ytSearchboxComponentSearchButton')) {
        const q = document.querySelector('input[name=search_query]')?.value.trim();
        if (q) {
          e.preventDefault();
          e.stopImmediatePropagation();
          A.search(q);
        }
      }
    },
    true,
  );
  document.addEventListener('fullscreenchange', () =>
    root.toggleAttribute('data-tv-full', !!document.fullscreenElement),
  );

  (async () => {
    await loadState();
    applyTheme();
    if (!document.body)
      await new Promise((r) => {
        const m = new MutationObserver(() => document.body && (m.disconnect(), r()));
        m.observe(root, { childList: true });
      });
    mount();
    applyTheme();
    T.subs.add((k) => {
      if (k === 'settings') {
        applyTheme();
        const v = !!A.view;
        route.on !== set().on
          ? ((route.on = set().on),
            set().on ||
              (unfloat(),
              Clip.close(),
              Talk.close(),
              Play.close(),
              A.setQuick(false),
              A.closeAll(),
              document.getElementById('tv-tools')?.remove()),
            route())
          : v && refresh();
      } else if (k === 'photo') applyTheme();
      else if (k === 'progress') syncProgress();
      else refresh();
    });
    route.on = set().on;
    let last = location.href;
    const nav = () => {
      if (location.href === last) return;
      last = location.href;
      Clip.close();
      if (!onWatch()) unfloat();
      route();
      setTimeout(drawTools, 600);
    };
    document.addEventListener('yt-navigate-finish', nav);
    route();
    setInterval(() => {
      if (!alive()) return;
      nav();
      beat();
      syncBell();
    }, 1000);
    setInterval(() => alive() && liveGlow(), 150);
    setInterval(() => P.floating && P.syncFloat?.(), 250);
    addEventListener('scroll', autoFloat, { passive: true, capture: true });
    loopTick();
    chrome.runtime.onMessage?.addListener((m) => {
      if (m === 'studio' && set().on) A.studio();
    });
  })();
})();
