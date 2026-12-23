// Clip Studio: pick a section and save it as video, sound or GIF, recorded live from the player.
const Clip = { isOpen: false, busy: false };
(() => {
  const MAX = { video: 180, sound: 180, gif: 15 };
  let a = 0,
    b = 3,
    win = [0, 20],
    kind = 'video',
    el = null,
    raf = 0,
    preview = false,
    cancel = null;
  const dur = () => vid()?.duration || 0;
  const fmt = (t) => {
    const s = Math.round(t * 100) / 100,
      m = Math.floor(s / 60);
    return `${m}:${(s - m * 60).toFixed(2).padStart(5, '0')}`;
  };
  const parse = (s) => {
    const p = s.trim().split(':').map(Number);
    return p.some(isNaN) || !s.trim() ? null : p.reduce((x, y) => x * 60 + y, 0);
  };
  const wait = (t, ev, ms = 8000) =>
    new Promise((ok, no) => {
      t.addEventListener(ev, ok, { once: true });
      setTimeout(() => no(Error('timeout')), ms);
    });

  const QUALITY = {
    video: { high: 'Best quality', medium: 'Balanced', small: 'Small file' },
    sound: { 320: 'MP3, 320 kbps', 192: 'MP3, 192 kbps', 128: 'MP3, 128 kbps', wav: 'WAV, for editing' },
    gif: { 640: 'Large, 640 px', 480: 'Medium, 480 px', 320: 'Small, 320 px' },
  };
  function wav(L, R, rate) {
    const n = L.length,
      d = new DataView(new ArrayBuffer(44 + n * 4)),
      text = (at, x) => [...x].forEach((c, i) => d.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF');
    d.setUint32(4, 36 + n * 4, true);
    text(8, 'WAVEfmt ');
    d.setUint32(16, 16, true);
    d.setUint16(20, 1, true);
    d.setUint16(22, 2, true);
    d.setUint32(24, rate, true);
    d.setUint32(28, rate * 4, true);
    d.setUint16(32, 4, true);
    d.setUint16(34, 16, true);
    text(36, 'data');
    d.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) {
      d.setInt16(44 + i * 4, L[i], true);
      d.setInt16(46 + i * 4, R[i], true);
    }
    return new Blob([d], { type: 'audio/wav' });
  }

  async function record(onTick) {
    const v = vid(),
      keep = { t: v.currentTime, paused: v.paused, rate: v.playbackRate };
    let stop = false;
    cancel = () => {
      stop = true;
    };
    Clip.busy = true;
    try {
      const lead = kind === 'sound' ? Math.min(0.4, a) : 0;
      v.pause();
      v.playbackRate = 1;
      if (Math.abs(v.currentTime - (a - lead)) > 0.001) {
        const s = wait(v, 'seeked');
        v.currentTime = a - lead;
        await s;
      }
      while (v.readyState < 3 && !stop) await new Promise((r) => setTimeout(r, 50));
      const run = (fn) =>
        new Promise((ok, no) => {
          let last = performance.now(),
            prev = v.currentTime;
          const tick = () => {
            if (stop) return no(Error('cancelled'));
            if (v.currentTime !== prev) {
              prev = v.currentTime;
              last = performance.now();
            } else if (performance.now() - last > 15000) return no(Error('The video stopped loading'));
            if (mp()?.classList.contains('ad-showing')) return no(Error('An ad started. Try again after it ends.'));
            fn?.();
            onTick(clamp((v.currentTime - a) / (b - a), 0, 1));
            if (v.currentTime >= b || v.ended) return ok();
            setTimeout(tick, 8);
          };
          tick();
        });
      if (kind === 'gif') {
        const { GIFEncoder, quantize, applyPalette } = await import(chrome.runtime.getURL('lib/gifenc.js'));
        const w = Math.min(+S.settings.clip.gif, v.videoWidth),
          hh = Math.round((w * v.videoHeight) / v.videoWidth),
          c = new OffscreenCanvas(w, hh),
          x = c.getContext('2d', { willReadFrequently: true }),
          shots = [];
        let next = a;
        await v.play();
        await run(() => {
          if (v.currentTime >= next && v.currentTime < b) {
            x.drawImage(v, 0, 0, w, hh);
            shots.push({ t: v.currentTime, d: x.getImageData(0, 0, w, hh).data });
            next = Math.max(next + 1 / 12, v.currentTime);
          }
        });
        v.pause();
        if (!shots.length) throw Error('No frames were captured');
        const g = GIFEncoder();
        for (let i = 0; i < shots.length; i++) {
          const pal = quantize(shots[i].d, 256),
            end = shots[i + 1]?.t ?? b;
          g.writeFrame(applyPalette(shots[i].d, pal), w, hh, {
            palette: pal,
            delay: Math.max(20, Math.round((end - shots[i].t) * 100) * 10),
          });
          if (i % 4 === 0) await new Promise((r) => setTimeout(r));
          if (stop) throw Error('cancelled');
        }
        g.finish();
        return [new Blob([g.bytes()], { type: 'image/gif' }), 'gif'];
      }
      const st = v.captureStream(),
        tracks = kind === 'sound' ? st.getAudioTracks() : st.getTracks();
      if (!tracks.length) throw Error('This video has no sound to save');
      const types =
        kind === 'sound'
          ? ['audio/webm;codecs=opus']
          : [
              'video/mp4;codecs=avc1.640028,mp4a.40.2',
              'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
              'video/webm;codecs=vp9,opus',
              'video/webm',
            ];
      const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t)),
        rec = new MediaRecorder(new MediaStream(tracks), {
          mimeType,
          videoBitsPerSecond: {
            high: clamp(v.videoWidth * v.videoHeight * 5, 2.5e6, 16e6),
            medium: clamp(v.videoWidth * v.videoHeight * 2.4, 1.2e6, 7e6),
            small: clamp(v.videoWidth * v.videoHeight, 5e5, 2.5e6),
          }[S.settings.clip.video],
          audioBitsPerSecond: 192e3,
        });
      const parts = [];
      rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
      let t0 = a - lead;
      rec.onstart = () => {
        t0 = v.currentTime;
      };
      const done = new Promise((r) => {
        rec.onstop = r;
      });
      const p = v.play();
      rec.start();
      await p;
      try {
        await run();
        if (kind === 'sound') await new Promise((r) => setTimeout(r, 250));
      } finally {
        if (rec.state !== 'inactive') rec.stop();
        v.pause();
      }
      await done;
      const blob = new Blob(parts, { type: mimeType.split(';')[0] });
      if (kind !== 'sound') return [blob, mimeType.includes('mp4') ? 'mp4' : 'webm'];
      // Decode, trim to the exact selection, then write an MP3.
      const ac = new AudioContext(),
        pcm = await ac.decodeAudioData(await blob.arrayBuffer());
      ac.close();
      const { Mp3Encoder } = await import(chrome.runtime.getURL('lib/lamejs.js'));
      const from = Math.max(0, Math.round((a - t0) * pcm.sampleRate)),
        n = Math.min(Math.round((b - a) * pcm.sampleRate), pcm.length - from);
      if (n <= 0) throw Error('No sound was captured');
      const fade = Math.min(220, n >> 2),
        chan = (i) => {
          const s = pcm.getChannelData(Math.min(i, pcm.numberOfChannels - 1)).subarray(from, from + n),
            o = new Int16Array(n);
          for (let j = 0; j < n; j++) o[j] = clamp(s[j] * Math.min(1, j / fade, (n - 1 - j) / fade), -1, 1) * 32767;
          return o;
        };
      const L = chan(0),
        R = chan(1);
      if (S.settings.clip.sound === 'wav') return [wav(L, R, pcm.sampleRate), 'wav'];
      const enc = new Mp3Encoder(2, pcm.sampleRate, +S.settings.clip.sound || 192),
        out = [];
      for (let i = 0; i < n; i += 1152) {
        const x = enc.encodeBuffer(L.subarray(i, i + 1152), R.subarray(i, i + 1152));
        if (x.length) out.push(x);
      }
      const tail = enc.flush();
      if (tail.length) out.push(tail);
      return [new Blob(out, { type: 'audio/mpeg' }), 'mp3'];
    } finally {
      Clip.busy = false;
      cancel = null;
      v.playbackRate = keep.rate;
      if (keep.paused) v.pause();
      v.currentTime = a;
    }
  }

  function fix(which) {
    const d = dur(),
      max = MAX[kind];
    a = clamp(a, 0, Math.max(0, d - 0.1));
    b = clamp(b, 0.1, d);
    if (b - a < 0.1) which === 'a' ? (a = Math.max(0, b - 0.1)) : (b = Math.min(d, a + 0.1));
    if (b - a > max) which === 'a' ? (b = a + max) : (a = b - max);
  }
  const focus = () => {
    const span = clamp((b - a) * 3, 12, dur()),
      mid = (a + b) / 2,
      s = clamp(mid - span / 2, 0, Math.max(0, dur() - span));
    win = [s, s + span];
  };
  function draw() {
    if (!el) return;
    const [s, e] = win,
      q = (t) => ((t - s) / (e - s)) * 100;
    el.sel.style.left = q(a) + '%';
    el.sel.style.width = q(b) - q(a) + '%';
    const d = dur() || 1;
    el.ovw.style.left = (s / d) * 100 + '%';
    el.ovw.style.width = ((e - s) / d) * 100 + '%';
    el.ovs.style.left = (a / d) * 100 + '%';
    el.ovs.style.width = ((b - a) / d) * 100 + '%';
    if (el.root.activeElement !== el.ia) el.ia.value = fmt(a);
    if (el.root.activeElement !== el.ib) el.ib.value = fmt(b);
    if (!Clip.busy) el.label.textContent = `Save ${(b - a).toFixed(1)}s ${kind === 'gif' ? 'GIF' : kind}`;
    const step = [0.5, 1, 2, 5, 10, 15, 30, 60, 120].find((x) => (e - s) / x <= 9) || 300;
    el.ticks.replaceChildren(
      ...Array.from({ length: Math.floor(e / step) - Math.ceil(s / step) + 1 }, (_, i) => {
        const t = (Math.ceil(s / step) + i) * step;
        return h('div', { class: 'tick', style: `left:${q(t)}%` }, step < 1 ? fmt(t).slice(0, -1) : clock(t));
      }),
    );
  }
  function loop() {
    const v = vid();
    if (!el || !v) return;
    el.ph.style.left = ((v.currentTime - win[0]) / (win[1] - win[0])) * 100 + '%';
    if (preview && !Clip.busy && v.currentTime >= b) v.currentTime = a;
    raf = requestAnimationFrame(loop);
  }
  const setPreview = (on) => {
    preview = on;
    const v = vid();
    if (on) {
      v.currentTime = a;
      v.play().catch(() => {});
    } else v?.pause();
    el?.pv.replaceChildren(icon(on ? 'pause' : 'play', 18), on ? 'Stop' : 'Preview');
  };

  Clip.open = () => {
    const v = vid();
    if (!onWatch() || !v?.duration) return A.toast('Open a video first, then make a clip');
    if (Clip.isOpen) return;
    if (P.meta?.live || !isFinite(v.duration)) return A.toast('Clips work on finished videos, not live streams');
    A.close();
    unfloat();
    scrollTo({ top: 0, behavior: 'smooth' });
    Clip.isOpen = true;
    if (P.loop?.b != null) {
      a = P.loop.a;
      b = P.loop.b;
      P.loop = null;
      drawTools();
    } else {
      a = Math.min(v.currentTime, v.duration - 0.1);
      b = a + 3;
    }
    fix('b');
    focus();
    const time = (label, set) => {
      const i = h('input', { class: 'in tm', 'aria-label': label + ' time' });
      i.addEventListener('change', () => {
        const t = parse(i.value);
        if (t != null) {
          set(t);
          focus();
        }
        draw();
      });
      i.addEventListener('keydown', (e) => {
        const d = { ArrowUp: 0.1, ArrowDown: -0.1 }[e.key];
        if (d) {
          e.preventDefault();
          set(parse(i.value) + d);
          i.value = fmt(label === 'Start' ? a : b);
          vid().currentTime = label === 'Start' ? a : b;
          draw();
        }
        if (e.key === 'Enter') i.blur();
      });
      return i;
    };
    el = {
      root: A.hud,
      ticks: h('div'),
      sel: h(
        'div',
        { class: 'sel' },
        h('div', { class: 'hd a', 'data-h': 'a' }),
        h('div', { class: 'hd b2', 'data-h': 'b' }),
      ),
      ph: h('div', { class: 'ph' }),
      ovw: h('i'),
      ovs: h('b'),
      ia: time('Start', (t) => {
        a = t;
        fix('a');
      }),
      ib: time('End', (t) => {
        b = t;
        fix('b');
      }),
      pv: h('button', { class: 'b', onclick: () => setPreview(!preview) }, icon('play', 18), 'Preview'),
      label: h('span'),
      prog: h('i'),
    };
    const seg = h(
      'div',
      { class: 'seg' },
      ...[
        ['video', 'Video'],
        ['sound', 'Sound'],
        ['gif', 'GIF'],
      ].map(([k, n]) =>
        h(
          'button',
          {
            'aria-pressed': String(k === kind),
            onclick: (e) => {
              if (Clip.busy) return;
              kind = k;
              fillQuality();
              seg
                .querySelectorAll('button')
                .forEach((x) => x.setAttribute('aria-pressed', String(x === e.currentTarget)));
              fix('b');
              focus();
              draw();
            },
          },
          n,
        ),
      ),
    );
    const quality = h('select', {
      class: 'in',
      'aria-label': 'Quality',
      onchange: () => {
        S.settings.clip[kind] = quality.value;
        save('settings');
      },
    });
    const fillQuality = () => {
      const order = {
        video: ['high', 'medium', 'small'],
        sound: ['320', '192', '128', 'wav'],
        gif: ['640', '480', '320'],
      }[kind];
      quality.replaceChildren(...order.map((v) => h('option', { value: v }, QUALITY[kind][v])));
      quality.value = S.settings.clip[kind];
    };
    fillQuality();
    const go = h(
      'button',
      {
        class: 'b p go',
        onclick: async () => {
          if (Clip.busy) return cancel?.();
          setPreview(false);
          try {
            const name = `${safeName(P.meta?.title)} ${clock(a).replace(/:/g, '-')}`;
            const [blob, ext] = await record((p) => {
              el.prog.style.width = p * 100 + '%';
              el.label.textContent = p >= 1 ? 'Finishing…' : 'Recording… click to cancel';
            });
            download(blob, `${name}.${ext}`);
            Clip.last = { size: blob.size, ext };
            A.toast(`Clip saved as ${ext.toUpperCase()}`);
          } catch (e) {
            A.toast(
              e.message === 'cancelled'
                ? 'Clip cancelled'
                : /protected|captureStream|security/i.test(e.message)
                  ? 'This video is protected and cannot be clipped'
                  : e.message === 'timeout'
                    ? 'The video took too long to load. Try again.'
                    : `Clip failed. ${e.message}`,
            );
          }
          if (el) {
            el.prog.style.width = 0;
            draw();
          }
        },
      },
      el.prog,
      el.label,
    );
    const tl = h('div', { class: 'tl' }, el.ticks, el.sel, el.ph),
      ov = h('div', { class: 'ov', title: 'Whole video' }, el.ovw, el.ovs);
    const at = (e) => {
      const r = tl.getBoundingClientRect();
      return win[0] + clamp((e.clientX - r.left) / r.width, 0, 1) * (win[1] - win[0]);
    };
    let g = null;
    tl.addEventListener('pointerdown', (e) => {
      if (Clip.busy) return;
      tl.setPointerCapture(e.pointerId);
      g = { h: e.target.dataset.h || (e.target === el.sel ? 'm' : 's'), off: at(e) - a, len: b - a };
      if (g.h === 's') vid().currentTime = at(e);
    });
    tl.addEventListener('pointermove', (e) => {
      if (!g) return;
      const t = at(e);
      if (g.h === 'a') {
        a = Math.min(t, b - 0.1);
        fix('a');
        vid().currentTime = a;
      } else if (g.h === 'b') {
        b = Math.max(t, a + 0.1);
        fix('b');
        vid().currentTime = b;
      } else if (g.h === 'm') {
        a = clamp(t - g.off, 0, dur() - g.len);
        b = a + g.len;
      } else vid().currentTime = t;
      draw();
    });
    tl.addEventListener('pointerup', () => {
      if (g?.h === 'm') vid().currentTime = a;
      if (g && g.h !== 's') focus();
      g = null;
      draw();
    });
    ov.addEventListener('pointerdown', (e) => {
      if (Clip.busy) return;
      const r = ov.getBoundingClientRect(),
        l = b - a;
      a = clamp(((e.clientX - r.left) / r.width) * dur(), 0, dur() - l);
      b = a + l;
      vid().currentTime = a;
      focus();
      draw();
    });
    el.box = h(
      'section',
      { class: 'clip', role: 'dialog', 'aria-label': 'Clip Studio' },
      h('div', { class: 'top' }, h('h2', {}, 'Clip Studio'), seg, quality, btn('x', 'Close', Clip.close)),
      tl,
      ov,
      h(
        'div',
        { class: 'row2' },
        h('label', {}, 'Start', el.ia),
        h('label', {}, 'End', el.ib),
        h(
          'button',
          {
            class: 'b',
            onclick: () => {
              a = vid().currentTime;
              if (b <= a) b = a + 3;
              fix('a');
              focus();
              draw();
            },
          },
          'Start here',
        ),
        h(
          'button',
          {
            class: 'b',
            onclick: () => {
              b = vid().currentTime;
              if (a >= b) a = b - 3;
              fix('b');
              focus();
              draw();
            },
          },
          'End here',
        ),
        el.pv,
        go,
      ),
      h(
        'p',
        { class: 'fine' },
        'Records as it plays, so a 3-second clip takes about 3 seconds. Save only your own videos or ones you have permission to use.',
      ),
    );
    A.hud.append(el.box);
    draw();
    loop();
  };
  Clip.close = () => {
    if (!Clip.isOpen) return;
    cancel?.();
    preview = false;
    cancelAnimationFrame(raf);
    el.box.remove();
    el = null;
    Clip.isOpen = false;
  };
})();
