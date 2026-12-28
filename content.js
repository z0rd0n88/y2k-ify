(() => {
  if (document.contentType && document.contentType !== "text/html") return;
  const html = document.documentElement;
  const BASE_ID = "ninety-ify-style", FX_ID = "ninety-ify-fx";

  // ---------- translation rules: the base 90s look ----------
  // Every rule here is listed in docs/TRANSLATION_MAP.md under the same id (a test checks the two match).
  // [id, level, css]: level is the lowest strength that turns the rule on (1 = low, 2 = medium, 3 = high).
  // Order matters: later rules win ties, so each level comes after the one below it.
  const MEDIA = ":not(img):not(video):not(canvas):not(svg):not(svg *):not(picture):not(iframe):not(option)";
  const NI = ':not(i):not(code):not(pre):not(kbd):not(samp):not(svg *):not(pre *):not(code *):not(kbd *):not(samp *):not([class*="icon" i]):not([class*="fa-" i]):not([class*="material" i]):not([class*="glyph" i]):not([class*="symbol" i]):not([class*="emoji" i])';
  const BTN = "body button,body input[type=button],body input[type=submit],body input[type=reset],body select,body [role=button]";
  // The long :not() chains make color.surface and type.body stronger than BTN, so the face and the label need selectors that beat them.
  const ANY_BTN = "body :is(button,input[type=button],input[type=submit],input[type=reset],select,[role=button])";
  const FACE = `${ANY_BTN}${MEDIA}[data-dus-face]`, LABEL = `${ANY_BTN}${NI},${ANY_BTN} *${NI}`;
  const TXT = "input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=image]):not([type=file]),textarea";
  const RULES = [
    // ----- level 1 (low): colours, fonts, links -----
    ["color.page", 1, `html,body{background:#c0c0c0!important;color:#000!important}`],
    ["color.text", 1, `body *${MEDIA}{color:#000!important}`],
    ["color.surface", 1, `body *${MEDIA}:not(:empty):where(:not([data-dus-panel=probe])){background-color:transparent!important;background-image:none!important}`],
    ["color.overlay", 1, `body :is(header,nav,dialog,[role=dialog],[role=menu],[role=listbox],[aria-modal=true]):not(#_):not(:empty),body [data-dus-panel=on]:not(#_){background-color:#c0c0c0!important}[data-dus-still]{transition:none!important}`],
    ["color.input", 1, `${TXT}{background-color:#fff!important;color:#000!important;border:1px solid #808080!important}`],
    ["color.selection", 1, `::selection{background:#000080!important;color:#fff!important}`],
    ["type.body", 1, `body *${NI}{font-family:"Times New Roman",Times,serif!important}`],
    ["type.code", 1, `code,pre,kbd,samp{font-family:"Courier New",monospace!important}`],
    ["link.unvisited", 1, `a:link,a:link *{color:#0000ee!important;text-decoration:underline!important}`],
    ["link.visited", 1, `a:visited,a:visited *{color:#551a8b!important}`],
    ["link.active", 1, `a:active,a:active *{color:#ff0000!important}`],
    // after the link rules on purpose: a link with role=button ties with them, and the button colour must win (as in 1.1)
    ["color.button", 1, `${BTN}{background-color:#c0c0c0!important;background-image:none!important;color:#000!important;border:1px solid #808080!important}${FACE}{background-color:#c0c0c0!important;background-image:none!important}`],
    // ----- level 2 (medium): controls and surfaces -----
    ["shape.flat", 2, `body *${MEDIA}:not(:where(input[type=radio],input[type=radio]+:empty:not(input,textarea,select,button),[role=radio],[role=radio] *)){border-radius:0!important}body *${MEDIA}{box-shadow:none!important;text-shadow:none!important;backdrop-filter:none!important;filter:none!important}`],
    ["motion.transitions", 2, `body *${MEDIA}{transition:none!important}`],
    ["type.metrics", 2, `body{font-size:16px!important;line-height:1.35!important}`],
    ["type.heading", 2, `h1,h2,h3,h4,h5,h6{font-weight:bold!important;letter-spacing:0!important}`],
    ["control.button", 2, `${BTN}{border:2px outset #fff!important;font:13px Arial,Helvetica,sans-serif!important;padding:2px 8px!important;cursor:pointer}${LABEL}{font-family:Arial,Helvetica,sans-serif!important}`],
    ["control.button-press", 2, `button:active,input[type=button]:active,input[type=submit]:active,[role=button]:active{border-style:inset!important}`],
    ["control.input", 2, `${TXT}{border:2px inset #808080!important;font:13px "Courier New",monospace!important;padding-top:2px!important;padding-bottom:2px!important}input[maxlength="1"]{padding-left:2px!important;padding-right:2px!important}`],
    ["rule.hr", 2, `hr{border:2px groove #808080!important;background:none!important;height:auto!important}`],
    ["table.cell", 2, `td,th{border:1px solid #808080!important}`],
    ["chrome.scrollbar", 2, `::-webkit-scrollbar{width:16px;height:16px;background:#dfdfdf}::-webkit-scrollbar-thumb{background:#c0c0c0;border:2px outset #fff}::-webkit-scrollbar-button{background:#c0c0c0;border:2px outset #fff;width:16px;height:16px}`],
    // ----- level 3 (high): page structure -----
    ["shape.media-square", 3, `body img,body video{border-radius:0!important}`],
    ["type.heading-size", 3, `body h1{font-size:2em!important}body h2{font-size:1.5em!important}body h3{font-size:1.17em!important}body h4,body h5,body h6{font-size:1em!important}body h1,body h2,body h3,body h4{line-height:1.2!important}`],
    ["layout.heading-center", 3, `body h1{text-align:center!important}`],
    ["layout.heading-rule", 3, `body h2{border-bottom:2px groove #808080!important}`],
    ["layout.section-rule", 3, `body section+section,body article+article,body footer{border-top:2px groove #808080!important}`],
    ["layout.footer-center", 3, `body footer{text-align:center!important}`],
    ["layout.unstick", 3, `[data-dus-unstick=fixed]{position:absolute!important}[data-dus-unstick=sticky]{position:relative!important;top:auto!important;bottom:auto!important}`],
    ["nav.brackets", 3, `body nav :where([data-dus-word])::before{content:"[ "}body nav :where([data-dus-word])::after{content:" ]"}`],
    ["list.bullets", 3, `body ul[data-dus-list]>li:not([role]){list-style:disc inside!important}body ol[data-dus-list]>li:not([role]){list-style:decimal inside!important}`],
    ["media.link-border", 3, `body a:link img{outline:2px solid #0000ee!important;outline-offset:-2px}body a:visited img{outline:2px solid #551a8b!important;outline-offset:-2px}`],
    ["media.video-frame", 3, `body video{outline:3px ridge #c0c0c0!important;outline-offset:-3px}`],
  ];
  const LEVELS = { low: 1, medium: 2, high: 3 };
  const levelOf = v => LEVELS[String(v).toLowerCase()] || 2;
  const baseCss = level => RULES.filter(r => r[1] <= level).map(r => r[2]).join("\n");

  // ---------- kitsch pool ----------
  // P beats the base rules in specificity. All effects only add looks; links, forms and buttons keep working.
  // effects live in an @layer: layered !important beats the page's normal !important, with no class or 8x selector needed
  const P = "html";
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const H = `${P} body h1,${P} body h2,${P} body h3,${P} body h1 *,${P} body h2 *,${P} body h3 *`;
  const KF = `@keyframes dus-blink{50%{opacity:0}}@keyframes dus-wob{0%,100%{transform:rotate(-1deg)}50%{transform:rotate(1deg)}}@keyframes dus-fall{from{transform:translateY(-8vh) rotate(0)}to{transform:translateY(108vh) rotate(360deg)}}@keyframes dus-tick{from{transform:translateX(100vw)}to{transform:translateX(-100%)}}@keyframes dus-fade{to{opacity:0;transform:translateY(-22px) scale(.4)}}@keyframes dus-pop{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}@media (prefers-reduced-motion:reduce){[data-dus],[data-dus] *{animation:none!important}}`;
  // Reduced motion stops the extension's own motion only; the page's animations are never switched off (they may be what reveals its content).
  // MOVING wraps the moving part of a decoration that sits on a page element: it applies only while the reader has not asked for reduced motion.
  const MOVING = css => `@media (prefers-reduced-motion:no-preference){${css}}`;
  const bg = v => `${P}{background:${v}!important}${P} body{background:transparent!important}`;

  let ctx = null; // { domain, seed, cfg } set when effects start
  // number from effects.yaml "settings", or the default
  const S = (k, d, lo = 0, hi = 1e9) => { const v = ctx && ctx.cfg && ctx.cfg.settings && ctx.cfg.settings[k]; return typeof v === "number" && v >= 0 ? Math.min(hi, Math.max(lo, v)) : d; };
  const FX = {
    // ----- backgrounds -----
    "bg-stars":    { cat: "Backgrounds", css: bg("radial-gradient(#5555ff 1px,transparent 1.6px) 0 0/38px 38px,radial-gradient(#ff55aa 1px,transparent 1.6px) 19px 22px/61px 61px,#e6e6ff") },
    "bg-checker":  { cat: "Backgrounds", css: bg("repeating-conic-gradient(#d4d4d4 0 25%,#f6f6f6 0 50%) 0 0/32px 32px") },
    "bg-stripes":  { cat: "Backgrounds", css: bg("repeating-linear-gradient(45deg,#ffffcc 0 12px,#ffe9a8 12px 24px)") },
    "bg-polka":    { cat: "Backgrounds", css: bg("radial-gradient(circle at 10px 10px,#fff 3px,transparent 4px) 0 0/24px 24px,#ffd0ee") },
    "bg-sky":      { cat: "Backgrounds", css: bg("linear-gradient(#9fdcff,#ffffff 60%) fixed") },
    "bg-graph":    { cat: "Backgrounds", css: bg("linear-gradient(#9cf 1px,transparent 1px) 0 0/22px 22px,linear-gradient(90deg,#9cf 1px,transparent 1px) 0 0/22px 22px,#fff") },
    // ----- fonts -----
    "font-comic":  { cat: "Fonts", css: `${P} body *${NI}{font-family:"Comic Sans MS","Comic Sans",cursive!important}` },
    "font-type":   { cat: "Fonts", css: `${P} body *${NI}{font-family:"Courier New",monospace!important}` },
    "font-fancy":  { cat: "Fonts", css: `${P} body *${NI}{font-family:Papyrus,Impact,fantasy!important}` },
    // ----- headings -----
    "h-rainbow":   { cat: "Headings", css: `${H}{color:transparent!important;background-image:linear-gradient(90deg,#f00,#f80,#fc0,#0a0,#09f,#60f,#f0a)!important;-webkit-background-clip:text!important;background-clip:text!important}` },
    "h-wobble":    { cat: "Headings", css: MOVING(`${P} body h1,${P} body h2{animation:dus-wob 2.5s ease-in-out infinite!important;transform-origin:left center}`) },
    "h-new":       { cat: "Headings", css: `${P} body h1::after{content:" NEW!";color:#f00;font:bold .4em Arial,sans-serif;vertical-align:super}` + MOVING(`${P} body h1::after{animation:dus-blink 1s steps(2) infinite}`) },
    "h-cursor":    { cat: "Headings", css: `${P} body h2::after{content:"_"}` + MOVING(`${P} body h2::after{animation:dus-blink 1s steps(2) infinite}`) },
    "h-caps":      { cat: "Headings", css: `${P} body h1,${P} body h2{text-transform:uppercase!important;letter-spacing:2px!important}` },
    "h-center":    { cat: "Headings", css: `${P} body h1{text-align:center!important}` },
    "h-wavy":      { cat: "Headings", css: `${P} body h1,${P} body h2{text-decoration:underline wavy #f0f!important}` },
    "h-hardhat":   { cat: "Headings", css: `${P} body h1::before{content:"\\1F6A7  "}${P} body h1::after{content:" \\1F6A7"}` },
    "h-dropcap":   { cat: "Headings", css: `${P} body p:first-of-type::first-letter{font-size:2.4em;float:left;color:#c00;line-height:1;padding-right:4px}` },
    // ----- links & text -----
    "l-wavy":      { cat: "Links and text", css: `${P} body a:link,${P} body a:visited{text-decoration:underline wavy!important}` },
    "l-hover":     { cat: "Links and text", css: `${P} body a:hover,${P} body a:hover *{background-color:#ffff00!important;color:#f00!important}` },
    "l-blinkbold": { cat: "Links and text", css: MOVING(`${P} body b,${P} body strong{animation:dus-blink 1.2s steps(2) infinite}`) },
    "l-pink":      { cat: "Links and text", css: `${P} body a:visited,${P} body a:visited *{color:#ff00cc!important}` },
    "l-highlight": { cat: "Links and text", css: `${P} body mark,${P} body strong{background-color:#ffff66!important}` },
    // ----- mouse -----
    "m-hourglass": { cat: "Mouse", css: `${P} body p,${P} body li,${P} body h1,${P} body h2,${P} body h3,${P} body span:not(a *):not(button *):not([role=button] *){cursor:wait!important}` },
    "m-sparkle":   { cat: "Mouse", run() {
      const em = ["✨", "⭐", "💫"]; let last = 0;
      const f = e => { const n = performance.now(); if (n - last < S("sparkle_gap_ms", 45, 16, 2000)) return; last = n;
        const s = mk("span", `left:${e.clientX}px;top:${e.clientY}px;font-size:${10 + Math.random() * 14}px;animation:dus-fade .9s forwards`, em[Math.random() * 3 | 0]);
        setTimeout(() => s.remove(), 950); };
      addEventListener("mousemove", f, { passive: true }); undo(() => removeEventListener("mousemove", f)); } },
    "m-follower":  { cat: "Mouse", run() {
      const set = ["🕷️", "👾", "🦄", "🐌", "👻", "🛸"];
      if (RM) return;
      const el = mk("div", "left:0;top:0;font-size:26px", set[ctx.seed % set.length]);
      let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
      const mv = e => { tx = e.clientX + 14; ty = e.clientY + 14; };
      const loop = () => { x += (tx - x) * .12; y += (ty - y) * .12; el.style.transform = `translate(${x}px,${y}px)`; raf = requestAnimationFrame(loop); };
      addEventListener("mousemove", mv, { passive: true }); loop();
      undo(() => { removeEventListener("mousemove", mv); cancelAnimationFrame(raf); }); } },
    "m-boom":      { cat: "Mouse", run() {
      const w = ["💥", "POW!", "ZAP!", "🎆"];
      const f = e => { const s = mk("span", `left:${e.clientX - 12}px;top:${e.clientY - 12}px;font:bold 22px Arial,sans-serif;color:#f00;animation:dus-fade .7s forwards`, w[Math.random() * w.length | 0]);
        setTimeout(() => s.remove(), 750); };
      addEventListener("click", f, true); undo(() => removeEventListener("click", f, true)); } },
    // ----- badges and bars (bottom of the window) -----
    "b-stripe":    { cat: "Badges and bars", run() {
      const s = bar("height:16px;background:repeating-linear-gradient(45deg,#ffd400 0 14px,#111 14px 28px);text-align:center");
      const t = document.createElement("span"); t.textContent = "UNDER CONSTRUCTION";
      t.style.cssText = "background:#ffd400;color:#000;font:bold 11px Arial,sans-serif;padding:0 8px;line-height:16px"; s.append(t); } },
    "b-netscape":  { cat: "Badges and bars", run() {
      mk("div", "right:8px;bottom:46px;background:#c0c0c0;color:#000;border:2px outset #fff;padding:4px 8px;font:bold 11px Arial,sans-serif;text-align:center", "BEST VIEWED IN\nNETSCAPE 4 @ 800x600").style.whiteSpace = "pre"; } },
    "b-counter":   { cat: "Badges and bars", run() {
      const row = bar("background:#c0c0c0;padding:2px 8px;font:11px Arial,sans-serif;color:#000;display:flex;gap:6px;align-items:center");
      row.append("You are visitor number");
      String(Math.floor(S("counter_min", 1000) + ctx.seed % Math.max(1, S("counter_max", 91000) - S("counter_min", 1000)))).padStart(6, "0").split("").forEach(d => { const b = document.createElement("span"); b.textContent = d;
        b.style.cssText = "background:#000;color:#0f0;font:bold 13px 'Courier New',monospace;padding:1px 4px;border:1px inset #888"; row.append(b); }); } },
    "b-ticker":    { cat: "Badges and bars", run() {
      const row = bar("background:#000080;overflow:hidden;height:20px");
      const t = document.createElement("span");
      t.textContent = `★ Welcome to ${ctx.domain}!!! ★ You are surfing at 56.6 kbps ★ Please sign my guestbook ★ Thanks for stopping by ★`;
      t.style.cssText = "display:inline-block;white-space:nowrap;color:#ff0;font:bold 12px 'Courier New',monospace;line-height:20px;animation:dus-tick " + S("ticker_seconds", 22, 5, 300) + "s linear infinite"; row.append(t); } },
    "b-webring":   { cat: "Badges and bars", run() {
      bar("background:#c0c0c0;padding:2px 8px;font:11px Arial,sans-serif;color:#000;text-align:center").textContent =
        `This page is a proud member of the ${ctx.domain} WebRing   [ << Prev | Random | Next >> ]`; } },
    // ----- falling stuff -----
    "p-snow":      { cat: "Falling stuff", run: () => rain(["❄️"]) },
    "p-stars":     { cat: "Falling stuff", run: () => rain(["⭐", "✨"]) },
    "p-hearts":    { cat: "Falling stuff", run: () => rain(["💖", "💜"]) },
    "p-pizza":     { cat: "Falling stuff", run: () => rain(["🍕"]) },
    "p-confetti":  { cat: "Falling stuff", run: () => rain(["🎉", "🎊"]) },
    // ----- frame and images -----
    "f-frame":     { cat: "Frame and images", run() { mk("div", "inset:0;border:10px ridge #c0c0c0;box-sizing:border-box;z-index:2147483000"); } },
    "f-crt":       { cat: "Frame and images", run() { mk("div", "inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.08) 0 1px,transparent 1px 3px);z-index:2147483000"); } },
    "f-256":       { cat: "Frame and images", css: `${P} body img{filter:saturate(1.9) contrast(1.15)!important}` },
    "f-ridge":     { cat: "Frame and images", css: `${P} body img{border:3px ridge #fff!important}` },
    "f-tilt":      { cat: "Frame and images", css: `${P} body img:nth-of-type(odd){transform:rotate(-1.5deg)}${P} body img:nth-of-type(even){transform:rotate(1.5deg)}` },
    "f-zebra":     { cat: "Frame and images", css: `${P} body tr:nth-child(odd){background-color:#dcdcff!important}` },
    // ----- popup -----
    "x-visitor":   { cat: "Popup", run() {
      let seen = false; try { seen = sessionStorage.getItem("dus-pop"); } catch (e) {}
      if (seen) return;
      const t = setTimeout(() => {
        if (document.querySelector("input[type=password]")) return; // never on login pages
        const d = mk("div", "left:50%;top:30%;margin-left:-160px;width:320px;background:#c0c0c0;border:2px outset #fff;font:13px Arial,sans-serif;color:#000;pointer-events:auto;animation:dus-pop .25s", "");
        const close = () => { d.remove(); removeEventListener("keydown", esc, true); try { sessionStorage.setItem("dus-pop", "1"); } catch (e) {} };
        const esc = e => { if (e.key === "Escape") close(); };
        addEventListener("keydown", esc, true); undo(() => removeEventListener("keydown", esc, true));
        const tb = document.createElement("div");
        tb.style.cssText = "background:#000080;color:#fff;font-weight:bold;padding:3px 6px;display:flex;justify-content:space-between";
        const ttl = document.createElement("span"); ttl.textContent = "Y2K-ify says:";
        const x = document.createElement("button"); x.textContent = "\u00d7"; x.setAttribute("aria-label", "Close");
        x.style.cssText = "background:#c0c0c0;color:#000;border:2px outset #fff;font:bold 12px Arial,sans-serif;line-height:10px;padding:0 5px;cursor:pointer"; x.onclick = close;
        tb.append(ttl, x);
        const bd = document.createElement("div"); bd.style.cssText = "padding:14px;text-align:center";
        bd.textContent = `You are the 1,000,000th visitor to ${ctx.domain}! Click OK to claim your prize. (This is a joke from the Y2K-ify extension. There is no prize.)`;
        const ok = document.createElement("button"); ok.textContent = "OK";
        ok.style.cssText = "display:block;margin:12px auto 0;padding:2px 24px;background:#c0c0c0;color:#000;border:2px outset #fff;font:13px Arial,sans-serif;cursor:pointer";
        ok.onclick = close;
        bd.append(ok); d.append(tb, bd); }, S("popup_delay_seconds", 3.5, 0, 120) * 1000);
      undo(() => clearTimeout(t)); } },
    // ----- tab title -----
    "t-tilde":     { cat: "Tab title", run: () => retitle(t => `~*~ ${t} ~*~`) },
    "t-star":      { cat: "Tab title", run: () => retitle(t => `★ ${t} ★`) },
    "t-netscape":  { cat: "Tab title", run: () => retitle(t => `${t} - Best Viewed in Netscape 4`) },
  };
  // how many to pick from each category: [chance it is used, max picks]
  const DEFAULT_RULES = { "Backgrounds": [.85, 1], "Fonts": [.45, 1], "Headings": [.85, 2], "Links and text": [.7, 1], "Mouse": [.75, 2],
    "Badges and bars": [.85, 2], "Falling stuff": [.35, 1], "Frame and images": [.7, 1], "Popup": [.1, 1], "Tab title": [.5, 1] };

  // ---------- helpers ----------
  const cleanups = [];
  const undo = f => cleanups.push(f);
  let active = false, origTitle = null;
  const mk = (tag, style, text) => {
    const el = document.createElement(tag);
    el.setAttribute("data-dus", "");
    el.style.cssText = "position:fixed;pointer-events:none;z-index:2147483646;" + style;
    if (text) el.textContent = text;
    html.appendChild(el); return el;
  };
  let barEl = null;
  const bar = style => {
    if (!barEl || !barEl.isConnected) barEl = mk("div", "left:0;right:0;bottom:0;display:flex;flex-direction:column;z-index:2147483645");
    const row = document.createElement("div"); row.style.cssText = style; barEl.append(row); return row;
  };
  const rain = set => {
    if (RM) return;
    const box = mk("div", "inset:0;overflow:hidden;z-index:2147483000");
    for (let i = 0; i < S("falling_count", 16, 0, 60); i++) {
      const s = document.createElement("span"); s.textContent = set[i % set.length];
      s.style.cssText = `position:absolute;top:0;left:${Math.random() * 98}%;font-size:${14 + Math.random() * 16}px;opacity:.85;animation:dus-fall ${7 + Math.random() * 9}s linear ${-Math.random() * 14}s infinite`;
      box.append(s);
    }
  };
  const retitle = fn => {
    const go = () => { if (!active) return; if (origTitle === null) origTitle = document.title; if (document.title && !document.title.startsWith("~*~") ) document.title = fn(origTitle); };
    if (document.readyState === "loading") { addEventListener("DOMContentLoaded", go); undo(() => removeEventListener("DOMContentLoaded", go)); } else go();
  };
  const regDomain = () => {
    const h = location.hostname.replace(/^www\./, ""), p = h.split(".");
    if (p.length <= 2 || /^\d+$/.test(p[p.length - 1])) return h;
    const sl = ["co", "com", "org", "net", "gov", "ac", "edu"];
    return (p[p.length - 1].length === 2 && sl.includes(p[p.length - 2])) ? p.slice(-3).join(".") : p.slice(-2).join(".");
  };
  const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // effects.yaml can switch any effect off and change each category's chance / max picks
  const isOn = (cfg, id) => !!FX[id] && !(cfg && cfg.effects && cfg.effects[id] === false);
  const samplePicks = cfg => {
    const num = (v, d) => (typeof v === "number" && v >= 0 ? v : d);
    const min = num(cfg && cfg.min_effects, 4), maxE = num(cfg && cfg.max_effects, 99);
    const cats = {};
    for (const [id, f] of Object.entries(FX)) if (isOn(cfg, id)) (cats[f.cat] = cats[f.cat] || []).push(id);
    let out = [];
    for (let tries = 0; tries < 20; tries++) {
      out = [];
      for (const [c, [p0, max0]] of Object.entries(DEFAULT_RULES)) {
        const o = cfg && cfg.categories && cfg.categories[c];
        const p = num(o && o.chance, p0), max = num(o && o.max, max0);
        if (!cats[c] || !cats[c].length || max < 1 || Math.random() > p) continue;
        const k = Math.min(max, Math.random() < .4 ? 2 : 1);
        out.push(...shuffle(cats[c].slice()).slice(0, k));
      }
      if (out.length > maxE) out = shuffle(out).slice(0, maxE);
      if (out.length >= min) break;
    }
    return out;
  };
  const getPicks = async domain => {
    let cfg = null;
    try { cfg = await chrome.runtime.sendMessage({ type: "config" }); } catch (e) {}
    if (cfg && cfg.effects_enabled === false) return { picks: [], cfg };
    const mine = samplePicks(cfg);
    try {
      // rev changes whenever settings are saved, so new settings get fresh picks
      const r = await chrome.runtime.sendMessage({ type: "picks", domain, picks: mine, rev: (cfg && cfg._rev) || 0 });
      if (Array.isArray(r) && r.length) return { picks: r.filter(id => isOn(cfg, id)), cfg };
    } catch (e) {}
    return { picks: mine, cfg };
  };
  // Five rules need JavaScript to tag the elements CSS cannot find by itself: color.button, color.overlay, and at high layout.unstick, list.bullets and nav.brackets.
  // A tagging pass runs at load, 0.8s and 2.5s. All tags are removed on teardown.
  const tagging = (attr, pass) => {
    const go = () => { if (active && document.body) pass(); };
    const timers = [0, 800, 2500].map(ms => setTimeout(go, ms));
    addEventListener("load", go);
    undo(() => {
      timers.forEach(clearTimeout); removeEventListener("load", go);
      document.querySelectorAll(`[${attr}]`).forEach(e => e.removeAttribute(attr));
    });
  };
  // color.overlay: menus, suggestion lists and popups lie over the page, so they need a solid background to be readable.
  // Look at every layer (absolute, fixed or sticky) and six levels into it, and tag what the site itself draws solid. Only that:
  // a grey background there hides nothing the site did not already hide.
  // The site can clear its background in many ways (an attribute, a variable, an animation), so tagged elements are also judged again every second.
  const alpha = c => { const m = /rgba\(.*,\s*([\d.]+)\)|\/\s*([\d.]+|none)\s*\)/.exec(c); return c === "transparent" ? 0 : m ? parseFloat(m[1] || m[2]) || 0 : 1; };
  const solid = st => alpha(st.backgroundColor) >= .9 || (/gradient/.test(st.backgroundImage) && !/url\(|rgba\(|transparent|\//.test(st.backgroundImage)
    && /^(auto|cover|100% 100%)(, (auto|cover|100% 100%))*$/.test(st.backgroundSize) && /^0% 0%(, 0% 0%)*$/.test(st.backgroundPosition)); // a sized gradient can be a thin line
  const isLayer = e => /absolute|fixed|sticky/.test(getComputedStyle(e).position);
  const kids = Object.getOwnPropertyDescriptor(Element.prototype, "children").get; // a form field named "children" hides form.children
  const inlineBg = e => e.style ? e.style.background + e.style.backgroundColor + e.style.backgroundImage + e.style.position : "";
  const panels = () => {
    const judged = new WeakMap(), waiting = new WeakMap(), queue = new Set(), added = new Set(), changed = new Set();
    let frame = 0, page = new Set();
    const wake = () => { frame = frame || requestAnimationFrame(run); };
    // the elements that hold the main page are the page itself, not something lying over it
    const findPage = () => { page = new Set(); for (let m of document.querySelectorAll("main,[role=main]")) for (; m; m = m.parentElement) page.add(m); };
    const want = (e, depth) => {
      if (typeof e.closest !== "function" || typeof e.matches !== "function") return; // a form with a field of that name
      if (page.has(e) || e.closest(depth ? "svg,[data-dus],[data-dus-panel=on]" : "svg,[data-dus]") || e.matches(ANY_BTN) || !e.matches("body *" + MEDIA)) return;
      if (!judged.has(e)) queue.add(e);
      if (depth < 6) for (const c of kids.call(e)) want(c, depth + 1);
    };
    const again = e => { judged.delete(e); queue.add(e); };
    const tagged = (e = document) => e.querySelectorAll("[data-dus-panel]");
    const digest = () => {
      if (added.size || changed.size) findPage();
      for (const e of added) {
        if (!e.isConnected || !document.body.contains(e)) continue;
        if (e.hasAttribute("data-dus-panel")) again(e); // put back, or a copy that brought our tag along
        tagged(e).forEach(again);
        for (const x of [e, ...e.querySelectorAll("*")]) if (isLayer(x)) want(x, 0);
        const path = [];
        for (let up = e.parentElement; up && up !== document.body && path.length < 6; up = up.parentElement) {
          path.push(up);
          if (isLayer(up)) { path.reverse().forEach(x => { if (!judged.has(x) && !page.has(x)) queue.add(x); }); want(e, path.length); break; }
        }
      }
      for (const e of changed) {
        if (!e.isConnected) continue;
        if (judged.has(e) || e.hasAttribute("data-dus-panel")) again(e);
        if (isLayer(e) && document.body.contains(e)) want(e, 0);
        tagged(e).forEach(again);
      }
      added.clear(); changed.clear();
    };
    // Our own rules hide the site's backgrounds. Lift them for a moment, read them all, then decide.
    // Where the site fades backgrounds, transitions are held meanwhile so this starts none. If one is running there, the element waits
    // for it to finish, and after a second it waits without its grey: see-through is the safe side.
    const run = () => {
      frame = 0;
      if (!active || !document.body) return;
      digest();
      const batch = [], still = [];
      for (const e of queue) {
        if (batch.length >= 1500) break; // keep a frame short on very large pages
        queue.delete(e);
        if (!e.isConnected || e.matches(":empty")) { e.removeAttribute("data-dus-panel"); continue; }
        const st = getComputedStyle(e), fades = /[1-9]/.test(st.transitionDuration) && /all|background/.test(st.transitionProperty);
        const busy = fades ? e.getAnimations().filter(a => a instanceof CSSTransition) : [];
        if (busy.length) {
          if (!waiting.has(e)) { waiting.set(e, performance.now()); Promise.allSettled(busy.map(a => a.finished)).then(() => { waiting.delete(e); if (active) { queue.add(e); wake(); } }); }
          else if (performance.now() - waiting.get(e) > 900) e.removeAttribute("data-dus-panel");
        } else { batch.push(e); if (fades) still.push(e); }
      }
      const were = batch.filter(e => e.hasAttribute("data-dus-panel"));
      still.forEach(e => e.setAttribute("data-dus-still", ""));
      batch.forEach(e => e.setAttribute("data-dus-panel", "probe"));
      const yes = new Set(batch.filter(e => solid(getComputedStyle(e))));
      const layers = new Set(batch.filter(isLayer));
      batch.forEach(e => e.removeAttribute("data-dus-panel"));
      // a layer inside a solid panel can stick out of it, so it always gets its own background; other elements do not need one there
      yes.forEach(e => { if (layers.has(e) || !e.parentElement.closest("[data-dus-panel=on]")) e.setAttribute("data-dus-panel", "on"); });
      batch.forEach(e => { getComputedStyle(e).backgroundColor; judged.set(e, inlineBg(e)); });
      still.forEach(e => e.removeAttribute("data-dus-still"));
      were.forEach(e => { if (!e.hasAttribute("data-dus-panel")) for (const c of kids.call(e)) want(c, 1); }); // its parts may be solid by themselves
      if (queue.size) wake();
    };
    tagging("data-dus-panel", () => {
      findPage();
      tagged().forEach(again);
      for (const e of document.querySelectorAll("body *")) if (isLayer(e)) want(e, 0);
      wake();
    });
    // popups are often added or switched on when they open: check them once per frame, before they are painted
    const mo = new MutationObserver(list => {
      for (const m of list) {
        if (m.type === "childList") for (const n of m.addedNodes) { const e = n.nodeType === 1 ? n : n.parentElement; if (e) added.add(e); }
        else if (m.attributeName.startsWith("data-dus")) continue;
        else if (m.attributeName !== "style" || (judged.has(m.target) ? judged.get(m.target) !== inlineBg(m.target) : m.target.style && /absolute|fixed|sticky/.test(m.target.style.position))) changed.add(m.target);
      }
      if (added.size || changed.size) wake();
    });
    mo.observe(html, { childList: true, subtree: true, attributes: true });
    const tick = setInterval(() => { if (!document.hidden && tagged().length) { tagged().forEach(again); wake(); } }, 1000);
    undo(() => { mo.disconnect(); clearInterval(tick); cancelAnimationFrame(frame); });
  };
  // color.button: tag the buttons that may have a grey face: the size of a normal control, and not laid over a neighbour.
  // Every other button stays see-through, because a face could hide what is under it (a click area over a card, a carousel strip).
  // A button this misses only lacks its grey face.
  // ponytail: positioned buttons get no face at all, and otherwise only neighbours in the same parent are checked (none past 500, the check would be slow)
  const faces = () => tagging("data-dus-face", () => {
    const around = new Map(); // parent -> boxes of its children that are not buttons
    for (const b of document.querySelectorAll(ANY_BTN)) {
      const r = b.getBoundingClientRect(), up = b.parentElement;
      let ok = r.height > 0 && r.height <= 48 && r.width <= 240 && ![b, up].some(e => /absolute|fixed/.test(getComputedStyle(e).position));
      if (ok) {
        if (!around.has(up)) around.set(up, [...up.children].filter(c => !c.matches(ANY_BTN)).map(c => c.getBoundingClientRect()));
        ok = around.get(up).length <= 500 && !around.get(up).some(o => Math.min(r.right, o.right) - Math.max(r.left, o.left) > 2 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 2);
      }
      b.toggleAttribute("data-dus-face", ok);
    }
  });
  // list.bullets: tag lists the site still lays out as plain lists, so the CSS rule gives only those their bullets back.
  // Menus built from lists (flex, grid, floated or inline items) are not tagged: a bullet there makes items wider and can wrap them out of sight.
  const plainList = l => {
    const li = l.querySelector(":scope>li");
    if (!li || l.closest("nav,[role]") || getComputedStyle(l).display !== "block") return false;
    const st = getComputedStyle(li);
    return st.display === "list-item" && st.float === "none";
  };
  const bullets = () => tagging("data-dus-list", () => {
    for (const l of document.querySelectorAll("body ul,body ol")) l.toggleAttribute("data-dus-list", plainList(l));
  });
  // nav.brackets: tag the element that holds a nav link's words. The link itself is often a block or flex box, where brackets would land on
  // lines of their own. Links with an icon or a picture, and links built from several blocks, get none.
  const words = a => {
    const icon = '[class*=icon i],[class*="fa-" i],[class*=material i],[class*=glyph i],[class*=symbol i]';
    if (a.matches(icon) || a.querySelector("svg,img,picture,video,i," + icon)) return null;
    // words next to the block (a label with a badge): measured, not read
    const bare = e => [...e.childNodes].some(n => { if (n.nodeType !== 3) return false; const r = document.createRange(); r.selectNode(n); return r.getBoundingClientRect().width > 0; });
    for (let e = a; ;) {
      const kids = [...e.children].filter(c => { const st = getComputedStyle(c); return st.display !== "none" && !/^inline|contents/.test(st.display) && !/absolute|fixed/.test(st.position); });
      // the site may use these two itself (an arrow, a line): it wins, and then one bracket alone would look broken
      if (!kids.length) return ["::before", "::after"].every(p => /^(none|normal|"\[ "|" \]")$/.test(getComputedStyle(e, p).content)) ? e : null;
      if (e.children.length > 1 || bare(e)) return null;
      e = kids[0];
    }
  };
  const brackets = () => tagging("data-dus-word", () => {
    const yes = new Set([...document.querySelectorAll("body nav a")].map(words));
    document.querySelectorAll("[data-dus-word]").forEach(e => { if (!yes.has(e)) e.removeAttribute("data-dus-word"); });
    yes.forEach(e => { if (e && !e.hasAttribute("data-dus-word")) e.setAttribute("data-dus-word", ""); });
  });
  // layout.unstick: tag top bars that are fixed or sticky, so the CSS rule lets them scroll away.
  // A fixed bar becomes absolute: it stays at the top of the page and takes no room, so nothing else moves.
  // A sticky bar is already in the page flow, so it becomes relative.
  // Bars are judged only while the page is at the top, and a tag then stays: many sites fix a header only once the page is scrolled,
  // and tagging it there would pull it out of the page when the site lets go of it at the top.
  const release = () => document.querySelectorAll("[data-dus-unstick]").forEach(e => e.removeAttribute("data-dus-unstick"));
  const unstick = () => {
    // A new window width can switch the site to another layout, where the bar may not be fixed at all. Give every bar back to the site then.
    let width = innerWidth;
    const resized = () => { if (innerWidth !== width) { width = innerWidth; release(); } };
    addEventListener("resize", resized); undo(() => removeEventListener("resize", resized));
    tagging("data-dus-unstick", tagBars);
  };
  const tagBars = () => {
    const body = document.body, page = getComputedStyle(html).overflowY, inner = getComputedStyle(body).overflowY;
    if (scrollY >= 1 || body.scrollTop >= 1) return;
    // a page that cannot scroll has nothing to scroll away: html is locked and body does not scroll by itself, or body's lock applies to the page
    if (/hidden|clip/.test(page) ? !/auto|scroll/.test(inner) : page === "visible" && /hidden|clip/.test(inner)) return;
    for (const el of document.querySelectorAll("body header,body nav,body [class*=sticky i],body [class*=fixed i],body [class*=navbar i]")) {
      if (el.hasAttribute("data-dus-unstick") || el.closest("dialog,[role=dialog],[role=alertdialog],[aria-modal=true]")) continue;
      const st = getComputedStyle(el), pos = st.position;
      if (pos !== "fixed" && pos !== "sticky") continue;
      // never reveal a bar the site is hiding: it must be on screen and visible right now
      if (st.visibility === "hidden" || +st.opacity === 0 || st.pointerEvents === "none") continue;
      const r = el.getBoundingClientRect();
      // a sticky bar can also sit lower, below a first bar, if that is where it sticks
      const stick = pos === "sticky" ? parseFloat(st.top) : NaN, second = Math.abs(r.top - stick) <= 8 && stick <= innerHeight * .35;
      if (!((Math.abs(r.top) <= 8 || second) && r.bottom > 0 && r.width >= innerWidth * .8 && r.height < innerHeight * .35)) continue;
      el.setAttribute("data-dus-unstick", pos);
      // As position:absolute the bar is placed and sized against its nearest positioned ancestor, not the window. A sticky bar that is held
      // away from its own place (clear of a fixed bar, for example) would drop back under it.
      // Keep the tag only if the bar is still the same size and at the same place on the page; otherwise leave it as it was.
      const a = el.getBoundingClientRect();
      if (Math.abs(a.top - r.top) > 1 || Math.abs(a.left + scrollX - r.left) > 1 || Math.abs(a.width - r.width) > 1 || Math.abs(a.height - r.height) > 1) el.removeAttribute("data-dus-unstick");
    }
  };

  // ---------- on / off ----------
  // Styles go in adoptedStyleSheets: immune to head swaps, page CSP and a missing <head>. Falls back to a <style> tag.
  const sheets = {};
  const addCss = (id, css) => {
    removeCss(id);
    try {
      const sh = new CSSStyleSheet(); sh.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; sheets[id] = sh;
    } catch (e) {
      const s = document.createElement("style"); s.id = id; s.textContent = css; (document.head || html).appendChild(s);
    }
  };
  const removeCss = id => {
    if (sheets[id]) { try { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(x => x !== sheets[id]); } catch (e) {} delete sheets[id]; }
    document.getElementById(id)?.remove();
  };
  let gen = 0; // bumps on every on/off so a slow on() can tell it was cancelled
  let quickLevel = 2; // strength from saved settings, known before the full config arrives, so the first paint is right
  const teardown = () => {
    gen++; active = false;
    cleanups.splice(0).forEach(f => { try { f(); } catch (e) {} });
    document.querySelectorAll("[data-dus]").forEach(n => n.remove());
    removeCss(FX_ID);
    if (origTitle !== null) { document.title = origTitle; origTitle = null; }
    barEl = null;
  };
  const on = async () => {
    if (active) return;
    active = true;
    const my = ++gen;
    addCss(BASE_ID, baseCss(quickLevel));
    const domain = regDomain();
    const { picks, cfg } = await getPicks(domain);
    if (my !== gen) return;
    ctx = { domain, seed: hash(domain), cfg };
    const level = cfg && cfg.strength !== undefined ? levelOf(cfg.strength) : quickLevel;
    if (level !== quickLevel) addCss(BASE_ID, baseCss(level));
    faces(); panels();
    if (level >= 3) { unstick(); bullets(); brackets(); }
    addCss(FX_ID, "@layer dus{" + KF + picks.map(id => FX[id].css || "").join("\n") + "}");
    for (const id of picks) { try { FX[id].run && FX[id].run(); } catch (e) {} }
  };
  const off = () => { teardown(); removeCss(BASE_ID); };
  const quick = s => { quickLevel = s && s.strength !== undefined ? levelOf(s.strength) : 2; };

  chrome.storage.local.get(["off", "settings"]).then(r => { quick(r.settings); r.off ? off() : on(); }).catch(() => {});
  chrome.storage.onChanged.addListener(c => {
    if (c.settings) quick(c.settings.newValue);
    if (c.off) (c.off.newValue ? off() : on());
    else if (c.settings && active) { off(); on(); } // settings saved: redo this page with the new ones
  });
})();
