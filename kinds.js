/* 九種樣子的小作品。K.mount(host, kindId, content) 把「一句話＋三個重點」排成能看、能點的樣子。
   只用 textContent 放文字（學生輸入不會變成程式）；圖都是 SVG／CSS 自己畫；沒有任何外部連線。 */
(function (root) {
  "use strict";
  var TC = root.TC;

  function h(tag, a, kids) {
    var e = document.createElement(tag);
    if (a) for (var k in a) {
      if (k === "class") e.className = a[k];
      else if (k === "text") e.textContent = a[k];
      else if (k === "innerHTML") e.innerHTML = a[k];
      else if (k === "on") for (var ev in a.on) e.addEventListener(ev, a.on[ev]);
      else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function svgEl(html, cls) { var s = document.createElement("span"); s.className = "dd " + (cls || ""); s.setAttribute("aria-hidden", "true"); s.innerHTML = html; return s; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function srcLine(s) { return s ? h("small", { class: "src", text: "出處：" + s }) : h("small", { class: "src none", text: "出處：還不確定" }); }

  /* ---------- 小圖（SVG 字串，用 currentColor 與 CSS 變數；不畫真人的臉） ---------- */
  var D = {
    wave: '<svg viewBox="0 0 80 50"><path d="M0 30 q10-10 20 0 t20 0 t20 0 t20 0 V50 H0z" fill="var(--sea)"/><path d="M0 38 q10-8 20 0 t20 0 t20 0 t20 0" fill="none" stroke="var(--paper)" stroke-width="2" opacity=".7"/><circle cx="60" cy="14" r="8" fill="var(--sun)"/></svg>',
    house: '<svg viewBox="0 0 80 50"><rect x="0" y="40" width="80" height="10" fill="var(--salt)"/><path d="M18 40V22l22-14 22 14v18z" fill="var(--brick)"/><rect x="34" y="26" width="12" height="14" fill="var(--paper)"/><rect x="48" y="26" width="8" height="8" fill="var(--sun)"/></svg>',
    sun: '<svg viewBox="0 0 80 50"><circle cx="40" cy="30" r="14" fill="var(--sun)"/><g stroke="var(--sun)" stroke-width="3" stroke-linecap="round"><path d="M40 6v8M18 14l6 6M62 14l-6 6M8 30h8M64 30h8"/></g><rect y="40" width="80" height="10" fill="var(--salt)"/></svg>',
    boat: '<svg viewBox="0 0 80 50"><path d="M8 32h64l-10 12H18z" fill="var(--brick)"/><path d="M40 6v26" stroke="var(--ink)" stroke-width="2"/><path d="M42 8l22 20H42z" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.5"/><path d="M0 46q10-6 20 0t20 0t20 0t20 0" fill="none" stroke="var(--sea)" stroke-width="3"/></svg>',
    tree: '<svg viewBox="0 0 80 50"><rect x="37" y="28" width="6" height="18" fill="var(--brick)"/><circle cx="40" cy="20" r="16" fill="var(--sea)"/><circle cx="30" cy="26" r="9" fill="var(--sea)" opacity=".8"/><rect y="44" width="80" height="6" fill="var(--salt)"/></svg>',
    book: '<svg viewBox="0 0 80 50"><path d="M10 10h28q4 0 4 4v28q0-4-4-4H10z" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><path d="M70 10H42q-4 0-4 4v28q0-4 4-4h28z" fill="var(--salt)" stroke="var(--ink)" stroke-width="2"/><path d="M16 18h16M16 24h16M48 18h16M48 24h16" stroke="var(--muted)" stroke-width="2"/></svg>',
    bunker: '<svg viewBox="0 0 80 50"><path d="M6 44V28q34-34 68 0v16z" fill="var(--salt)" stroke="var(--ink)" stroke-width="2"/><path d="M28 44V34q12-12 24 0v10z" fill="var(--ink)"/></svg>',
    bag: '<svg viewBox="0 0 80 50"><rect x="22" y="14" width="36" height="30" rx="5" fill="var(--brick)"/><path d="M30 14q0-8 10-8t10 8" fill="none" stroke="var(--ink)" stroke-width="3"/><rect x="30" y="26" width="20" height="8" rx="2" fill="var(--paper)"/></svg>',
    blank: '<svg viewBox="0 0 80 50"><rect x="14" y="6" width="52" height="38" fill="none" stroke="var(--muted)" stroke-width="2.5" stroke-dasharray="6 5"/><text x="40" y="32" text-anchor="middle" font-size="18" fill="var(--muted)">？</text></svg>'
  };
  var DOODLES = ["wave", "house", "sun", "boat", "tree", "book"];

  /* 卡片縮圖：每種樣子一個小畫面（海報 → 會動的作品） */
  var ICON = {
    video: '<svg viewBox="0 0 64 44"><rect x="2" y="4" width="60" height="36" rx="5" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><path d="M26 14v16l14-8z" fill="var(--brick)"/><rect x="8" y="34" width="48" height="3" fill="var(--line)"/><rect class="tick" x="8" y="34" width="18" height="3" fill="var(--brick)"/></svg>',
    voice: '<svg viewBox="0 0 64 44"><g fill="var(--brick)"><rect class="b1" x="6" y="16" width="5" height="12" rx="2"/><rect class="b2" x="15" y="8" width="5" height="28" rx="2"/><rect class="b3" x="24" y="12" width="5" height="20" rx="2"/><rect class="b2" x="33" y="4" width="5" height="36" rx="2"/><rect class="b1" x="42" y="14" width="5" height="16" rx="2"/><rect class="b3" x="51" y="18" width="5" height="8" rx="2"/></g></svg>',
    info: '<svg viewBox="0 0 64 44"><rect x="4" y="4" width="26" height="36" rx="4" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><rect x="24" y="8" width="26" height="36" rx="4" fill="var(--sun)" stroke="var(--ink)" stroke-width="2" transform="translate(6 -4)"/><path d="M11 14h12M11 20h12M11 26h8" stroke="var(--ink)" stroke-width="2"/></svg>',
    book: '<svg viewBox="0 0 64 44"><path d="M4 8h26q2 0 2 2v28q0-2-2-2H4z" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><path class="flip" d="M60 8H34q-2 0-2 2v28q0-2 2-2h26z" fill="var(--salt)" stroke="var(--ink)" stroke-width="2"/><circle cx="18" cy="18" r="5" fill="var(--sun)"/></svg>',
    map: '<svg viewBox="0 0 64 44"><path d="M0 0h20q-6 10 0 22t-4 22H0z" fill="var(--sea)" opacity=".85"/><path d="M14 36 28 24 40 30 54 12" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"/><circle cx="14" cy="36" r="4" fill="var(--brick)"/><circle cx="40" cy="30" r="4" fill="var(--brick)"/><circle class="ipin" cx="54" cy="12" r="5" fill="var(--brick)"/></svg>',
    expo: '<svg viewBox="0 0 64 44"><rect x="2" y="2" width="60" height="30" fill="var(--salt)"/><rect x="20" y="6" width="24" height="18" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><circle cx="32" cy="15" r="5" fill="var(--brick)"/><rect x="18" y="34" width="28" height="8" rx="1" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.5"/></svg>',
    slide: '<svg viewBox="0 0 64 44"><rect x="2" y="6" width="28" height="32" fill="var(--sun)"/><rect x="34" y="6" width="28" height="32" fill="var(--ink)"/><rect x="29" y="2" width="6" height="40" rx="3" fill="var(--paper)" stroke="var(--ink)" stroke-width="2" class="knob"/></svg>',
    pick: '<svg viewBox="0 0 64 44"><rect x="4" y="6" width="16" height="32" rx="3" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><rect x="24" y="6" width="16" height="32" rx="3" fill="var(--brick)" stroke="var(--ink)" stroke-width="2" class="sel"/><rect x="44" y="6" width="16" height="32" rx="3" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/></svg>',
    letter: '<svg viewBox="0 0 64 44"><rect x="6" y="4" width="52" height="36" rx="3" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><path d="M6 8l26 18L58 8" fill="none" stroke="var(--ink)" stroke-width="2"/><circle cx="48" cy="32" r="6" fill="var(--brick)"/></svg>'
  };

  /* ---------- 共用小零件 ---------- */
  function title(c) { return h("h3", { class: "wk-title", text: c.line || "（一句話還沒寫）" }); }
  function pts(c) { var a = c.pts.slice(); if (!a.length) a = [{ t: "（重點還沒寫）", s: "" }]; return a; }
  function pt(c, i) { var a = c.pts[i]; return a || { t: "", s: "" }; }
  function pager(n, onGo, labels) {
    var cur = 0, dots = h("div", { class: "dots", role: "tablist" });
    var prev = h("button", { class: "ghost sm", type: "button", text: labels ? labels[0] : "上一個", "aria-label": labels ? labels[0] : "上一個" });
    var next = h("button", { class: "sm", type: "button", text: labels ? labels[1] : "下一個" });
    var ds = [];
    for (var i = 0; i < n; i++) ds.push(h("i", { class: i === 0 ? "on" : "" }));
    ds.forEach(function (d) { dots.appendChild(d); });
    function go(i) { cur = Math.max(0, Math.min(n - 1, i)); ds.forEach(function (d, j) { d.className = j === cur ? "on" : ""; }); prev.disabled = cur === 0; next.disabled = cur === n - 1; onGo(cur); }
    prev.addEventListener("click", function () { go(cur - 1); }); next.addEventListener("click", function () { go(cur + 1); });
    var box = h("div", { class: "pager" }, [prev, dots, next]);
    box.go = go; box.cur = function () { return cur; };
    return box;
  }
  function printBtn(target) {
    return h("button", { class: "ghost sm print", type: "button", text: "印出來", on: { click: function () {
      document.body.classList.add("printing"); target.classList.add("print-target");
      try { window.print(); } catch (e) { /* 預覽環境不能列印也沒關係 */ }
      setTimeout(function () { document.body.classList.remove("printing"); target.classList.remove("print-target"); }, 400);
    } } });
  }

  /* ========== 1 一分鐘短片：分鏡表＋倒數提詞 ========== */
  function video(host, c) {
    var secs = [20, 20, 20], P = pts(c), timer = null, t0 = 0, fast = 1;
    var cd = h("div", { class: "cd", text: "60", "aria-live": "off" });
    var prompter = h("p", { class: "prompt", text: "" });
    var cards = P.slice(0, 3).map(function (p, i) {
      return h("li", { class: "shot" }, [h("b", { class: "sec", text: (i * 20) + "–" + (i * 20 + 20) + " 秒" }), h("span", { class: "say", text: p.t }), srcLine(p.s)]);
    });
    var list = h("ol", { class: "shots" }, cards);
    function mark(i) { cards.forEach(function (x, j) { x.classList.toggle("now", j === i); }); prompter.textContent = i >= 0 && P[i] ? P[i].t : "按「試播」，10 秒看完整支"; }
    function stop() { if (timer) clearInterval(timer); timer = null; btnA.textContent = "試播（10 秒看完）"; btnB.textContent = "照著錄（60 秒）"; }
    function run(f) {
      stop(); fast = f; t0 = Date.now(); btnA.textContent = f > 1 ? "停" : "試播（10 秒看完）"; btnB.textContent = f > 1 ? "照著錄（60 秒）" : "停";
      timer = setInterval(function () {
        var s = (Date.now() - t0) / 1000 * fast, left = Math.max(0, 60 - s);
        cd.textContent = String(Math.ceil(left)); var i = Math.min(P.length - 1, Math.floor(s / 20));
        mark(left <= 0 ? -1 : i); if (left <= 0) { stop(); prompter.textContent = "完。結尾再說一次：" + c.line; }
      }, 120);
    }
    var btnA = h("button", { class: "sm", type: "button", text: "試播（10 秒看完）", on: { click: function () { timer && fast > 1 ? stop() : run(6); } } });
    var btnB = h("button", { class: "ghost sm", type: "button", text: "照著錄（60 秒）", on: { click: function () { timer && fast === 1 ? stop() : run(1); } } });
    mark(-1);
    host.appendChild(h("div", { class: "wk wk-video" }, [h("div", { class: "reel" }, [h("div", { class: "film" }, [cd, h("small", { text: "秒" })]), h("div", { class: "screen" }, [title(c), prompter])]),
      list, h("div", { class: "row" }, [btnA, btnB]), h("p", { class: "note", text: "成品＝這張分鏡表。用手機照著念、錄下來，貼連結或拍張照就好。" })]));
    host._stop = stop;
  }

  /* ========== 2 聲音故事：文字波形＋逐句亮起 ========== */
  function voice(host, c) {
    var P = pts(c), lines = [{ t: c.line, s: "" }].concat(P), timer = null, idx = -1;
    var bars = h("div", { class: "wave", "aria-hidden": "true" }), bs = [];
    for (var i = 0; i < 28; i++) { var b = h("i"); b.style.setProperty("--h", (20 + ((i * 37) % 70)) + "%"); b.style.setProperty("--d", ((i * 53) % 90) / 100 + "s"); bars.appendChild(b); bs.push(b); }
    var els = lines.map(function (l, j) { return h("li", { class: "vl" }, [h("span", { class: "who", text: j === 0 ? "開場" : "第 " + j + " 段" }), h("span", { text: l.t }), l.s ? srcLine(l.s) : null]); });
    var btn = h("button", { class: "sm", type: "button", text: "▶ 播放（文字版）" });
    function stop() { clearInterval(timer); timer = null; bars.classList.remove("on"); btn.textContent = "▶ 播放（文字版）"; }
    btn.addEventListener("click", function () {
      if (timer) { stop(); return; }
      idx = -1; bars.classList.add("on"); btn.textContent = "■ 停";
      timer = setInterval(function () { idx++; els.forEach(function (e, j) { e.classList.toggle("now", j === idx); }); if (idx >= els.length) { stop(); els.forEach(function (e) { e.classList.remove("now"); }); } }, 1400);
    });
    host.appendChild(h("div", { class: "wk wk-voice" }, [h("div", { class: "player" }, [btn, bars]), h("ul", { class: "vlines" }, els), h("p", { class: "note", text: "這裡用文字波形示範，不放真人聲音。成品＝這份講稿，自己念、錄下來。" })]));
    host._stop = stop;
  }

  /* ========== 3 一張圖看懂：五張方形圖卡，橫向滑 ========== */
  function info(host, c) {
    var P = pts(c), cards = [];
    cards.push(h("section", { class: "sq cover" }, [h("small", { text: "一張圖看懂" }), h("h3", { text: c.line || "（一句話）" })]));
    P.slice(0, 3).forEach(function (p, i) { cards.push(h("section", { class: "sq pt" }, [h("b", { class: "num", text: String(i + 1) }), h("p", { text: p.t }), srcLine(p.s)])); });
    cards.push(h("section", { class: "sq end" }, [h("small", { text: "資料來源" }), h("ul", {}, P.slice(0, 3).map(function (p) { return h("li", { text: p.s || "還不確定" }); })), h("small", { class: "aud", text: c.aud ? "給" + c.aud + "看" : "" })]));
    var track = h("div", { class: "track", tabindex: "0", role: "group", "aria-label": "五張圖卡，左右滑" }, cards);
    var pg = pager(cards.length, function (i) { var w = cards[0].offsetWidth + 10; track.scrollTo ? track.scrollTo({ left: i * w, behavior: "smooth" }) : (track.scrollLeft = i * w); });
    track.addEventListener("scroll", function () { var w = cards[0].offsetWidth + 10; var i = Math.round(track.scrollLeft / w); if (i !== pg.cur()) { /* 只同步圓點，不再捲動 */ var ds = pg.querySelectorAll(".dots i"); for (var j = 0; j < ds.length; j++) ds[j].className = j === i ? "on" : ""; } });
    host.appendChild(h("div", { class: "wk wk-info" }, [track, pg, h("p", { class: "note", text: "社群貼文的方形尺寸。每張只有一個重點。" })]));
  }

  /* ========== 4 小繪本：翻頁 ========== */
  function book(host, c) {
    var P = pts(c), pages = P.slice(0, 3).map(function (p, i) { return { d: DOODLES[(i * 2 + 1) % 6], t: p.t, s: p.s }; });
    var un = c.extra && c.extra.unsure;
    pages.push({ d: "book", t: c.line, s: "", end: un ? "還不確定：" + un : "" });
    var page = h("div", { class: "page" }), n = h("small", { class: "pn" });
    function show(i, dir) {
      var p = pages[i]; page.classList.remove("turn"); void page.offsetWidth; if (dir) page.classList.add("turn");
      clear(page); page.appendChild(svgEl(D[p.d], "art")); page.appendChild(h("p", { class: "cap", text: p.t }));
      if (p.s) page.appendChild(srcLine(p.s)); if (p.end) page.appendChild(h("small", { class: "unsure", text: p.end }));
      n.textContent = (i + 1) + " / " + pages.length;
    }
    var last = 0, pg = pager(pages.length, function (i) { show(i, i !== last); last = i; }, ["上一頁", "翻頁"]);
    show(0, false); pg.querySelector("button.ghost").disabled = true;
    host.appendChild(h("div", { class: "wk wk-book" }, [page, n, pg, h("p", { class: "note", text: "四格也可以：把每頁畫在 A4 紙上，折成小書。" })]));
  }

  /* ========== 5 地圖導覽：走到才看到 ========== */
  function map(host, c) {
    var P = pts(c).slice(0, 3), places = (c.extra && c.extra.places) || [];
    var xy = [[70, 190], [170, 110], [270, 60]], cur = -1;
    var s = '<svg viewBox="0 0 340 240" class="mapsvg" role="img" aria-label="示意地圖，三個點"><path d="M0 0h96q-26 40 4 80t-14 80 22 80H0z" fill="var(--sea)" opacity=".9"/><path d="M14 40q12-8 24 0t24 0" fill="none" stroke="var(--paper)" stroke-width="2" opacity=".6"/><path d="M14 120q12-8 24 0t24 0" fill="none" stroke="var(--paper)" stroke-width="2" opacity=".6"/>' +
      '<path d="M70 190 L170 110 L270 60" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="7 6"/></svg>';
    var stage = h("div", { class: "mapbox" });
    stage.innerHTML = s;
    var pins = P.map(function (p, i) {
      var b = h("button", { class: "pin", type: "button", "aria-label": "第 " + (i + 1) + " 站：" + (places[i] || "") , on: { click: function () { go(i); } } }, [h("b", { text: String(i + 1) }), h("span", { text: places[i] || "第 " + (i + 1) + " 站" })]);
      b.style.left = (xy[i][0] / 340 * 100) + "%"; b.style.top = (xy[i][1] / 240 * 100) + "%"; stage.appendChild(b); return b;
    });
    var me = h("span", { class: "me", "aria-hidden": "true", text: "▲" }); stage.appendChild(me);
    var story = h("div", { class: "story" });
    function go(i) {
      cur = i; pins.forEach(function (b, j) { b.classList.toggle("on", j === i); b.classList.toggle("seen", j < i); });
      me.style.left = (xy[i][0] / 340 * 100) + "%"; me.style.top = (xy[i][1] / 240 * 100 - 9) + "%";
      clear(story); story.appendChild(h("b", { text: (places[i] || "第 " + (i + 1) + " 站") })); story.appendChild(h("p", { text: P[i].t })); story.appendChild(srcLine(P[i].s));
      nextB.textContent = i === P.length - 1 ? "走完了，再走一次" : "往下一站走";
    }
    var nextB = h("button", { class: "sm", type: "button", text: "從第一站出發", on: { click: function () { go(cur >= P.length - 1 ? 0 : cur + 1); } } });
    story.appendChild(h("p", { class: "hint", text: "走到那一站，才看得到那一站的事。" }));
    host.appendChild(h("div", { class: "wk wk-map" }, [title(c), stage, story, nextB, h("p", { class: "note", text: "示意圖，不是實際位置。" })]));
  }

  /* ========== 6 小展覽：一面牆、一件展品、一張說明卡 ========== */
  function expo(host, c) {
    var P = pts(c).slice(0, 3), objs = (c.extra && c.extra.objs) || [], cur = 0;
    var art = h("div", { class: "frame" }), card = h("div", { class: "label" });
    var tabs = h("div", { class: "seg", role: "group", "aria-label": "換一件展品" }, P.map(function (p, i) {
      return h("button", { type: "button", "aria-pressed": i === 0 ? "true" : "false", text: "展品 " + (i + 1), on: { click: function () { show(i); } } });
    }));
    function show(i) {
      cur = i; Array.prototype.forEach.call(tabs.children, function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
      clear(art); art.appendChild(svgEl(D[objs[i] || DOODLES[(i * 2) % 6]], "obj"));
      clear(card); card.appendChild(h("small", { text: "展覽：" + (c.line || "") })); card.appendChild(h("b", { text: "展品 " + (i + 1) })); card.appendChild(h("p", { text: P[i].t })); card.appendChild(srcLine(P[i].s));
    }
    show(0);
    var wallEl = h("div", { class: "gallery" }, [h("div", { class: "wall" }, [art]), card]);
    host.appendChild(h("div", { class: "wk wk-expo" }, [wallEl, tabs, h("div", { class: "row" }, [printBtn(wallEl), h("small", { class: "hint", text: "說明卡可以印出來，擺在真的展品旁邊。" })])]));
  }

  /* ========== 7 拉一拉比比看 ========== */
  function slide(host, c) {
    var P = pts(c), L = (c.extra && c.extra.labels) || ["說法一", "說法二"], A = pt(c, 0), B = pt(c, 1), C = c.pts[2];
    var left = h("div", { class: "side a" }, [h("b", { text: L[0] }), h("p", { text: A.t }), srcLine(A.s)]);
    var right = h("div", { class: "side b" }, [h("b", { text: L[1] }), h("p", { text: B.t }), srcLine(B.s)]);
    var stage = h("div", { class: "pull" }, [left, right]);
    var rng = h("input", { type: "range", min: "0", max: "100", value: "50", "aria-label": "拉一拉，比較「" + L[0] + "」和「" + L[1] + "」" });
    function upd() { var v = Number(rng.value); left.style.flexGrow = String(20 + (100 - v)); right.style.flexGrow = String(20 + v); }
    rng.addEventListener("input", upd); upd();
    host.appendChild(h("div", { class: "wk wk-slide" }, [title(c), stage, h("div", { class: "rng" }, [h("span", { text: L[0] }), rng, h("span", { text: L[1] })]),
      C ? h("p", { class: "extra", text: "再補一句：" + C.t }) : null, C ? srcLine(C.s) : null, h("p", { class: "note", text: "兩邊都要講得通。拉到中間，兩邊一樣清楚。" })]));
  }

  /* ========== 8 做選擇（唯一像遊戲的） ========== */
  function pick(host, c) {
    var people = c.extra && c.extra.people;
    if (people) return pickPeople(host, c, people);
    var P = pts(c).slice(0, 3), chosen = -1;
    var out = h("div", { class: "result" }, [h("p", { class: "hint", text: "選一個，看會看到什麼。" })]);
    var btns = P.map(function (p, i) {
      return h("button", { class: "opt", type: "button", "aria-pressed": "false", on: { click: function () {
        chosen = i; btns.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
        clear(out); out.appendChild(h("b", { text: "你選了第 " + (i + 1) + " 個" })); out.appendChild(h("p", { text: p.t })); out.appendChild(srcLine(p.s));
        var rest = P.filter(function (_, j) { return j !== i; }); if (rest.length) out.appendChild(h("small", { class: "hint", text: "沒選的還有 " + rest.length + " 個：" + rest.map(function (r) { return TC.cut(r.t, 14); }).join("；") }));
      } } }, [h("b", { text: String(i + 1) }), h("span", { text: TC.cut(p.t, 22) })]);
    });
    host.appendChild(h("div", { class: "wk wk-pick" }, [title(c), h("div", { class: "opts" }, btns), out, h("p", { class: "note", text: "這一種比較像遊戲：有選擇，也有看到後果。" })]));
  }
  function pickPeople(host, c, people) {
    var order = people.map(function (_, i) { return i; }), pos = 0, score = { ok: 0, n: 0 };
    var card = h("div", { class: "idcard" }), res = h("div", { class: "result" }), tally = h("small", { class: "tally", text: "" });
    var yes = h("button", { class: "opt yes", type: "button", text: "有資格" }), no = h("button", { class: "opt no", type: "button", text: "沒有資格" }), nxt = h("button", { class: "sm", type: "button", text: "抽下一位" });
    function draw() {
      var p = people[order[pos % order.length]]; clear(res); res.appendChild(h("p", { class: "hint", text: "他在 1935 年，可以參加嗎？" }));
      clear(card); card.appendChild(h("b", { text: p.who })); card.appendChild(h("small", { text: "（虛構人物）年繳稅 " + p.tax + " 圓｜住了 " + p.months + " 個月" }));
      yes.disabled = no.disabled = false; nxt.hidden = true; card.dataset.i = String(order[pos % order.length]);
    }
    function answer(say) {
      var p = people[Number(card.dataset.i)]; var right = say === p.ok; score.n++; if (right) score.ok++;
      clear(res); res.appendChild(h("b", { class: right ? "good" : "bad", text: (right ? "答對了" : "再看一次") + "：" + (p.ok ? "他有資格" : "他沒有資格") }));
      res.appendChild(h("p", { text: p.ok ? "年齡、性別、居住、年繳稅都對得上。" : p.why + "。" }));
      res.appendChild(srcLine("學長姐報告速記；報導寫法不一，法規原文未讀")); yes.disabled = no.disabled = true; nxt.hidden = false; tally.textContent = "答對 " + score.ok + " / " + score.n;
    }
    yes.addEventListener("click", function () { answer(true); }); no.addEventListener("click", function () { answer(false); });
    nxt.addEventListener("click", function () { pos++; draw(); });
    var rules = h("p", { class: "rules", text: "規則：" + pts(c).map(function (p) { return p.t; }).join("；") });
    host.appendChild(h("div", { class: "wk wk-pick" }, [title(c), card, h("div", { class: "opts two" }, [yes, no]), res, nxt, tally, rules, h("p", { class: "note", text: "這一種比較像遊戲：抽一個人，自己猜，再核對規則。" })]));
    draw();
  }

  /* ========== 9 寫給管這件事的人 ========== */
  function letter(host, c) {
    var P = pts(c), body = h("article", { class: "paperl" }, [
      h("small", { class: "to", text: "給處理這件事的人：" }), h("h3", { text: c.line || "（想請你們做的一件事）" }), h("p", { class: "lead", text: "我們有三個理由：" }),
      h("ol", {}, P.slice(0, 3).map(function (p) { return h("li", {}, [h("span", { text: p.t }), srcLine(p.s)]); })), h("p", { class: "sign", text: c.aud ? "一組想了很久的同學　敬上（給" + c.aud + "也看看）" : "一組想了很久的同學　敬上" })]);
    host.appendChild(h("div", { class: "wk wk-letter" }, [body, h("div", { class: "row" }, [printBtn(body), h("small", { class: "hint", text: "不一定要寄出，印出來貼牆上也算。" })])]));
  }

  var R = { video: video, voice: voice, info: info, book: book, map: map, expo: expo, slide: slide, pick: pick, letter: letter };
  var live = [];
  var K = {
    ICON: ICON, D: D,
    stopAll: function () { live.forEach(function (x) { if (x._stop) { try { x._stop(); } catch (e) {} x._stop = null; } }); live = []; },
    mount: function (host, kind, content) {
      if (host._stop) { try { host._stop(); } catch (e) {} host._stop = null; }
      clear(host); if (live.indexOf(host) < 0) live.push(host);
      var fn = R[kind]; if (!fn) { host.appendChild(h("p", { class: "hint", text: "先選一種樣子。" })); return; }
      if (!content.pts || !content.pts.length) content = { line: content.line, aud: content.aud, extra: content.extra, pts: [{ t: "（還沒寫重點）", s: "" }] };
      fn(host, content);
    },
    h: h, clear: clear
  };
  root.TCK = K;
})(window);
