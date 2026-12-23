// Turns the data YouTube sends with its own pages into plain video objects.
const deep = (o, key, d = 0) => {
  if (!o || typeof o !== 'object' || d > 40) return;
  if (key in o) return o[key];
  for (const k in o) {
    const r = deep(o[k], key, d + 1);
    if (r !== undefined) return r;
  }
};
const deepAll = (o, key, out = [], d = 0) => {
  if (!o || typeof o !== 'object' || d > 40) return out;
  for (const k in o) k === key ? out.push(o[k]) : deepAll(o[k], key, out, d + 1);
  return out;
};
const txt = (x) =>
  typeof x === 'string' ? x : (x?.simpleText ?? x?.content ?? x?.runs?.map((r) => r.text).join('') ?? '');
const channelOf = (o) => {
  const b = deepAll(o, 'browseEndpoint').find((b) => /^UC/.test(b.browseId || ''));
  return b ? { chId: b.browseId, chUrl: b.canonicalBaseUrl || '/channel/' + b.browseId } : {};
};
const httpsUrl = (u) => (u?.startsWith('//') ? 'https:' + u : u);
// The menu on each video holds the tokens for "Not interested" (HIDE) and "Don't recommend channel" (REMOVE).
const feedbackOf = (l) => {
  const out = {};
  for (const i of deepAll(l.metadata, 'listItemViewModel')) {
    const c = i.rendererContext?.commandContext?.onTap?.innertubeCommand,
      token = c?.feedbackEndpoint?.feedbackToken,
      kind = { HIDE: 'video', NOT_INTERESTED: 'video', REMOVE: 'channel' }[deep(i.leadingImage, 'imageName')];
    if (token && kind) out[kind] = { token, tracking: c.clickTrackingParams };
  }
  return out;
};
function fromLockup(l) {
  const m = l.metadata?.lockupMetadataViewModel;
  if (l.contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO' || !m || !l.contentId) return;
  // Channel, views and age arrive in one row on Home and in two rows elsewhere; channel pages leave the name out.
  const rows = (deep(m.metadata, 'metadataRows') || [])
    .map((r) => (r.metadataParts || []).map((p) => txt(p.text)).filter(Boolean))
    .filter((r) => r.length);
  const flat = rows.flat(),
    named = !!m.image || rows.length > 1,
    info = named ? flat.slice(1) : flat;
  const badges = deepAll(l.contentImage, 'thumbnailBadgeViewModel'),
    lenText = badges.map((b) => b.text).find((t) => secs(t));
  return {
    id: l.contentId,
    title: txt(m.title),
    channel: named ? flat[0] || '' : '',
    ...channelOf(m.image),
    avatar: deep(m.image, 'sources')?.[0]?.url,
    views: /^[\d.,]+\s?[KMB]?$/i.test(info[0] || '') ? info[0].toUpperCase() + ' views' : info[0] || '',
    age: info[1] || '',
    len: secs(lenText),
    feedback: feedbackOf(l),
    live: badges.some((b) => /LIVE/.test(b.badgeStyle || '')),
    pct: deep(l.contentImage, 'startPercent') || 0,
    thumb: l.contentImage?.thumbnailViewModel?.image?.sources?.at(-1)?.url,
    anim: deep(l.contentImage, 'animatedThumbnailOverlayViewModel')?.thumbnail?.sources?.at(-1)?.url,
  };
}
function fromRenderer(v) {
  if (!v.videoId || !v.title) return;
  const by = v.ownerText || v.shortBylineText || v.longBylineText,
    info = (v.videoInfo?.runs || []).map((r) => r.text).filter((t) => !/^\s*•\s*$/.test(t));
  return {
    id: v.videoId,
    title: txt(v.title),
    channel: txt(by),
    ...channelOf(by),
    avatar: deep(v.channelThumbnailSupportedRenderers, 'thumbnails')?.[0]?.url,
    views: txt(v.shortViewCountText) || info[0] || '',
    age: txt(v.publishedTimeText) || info[1] || '',
    len: +v.lengthSeconds || secs(txt(v.lengthText)),
    live: /LIVE/.test(JSON.stringify(v.badges || '')),
    pct: deep(v.thumbnailOverlays, 'percentDurationWatched') || 0,
    thumb: v.thumbnail?.thumbnails?.at(-1)?.url,
    anim: deep(v.richThumbnail, 'thumbnails')?.at(-1)?.url,
  };
}
function parsePage(data) {
  const out = { videos: [], shorts: [], channels: [], token: null },
    seen = new Set();
  const push = (v) => {
    if (v && !seen.has(v.id)) {
      seen.add(v.id);
      out.videos.push(v);
    }
  };
  const walk = (o, d = 0) => {
    if (!o || typeof o !== 'object' || d > 60) return;
    for (const k in o) {
      const v = o[k];
      if (k === 'adSlotRenderer' || k === 'topbar' || k === 'frameworkUpdates' || k === 'responseContext') continue;
      if (k === 'lockupViewModel') push(fromLockup(v));
      else if (k === 'videoRenderer' || k === 'playlistVideoRenderer' || k === 'gridVideoRenderer')
        push(fromRenderer(v));
      else if (k === 'channelRenderer')
        out.channels.push({
          chId: v.channelId,
          name: txt(v.title),
          avatar: httpsUrl(v.thumbnail?.thumbnails?.at(-1)?.url),
          info: txt(v.videoCountText) || txt(v.subscriberCountText),
          chUrl: channelOf(v).chUrl || '/channel/' + v.channelId,
        });
      else if (k === 'shortsLockupViewModel') {
        const id = deep(v, 'reelWatchEndpoint')?.videoId;
        if (id)
          out.shorts.push({
            id,
            title: txt(v.overlayMetadata?.primaryText),
            views: txt(v.overlayMetadata?.secondaryText),
          });
      } else if (k === 'continuationItemRenderer') {
        const t = deep(v, 'continuationCommand')?.token;
        if (t) out.token = t;
      } else walk(v, d + 1);
    }
  };
  walk(data?.contents || data?.onResponseReceivedCommands || data?.onResponseReceivedActions || data);
  return out;
}
async function fetchPage(url) {
  const html = await fetch(url, { credentials: 'include' }).then((r) => r.text());
  const i = html.indexOf('var ytInitialData = ');
  if (i < 0) throw Error('no data');
  const e = html.indexOf(';</script>', i);
  return parsePage(JSON.parse(html.slice(i + 20, e)));
}
