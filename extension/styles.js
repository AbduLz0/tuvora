const CSS_BASE = `
*,*::before,*::after{box-sizing:border-box}
:host{font-family:var(--tv-body);color:var(--tv-text);font-size:14px;line-height:1.4;-webkit-font-smoothing:antialiased;--spring:linear(0,.36 8%,.86 19%,1.06 28%,1.09 34%,1.02 50%,.99 64%,1)}
button,input,textarea,select{font:inherit;color:inherit}
button{background:none;border:0;padding:0;cursor:pointer}
a{color:inherit;text-decoration:none}
h1,h2,h3,p{margin:0}
:focus-visible{outline:2px solid var(--tv-accent);outline-offset:2px}
.i{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none}
.i-more{stroke-width:3}.i-play{fill:currentColor}
.ib{width:34px;height:34px;display:grid;place-items:center;border-radius:max(var(--tv-r2),4px);flex:none;transition:background calc(.15s*var(--tv-m)),transform calc(.2s*var(--tv-m))}
.ib:hover{background:var(--tv-panel)}.ib:active{transform:scale(.88)}.ib.on{color:var(--tv-accent)}
.b{display:inline-flex;align-items:center;gap:8px;min-height:36px;padding:0 16px;border-radius:max(var(--tv-r2),3px);background:var(--tv-panel);border:1px solid var(--tv-line);font-weight:600;white-space:nowrap;transition:transform calc(.2s*var(--tv-m)),filter calc(.2s*var(--tv-m))}
.b:hover{filter:brightness(1.12)}.b:active{transform:scale(.96)}.b:disabled{opacity:.45;cursor:default}
.b.p{background:var(--tv-accent);color:var(--tv-ink);border-color:transparent}
.in{height:36px;padding:0 12px;border-radius:max(var(--tv-r2),3px);background:var(--tv-panel);border:1px solid var(--tv-line);min-width:0}
.in::placeholder{color:var(--tv-dim)}
.seg{display:inline-flex;gap:2px;padding:3px;border:1px solid var(--tv-line);background:var(--tv-panel);border-radius:max(var(--tv-r2),4px);max-width:100%;overflow-x:auto;scrollbar-width:none}
.seg button{height:30px;padding:0 12px;border-radius:max(calc(var(--tv-r2) - 3px),2px);color:var(--tv-dim);font-weight:600;white-space:nowrap;flex:none;transition:background calc(.2s*var(--tv-m)),color calc(.2s*var(--tv-m))}
.seg button:hover{color:var(--tv-text)}.seg button[aria-pressed=true]{background:var(--tv-accent);color:var(--tv-ink)}
.dim{color:var(--tv-dim)}
:host([data-tabs=outline]) .head .seg button[aria-pressed=true]{background:none;color:var(--tv-text);box-shadow:inset 0 0 0 1.5px var(--tv-accent)}
:host([data-tabs=line]) .head .seg,:host([data-tabs=text]) .head .seg{background:none;border-color:transparent;box-shadow:none}:host([data-tabs=line]) .head .seg button[aria-pressed=true]{background:none;color:var(--tv-text);border-radius:0;box-shadow:inset 0 -2px 0 var(--tv-accent)}:host([data-tabs=text]) .head .seg button[aria-pressed=true]{background:none;color:var(--tv-accent)}
select.in{cursor:pointer;font-weight:600}select.in option{background:var(--tv-solid);color:var(--tv-text)}
:host([data-plain]) .seg{background:none;border:0;padding:0;gap:16px;border-radius:0}:host([data-plain]) .seg button{padding:0;height:32px;border-radius:0;font-weight:400;color:var(--tv-dim)}:host([data-plain]) .seg button[aria-pressed=true]{background:none;color:var(--tv-text);font-weight:700;border-bottom:2px solid var(--tv-text)}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-delay:0s!important;transition-duration:.01ms!important}}
`;
const CSS_BACK = `
:host{display:block}.bg{position:absolute;inset:0;background:var(--tv-bg);overflow:hidden}
.bg div,.bg img{display:none;position:absolute}
.aurora .a{display:block;width:70vw;height:55vh;border-radius:50%;filter:blur(90px);opacity:.3;will-change:transform}
.aurora .a1{background:#0f8f78;left:-12vw;top:-22vh;animation:d1 calc(26s/max(var(--tv-m),.01)) ease-in-out infinite alternate}
.aurora .a2{background:#2465b8;right:-18vw;top:4vh;opacity:.24;animation:d2 calc(34s/max(var(--tv-m),.01)) ease-in-out infinite alternate}
.aurora .a3{background:color-mix(in srgb,var(--tv-accent) 55%,#0b5a4a);left:22vw;bottom:-40vh;opacity:.16;animation:d1 calc(40s/max(var(--tv-m),.01)) ease-in-out infinite alternate-reverse}
@keyframes d1{to{transform:translate(16vw,12vh) scale(1.25) rotate(20deg)}}@keyframes d2{to{transform:translate(-14vw,-8vh) scale(.85) rotate(-25deg)}}
.curtain .a1{display:block;inset:0;background:radial-gradient(90% 60% at 50% 0,rgba(170,30,30,.42),transparent 70%)}
.curtain .a2{display:block;inset:0;opacity:.35;background:repeating-linear-gradient(90deg,rgba(0,0,0,.35) 0 26px,transparent 46px 60px,rgba(0,0,0,.35) 86px);mask:linear-gradient(#000,transparent 60%)}
.dots .a1{display:block;inset:-40px;background:radial-gradient(circle,rgba(255,255,255,.13) 1.5px,transparent 2px) 0 0/26px 26px;animation:dots calc(4s/max(var(--tv-m),.01)) linear infinite}
@keyframes dots{to{transform:translate(26px,26px)}}
.scan .a1{display:block;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px),radial-gradient(80% 80% at 50% 40%,rgba(255,176,46,.08),transparent)}
.video img,.video canvas{display:block;inset:-12%;width:124%;height:124%;object-fit:cover;filter:blur(70px) saturate(1.7) brightness(.62);opacity:0;transition:opacity calc(1.1s*var(--tv-m))}
.video .show{opacity:1}canvas{position:absolute;display:none}
.dunes .a1{display:block;inset:0;background:linear-gradient(#1a1935,#38274a 45%,#6b3a3c 80%,#8f5538)}
.dunes .a2,.dunes .a3{display:block;left:-10%;width:120%;border-radius:50% 50% 0 0/100% 100% 0 0}.dunes .a2{height:34vh;bottom:-8vh;background:#4b2a34;transform:rotate(-3deg)}.dunes .a3{height:24vh;bottom:-9vh;background:#2c1b2b;transform:rotate(2.5deg)}
.photo::before,.photo::after{content:"";position:absolute;inset:-40px}.photo::before{background:var(--tv-photo) center/cover;filter:blur(var(--tv-pb))}.photo::after{background:var(--tv-bg);opacity:var(--tv-pd)}
.live canvas{display:block;inset:-12%;width:124%;height:124%;filter:blur(70px) saturate(1.5) brightness(.45);opacity:.8}
`;
const CSS_SHELL = `
:host([data-quick]) .c .th,:host([data-quick]) .c .t{cursor:pointer}:host([data-quick]) .c:hover .th{outline:3px solid #e0283f;outline-offset:3px}:host([data-quick]) .c:hover .th>img{opacity:.55}:host([data-quick]) .act{display:none}
.sec>header .hr{margin-left:auto;opacity:0;color:var(--tv-dim);font-size:13px;height:26px;padding:0 8px;transition:opacity .15s}.sec:hover>header .hr,.sec>header .hr:focus-visible{opacity:1}.sec>header .hr:hover{color:var(--tv-text)}
.scroll{position:absolute;inset:0;overflow:hidden auto;overscroll-behavior:contain;scrollbar-color:var(--tv-line) transparent}
.wrap,.stage{zoom:var(--tv-z)}
.wrap{--px:clamp(14px,2.2vw,40px);max-width:var(--tv-w);margin:0 auto;padding:calc(72px/var(--tv-z)) var(--px) 140px;position:relative}
:host([data-dock=left]) .wrap{padding-left:calc(var(--tv-ds) + 64px)}:host([data-dock=left][data-dlabels]) .wrap{padding-left:210px}
.head{display:flex;align-items:center;gap:12px 16px;flex-wrap:wrap;margin:6px 0 22px}
.head h1{font:650 31px/1.05 var(--tv-display);letter-spacing:-.02em;margin-right:auto}
.sec{margin:0 0 40px}.sec>header{display:flex;align-items:baseline;gap:12px;margin-bottom:14px}
.sec h2{font:650 21px/1.2 var(--tv-display);letter-spacing:-.01em}
.sec header .dim{font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(var(--tv-size),100%),1fr));gap:calc(var(--tv-gap)*1.4) var(--tv-gap)}
:host([data-cols]) .grid{grid-template-columns:repeat(var(--tv-cols),minmax(0,1fr))}:host([data-cols]) .row:not(.shorts){grid-auto-columns:calc((100% - var(--tv-gap)*(var(--tv-cols) - 1) - var(--px))/var(--tv-cols))}
.row{display:grid;grid-auto-flow:column;grid-auto-columns:calc(var(--tv-size)*.92);gap:var(--tv-gap);overflow-x:auto;scroll-snap-type:x proximity;padding:8px var(--px) 14px 8px;margin:-8px calc(var(--px)*-1) 0 -8px;scrollbar-width:none}
.rw{position:relative}.rw>button{position:absolute;top:0;bottom:92px;width:44px;z-index:3;display:grid;place-items:center;background:color-mix(in srgb,var(--tv-bg) 78%,transparent);opacity:0;transition:opacity .15s}.rw:hover>button:not([hidden]),.rw>button:focus-visible{opacity:1}.rw>button[hidden]{display:none}.rw .pv{left:-8px}.rw .nx{right:calc(var(--px)*-1)}
.row>*{scroll-snap-align:start;scroll-margin-left:8px}
.c{position:relative;min-width:0;animation:in calc(.5s*var(--tv-m)) cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--n,0)*28ms*var(--tv-m))}
@keyframes in{from{opacity:0;transform:translateY(22px) scale(.97)}}
.th{position:relative;display:block;aspect-ratio:var(--tv-ratio);border-radius:var(--tv-r);overflow:hidden;background:var(--tv-panel);filter:saturate(var(--tv-sat));transition:transform calc(.55s*var(--tv-m)) var(--spring),box-shadow calc(.3s*var(--tv-m))}
.th img{width:100%;height:100%;object-fit:cover;display:block}
.th .an{position:absolute;inset:0;animation:fade .3s}
@keyframes fade{from{opacity:0}}
:host([data-hover=lift]) .c:hover .th{transform:translateY(-4px) scale(1.015);box-shadow:0 14px 34px rgba(0,0,0,.35)}
:host([data-hover=tilt]) .c:hover .th{transform:perspective(700px) rotateX(5deg) rotateY(-7deg) scale(1.03);box-shadow:14px 18px 34px rgba(0,0,0,.35)}
.th>img{transition:transform calc(.6s*var(--tv-m)) cubic-bezier(.2,.8,.2,1)}:host([data-hover=zoom]) .c:hover .th>img{transform:scale(1.09)}
.len{position:absolute;right:8px;bottom:8px;padding:2px 7px;border-radius:max(calc(var(--tv-r2)*.6),2px);background:rgba(0,0,0,.74);color:#fff;font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
.len.live{background:#d9213c}
.bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.3)}.bar i{display:block;height:100%;background:var(--tv-accent)}
.act{position:absolute;top:8px;right:8px;display:flex;gap:4px;opacity:0;transform:translateY(-6px);transition:.2s;z-index:2}
.c:hover .act,.c:focus-within .act{opacity:1;transform:none}
.act .ib{background:rgba(8,12,14,.78);color:#fff}.act .ib:hover{background:rgba(8,12,14,.95)}.act .ib.on{background:var(--tv-accent);color:var(--tv-ink)}
.pinned{position:absolute;left:8px;top:8px;width:26px;height:26px;display:grid;place-items:center;border-radius:50%;background:var(--tv-accent);color:var(--tv-ink);z-index:1}
.tx{display:flex;gap:10px;padding:11px 2px 0}
.av{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:none;background:var(--tv-panel)}
.t{display:-webkit-box;-webkit-line-clamp:var(--tv-lines);-webkit-box-orient:vertical;overflow:hidden;font-weight:650;font-size:var(--tv-ts);line-height:1.35;text-align:start;text-wrap:pretty}
.m{color:var(--tv-dim);font-size:13px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m a:hover{color:var(--tv-text)}
.tx>div{min-width:0;flex:1}
.drag{outline:2px dashed var(--tv-accent);outline-offset:4px;border-radius:var(--tv-r)}.lift{opacity:.35}
.sk .th{animation:pulse 1.4s infinite alternate}@keyframes pulse{to{opacity:.4}}
.sk .t{height:16px;background:var(--tv-panel);border-radius:4px;margin-top:12px;width:80%}
.empty{border:1px dashed var(--tv-line);border-radius:var(--tv-r);padding:30px 24px;color:var(--tv-dim);max-width:620px}
.empty b{display:block;color:var(--tv-text);font:650 19px/1.3 var(--tv-display);margin-bottom:6px}
.empty .b{margin-top:14px;color:var(--tv-text)}.empty .b.p{color:var(--tv-ink)}
.tail{height:80px;display:grid;place-items:center;color:var(--tv-dim)}
:host([data-noav]) .c .av{display:none}:host([data-nometa]) .c .m.x{display:none}:host([data-nolen]) .c .len:not(.live){display:none}
:host([data-center]) .c .tx{text-align:center;justify-content:center}:host([data-center]) .c .t{text-align:center}
:host([data-card=panel]) .c{background:var(--tv-panel);border-radius:var(--tv-r)}:host([data-card=panel]) .c .tx{padding:11px 13px 14px}
:host([data-card=outline]) .c{border:1px solid var(--tv-line);border-radius:var(--tv-r);padding:8px}:host([data-card=outline]) .c .th{border-radius:max(calc(var(--tv-r) - 7px),0px)}:host([data-card=outline]) .c .act{top:16px;right:16px}
:host([data-card=shadow]) .th{border:3px solid color-mix(in srgb,var(--tv-bg) 45%,#000);box-shadow:5px 5px 0 color-mix(in srgb,var(--tv-bg) 45%,#000)}
:host([data-card=shadow][data-hover=lift]) .c:hover .th{transform:translate(-3px,-5px) rotate(-.8deg);box-shadow:9px 10px 0 var(--tv-accent)}
:host([data-card=overlay]:not([data-layout=list])) .c:not(.mo) .tx{position:absolute;left:0;right:0;bottom:0;padding:44px 14px 14px;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.86));border-radius:0 0 var(--tv-r) var(--tv-r);pointer-events:none}:host([data-card=overlay]) .c .tx a{pointer-events:auto}:host([data-card=overlay]:not([data-layout=list])) .c:not(.mo) .tx .m{color:rgba(255,255,255,.78)}:host([data-card=overlay]) .c .len{bottom:auto;top:8px;right:auto;left:8px}
/* Streaming view */
.bill{position:relative;height:calc(min(80vh,54vw)/var(--tv-z));min-height:380px;overflow:hidden;background:#000;color:#fff}
.bill .sl{position:absolute;inset:0;opacity:0;transition:opacity calc(1s*var(--tv-m))}.bill .sl.on{opacity:1}.bill .sl img{width:100%;height:100%;object-fit:cover;object-position:50% 25%}
.bill .sl.on img{animation:ken calc(16s/max(var(--tv-m),.01)) linear forwards}
.bill::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.78),rgba(0,0,0,.2) 48%,transparent 70%),linear-gradient(0deg,var(--tv-bg),transparent 42%);pointer-events:none}
.bill .cp{position:absolute;z-index:2;left:clamp(16px,3vw,60px);bottom:calc(150px + 2vh);width:min(600px,80%)}
.bill h2{font:750 clamp(26px,3.9vw,60px)/1.03 var(--tv-display);letter-spacing:-.025em;margin:0 0 12px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance}
.bill .m{color:rgba(255,255,255,.82);font-size:15px;margin:0 0 18px;white-space:normal}.bill .bs{display:flex;gap:10px;flex-wrap:wrap}.bill .b{min-height:44px;padding:0 24px;font-size:16px}.bill .b.p{background:#fff;color:#111}.bill .b:not(.p){background:rgba(120,124,135,.55);border-color:transparent;color:#fff}
.bill .dt{position:absolute;z-index:2;right:clamp(16px,3vw,60px);bottom:170px;display:flex;gap:6px}.bill .dt button{width:26px;height:20px;display:grid;place-items:center}.bill .dt i{display:block;width:100%;height:3px;background:rgba(255,255,255,.35)}.bill .dt [aria-current=true] i{background:#fff}
:host([data-dock=left]) .bill .cp{left:calc(var(--tv-ds) + 64px)}
:host([data-view=home][data-layout=stream]) .wrap.st{max-width:none;padding-top:0;margin-top:-118px;--px:clamp(16px,3vw,60px);z-index:2}
:host([data-layout=stream]) .sec{margin-bottom:26px}:host([data-layout=stream]) .sec h2{font-size:20px}
:host([data-layout=stream]) .row .av{display:none}
.head.fl{margin:0 0 26px}.head.fl h1{display:none}
.rank{display:grid!important;grid-template-columns:auto 1fr;align-items:end}.rank .no{font:800 128px/.76 var(--tv-display);letter-spacing:-.09em;color:var(--tv-bg);-webkit-text-stroke:3px var(--tv-dim);padding-right:10px;grid-row:1}.rank .th{grid-column:2;grid-row:1}.rank .tx{grid-column:2;grid-row:2}.rank .act{right:8px}
.exp{position:fixed;z-index:20;border-radius:max(var(--tv-r),6px);background:var(--tv-solid);box-shadow:0 20px 60px rgba(0,0,0,.7);overflow:hidden;animation:grow calc(.28s*var(--tv-m)) cubic-bezier(.2,.9,.3,1)}@keyframes grow{from{opacity:.4;transform:scale(.76)}}
.exp .pic{position:relative;display:block;aspect-ratio:16/9;background:#000}.exp .pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.exp .bd{padding:14px 16px 16px}.exp .bs{display:flex;gap:6px;margin-bottom:10px}.exp .ib{width:38px;height:38px;border-radius:50%;border:1px solid var(--tv-line)}.exp .ib.p{background:var(--tv-text);color:var(--tv-bg)}.exp .t{font-size:16px;-webkit-line-clamp:3}.exp .bar{height:4px}
/* Feature */
.feat{position:relative;display:block;height:calc(min(62vh,600px*var(--tv-z))/var(--tv-z));min-height:360px;border-radius:var(--tv-r);overflow:hidden;margin-bottom:36px;background:#000;color:#fff}
.feat>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:ken calc(24s/max(var(--tv-m),.01)) ease-in-out infinite alternate}
@keyframes ken{to{transform:scale(1.09)}}
.feat::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(18,5,7,.9),rgba(18,5,7,.35) 55%,transparent),linear-gradient(0deg,rgba(18,5,7,.7),transparent 50%)}
.feat .in2{position:absolute;z-index:1;left:clamp(20px,4vw,56px);bottom:clamp(24px,5vh,52px);max-width:min(620px,85%)}
.feat h2{font:600 clamp(26px,3.6vw,50px)/1.06 var(--tv-display);letter-spacing:-.02em;margin:0 0 12px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance}
.feat .m{color:rgba(255,255,255,.8);font-size:15px;margin:0 0 18px}.feat .bs{display:flex;gap:10px}
.feat .b:not(.p){background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.25);color:#fff}
/* Layouts */
:host([data-layout=mosaic]) .feed{grid-auto-flow:dense}
@media (min-width:900px){:host([data-layout=mosaic]) .feed .c:nth-child(9n+1),:host([data-layout=mosaic]) .feed .c:nth-child(9n+6){grid-column:span 2;grid-row:span 2}
:host([data-layout=mosaic]) .feed .c:nth-child(9n+1) .t,:host([data-layout=mosaic]) .feed .c:nth-child(9n+6) .t{font:650 23px/1.2 var(--tv-display)}
:host([data-layout=mosaic]) .feed .c:nth-child(9n+1) .th,:host([data-layout=mosaic]) .feed .c:nth-child(9n+6) .th{aspect-ratio:auto;height:calc(100% - 92px);min-height:220px}
:host([data-layout=mosaic]) .feed .c:nth-child(9n+1),:host([data-layout=mosaic]) .feed .c:nth-child(9n+6){display:block}}
:host([data-layout=magazine]) .feed .av,:host([data-layout=magazine]) .row .av{display:none}
:host([data-layout=magazine]) .feed{gap:34px 28px}
:host([data-layout=magazine]) .feed .c{border-top:1px solid var(--tv-line);padding-top:14px}
:host([data-layout=magazine]) .t{font:600 19px/1.24 var(--tv-display)}
:host([data-layout=magazine]) .head{border-bottom:3px double var(--tv-text);padding-bottom:14px}
:host([data-layout=magazine]) .head h1{font-size:46px}
@media (min-width:900px){:host([data-layout=magazine]) .feed .c:first-child{grid-column:1/-1;display:grid;grid-template-columns:1.5fr 1fr;gap:32px;border:0;padding:0}
:host([data-layout=magazine]) .feed .c:first-child .t{font-size:40px;line-height:1.08;letter-spacing:-.02em;-webkit-line-clamp:5}:host([data-layout=magazine]) .feed .c:first-child .m{font-size:16px;margin-top:12px}}
:host([data-layout=list]) .feed{display:block;border-top:1px solid var(--tv-line)}
:host([data-layout=list]) .feed .c{display:grid;grid-template-columns:132px 1fr;gap:16px;align-items:center;padding:8px;border-bottom:1px solid var(--tv-line)}
:host([data-layout=list]) .feed .c:hover{background:var(--tv-panel)}:host([data-layout=list]) .feed .c:hover .th{transform:none;box-shadow:none}
:host([data-layout=list]) .feed .av{display:none}:host([data-layout=list]) .feed .tx{padding:0 130px 0 0}
:host([data-layout=list]) .feed .t{-webkit-line-clamp:1}:host([data-layout=list]) .feed .act{top:50%;margin-top:-17px}
/* Theme character */
:host([data-theme=glass]) .c .tx{padding-inline:4px}
:host([data-theme=arcade]) .head h1{color:var(--tv-accent);font-size:42px;font-weight:700;letter-spacing:0;text-shadow:3px 3px 0 #ff4fa3}
:host([data-theme=arcade]) .seg,:host([data-theme=arcade]) .b{border:3px solid #0b0736;box-shadow:3px 3px 0 #0b0736}
:host([data-theme=arcade]) .b:active{transform:translate(3px,3px);box-shadow:none}
:host([data-theme=terminal]) .head h1::before{content:"> ";color:var(--tv-accent)}:host([data-theme=terminal]) .head h1::after{content:"_";animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
:host([data-theme=terminal]) .th img:not(.an){filter:sepia(.9) saturate(1.6) hue-rotate(-8deg) contrast(1.05);transition:filter .3s}:host([data-theme=terminal]) .c:hover .th img{filter:none}
:host([data-theme=terminal]) .t{font-weight:500;font-size:14px}
:host([data-theme=aura]) .head h1,:host([data-theme=glass]) .head h1{font-size:38px;font-weight:700}
/* Later board */
.board{display:grid;grid-template-columns:repeat(3,minmax(250px,1fr));gap:18px;align-items:start;overflow-x:auto;padding-bottom:12px}
.col{background:var(--tv-panel);border:1px solid var(--tv-line);border-radius:var(--tv-r);padding:14px;min-height:300px;transition:background .2s,border-color .2s}
.col.over{border-color:var(--tv-accent);background:color-mix(in srgb,var(--tv-accent) 12%,var(--tv-panel))}
.col header{display:flex;align-items:baseline;gap:8px;margin:0 4px 14px}.col h2{font:650 19px/1.2 var(--tv-display)}
.col .c{margin-bottom:16px;cursor:grab}.col .t{font-size:14px}.col .av{display:none}
.col .none{color:var(--tv-dim);padding:24px 8px;text-align:center}
/* Moments */
.mo .th{aspect-ratio:16/9}.mo .at{position:absolute;left:8px;bottom:8px;background:var(--tv-accent);color:var(--tv-ink);font-weight:700;border-radius:max(calc(var(--tv-r2)*.6),2px);padding:2px 8px;font-variant-numeric:tabular-nums}
.mo .note{font:600 17px/1.35 var(--tv-display);margin-top:11px;overflow-wrap:anywhere}
.chs{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:28px}.ch{display:flex;align-items:center;gap:10px;padding:7px 16px 7px 7px;background:var(--tv-panel);border:1px solid var(--tv-line);border-radius:999px}
.shorts{grid-auto-columns:170px}.shorts .th{aspect-ratio:9/16}
.stage .none{display:none}
@media (max-width:760px){.head h1{font-size:26px!important}.board{grid-template-columns:repeat(3,min(82%,300px))}.rank .no{font-size:84px}}
/* No slop: flat, square, still, system type */
:host([data-plain]) *{box-shadow:none!important;text-shadow:none!important;backdrop-filter:none!important}
:host([data-plain]) .head{border-bottom:1px solid var(--tv-line);padding-bottom:10px;margin-bottom:18px}:host([data-plain]) .head h1{font:700 20px/1.3 var(--tv-body)!important;letter-spacing:0;color:var(--tv-text)!important}:host([data-plain]) .head h1::before,:host([data-plain]) .head h1::after{content:none!important}
:host([data-plain]) .sec h2,:host([data-plain]) .col h2{font:700 16px/1.3 var(--tv-body);letter-spacing:0}:host([data-plain]) .t{font:700 14px/1.35 var(--tv-body)!important}:host([data-plain]) .c{animation:none}
:host([data-plain]) .th img:not(.an){filter:none!important}:host([data-plain]) .pinned,:host([data-plain]) .ch{border-radius:2px}:host([data-plain]) .bill h2,:host([data-plain]) .feat h2{font:700 30px/1.15 var(--tv-body);letter-spacing:0}
:host([data-plain]) .bill::after,:host([data-plain]) .feat::after{background:none}:host([data-plain]) .bill .cp,:host([data-plain]) .feat .in2{background:var(--tv-bg);color:var(--tv-text);padding:16px 18px}:host([data-plain][data-view=home][data-layout=stream]) .wrap.st{margin-top:20px}:host([data-plain]) .bill .cp{bottom:24px}:host([data-plain]) .bill .dt{bottom:28px}:host([data-plain]) .bill{height:calc(min(62vh,46vw)/var(--tv-z))}:host([data-plain]) .bill .m,:host([data-plain]) .feat .m{color:var(--tv-dim)}:host([data-plain]) .bill img,:host([data-plain]) .feat img{animation:none!important}:host([data-plain]) .bill .b{min-height:36px;font-size:14px;background:var(--tv-panel);color:var(--tv-text);border:1px solid var(--tv-line)}:host([data-plain]) .bill .b.p,:host([data-plain]) .feat .b.p{background:var(--tv-text);color:var(--tv-bg)}:host([data-plain]) .feat .b:not(.p){background:var(--tv-panel);color:var(--tv-text);border-color:var(--tv-line)}:host([data-plain]) .rank .no{color:var(--tv-dim);-webkit-text-stroke:0;font:700 40px/1 var(--tv-body);letter-spacing:0}
`;
const CSS_HUD = `
.dock em{position:absolute;top:5px;right:5px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:#e0283f;color:#fff;font:700 10px/16px var(--tv-body);text-align:center}
.quick{position:fixed;left:50%;top:68px;translate:-50% 0;z-index:4;display:flex;align-items:center;gap:14px;padding:8px 8px 8px 18px;background:#c81e3a;color:#fff;border-radius:max(var(--tv-r2),4px);font-weight:650;box-shadow:0 10px 30px rgba(0,0,0,.35);animation:up calc(.35s*var(--tv-m)) var(--spring)}.quick button{height:32px;padding:0 14px;background:#fff;color:#8d1027;border-radius:max(calc(var(--tv-r2) - 2px),3px);font-weight:700}
:host{pointer-events:none}:host>*{pointer-events:auto}.dock,.pal,.sheet,.menu,.dlg,.toast,.clip{zoom:var(--tv-hz,1)}
.dock{position:fixed;display:flex;gap:4px;align-items:center;z-index:1;transition:transform calc(.4s*var(--tv-m)) var(--spring)}
.dock button{position:relative;width:var(--tv-ds);height:var(--tv-ds);display:grid;place-items:center;border-radius:max(var(--tv-r2),4px);color:var(--tv-dim);transition:transform calc(.4s*var(--tv-m)) var(--spring),background .2s,color .2s}
.dock button:hover{color:var(--tv-text);background:var(--tv-panel);transform:scale(1.1)}.dock button[aria-current=true]{background:var(--tv-accent);color:var(--tv-ink)}
.dock button::after{content:attr(aria-label);position:absolute;padding:5px 10px;border-radius:max(var(--tv-r2),3px);background:var(--tv-solid);color:var(--tv-text);border:1px solid var(--tv-line);font-size:12px;font-weight:600;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .15s}
.dock button:hover::after,.dock button:focus-visible::after{opacity:1}
.dock .mark{color:var(--tv-accent)}.dock .mark:hover{background:none}
.dock .now{color:var(--tv-accent)}
.dock.left,.dock.bottom{padding:7px;background:color-mix(in srgb,var(--tv-solid) 80%,transparent);backdrop-filter:blur(22px) saturate(1.4);border:1px solid var(--tv-line);border-radius:calc(var(--tv-r) + 4px);box-shadow:0 12px 40px rgba(0,0,0,.3)}
.dock.left{flex-direction:column;left:20px;top:50%;translate:0 -50%}.dock.left button::after{left:calc(100% + 12px)}
.dock.bottom{bottom:22px;left:50%;translate:-50% 0}.dock.bottom button::after{bottom:calc(100% + 12px)}
.dock.top{left:10px;top:6px;height:44px;gap:0}.dock.top button{width:38px;height:38px}.dock.top button::after{top:calc(100% + 6px)}
.dock.top{zoom:1}:host([data-bar=clear]) .dock.top{background:color-mix(in srgb,var(--tv-solid) 90%,transparent);border-radius:max(var(--tv-r2),6px);padding:0 3px}@media (max-width:1080px){.dock.top button{width:32px}}@media (max-width:860px){.dock.top button:nth-child(n+3):not(.key){display:none}}
.dock.lab.left button{width:150px;display:flex;justify-content:flex-start;gap:12px;padding:0 12px;font-weight:600;font-size:14px}.dock.lab.bottom button,.dock.lab.top button{width:auto;display:flex;gap:7px;padding:0 11px;font-weight:600;font-size:13px}.dock.lab button::after{content:none}.dock.lab button:hover{transform:none}
@media (max-width:1300px){.dock.lab.top button span{display:none}}@media (max-width:900px){.dock.lab.bottom button span{display:none}}
.dock.hide.left:not(:hover,:focus-within){transform:translateX(calc(-100% - 8px))}.dock.hide.bottom:not(:hover,:focus-within){transform:translateY(calc(100% + 8px))}.dock.hide::before{content:"";position:absolute;inset:-26px}
:host([data-plain]) *{box-shadow:none!important;backdrop-filter:none!important;animation:none!important}:host([data-plain]) .dock button:hover{transform:none}
:host([data-plain]) .dock.left{left:0;top:56px;bottom:0;translate:none;border-radius:0;border-width:0 1px 0 0;background:var(--tv-bg);justify-content:flex-start;padding:12px 8px;height:auto}:host([data-plain]) .dock.left button{height:38px}:host([data-plain]) .dock.bottom{left:0;right:0;bottom:0;translate:none;border-radius:0;border-width:1px 0 0;background:var(--tv-bg);justify-content:center}
:host([data-plain]) .dock button[aria-current=true]{background:var(--tv-panel);color:var(--tv-text);font-weight:700}:host([data-plain]) .dock .now{color:var(--tv-text)}
:host([data-plain]) .sheet{right:0;top:0;bottom:0;border-radius:0;border-width:0 0 0 1px}:host([data-plain]) h2,:host([data-plain]) h3{font-family:var(--tv-body)!important;letter-spacing:0!important}:host([data-plain]) .toast{border-radius:2px}:host([data-plain]) .sheet .seg{border-bottom:1px solid var(--tv-line);padding-bottom:2px}
:host([data-theme=arcade]) .dock:not(.top){border:3px solid #0b0736;box-shadow:5px 5px 0 #0b0736}
.scrim{position:fixed;inset:0;background:rgba(0,0,0,.5);animation:fade .2s;z-index:5}@keyframes fade{from{opacity:0}}
.pal{position:fixed;left:50%;top:14vh;width:min(640px,calc(100vw - 32px));translate:-50% 0;background:var(--tv-solid);border:1px solid var(--tv-line);border-radius:var(--tv-r);box-shadow:0 30px 90px rgba(0,0,0,.5);overflow:hidden;z-index:6;animation:pop calc(.35s*var(--tv-m)) var(--spring)}
@keyframes pop{from{opacity:0;transform:scale(.94) translateY(-10px)}}
.pal input{width:100%;height:60px;padding:0 22px;background:none;border:0;border-bottom:1px solid var(--tv-line);font:500 19px var(--tv-body);outline:0}
.pal ul{list-style:none;margin:0;padding:8px;max-height:52vh;overflow:auto}
.pal li{display:flex;align-items:center;gap:12px;min-height:44px;padding:5px 12px;border-radius:max(var(--tv-r2),2px);cursor:pointer}
.pal li[aria-selected=true]{background:var(--tv-accent);color:var(--tv-ink)}.pal li[aria-selected=true] .dim{color:inherit;opacity:.75}
.pal li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pal li .dim{margin-left:auto;font-size:12px;flex:none}.pal li img{width:54px;aspect-ratio:16/9;object-fit:cover;border-radius:4px}
.sheet{position:fixed;right:14px;top:14px;bottom:14px;width:min(430px,calc(100vw/var(--tv-hz,1) - 28px));background:var(--tv-solid);border:1px solid var(--tv-line);border-radius:var(--tv-r);box-shadow:0 20px 80px rgba(0,0,0,.45);z-index:6;overflow:auto;padding:20px;animation:slide calc(.45s*var(--tv-m)) cubic-bezier(.2,.9,.2,1);scrollbar-width:thin}
@keyframes slide{from{transform:translateX(110%)}}
.sheet>header{display:flex;align-items:center;margin-bottom:16px}.sheet>header h2{font:650 24px/1 var(--tv-display);flex:1}
.sheet h3{font:650 16px/1.2 var(--tv-display);margin:28px 0 10px}
.sheet .tabs{flex-wrap:wrap;overflow:visible;margin-bottom:18px;width:100%}.sheet .tabs button{flex:1 0 auto}
.slop{width:100%;min-height:50px;margin-bottom:14px;border:2px solid var(--tv-text);border-radius:max(var(--tv-r2),2px);font:800 17px var(--tv-body);background:var(--tv-text);color:var(--tv-bg);transition:background .15s,color .15s}.slop:hover,.slop[aria-pressed=true]{background:none;color:var(--tv-text)}
.two{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.two .b{flex:1;justify-content:center}.val{flex:none!important;width:46px;text-align:right;color:var(--tv-dim);font-size:13px;font-variant-numeric:tabular-nums}.sheet details{border-top:1px solid var(--tv-line);margin-top:12px}.sheet summary{list-style:none;display:flex;align-items:center;justify-content:space-between;min-height:46px;cursor:pointer;font:650 15px/1.2 var(--tv-display)}.sheet summary::-webkit-details-marker{display:none}.sheet summary::after{content:"";width:8px;height:8px;border:solid var(--tv-dim);border-width:0 2px 2px 0;transform:rotate(45deg) translate(-3px,-3px);transition:transform .2s;margin-right:6px}.sheet details[open]>summary::after{transform:rotate(225deg)}.sheet details[open]{padding-bottom:10px}.phone{width:min(380px,calc(100vw - 32px));text-align:center}.qr{display:block;width:min(240px,100%);margin:0 auto 14px;border-radius:8px;image-rendering:pixelated}.phone .bs{justify-content:center}
.hint{color:var(--tv-dim);font-size:13px;margin:2px 0 12px}.sheet textarea{width:100%;background:var(--tv-panel);border:1px solid var(--tv-line);border-radius:max(var(--tv-r2),2px);color:var(--tv-text);min-height:130px;padding:10px;font:13px/1.5 ui-monospace,Consolas,monospace;resize:vertical}
.themes{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.tile{text-align:left;border-radius:10px;overflow:hidden;border:2px solid var(--tv-line);transition:transform calc(.35s*var(--tv-m)) var(--spring)}.tile:hover{transform:translateY(-3px)}.tile[aria-pressed=true]{border-color:var(--tv-accent)}
.tile .pv{height:62px;padding:9px;display:grid;grid-template-columns:repeat(3,1fr);gap:5px;align-content:center}.tile .pv i{height:22px}.tile .pv i:first-child{grid-column:span 2;grid-row:span 2;height:auto}
.tile b{display:block;padding:8px 10px 0;font-size:14px}.tile small{min-height:42px;display:block;padding:0 10px 9px;color:var(--tv-dim);font-size:12px;line-height:1.3}
.f{display:flex;align-items:center;gap:12px;min-height:40px;justify-content:space-between}.f>span{flex:1}
.f input[type=range]{width:150px;accent-color:var(--tv-accent)}.f input[type=color]{width:44px;height:28px;padding:0;border:1px solid var(--tv-line);background:none;border-radius:6px}
.f select{height:34px;background:var(--tv-panel);border:1px solid var(--tv-line);border-radius:max(var(--tv-r2),3px);padding:0 8px}.f option{background:var(--tv-solid);color:var(--tv-text)}
.sw{appearance:none;width:42px;height:24px;border-radius:99px;background:var(--tv-line);position:relative;cursor:pointer;margin:0;transition:background .2s;flex:none}.sw::after{content:"";position:absolute;width:18px;height:18px;border-radius:50%;background:var(--tv-text);left:3px;top:3px;transition:transform calc(.35s*var(--tv-m)) var(--spring)}.sw:checked{background:var(--tv-accent)}.sw:checked::after{transform:translateX(18px);background:var(--tv-ink)}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.tags button{display:flex;align-items:center;gap:6px;padding:4px 8px 4px 11px;border:1px solid var(--tv-line);border-radius:99px;background:var(--tv-panel);font-size:13px}
.menu{position:fixed;min-width:230px;max-width:360px;padding:6px;background:var(--tv-solid);border:1px solid var(--tv-line);border-radius:max(var(--tv-r2),4px);box-shadow:0 18px 50px rgba(0,0,0,.45);z-index:7;animation:pop calc(.25s*var(--tv-m)) var(--spring)}
.menu button{display:flex;gap:10px;align-items:center;width:100%;min-height:38px;padding:0 10px;text-align:left;border-radius:max(calc(var(--tv-r2) - 4px),2px)}.menu button:hover{background:var(--tv-panel)}.menu kbd{margin-left:auto;padding-left:14px;font:12px var(--tv-body);color:var(--tv-dim);white-space:nowrap}
.dlg{position:fixed;left:50%;top:50%;translate:-50% -50%;width:min(520px,calc(100vw - 32px));max-height:80vh;overflow:auto;padding:24px;background:var(--tv-solid);border:1px solid var(--tv-line);border-radius:var(--tv-r);z-index:6;animation:pop calc(.35s*var(--tv-m)) var(--spring);box-shadow:0 30px 90px rgba(0,0,0,.5)}
.dlg h2{font:650 24px/1.15 var(--tv-display);margin-bottom:14px}.dlg .in{width:100%}.dlg .bs{display:flex;gap:10px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap}
.pick{max-height:38vh;overflow:auto;margin:12px 0 0}.pick label{display:flex;align-items:center;gap:12px;min-height:46px;padding:0 4px;cursor:pointer}.pick label span{flex:1}.pick img{width:30px;height:30px;border-radius:50%}
.reel{position:relative;aspect-ratio:16/9;border-radius:var(--tv-r2);overflow:hidden;background:#000}.reel img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:roll .16s linear}@keyframes roll{from{transform:translateY(100%)}}
.won{margin-top:14px;font:650 19px/1.3 var(--tv-display);min-height:50px}
.toast{position:fixed;left:50%;bottom:96px;translate:-50% 0;display:flex;gap:14px;align-items:center;max-width:calc(100vw - 40px);padding:11px 18px;background:var(--tv-text);color:var(--tv-bg);border-radius:max(var(--tv-r2),4px);font-weight:600;z-index:9;animation:up calc(.45s*var(--tv-m)) var(--spring)}@keyframes up{from{opacity:0;transform:translateY(30px)}}.toast button{text-decoration:underline;font-weight:700}
/* Clip studio */
.clip{position:fixed;left:50%;bottom:18px;translate:-50% 0;width:min(960px,calc(100vw - 32px));padding:18px 22px;background:color-mix(in srgb,var(--tv-solid) 94%,transparent);backdrop-filter:blur(24px);border:1px solid var(--tv-line);border-radius:var(--tv-r);box-shadow:0 24px 80px rgba(0,0,0,.55);z-index:6;animation:up calc(.5s*var(--tv-m)) var(--spring)}
.clip .top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.clip h2{font:650 21px/1 var(--tv-display);margin-right:auto}
.tl{position:relative;height:62px;margin:16px 0 6px;background:var(--tv-panel);border:1px solid var(--tv-line);border-radius:max(var(--tv-r2),4px);cursor:pointer;touch-action:none;overflow:hidden}
.tl .tick{position:absolute;top:0;height:9px;border-left:1px solid var(--tv-dim);font-size:11px;color:var(--tv-dim);padding:7px 0 0 4px;line-height:1;pointer-events:none;font-variant-numeric:tabular-nums;white-space:nowrap}
.sel{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--tv-accent) 28%,transparent);cursor:grab}
.hd{position:absolute;top:0;bottom:0;width:16px;background:var(--tv-accent);cursor:ew-resize;display:grid;place-items:center}.hd::after{content:"";width:2px;height:22px;background:var(--tv-ink)}.hd.a{left:0;translate:-100% 0;border-radius:6px 0 0 6px}.hd.b2{right:0;translate:100% 0;border-radius:0 6px 6px 0}
.ph{position:absolute;top:0;bottom:0;width:2px;background:var(--tv-text);pointer-events:none}
.ov{position:relative;height:10px;border-radius:5px;background:var(--tv-panel);cursor:pointer;overflow:hidden}.ov i{position:absolute;top:0;bottom:0;background:var(--tv-line)}.ov b{position:absolute;top:0;bottom:0;min-width:3px;background:var(--tv-accent)}
.clip .row2{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;margin-top:14px}.clip label{display:flex;gap:8px;align-items:center;color:var(--tv-dim);font-size:13px}.clip .tm{width:92px;font-variant-numeric:tabular-nums;color:var(--tv-text)}
.clip .go{margin-left:auto;position:relative;overflow:hidden;min-width:170px;justify-content:center}.clip .go i{position:absolute;left:0;top:0;bottom:0;background:rgba(255,255,255,.35);width:0}.clip .go span{position:relative}
.clip .fine{font-size:12px;color:var(--tv-dim);margin-top:10px}
`;
const CSS_TOOLS = `
.tools{display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:var(--tv-panel);border:1px solid var(--tv-line);border-radius:max(var(--tv-r2),4px);width:fit-content;max-width:100%}
.tools button{display:flex;align-items:center;gap:7px;height:34px;padding:0 11px;border-radius:max(calc(var(--tv-r2) - 4px),2px);font-weight:600;font-size:13px;transition:background .15s,transform calc(.25s*var(--tv-m))}
.tools button:hover{background:var(--tv-panel)}.tools button:active{transform:scale(.94)}.tools button.on{background:var(--tv-accent);color:var(--tv-ink)}
:host([data-icons]) .tools button span{display:none}
:host([data-plain]) .tools{background:none;border-width:1px 0;border-radius:0;width:100%}
.tools label{display:flex;align-items:center;gap:7px;padding:0 10px;font-size:13px;font-weight:600}.tools input[type=range]{width:80px;accent-color:var(--tv-accent)}
.note{display:flex;gap:8px;align-items:center;margin-top:8px;padding:8px;background:var(--tv-panel);border:1px solid var(--tv-line);border-radius:max(var(--tv-r2),4px);max-width:620px}.note img{width:86px;border-radius:4px;aspect-ratio:16/9;object-fit:cover}.note .in{flex:1}
`;
const CSS_FLOAT = `
:host{all:initial;font:13px var(--tv-body);color:#fff;user-select:none}
.w{position:absolute;inset:0;cursor:grab;opacity:0;transition:opacity .2s;background:linear-gradient(rgba(0,0,0,.65),transparent 45%,transparent 55%,rgba(0,0,0,.7))}
:host(:hover) .w,.w.keep{opacity:1}.w:active{cursor:grabbing}
.tb{position:absolute;left:10px;right:6px;top:6px;display:flex;align-items:center;gap:2px;pointer-events:auto}.tb span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
button{all:unset;cursor:pointer;width:32px;height:32px;display:grid;place-items:center;border-radius:8px;flex:none}button:hover{background:rgba(255,255,255,.2)}button:focus-visible{outline:2px solid #fff}
.pp{position:absolute;left:50%;top:50%;translate:-50% -50%;width:54px;height:54px;border-radius:50%;background:rgba(0,0,0,.5)}
.sk{position:absolute;left:12px;right:12px;bottom:4px;height:22px;display:flex;align-items:center;gap:9px;font-variant-numeric:tabular-nums;font-size:12px}.sk input{flex:1;min-width:0;accent-color:var(--tv-accent);height:4px;cursor:pointer}
.rz{position:absolute;width:22px;height:22px;z-index:2;pointer-events:auto}.rz.nw{left:0;top:0;cursor:nwse-resize}.rz.ne{right:0;top:0;cursor:nesw-resize}.rz.sw{left:0;bottom:0;cursor:nesw-resize}.rz.se{right:0;bottom:0;cursor:nwse-resize}
.i{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.i-play{fill:currentColor}
`;
const CSS_WIN = `
:host{display:block}
.wb{display:flex;align-items:center;gap:6px;height:44px;padding:0 6px 0 14px;cursor:grab;touch-action:none;user-select:none;border-bottom:1px solid var(--tv-line);background:color-mix(in srgb,var(--tv-solid) 88%,transparent)}.wb:active{cursor:grabbing}
.wb b{flex:1;font:650 16px/1 var(--tv-display)}.wb input{width:74px;accent-color:var(--tv-accent);cursor:pointer}.wb .ib{font-size:13px;font-weight:650}
.wb select{height:32px;background:var(--tv-panel);border:1px solid var(--tv-line);border-radius:max(var(--tv-r2),3px);padding:0 6px;font-weight:650;cursor:pointer}.wb option{background:var(--tv-solid);color:var(--tv-text)}
.sc{flex:1;color:var(--tv-dim);font-size:13px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden}
.gb{position:relative;aspect-ratio:1}canvas{display:block;width:100%;height:100%;touch-action:none}canvas:focus-visible{outline:0}
.gn{position:absolute;inset:0;width:100%;display:flex;flex-direction:column;gap:6px;align-items:center;justify-content:center;background:color-mix(in srgb,var(--tv-solid) 72%,transparent);padding:20px;text-align:center}.gn[hidden]{display:none}.gn b{font:700 21px/1.2 var(--tv-display)}.gn span{color:var(--tv-dim)}
.gr{position:absolute;right:0;bottom:0;width:20px;height:20px;cursor:nwse-resize;z-index:2;background:linear-gradient(135deg,transparent 55%,var(--tv-dim) 55% 62%,transparent 62% 76%,var(--tv-dim) 76% 83%,transparent 83%)}
`;
const sheets = {};
const useCss = (root, ...texts) => {
  root.adoptedStyleSheets = texts.map((t) => {
    if (!sheets[t]) {
      sheets[t] = new CSSStyleSheet();
      sheets[t].replaceSync(t);
    }
    return sheets[t];
  });
};
