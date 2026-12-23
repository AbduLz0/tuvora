// Runs inside YouTube's own page. Answers a few narrow questions from the extension.
(() => {
  const reply = (id, data) =>
    document.dispatchEvent(new CustomEvent('tuvora:res', { detail: JSON.stringify({ id, data }) }));
  const player = () => document.getElementById('movie_player');
  const api = {
    async initial() {
      if (document.readyState === 'loading')
        await new Promise((r) => addEventListener('DOMContentLoaded', r, { once: true }));
      return window.ytInitialData || null;
    },
    nav({ url, videoId, t }) {
      const app = document.querySelector('ytd-app');
      if (!app) {
        location.href = url;
        return;
      }
      const path = new URL(url, location.origin);
      const type = videoId
        ? 'WATCH'
        : path.pathname === '/results'
          ? 'SEARCH'
          : path.pathname === '/playlist'
            ? 'PLAYLIST'
            : /^\/(@|channel|c\/|user)/.test(path.pathname)
              ? 'CHANNEL'
              : 'BROWSE';
      const endpoint = {
        commandMetadata: {
          webCommandMetadata: { url, webPageType: 'WEB_PAGE_TYPE_' + type, rootVe: videoId ? 3832 : 3854 },
        },
      };
      if (videoId) endpoint.watchEndpoint = { videoId, ...(t ? { startTimeSeconds: Math.floor(t) } : {}) };
      else if (type === 'SEARCH') endpoint.searchEndpoint = { query: path.searchParams.get('search_query') || '' };
      else if (path.pathname === '/') endpoint.browseEndpoint = { browseId: 'FEwhat_to_watch' };
      else if (path.pathname === '/feed/subscriptions') endpoint.browseEndpoint = { browseId: 'FEsubscriptions' };
      else if (path.pathname === '/playlist')
        endpoint.browseEndpoint = { browseId: 'VL' + path.searchParams.get('list') };
      else {
        location.href = url;
        return;
      }
      const before = location.href;
      app.dispatchEvent(new CustomEvent('yt-navigate', { bubbles: true, composed: true, detail: { endpoint } }));
      // If YouTube ever changes this event, fall back to a normal page load.
      setTimeout(() => {
        if (location.href === before && new URL(url, location.origin).href !== before) location.href = url;
      }, 2500);
    },
    async more({ token, kind }) {
      const context = window.ytcfg?.get?.('INNERTUBE_CONTEXT');
      const r = await fetch(`/youtubei/v1/${kind}?prettyPrint=false`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ context, continuation: token }),
      });
      return r.ok ? r.json() : null;
    },
    meta() {
      const p = player();
      if (!p?.getVideoData) return null;
      const d = p.getVideoData() || {};
      return {
        id: d.video_id,
        title: d.title,
        channel: d.author,
        live: !!d.isLive,
        ad: p.classList.contains('ad-showing'),
      };
    },
    // Hands a "Not interested" choice to YouTube's own code, which sends it the way its menu does.
    feedback({ token, tracking }) {
      const app = document.querySelector('ytd-app');
      if (!app || typeof token !== 'string') return false;
      const command = {
        clickTrackingParams: tracking,
        commandMetadata: { webCommandMetadata: { sendPost: true, apiUrl: '/youtubei/v1/feedback' } },
        feedbackEndpoint: { feedbackToken: token, actions: [] },
      };
      const detail = {
        actionName: 'yt-service-request',
        returnValue: [],
        optionalAction: false,
        args: [{ data: {} }, command],
      };
      app.dispatchEvent(new CustomEvent('yt-action', { bubbles: true, composed: true, detail }));
      return true;
    },
    reflow() {
      dispatchEvent(new Event('resize'));
    },
  };
  document.addEventListener('tuvora:req', async (e) => {
    let m;
    try {
      m = JSON.parse(e.detail);
    } catch {
      return;
    }
    if (!Object.hasOwn(api, m.fn)) return;
    let out = null;
    try {
      out = await api[m.fn](m.arg || {});
    } catch {}
    reply(m.id, out ?? null);
  });
})();
