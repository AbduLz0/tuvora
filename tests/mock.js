const titles = [
  'I spent 30 days alone in the Empty Quarter',
  'How bridges are built underwater',
  'THE BIGGEST LIE IN FITNESS!!! (NOT CLICKBAIT)',
  'رحلة إلى الجبل الأخضر في الشتاء',
  'A quiet morning baking sourdough',
  'Why your code is slow, and how to see it',
  'Restoring a 1920s pocket watch',
  'Ocean sounds for deep sleep',
  'The math of card shuffling',
  'Street food in Muscat: 12 stops in one night',
  'Learn piano in ten minutes a day',
  'What happens inside a black hole',
  'Building a tiny cabin from scratch',
  'Every camera lens explained',
  'The fastest train ever tested',
  'Desert stars timelapse in 4K',
  'How the eye sees color',
  'I rebuilt an engine with hand tools',
  'Three chords, one hundred songs',
  'Inside a glass factory',
  'Cooking rice the right way',
  'The history of the zipper',
  'Learning to surf at forty',
  'A field guide to clouds',
];
const ch = [
  'Atlas Notes',
  'Deep Works',
  'Pulse Lab',
  'عمان الآن',
  'Slow Kitchen',
  'Byte Garden',
  'Old Hands',
  'Still Water',
];
const lens = [
  '24:18',
  '12:05',
  '8:44',
  '18:30',
  '31:12',
  '14:02',
  '42:50',
  '3:02:11',
  '9:36',
  '27:40',
  '4:12',
  '16:08',
];
const said = [
  ['@noor.sketches', 'I have watched this three times and still notice something new.'],
  ['@old_hands_club', 'The way you explained the hard part at the end was so clear. Thank you.'],
  ['@tariq.k', 'Came for the first minute, stayed for all of it.'],
  ['@mina-builds', 'Trying this over the weekend. Wish me luck!'],
  ['@salt.and.sea', 'يا سلام، من أجمل ما شاهدت هذا الأسبوع'],
  ['@quietmornings', 'No loud music, no shouting. More of this please.'],
  ['@bytegardener', 'The part about timing finally made it click for me.'],
];
const comments = () =>
  Array.from({ length: 28 }, (_, i) => {
    const [who, text] = said[i % 7];
    return `<div style="padding:12px 0"><b style="font-size:13px">${who}</b><div dir="auto" style="margin-top:4px">${text}</div><div style="font-size:12px;opacity:.65;margin-top:6px">${(i * 37) % 240} likes &nbsp; Reply</div></div>`;
  }).join('');
const id = (i) => 'vid' + String(i).padStart(8, '0');
const lockup = (i) => ({
  contentImage: {
    thumbnailViewModel: {
      image: { sources: [{ url: 'x' }] },
      overlays: [
        {
          thumbnailBottomOverlayViewModel: {
            badges: [
              { thumbnailBadgeViewModel: { text: lens[i % 12], badgeStyle: 'THUMBNAIL_OVERLAY_BADGE_STYLE_DEFAULT' } },
            ],
            ...(i === 5 ? { progressBar: { thumbnailOverlayProgressBarViewModel: { startPercent: 40 } } } : {}),
          },
        },
      ],
    },
  },
  metadata: {
    lockupMetadataViewModel: {
      menuButton: {
        items: [
          ['ADD_TO_QUEUE_TAIL', null],
          ['HIDE', 'no-' + i],
          ['REMOVE', 'ch-' + i],
        ].map(([imageName, token]) => ({
          listItemViewModel: {
            leadingImage: { sources: [{ clientResource: { imageName } }] },
            rendererContext: {
              commandContext: {
                onTap: {
                  innertubeCommand: token
                    ? { clickTrackingParams: 'x', feedbackEndpoint: { feedbackToken: token } }
                    : { signalServiceEndpoint: {} },
                },
              },
            },
          },
        })),
      },
      title: { content: titles[i % 24] },
      image: {
        decoratedAvatarViewModel: {
          avatar: { avatarViewModel: { image: { sources: [{ url: `https://yt3.ggpht.com/a${i % 8}` }] } } },
          rendererContext: {
            commandContext: {
              onTap: {
                innertubeCommand: { browseEndpoint: { browseId: 'UC' + (i % 8), canonicalBaseUrl: '/@ch' + (i % 8) } },
              },
            },
          },
        },
      },
      metadata: {
        contentMetadataViewModel: {
          metadataRows:
            i % 2
              ? [
                  {
                    metadataParts: [
                      { text: { content: ch[i % 8] } },
                      { text: { content: '56k' } },
                      { text: { content: '8 days ago' } },
                    ],
                  },
                ]
              : [
                  { metadataParts: [{ text: { content: ch[i % 8] } }] },
                  {
                    metadataParts: [
                      { text: { content: ((i * 37) % 900) + 3 + 'K' } },
                      { text: { content: (i % 11) + 1 + 'd ago' } },
                    ],
                  },
                ],
        },
      },
    },
  },
  contentId: id(i),
  contentType: 'LOCKUP_CONTENT_TYPE_VIDEO',
});
const rich = (a, n) =>
  Array.from({ length: n }, (_, k) => ({ richItemRenderer: { content: { lockupViewModel: lockup(a + k) } } }));
const vr = (i, k = 'videoRenderer') => ({
  [k]: {
    videoId: id(i),
    title: { runs: [{ text: titles[i % 24] }] },
    ownerText: {
      runs: [
        {
          text: ch[i % 8],
          navigationEndpoint: { browseEndpoint: { browseId: 'UC' + (i % 8), canonicalBaseUrl: '/@ch' + (i % 8) } },
        },
      ],
    },
    lengthText: { simpleText: lens[i % 12] },
    shortViewCountText: { simpleText: '12K views' },
    publishedTimeText: { simpleText: '2 days ago' },
  },
});
let home = 0;
exports.id = id;
exports.data = (u) => {
  const p = new URL(u);
  if (p.pathname === '/') {
    const s = home;
    home += 24;
    return {
      contents: {
        a: [
          { richItemRenderer: { content: { adSlotRenderer: { x: { lockupViewModel: lockup(999) } } } } },
          ...rich(s % 96, 24),
          { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: 'h' } } } },
        ],
      },
    };
  }
  if (p.pathname === '/feed/subscriptions') return { contents: rich(40, 12) };
  if (p.pathname === '/results')
    return {
      contents: [
        {
          channelRenderer: {
            channelId: 'UC1',
            title: { simpleText: 'Deep Works' },
            thumbnail: { thumbnails: [{ url: '//yt3.ggpht.com/a1' }] },
            videoCountText: { simpleText: '1.2M subscribers' },
          },
        },
        ...Array.from({ length: 14 }, (_, i) => vr(i + 60)),
        { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: 's' } } } },
      ],
    };
  if (p.pathname === '/playlist')
    return { contents: Array.from({ length: 9 }, (_, i) => vr(i + 3, 'playlistVideoRenderer')) };
  if (p.pathname.startsWith('/@')) return { contents: rich(+p.pathname[4] * 3, 6) };
  return { contents: rich(10, 10) };
};
exports.html = (
  u,
) => `<!doctype html><html dark style="--yt-sys-color-baseline--base-background:#0f0f0f"><head><meta charset=utf-8><title>YT</title><meta http-equiv="Content-Security-Policy" content="require-trusted-types-for 'script'"><style>body{margin:0;background:#0f0f0f;color:#fff;font-family:Arial;overflow-y:scroll}#masthead-container{position:fixed;z-index:2020;top:0;width:100%}ytd-masthead{display:flex;height:56px;align-items:center;justify-content:space-between;background:#0f0f0f}ytd-app,ytd-masthead,ytd-page-manager,ytd-watch-flexy,ytd-player,ytd-watch-metadata{display:block}ytd-masthead{display:flex!important}#start,#end{width:240px}.ytSearchboxComponentInputWrapper{display:flex;width:420px}.ytSearchboxComponentInputBox{flex:1;padding:8px 14px;border:1px solid #333}input{background:none;border:0;color:inherit;width:100%;outline:0;font-size:16px}.ytSearchboxComponentSearchButton{width:60px;border:1px solid #333;color:inherit}ytd-watch-flexy{padding:80px 24px;display:flex!important;gap:24px}ytd-watch-flexy[hidden]{display:none!important}#primary{width:900px}#player-container-outer{position:relative;height:506px}#movie_player{position:relative;width:100%;height:100%;overflow:hidden;background:#000}#movie_player video{position:absolute}.ytp-chrome-bottom{position:absolute;bottom:0;height:40px;width:100%;background:#0008}#native{padding:80px}</style></head><body><ytd-app><div id="frosted-glass" style="position:fixed;top:0;left:0;right:0;height:112px;z-index:2018;background:rgba(15,15,15,.8)"></div><div id="masthead-container"><ytd-masthead><div id=start><button id=guide-button>=</button><a id=logo>YouTube</a></div><div id=center><div class=ytSearchboxComponentInputWrapper><div class=ytSearchboxComponentInputBox><input name=search_query class=ytSearchboxComponentInput placeholder=Search></div><button class=ytSearchboxComponentSearchButton>Go</button></div></div><div id=end style="text-align:right"><ytd-notification-topbar-button-renderer><button id=bell onclick="window.rang=(window.rang||0)+1">bell</button></ytd-notification-topbar-button-renderer></div></ytd-masthead></div><tp-yt-app-drawer id=guide style="position:fixed;z-index:2021;left:0;top:56px;width:240px;height:900px;background:#a00;display:block">NATIVE GUIDE</tp-yt-app-drawer><ytd-page-manager id=page-manager style="margin-left:240px"><div id=native>NATIVE PAGE</div><ytd-watch-flexy hidden><div id=cinematics style="position:absolute;width:100%;height:670px;background:#0f0f0f;z-index:-1"></div><div id=primary><div id="player-container-outer"><ytd-player id=ytd-player><div id=container style="height:506px"><div id="movie_player" class="html5-video-player"><div class=html5-video-container><video class="html5-main-video" style="width:900px;height:506px;left:0;top:0"></video></div><div class=ytp-chrome-bottom></div></div></div></ytd-player></div><div id=below><ytd-watch-metadata><h1>t</h1><div id=owner><a href="/@ch0">Atlas Notes</a></div></ytd-watch-metadata><div id=description class=ytd-watch-metadata style="padding:16px;height:300px">Description</div><ytd-comments id=comments style="display:block"><div id=sections>${comments()}</div></ytd-comments></div></div><div>related</div></ytd-watch-flexy></ytd-page-manager></ytd-app><script>window.ytcfg={get:()=>({client:{}})};
window.rawNav=0;const T=${JSON.stringify(titles)},C=${JSON.stringify(ch)};const mp=document.getElementById('movie_player'),v=mp.querySelector('video');const cur=()=>new URLSearchParams(location.search).get('v');mp.getVideoData=()=>({video_id:cur(),title:T[+(cur()||'').slice(3)%24],author:C[+(cur()||'').slice(3)%8],isLive:false});
let src;async function show(){const w=location.pathname==='/watch';document.querySelector('ytd-watch-flexy').hidden=!w;document.getElementById('native').hidden=w;if(w){src??=URL.createObjectURL(await fetch('/v.webm').then(r=>r.blob()));v.src=src;document.querySelector('h1').textContent=mp.getVideoData().title;v.play().catch(e=>console.log('play',e.message))}else{v.pause()}document.dispatchEvent(new CustomEvent('yt-navigate-finish'))}
document.querySelector('ytd-app').addEventListener('yt-navigate',e=>{window.rawNav++;history.pushState({},'',e.detail.endpoint.commandMetadata.webCommandMetadata.url);show()});window.sent=[];document.querySelector('ytd-app').addEventListener('yt-action',e=>window.sent.push(e.detail.args[1].feedbackEndpoint.feedbackToken));document.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')||e.key===' ')window.keysSeen=true});addEventListener('popstate',show);document.addEventListener('keydown',e=>{if(e.key==='f')window.leak=(window.leak||0)+1});show();</script><script>var ytInitialData = ${JSON.stringify(exports.data(u))};</script></body></html>`;

// A saved video, in the shape the extension stores
exports.video = (i, extra = {}) => ({
  id: id(i),
  title: titles[i % 24],
  channel: ch[i % 8],
  chUrl: '/@ch' + (i % 8),
  avatar: `https://yt3.ggpht.com/a${i % 8}`,
  len: lens[i % 12].split(':').reduce((a, b) => a * 60 + +b, 0),
  ...extra,
});
