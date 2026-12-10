/* 學生頁（黑客松版）：選組 → 1 構想 → 2 製作 → 3 發表。隨時可開「指令」「成就」「問助教」。 */
(function () {
  "use strict";
  var TC = window.TC, P = window.TCP, K = window.TCK, ST = window.TCStore, h = K.h, clear = K.clear;
  var $ = function (id) { return document.getElementById(id); };
  var DOC = null, G = 0, step = 0, sub = "a", viewG = 0, sheet = "", openKind = "", had = null;
  var KEYME = "tc3me:" + (ST.demo ? "demo" : ST.sess);
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function docKey(g) { return "tc3doc:" + (ST.demo ? "demo" : ST.sess) + ":" + g; }
  var V = "202612092310";

  /* ---------- 存檔與成就提示 ---------- */
  var saveT = null;
  function save(now) {
    DOC.t = Date.now(); lsSet(docKey(G), JSON.stringify(DOC));
    clearTimeout(saveT); if (now) ST.saveGroup(G, DOC); else saveT = setTimeout(function () { ST.saveGroup(G, DOC); }, 500);
    checkBadges();
  }
  function checkBadges() {
    var now = {}, fresh = [];
    TC.badges(DOC).forEach(function (b) { if (b.got) { now[b.id] = 1; if (had && !had[b.id]) fresh.push(b); } });
    had = now;
    if (fresh.length) toast("得到成就：" + fresh.map(function (b) { return b.icon + " " + b.name; }).join("、"));
    var c = $("bcount"); if (c) c.textContent = "🏅 " + TC.badgeCount(DOC);
  }
  var toastT = null;
  function toast(t) { var e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { e.hidden = true; }, 3200); }
  function loadDoc(g) {
    var s = lsGet(docKey(g)), d = null; try { d = s ? JSON.parse(s) : null; } catch (e) {}
    var remote = ST.mine(g); if (!d || (remote && (remote.t || 0) > (d.t || 0))) d = remote || d;
    d = TC.normalize(d || TC.newDoc(g)); d.g = g;
    if (remote && remote.reacts) d.reacts = remote.reacts;
    return d;
  }

  /* ---------- 90 分鐘計時（只在這台裝置） ---------- */
  function clk() { var c = null; try { c = JSON.parse(lsGet("tc3clk") || "null"); } catch (e) {} return c || { run: 0, acc: 0 }; }
  /* 計時＝從這位同學通過入口（登入）那一刻起算，不能暫停 */
  function used() { var t = ST.loginAt ? ST.loginAt() : 0; return t ? Math.max(0, (Date.now() - t) / 1000) : 0; }
  function clockToggle() { var t = ST.loginAt ? ST.loginAt() : 0; toast(t ? "從你 " + hm(t) + " 登入開始算，建議 90 分鐘內走完三關。" : "登入後開始計時。"); }
  function clockReset() { lsSet("tc3clk", JSON.stringify({ run: 0, acc: 0 })); clockPaint(); }
  function clockText() {
    var u = used(); if (!u) return "⏱ 登入後計時";
    var m = Math.floor(u / 60), s = Math.floor(u % 60);
    return "⏱ 已進來 " + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function pace() { var u = used() / 60; if (!u) return ""; return u < 30 ? "現在應該在：1 構想" : u < 65 ? "現在應該在：2 製作" : u < 90 ? "現在應該在：3 發表" : "時間到：把現在的版本放上牆"; }
  function clockPaint() { var b = $("clock"); if (b) b.textContent = clockText(); var p = $("pace"); if (p) p.textContent = pace(); }
  setInterval(clockPaint, 1000);

  /* ---------- 一鍵複製 ---------- */
  function sel(el) { try { var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {} }
  function copyText(text, ok, fail) {
    function old() { var t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;left:-999px;top:0"; document.body.appendChild(t); t.select(); var r = false; try { r = document.execCommand("copy"); } catch (e) {} document.body.removeChild(t); r ? ok() : fail(); }
    try { navigator.clipboard.writeText(text).then(ok, old); } catch (e) { old(); }
  }
  var TOOL = { nb: { tag: "貼到 NotebookLM", url: "https://notebooklm.google.com/" }, gm: { tag: "貼到 Gemini", url: "https://gemini.google.com/" }, check: { tag: "貼到 Gemini 或 NotebookLM", url: "https://gemini.google.com/" } };
  function copyCard(o) {
    /* o: { id, name, tool, get: ()->text, flag } */
    var pre = h("pre", { class: "ptext", text: o.get() });
    var btn = h("button", { class: "cp-btn", type: "button", text: "複製" + (o.short || "") });
    btn.addEventListener("click", function () {
      var t = o.get(); pre.textContent = t;
      copyText(t, function () { mylog("複製指令：" + o.name); btn.textContent = "✓ 已複製，貼過去"; if (o.flag) { DOC.used[o.flag] = true; save(); } setTimeout(function () { btn.textContent = "複製" + (o.short || ""); }, 2200); },
        function () { box.open = true; sel(pre); btn.textContent = "已選起來，請長按複製"; });
    });
    var box = h("details", { class: "pbox" }, [h("summary", { text: "看全文（" + o.get().length + " 字）" }), pre]);
    box.addEventListener("toggle", function () { if (box.open) pre.textContent = o.get(); });
    var t0 = o.get(), prev = h("p", { class: "pprev", text: t0.length > 110 ? t0.slice(0, 110) + "…" : t0 });
    box.addEventListener("toggle", function () { prev.hidden = box.open; });
    return h("div", { class: "pcard tool-" + o.tool, "data-p": o.id }, [h("div", { class: "phd" }, [h("b", { text: o.name }), h("small", { text: TOOL[o.tool].tag })]), prev, btn, box]);
  }
  function libCard(g, it) { return copyCard({ id: it.id, name: it.name, tool: g.tool, flag: g.tool === "nb" ? "nb" : g.tool === "check" ? "check" : "gm", get: function () { return P.render(it, DOC); } }); }
  function group(id) { return P.GROUPS.filter(function (g) { return g.id === id; })[0]; }
  function groupBox(id, openIt) {
    var g = group(id), box = h("details", { class: "grp" }, [h("summary", {}, [h("b", { text: g.name }), h("small", { text: g.items.length + " 則" })])]), inner = h("div", { class: "grp-in" });
    box.appendChild(inner);
    function fill() { if (inner.childNodes.length) return; inner.appendChild(h("p", { class: "hint", text: g.where })); g.items.forEach(function (it) { inner.appendChild(libCard(g, it)); }); }
    box.addEventListener("toggle", function () { if (box.open) fill(); });
    if (openIt) { box.open = true; fill(); }
    return box;
  }
  function openLink(tool, label) { return h("a", { class: "go", href: TOOL[tool].url, target: "_blank", rel: "noopener noreferrer", text: label + " ↗" }); }
  function howto(list) { return h("ol", { class: "how" }, list.map(function (t) { return h("li", { text: t }); })); }
  function noai(t) { return h("details", { class: "noai" }, [h("summary", { text: "不登入、不用 AI 怎麼做" }), h("p", { text: t })]); }
  function video(file, label) {
    var d = h("details", { class: "vid" }, [h("summary", { text: "▶ 看操作示範：" + label })]);
    d.addEventListener("toggle", function () { if (d.open && !d.querySelector("video")) d.appendChild(h("video", { src: "video/" + file + ".mp4?v=" + V, poster: "video/" + file + ".jpg?v=" + V, controls: "", muted: "", playsinline: "", preload: "metadata" })); });
    return d;
  }
  /* 每關分兩群：上面是要做的事；示範影片、備案、不用 AI 的做法收在下方「需要時再打開」 */
  function isAid(k) { return k && k.classList && (k.classList.contains("vid") || k.classList.contains("noai") || k.classList.contains("alt")); }
  function mission(code, title, mins, kids) {
    kids = kids.filter(Boolean); var main = kids.filter(function (k) { return !isAid(k); }), aid = kids.filter(isAid);
    var body = [h("div", { class: "mis-hd" }, [h("span", { class: "code", text: code }), h("h2", { text: title }), h("small", { text: "約 " + mins + " 分" })])].concat(main);
    if (aid.length) body.push(h("div", { class: "aid" }, [h("div", { class: "aid-hd", text: "需要時再打開" })].concat(aid)));
    return h("section", { class: "mis", id: "m" + code }, body);
  }

  /* ---------- 頂列 ---------- */
  function renderTop() {
    var top = $("top"); clear(top);
    var row = h("div", { class: "trow" }, [h("span", { class: "brand", text: "海報變作品" }),
      h("button", { class: "gchip", id: "clock", type: "button", text: clockText(), "aria-label": "從登入開始累計的時間", on: { click: clockToggle } }),
      G ? h("button", { class: "gchip", type: "button", text: (G <= 15 ? "第" + G + "組" : "個人") + (ST.nick && ST.nick() ? "・" + ST.nick() : ""), "aria-label": "換組", on: { click: function () { step = 0; sheet = ""; render(); } } }) : null]);
    top.appendChild(row);
    if (step >= 1) {
      var ul = h("ol", { class: "acts" });
      TC.STEPS.forEach(function (s) { ul.appendChild(h("li", {}, [h("button", { type: "button", class: s.n === step ? "now" : "", "aria-current": s.n === step ? "step" : false, on: { click: function () { go(s.n); } } }, [h("b", { text: s.n + " " + s.t }), h("small", { text: s.mins + " 分" })])])); });
      top.appendChild(ul); top.appendChild(h("small", { class: "pace", id: "pace", text: pace() }));
    }
  }

  /* ---------- 0 選組 ---------- */
  var HERO = '<svg class="hero" viewBox="0 0 360 120" role="img" aria-label="紙本海報變成手機上的作品"><rect width="360" height="120" fill="var(--salt)"/><g transform="rotate(-5 70 60)"><rect x="30" y="16" width="84" height="88" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.5"/><rect x="42" y="26" width="60" height="8" fill="var(--brick)"/><rect x="42" y="40" width="60" height="26" fill="var(--sun)"/><path d="M42 76h60M42 84h60M42 92h36" stroke="var(--muted)" stroke-width="3"/></g><path d="M132 62q46-30 92 0" fill="none" stroke="var(--ink)" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/><path d="M220 54l9 9-12 5" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/><g transform="rotate(4 280 60)"><rect x="242" y="8" width="78" height="104" rx="12" fill="var(--ink)"/><rect x="248" y="18" width="66" height="84" rx="4" fill="var(--paper)"/><circle cx="281" cy="46" r="14" fill="var(--brick)"/><path d="M276 39v14l12-7z" fill="var(--brick-ink)"/><rect x="256" y="70" width="50" height="5" fill="var(--sea)"/><rect x="256" y="82" width="36" height="5" fill="var(--line)"/></g></svg>';
  function viewJoin(v) {
    var hero = h("div"); hero.innerHTML = HERO; v.appendChild(hero.firstChild);
    v.appendChild(h("p", { class: "motto", text: "把自己的探究，轉成別人看得懂、也喜歡看的作品。" }));
    var iv = h("details", { class: "vid intro" }, [h("summary", { text: "▶ 先看：什麼是資訊視覺化（1 分 48 秒，有聲音）" })]);
    iv.addEventListener("toggle", function () { if (iv.open && !iv.querySelector("video")) { iv.appendChild(h("video", { src: "video/infovis.mp4?v=" + V, poster: "video/infovis.jpg?v=" + V, controls: "", playsinline: "", preload: "metadata" })); mylog("看了：什麼是資訊視覺化"); } });
    v.appendChild(iv);
    v.appendChild(h("h1", { class: "lead", text: "你們是第幾組？" }));
    var j = h("div", { class: "join" });
    for (var i = 1; i <= 15; i++) (function (g) { j.appendChild(h("button", { type: "button", text: String(g), "aria-label": "第 " + g + " 組", on: { click: function () { pickGroup(g); } } })); })(i);
    v.appendChild(j);
    v.appendChild(h("button", { class: "ghost solo", type: "button", text: "不分組，自己做", on: { click: pickSolo } }));
    v.appendChild(h("div", { class: "plan" }, [h("b", { text: "90 分鐘黑客松" }),
      h("ol", {}, [h("li", { text: "構想（30 分）：挑樣子、問自己的資料、搬三樣東西" }), h("li", { text: "製作（35 分）：組指令、改指令、自己寫指令" }), h("li", { text: "發表（25 分）：挑毛病、看別組、改一處、上台一分鐘" })]),
      h("p", { class: "hint", text: "一路收集 15 個成就。大部分不用 AI 也拿得到。" })]));
    v.appendChild(video("v1_overview", "整個流程怎麼走"));
    v.appendChild(accountBox());
    var q = location.search;
    v.appendChild(h("nav", { class: "foot", "aria-label": "其他頁面" }, [h("a", { href: "wall.html" + q, text: "作品牆" }), h("a", { href: "slides.html" + q, text: "簡報" }), h("a", { href: "library.html" + q, text: "延伸閱讀" }), h("a", { href: "paper.html", text: "紙本版" })]));
  }
  function accountBox() {
    return h("details", { class: "acct" }, [h("summary", { text: "帳號打得開嗎？（先看這裡）" }),
      h("ul", {}, [
        h("li", { text: "Gemini：個人帳號要滿 13 歲；學校帳號要學校有開放才能用。" }),
        h("li", { text: "家長用 Family Link 管理的帳號，Gemini 網頁版可能打不開。" }),
        h("li", { text: "NotebookLM（畫面上可能叫 Gemini Notebook）：要用已確認年齡的 Google 帳號。" }),
        h("li", { text: "找不到「資訊圖表」「簡報」按鈕也沒關係，今天用不到。" }),
        h("li", { text: "打不開就跟同組共看一台，或走「不用 AI」那條路。不要借別人的帳號，也不要改自己的生日。" })]),
      altAI(),
      h("p", { class: "warn", text: "貼進 AI 之前，先把姓名、電話、受訪者全名拿掉；有人臉的照片也先別傳。" })]);
  }
  /* Gemini 登不進去時的替代：ChatGPT 免費版、Claude 免費版 */
  function altAI() {
    return h("details", { class: "acct alt" }, [h("summary", { text: "Gemini 登不進去？改用 ChatGPT 或 Claude 免費版" }),
      h("p", { text: "這份學習單的指令都是一般文字，貼到別的 AI 也能用。挑一個你的帳號打得開的：" }),
      h("ul", {}, [
        h("li", {}, [h("b", { text: "ChatGPT 免費版（chatgpt.com）" }), h("span", { text: "：滿 13 歲可以用，未滿 18 歲要家長同意。不登入也能聊天；登入後才比較能用到「畫布（Canvas）」這類做作品的功能。要它做網頁時，在指令最後加一句「請寫成一個網頁，用畫布顯示」。" })]),
        h("li", {}, [h("b", { text: "Claude 免費版（claude.ai）" }), h("span", { text: "：要滿 18 歲才能註冊。大部分高中生不能用；滿 18 歲的同學或老師可以用。貼上指令後，它常會在右邊直接做出可以看的作品。" })]),
        h("li", { text: "NotebookLM 的工作（問自己的資料）換成 ChatGPT 或 Claude 時：把你們的資料文字直接貼在指令下面，並加一句「只能用我貼的資料回答，找不到就說找不到」。" }),
        h("li", { text: "換了 AI，三個打勾照樣要做：每個重點有出處、沒有多出來的事、沒有假圖假引言。" })]),
      h("p", { class: "warn", text: "一樣不要貼姓名、電話、受訪者全名；不要借別人的帳號，也不要改生日。三個都打不開就走「不用 AI」或紙本版。" }),
      h("p", {}, [h("a", { class: "go", href: "https://chatgpt.com/", target: "_blank", rel: "noopener noreferrer", text: "開 ChatGPT ↗" }), " ", h("a", { class: "go", href: "https://claude.ai/", target: "_blank", rel: "noopener noreferrer", text: "開 Claude ↗" })])]);
  }
  function pickSolo() {
    var mine = Number(lsGet(KEYME)); if (mine >= 16 && mine <= 99) return pickGroup(mine);
    var used = {}; Object.keys(ST.all().groups || {}).forEach(function (k) { used[k] = 1; });
    var start = 16 + Math.floor(Math.random() * 84), g = 0;
    for (var i = 0; i < 84; i++) { var c = 16 + (start - 16 + i) % 84; if (!used[c]) { g = c; break; } }
    if (!g) { toast("個人位置滿了，請先選一組。"); return; } pickGroup(g);
  }
  function pickGroup(g) { if (Number(lsGet(KEYME)) !== g) setTimeout(function () { mylog(g <= 15 ? "加入第 " + g + " 組" : "不分組，自己做"); }, 0); pickGroup0(g); }
  function pickGroup0(g) { G = g; lsSet(KEYME, String(g)); DOC = loadDoc(g); had = null; checkBadges(); step = DOC.posted ? 3 : Math.max(1, DOC.step); sub = DOC.posted ? "b" : "a"; openKind = ""; render(); window.scrollTo(0, 0); }

  /* ---------- 三格 ---------- */
  function buildCells(onChange) {
    var box = h("div", { class: "cells" });
    function field(el, set) { el.addEventListener("input", function () { set(el.value); changed(); }); return el; }
    var line = h("textarea", { rows: "2", maxlength: String(TC.LIM.line), placeholder: "十秒內講得完的一句", "aria-label": "最想讓人記得的一句" }); line.value = DOC.line;
    box.appendChild(h("div", { class: "cell" }, [h("span", { class: "lab", text: "最想讓人記得的一句" }), field(line, function (x) { DOC.line = x; })]));
    var pc = h("div", { class: "cell" }, [h("span", { class: "lab", text: "從海報來的重點" }), h("small", { class: "help", text: "至少 1 個，寫了重點就要寫出處。" })]);
    DOC.pts.forEach(function (p, i) {
      var t = h("input", { type: "text", maxlength: String(TC.LIM.pt), "aria-label": "重點 " + (i + 1), placeholder: i === 0 ? "海報上最重要的一件事" : "（可以先空著）" }); t.value = p.t;
      var s = h("input", { type: "text", maxlength: String(TC.LIM.src), "aria-label": "重點 " + (i + 1) + " 的出處", placeholder: "出處：書名、網站，或「還不確定」" }); s.value = p.s;
      pc.appendChild(h("div", { class: "ptrow" }, [h("span", { class: "n", text: "重點 " + (i + 1) }), field(t, function (x) { DOC.pts[i].t = x; }), field(s, function (x) { DOC.pts[i].s = x; })]));
    });
    box.appendChild(pc);
    var seg = h("div", { class: "seg", role: "group", "aria-label": "給誰看" });
    TC.AUD.forEach(function (a) { seg.appendChild(h("button", { type: "button", text: a, "aria-pressed": DOC.aud === a ? "true" : "false", on: { click: function () { DOC.aud = a; Array.prototype.forEach.call(seg.children, function (b) { b.setAttribute("aria-pressed", b.textContent === a ? "true" : "false"); }); changed(); } } })); });
    box.appendChild(h("div", { class: "cell" }, [h("span", { class: "lab", text: "給誰看" }), seg]));
    var un = h("input", { type: "text", maxlength: String(TC.LIM.unsure), "aria-label": "還不確定的一件事", placeholder: "例如：這個數字只看到一個網站寫" }); un.value = DOC.unsure;
    box.appendChild(h("div", { class: "cell" }, [h("span", { class: "lab", text: "還不確定的一件事" }), field(un, function (x) { DOC.unsure = x; })]));
    var miss = h("div", { class: "miss", hidden: true }); box.appendChild(miss);
    function showMiss() { var g = TC.gaps(DOC).filter(function (x) { return x !== "樣子"; }); miss.hidden = !g.length; miss.textContent = g.length ? "還缺：" + g.join("、") : ""; }
    function changed() { save(); showMiss(); renderBar(); if (onChange) onChange(); }
    showMiss();
    return box;
  }

  /* ---------- 1 想 ---------- */
  function viewThink(v) {
    v.appendChild(h("h1", { class: "lead", text: "第 1 關：想點子" }));
    var kinds = h("div", { class: "kwrap" });
    TC.FAMS.forEach(function (f) {
      var col = "var(--fam-" + f.id + ")", fam = h("div", { class: "fam", text: f.name }); fam.style.setProperty("--c", col); kinds.appendChild(fam);
      var ul = h("ul", { class: "kinds" });
      f.kinds.forEach(function (id) {
        var k = TC.KINDS[id], li = h("li", { class: "kind" + (DOC.kind === id ? " chosen" : ""), "data-k": id }); li.style.setProperty("--c", col);
        li.appendChild(h("button", { class: "head", type: "button", "aria-expanded": "false", on: { click: function () { toggleKind(id); } } }, [h("span", { class: "ico", innerHTML: K.ICON[id] }), h("span", { class: "nm" }, [h("b", { text: k.name }), h("span", { text: "適合：" + k.from }), h("span", { text: "約 " + k.mins + " 分" })])]));
        ul.appendChild(li);
      });
      kinds.appendChild(ul);
    });
    v.appendChild(mission("1A", "逛樣子，挑一種", 8, [h("p", { class: "task", text: "點開至少 3 種小作品玩玩看，再按「就用這種」。" }), h("a", { class: "go", href: "slides.html" + location.search, target: "_blank", rel: "noopener", text: "簡報 ↗" }), kinds]));
    v.appendChild(mission("1B", "問自己的資料", 12, [
      h("p", { class: "task", text: "把海報文字或報告放進 NotebookLM，挑一則指令問它。回答旁邊的小數字點下去，回原文對一下。" }),
      howto(["打開 NotebookLM，建立一本新的筆記本。", "在「來源」貼上文字，或上傳你們自己的報告檔。", "按下面的「複製」，貼到對話框送出。", "點回答旁的引用數字，看原文是不是真的這樣寫。", "想看整體架構可以點「心智圖」；想用聽的可以做「語音摘要」。沒看到按鈕就跳過。"]),
      openLink("nb", "開 NotebookLM"), h("a", { class: "go", href: "library.html" + location.search, target: "_blank", rel: "noopener", text: "看範例：運河文獻做成語音、簡報、資訊圖 ↗" }), video("v2_copy", "複製指令、貼過去"), groupBox("nb"), groupBox("idea"),
      noai("組員一人念海報，一人當第一次聽到的人，問三個問題。答不出來的，就是「還不確定」。")]));
    v.appendChild(mission("1C", "搬三樣東西過來", 10, [h("p", { class: "task", text: "AI 的回答只是參考。填你們自己決定的內容。" }), photoCell(), buildCells(),
      h("button", { class: "linkb", type: "button", text: "隨機抽一個範例", on: { click: function () { var s = TC.randomSample(DOC.kind || "info", DOC.line); if (DOC.line && DOC.line !== lastSample && !window.__tcForce) { toast("你們已經寫了內容；要換成範例，先清空「一句話」。"); return; } lastSample = s.line; mylog("抽範例：" + s.line); toast("範例：" + s.line + "（再按一次換一個）"); DOC.kind = DOC.kind || "info"; DOC.line = s.line; DOC.aud = s.aud; DOC.pts = s.pts.map(function (p) { return { t: p.t, s: p.s }; }); save(); render(); } } })]));
  }
  function toggleKind(id) {
    openKind = openKind === id ? "" : id;
    if (openKind) { DOC.seen[id] = true; save(); }
    Array.prototype.forEach.call(document.querySelectorAll(".kind"), function (li) {
      var k = li.getAttribute("data-k"), on = k === openKind, b = li.querySelector(".body");
      if (b) { if (b._host && b._host._stop) b._host._stop(); li.removeChild(b); }
      li.classList.toggle("open", on); li.classList.toggle("chosen", DOC.kind === k); li.querySelector("button.head").setAttribute("aria-expanded", on ? "true" : "false");
      if (on) {
        var wh = h("div"), use = h("button", { class: "use", type: "button", text: DOC.kind === k ? "✓ 就用這種" : "就用這種", on: { click: function () { DOC.kind = k; save(); use.textContent = "✓ 就用這種"; Array.prototype.forEach.call(document.querySelectorAll(".kind"), function (x) { x.classList.toggle("chosen", x.getAttribute("data-k") === k); }); renderBar(); } } });
        var mg = video("kind_" + k, ""); mg.querySelector("summary").textContent = "▶ 30 秒看懂「" + TC.KINDS[k].name + "」（有聲音）"; var body = h("div", { class: "body" }, [mg, wh, use]); body._host = wh; li.appendChild(body); K.mount(wh, k, TC.sampleContent(k));
      }
    });
    var o = document.querySelector(".kind.open"); if (o) o.scrollIntoView({ block: "nearest" });
  }
  function rerenderKeep() { if (document.activeElement && document.activeElement.matches("textarea,input")) return; var y = window.scrollY; render(); window.scrollTo(0, y); }
  function photoCell() {
    if (ST.photoLoad) ST.photoLoad(G, false, rerenderKeep); var photo = ST.photo(G), file = h("input", { type: "file", accept: "image/*", class: "sr", "aria-label": "拍海報或作品" });
    file.addEventListener("change", function () { shrink(file.files && file.files[0], function (data) { if (data) { ST.photo(G, data); render(); } else toast("這張照片放不進來，換一張。"); }); });
    return h("div", { class: "cell" }, [h("span", { class: "lab", text: "海報照片（可以不放；同組和作品牆都看得到）" }), h("div", { class: "photo" }, [photo ? h("img", { src: photo, alt: "海報照片" }) : null,
      h("button", { class: "ghost sm", type: "button", text: photo ? "換一張" : "拍海報貼上", on: { click: function () { file.click(); } } }),
      photo ? h("button", { class: "ghost sm", type: "button", text: "拿掉", on: { click: function () { ST.photo(G, ""); render(); } } }) : null]), file, h("small", { class: "help", text: "拍海報就好，別讓同學入鏡。" })]);
  }
  function shrink(f, cb) {
    if (!f) return cb(""); var r = new FileReader();
    r.onload = function () { var im = new Image(); im.onload = function () { var m = Math.min(1, 800 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * m); c.height = Math.round(im.height * m); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); var q = .72, d = c.toDataURL("image/jpeg", q); while (d.length * .75 > 200 * 1024 && q > .2) { q -= .1; d = c.toDataURL("image/jpeg", q); } cb(d.length * .75 > 200 * 1024 ? "" : d); }; im.onerror = function () { cb(""); }; im.src = r.result; };
    r.onerror = function () { cb(""); }; r.readAsDataURL(f);
  }

  /* ---------- 2 做 ---------- */
  function mountWork(host, d) {
    if (d.use === "html" && d.html) { if (host._stop) { host._stop(); host._stop = null; } clear(host); var f = h("iframe", { sandbox: "allow-scripts", title: "貼回來的版本", class: "gfr" }); f.srcdoc = d.html; host.appendChild(f); return; }
    K.mount(host, d.kind, TC.content(d));
  }
  function viewMake(v) {
    v.appendChild(h("h1", { class: "lead", text: "第 2 關：動手做" }));
    var miss = TC.gaps(DOC);
    if (miss.length) { v.appendChild(h("div", { class: "miss", text: "先回第 1 關補：" + miss.join("、") })); v.appendChild(h("button", { class: "ghost", type: "button", text: "回第 1 關", on: { click: function () { go(1); } } })); return; }
    var host = h("div", { class: "workhost" }), live = function () { mountWork(host, DOC); refresh(); };
    var edit = h("details", { class: "grp" }, [h("summary", {}, [h("b", { text: "改字（作品馬上變）" })]), buildCells(live)]);
    v.appendChild(mission("2A", "第一版：馬上看到", 3, [h("div", { class: "stage" }, [h("span", { class: "tag", text: "你們的作品" }), host]), edit]));
    mountWork(host, DOC);

    /* 積木台 */
    var tower = h("div", { class: "tower", "aria-live": "polite" }), asm = copyCard({ id: "blk", name: "組好的指令", tool: "gm", flag: "blk", short: "組好的指令", get: function () { return TC.safe(P.assemble(DOC)); } });
    var slots = h("div", { class: "slots" });
    P.SLOTS.forEach(function (s) {
      var row = h("div", { class: "chips", role: "group", "aria-label": s.name });
      s.opts.forEach(function (o) { row.appendChild(h("button", { type: "button", text: o[0], "aria-pressed": DOC.blk[s.id] === o[0] ? "true" : "false", on: { click: function () { DOC.blk[s.id] = DOC.blk[s.id] === o[0] ? "" : o[0]; Array.prototype.forEach.call(row.children, function (b) { b.setAttribute("aria-pressed", b.textContent === DOC.blk[s.id] ? "true" : "false"); }); save(); refresh(); } } })); });
      var box = h("div", { class: "slot" }, [h("b", { text: s.name }), row]); box.style.setProperty("--k", s.color); slots.appendChild(box);
    });
    var own = h("input", { type: "text", maxlength: "200", "aria-label": "自己做一塊積木", placeholder: "自己做一塊：例如「開頭先放一個問題」" }); own.value = DOC.blk.own || "";
    own.addEventListener("input", function () { DOC.blk.own = own.value; save(); refresh(); });
    var ownBox = h("div", { class: "slot" }, [h("b", { text: "自己做一塊" }), own]); ownBox.style.setProperty("--k", "#b43c26"); slots.appendChild(ownBox);
    function refresh() {
      clear(tower);
      var base = [["樣子", TC.KINDS[DOC.kind].name, "#6a5a45"], ["材料", "一句話＋重點＋出處", "#6a5a45"]];
      P.SLOTS.forEach(function (s) { if (DOC.blk[s.id]) base.push([s.name, DOC.blk[s.id], s.color]); });
      if (TC.trim(DOC.blk.own)) base.push(["自己的", DOC.blk.own, "#b43c26"]);
      base.push(["守則", "不加沒給的事", "#566468"]);
      base.forEach(function (b) { var e = h("div", { class: "slab" }, [h("small", { text: b[0] }), h("span", { text: b[1] })]); e.style.setProperty("--k", b[2]); tower.appendChild(e); });
      var pre = asm.querySelector(".ptext"); pre.textContent = TC.safe(P.assemble(DOC)); asm.querySelector("summary").textContent = "看全文（" + pre.textContent.length + " 字）";
    }
    refresh();
    v.appendChild(mission("2B", "積木組指令", 10, [h("p", { class: "task", text: "一類挑一塊，疊成你們的指令。換一塊，做出來就不一樣。" }), slots, tower, asm,
      howto(["打開 Gemini，在輸入框下方按「＋」（新增檔案），選 Canvas。", "貼上指令，送出，等預覽出現。", "做出來後，直接在預覽上點點看。"]),
      openLink("gm", "開 Gemini"), altAI(), video("v3_blocks", "用積木組指令"),
      noai("把積木唸出來，在紙上畫三格草圖。上面已經做好的那一版，一樣可以上牆。")]));

    /* 自己寫 */
    var mine = h("textarea", { rows: "5", maxlength: String(TC.LIM.own), "aria-label": "自己寫的指令", placeholder: "我們要給＿＿看。請幫我＿＿。不要＿＿。做好的標準是＿＿。" }); mine.value = DOC.mine;
    var chk = h("ul", { class: "four", "aria-live": "polite" });
    function paint() { clear(chk); TC.mineCheck(DOC.mine).forEach(function (c) { chk.appendChild(h("li", { class: c.ok ? "ok" : "" , text: (c.ok ? "✓ " : "○ ") + c.name })); }); }
    mine.addEventListener("input", function () { DOC.mine = mine.value; save(); paint(); }); paint();
    var starters = h("div", { class: "chips" }, P.STARTERS.map(function (s) { return h("button", { type: "button", text: "套用：" + s[0], on: { click: function () { if (TC.trim(mine.value)) { toast("框裡已經有字。清空後再套用。"); return; } mine.value = s[1]; DOC.mine = s[1].replace(/（[^）]*）/g, ""); toast("把括號換成你們的字。"); mine.focus(); } } }); }));
    var mineCopy = copyCard({ id: "mine", name: "我們自己的指令（附材料）", tool: "gm", flag: "mine", get: function () { return TC.safe((TC.trim(DOC.mine) || "（先在上面寫你們的指令）") + "\n\n" + P.pack(P.vars(DOC)) + "\n\n" + P.RULE); } });
    mine.addEventListener("input", function () { mineCopy.querySelector("summary").textContent = "看全文"; });
    v.appendChild(mission("2C", "換你自己下指令", 10, [h("p", { class: "task", text: "不照抄。寫一則只有你們組會寫的指令，四件事都提到。" }), starters, mine, chk, h("small", { class: "hint", text: "打勾只是提醒；好不好，看做出來的結果。" }), mineCopy]));

    /* 改版紀錄 */
    var runs = h("div", { class: "runs" });
    function runRow(i) {
      var r = DOC.runs[i] || { what: "", diff: "" };
      var a = h("input", { type: "text", maxlength: "80", "aria-label": "第 " + (i + 1) + " 次我改了什麼", placeholder: "我改了：例如把口氣換成偵探" }), b = h("input", { type: "text", maxlength: "80", "aria-label": "第 " + (i + 1) + " 次結果差在哪", placeholder: "結果：例如標題變成問句，但字太多" }); a.value = r.what; b.value = r.diff;
      function up() { while (DOC.runs.length <= i) DOC.runs.push({ what: "", diff: "" }); DOC.runs[i] = { what: a.value, diff: b.value }; save(); }
      a.addEventListener("input", up); b.addEventListener("input", up);
      return h("div", { class: "ptrow" }, [h("span", { class: "n", text: "第 " + (i + 1) + " 次改版" }), a, b]);
    }
    var n = Math.max(2, DOC.runs.length); for (var i = 0; i < n; i++) runs.appendChild(runRow(i));
    var more = h("button", { class: "ghost sm", type: "button", text: "＋ 再記一次", on: { click: function () { if (n >= 6) { more.disabled = true; return; } runs.appendChild(runRow(n)); n++; } } });
    var ta = h("textarea", { rows: "3", "aria-label": "貼回做好的網頁程式", placeholder: "有做出網頁的話，把整份程式貼回這裡（可以不貼）" }); ta.value = DOC.html;
    var useb = h("button", { class: "ghost sm", type: "button" });
    function ub() { useb.textContent = DOC.use === "html" ? "換回內建版" : "用貼回的版本"; }
    useb.addEventListener("click", function () { if (DOC.use === "html") DOC.use = "base"; else if (TC.trim(ta.value)) DOC.use = "html"; else { toast("還沒有貼程式。"); return; } save(); ub(); mountWork(host, DOC); }); ub();
    ta.addEventListener("input", function () { DOC.html = ta.value.slice(0, TC.LIM.html); if (!TC.trim(DOC.html)) DOC.use = "base"; save(); });
    var hand = h("input", { type: "checkbox", id: "hand" }); hand.checked = DOC.hand; hand.addEventListener("change", function () { DOC.hand = hand.checked; save(); });
    v.appendChild(mission("2D", "黑客時間：改版、比較", 12, [h("p", { class: "task", text: "一次只改一個地方，記下哪裡變了。做壞了也算一次。" }), groupBox("make"), groupBox("remix"), groupBox("help"), runs, more,
      h("details", { class: "grp" }, [h("summary", {}, [h("b", { text: "把做好的網頁貼回來" })]), ta, useb, h("p", { class: "hint", text: "Canvas 右上方按「程式碼」可以看到整份程式。" })]),
      h("label", { class: "tick1", for: "hand" }, [hand, h("span", { text: "我們畫在紙上、用手機拍了或錄了一版" })])]));
  }

  /* ---------- 3 檢 ---------- */
  function tabs3() {
    var t = h("div", { class: "seg tabs3", role: "group", "aria-label": "第 3 關的三段" });
    [["a", "3A 過三關"], ["b", "3B 看別組"], ["c", "3C 改一處、上台"]].forEach(function (x) { t.appendChild(h("button", { type: "button", text: x[1], "aria-pressed": sub === x[0] ? "true" : "false", on: { click: function () { sub = x[0]; render(); } } })); });
    return t;
  }
  function viewCheck(v) {
    v.appendChild(h("h1", { class: "lead", text: "第 3 關：檢查與上台" }));
    v.appendChild(tabs3());
    var miss = TC.gaps(DOC);
    if (sub === "a") {
      var host = h("div"); if (DOC.kind) { v.appendChild(h("div", { class: "stage" }, [h("span", { class: "tag", text: "要上牆的版本" }), host])); mountWork(host, DOC); }
      v.appendChild(mission("3A", "先挑毛病，再打勾", 8, [h("p", { class: "task", text: "讓 AI 或隔壁組當挑剔的人。打勾要自己回原文核對。" }), groupBox("check"), video("v4_check", "三關、上牆、成就"), checks(),
        noai("跟隔壁組交換：一人只看作品，指出一句「你怎麼知道？」。指得回出處才打勾。")]));
    } else if (sub === "b") viewOthers(v); else viewBack(v);
    if (miss.length) v.appendChild(h("div", { class: "miss", text: "還缺：" + miss.join("、") + "（回第 1 關補）" }));
  }
  function checks() {
    var box = h("div"), ul = h("ul", { class: "checks" });
    TC.CHECKS.forEach(function (t, i) { var c = h("input", { type: "checkbox", id: "ck" + i }); c.checked = DOC.ck[i]; c.addEventListener("change", function () { DOC.ck[i] = c.checked; save(); renderBar(); }); ul.appendChild(h("li", {}, [h("label", { for: "ck" + i }, [c, h("span", { text: t })])])); });
    box.appendChild(ul); var ex = TC.extras(DOC); if (ex.length) box.appendChild(h("div", { class: "miss", text: "一句話裡的 " + ex.join("、") + "，重點裡找不到。" }));
    return box;
  }
  function posted(g) { var d = ST.all().groups[g], hid = ST.all().hidden || {}; return d && d.posted && !hid[g] && d.kind ? TC.normalize(Object.assign({}, d, { g: g })) : null; }
  function viewOthers(v) {
    var grid = h("div", { class: "join small" });
    var ids = []; for (var i0 = 1; i0 <= 15; i0++) ids.push(i0);
    Object.keys(ST.all().groups || {}).map(Number).filter(function (k) { return k > 15 && posted(k); }).sort(function (a, b) { return a - b; }).forEach(function (k) { ids.push(k); });
    ids.forEach(function (g) { if (g === G) return; var p = posted(g), lab = g <= 15 ? String(g) : gn(g).replace("個人・", ""); grid.appendChild(h("button", { type: "button", class: (p ? "has " : "") + (DOC.gave[g] ? "done" : ""), "aria-pressed": viewG === g ? "true" : "false", text: lab + (DOC.gave[g] ? " ✓" : p ? " ●" : ""), "aria-label": gn(g) + (p ? "（牆上有作品）" : ""), on: { click: function () { viewG = g; render(); } } })); });
    var kids = [h("p", { class: "task", text: "看 2 組以上。有 ● 的可以在這裡看；沒有的，走過去看他們的螢幕。" }), grid];
    var wh = null, cur = viewG && viewG !== G ? posted(viewG) : null;
    if (viewG && viewG !== G) {
      if (cur) { wh = h("div"); kids.push(h("div", { class: "stage" }, [h("span", { class: "tag", text: gn(viewG) }), wh])); }
      var mine = (cur && ST.mine(viewG).reacts && ST.mine(viewG).reacts[G]) || { c: "", s: "" }, c = mine.c;
      var seg = h("div", { class: "seg", role: "group", "aria-label": "你看完的感覺" });
      TC.REACTS.forEach(function (r) { seg.appendChild(h("button", { type: "button", text: r.t, "aria-pressed": c === r.id ? "true" : "false", on: { click: function () { c = r.id; Array.prototype.forEach.call(seg.children, function (b) { b.setAttribute("aria-pressed", b.textContent === r.t ? "true" : "false"); }); } } })); });
      var ta = h("textarea", { rows: "2", maxlength: String(TC.LIM.react), "aria-label": "一句話", placeholder: "一句話：哪裡好看、哪裡看不懂" }); ta.value = mine.s || "";
      var send = h("button", { class: "ghost", type: "button", text: cur ? "送出給" + gn(viewG) : "我們當面跟他們說了", on: { click: function () { if (!c) { toast("先點一個感覺。"); return; } mylog("留言給" + gn(viewG)); if (cur) ST.react(viewG, G, { c: c, s: TC.clamp(ta.value, TC.LIM.react), t: Date.now() }); DOC.gave[viewG] = true; save(true); toast("記下來了。"); render(); } } });
      kids.push(h("div", { class: "cell" }, [h("span", { class: "lab", text: "給" + gn(viewG) }), seg, ta, send]));
    }
    v.appendChild(mission("3B", "當別組的觀眾", 7, kids));
    if (cur) mountWork(wh, cur);
  }
  var pitchT = null;
  function viewBack(v) {
    var d = ST.mine(G) || DOC, rs = d.reacts || {}, ks = Object.keys(rs), said = [];
    if (!ks.length) said.push(h("p", { class: "hint", text: "這裡還沒有留言。也可以直接問看過的人。" }));
    else said.push(h("ul", { class: "rcs" }, ks.map(function (k) { var r = rs[k], t = TC.REACTS.filter(function (x) { return x.id === r.c; })[0]; return h("li", {}, [h("b", { text: gn(k) + "：" + (t ? t.t : "") }), document.createTextNode(r.s ? "　" + r.s : "")]); })));
    var pick = DOC.chg ? DOC.chg.what : "", opts = ["一句話", "重點 1", "重點 2", "重點 3"];
    var ta = h("textarea", { rows: "2", "aria-label": "改成什麼", placeholder: "改成…" });
    var seg = h("div", { class: "seg", role: "group", "aria-label": "要改哪一處" });
    opts.forEach(function (o) { seg.appendChild(h("button", { type: "button", text: o, "aria-pressed": pick === o ? "true" : "false", on: { click: function () { pick = o; Array.prototype.forEach.call(seg.children, function (b) { b.setAttribute("aria-pressed", b.textContent === o ? "true" : "false"); }); var i = opts.indexOf(o); ta.value = i === 0 ? DOC.line : DOC.pts[i - 1].t; } } })); });
    var apply = h("button", { class: "ghost", type: "button", text: "改這一處", on: { click: function () {
      var i = opts.indexOf(pick); if (i < 0 || !TC.trim(ta.value)) { toast("先選一處，再寫新的。"); return; }
      var before = i === 0 ? DOC.line : DOC.pts[i - 1].t, after = TC.clamp(ta.value, i === 0 ? TC.LIM.line : TC.LIM.pt);
      if (before === after) { toast("跟原本一樣，改一點再按。"); return; }
      if (i === 0) DOC.line = after; else DOC.pts[i - 1].t = after;
      DOC.chg = { what: pick, before: before, after: after }; DOC.ck = [false, false, false]; DOC.posted = false; sub = "a"; save(true); render(); toast("改好了。內容變了，三關重新打勾再上牆。"); window.scrollTo(0, 0);
    } } });
    said.push(h("div", { class: "cell" }, [h("span", { class: "lab", text: "只改一處" }), seg, ta, apply]));
    if (DOC.chg) said.push(h("div", { class: "ba" }, [h("div", {}, [h("small", { text: "改前：" + DOC.chg.what }), h("span", { text: DOC.chg.before })]), h("div", {}, [h("small", { text: "改後" }), h("span", { text: DOC.chg.after })])]));
    v.appendChild(mission("3C-1", "聽回饋，改一處", 5, said));
    var cd = h("div", { class: "pcd", text: "60" }), cue = h("p", { class: "pcue", text: "給誰看 → 最意外的一件事 → 請大家點哪裡" });
    var b = h("button", { class: "ghost", type: "button", text: "開始練一分鐘" }), t0 = 0;
    b.addEventListener("click", function () {
      if (pitchT) { clearInterval(pitchT); pitchT = null; b.textContent = "開始練一分鐘"; cd.textContent = "60"; return; }
      t0 = Date.now(); b.textContent = "停";
      pitchT = setInterval(function () { var s = (Date.now() - t0) / 1000 * (window.__tcFast || 1), left = Math.max(0, 60 - s); cd.textContent = String(Math.ceil(left)); cue.textContent = s < 20 ? "這是做給「" + (DOC.aud || "＿＿") + "」看的" : s < 40 ? "最意外的一件事是…" : "請大家點／看這裡…"; if (left <= 0) { clearInterval(pitchT); pitchT = null; b.textContent = "再練一次"; cue.textContent = "練完了。"; DOC.pitched = true; save(); } }, 150);
    });
    v.appendChild(mission("3C-2", "一分鐘上台", 5, [h("div", { class: "pitch" }, [cd, cue]), b, groupBox("stage")]));
    v.appendChild(h("button", { type: "button", class: "ghost", text: "看我們拿到的成就", on: { click: function () { openSheet("badge"); } } }));
  }

  /* ---------- 抽屜：成就、指令庫、助教 ---------- */
  /* ---------- 組別專區：同組的人、進度、構想、動態（即時） ---------- */
  var FEED = [], zoneOpen = false;
  function evTxt(e) { var n = e.n || "有人";
    switch (e.a) { case "join": return n + " 進來了"; case "group": return n + " 加入了"; case "step2": return n + " 帶大家進到第 2 關「製作」"; case "step3": return n + " 帶大家進到第 3 關「發表」";
      case "post": return "上牆了"; case "react": return "留言給第 " + e.to + " 組"; case "fix": return "照回饋改了一處"; } return n; }
  function hm(t) { var d = new Date(t); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function gn(g) { return TC.gname(g, ST.names ? ST.names(ST.all().groups[g] || {}) : []); }
  /* 我的實作紀錄：存在這台手機、跟著暱稱 */
  function logKey() { return "tc3log:" + (ST.demo ? "demo" : ST.sess) + ":" + ((ST.nick && ST.nick()) || "我"); }
  function myLogs() { try { return JSON.parse(lsGet(logKey()) || "[]"); } catch (e) { return []; } }
  function mylog(t) { var a = myLogs(); if (a.length && a[a.length - 1].x === t && Date.now() - a[a.length - 1].t < 5000) return; a.push({ t: Date.now(), x: String(t).slice(0, 80) }); if (a.length > 200) a = a.slice(-200); lsSet(logKey(), JSON.stringify(a)); var z = $("gzone"); if (z) fillZone(z); }
  /* 老師給各組的建議（advice.json，每 60 秒重抓；有新內容就重畫專區） */
  var ADV = null, advSig = "";
  function advLoad() { try { fetch("advice.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j) return; var sg = JSON.stringify(j); if (sg === advSig) return; advSig = sg; ADV = j; var z = document.getElementById("gzone"); if (z) fillZone(z); }).catch(function () {}); } catch (e) {} }
  advLoad(); setInterval(advLoad, 60000);
  function advBox(g) {
    var a = ADV && ADV.groups && ADV.groups[String(g)]; if (!a) return null;
    var kids = [h("p", { class: "advh", text: "💡 楊老師給你們的建議" + (a.topic ? "（" + a.topic + "）" : "") })];
    if (a.see) kids.push(h("p", { text: a.see }));
    if (a.dirs && a.dirs.length) kids.push(h("ol", { class: "zpts" }, a.dirs.map(function (d) { return h("li", {}, [h("b", { text: d.name + "：" }), document.createTextNode(d.how)]); })));
    if (a.more && a.more.length) kids.push(h("details", { class: "zmine", open: "" }, [h("summary", { text: "延伸資料（" + a.more.length + " 筆，點了會開新分頁）" }),
      h("ul", { class: "zpts" }, a.more.map(function (m) { return h("li", {}, [h("a", { href: m.url, target: "_blank", rel: "noopener", text: m.title }), document.createTextNode(m.why ? "：" + m.why : "")]); }))]));
    if (a.ask) kids.push(h("p", { class: "hint", text: "想一想：" + a.ask }));
    return h("div", { class: "advbox" }, kids);
  }
  function fillZone(z) {
    if (!z || !G) return; var d = TC.normalize(Object.assign({}, ST.all().groups[G] || DOC || {}, { g: G })), names = ST.names ? ST.names(ST.all().groups[G] || {}) : [];
    var me = ST.nick ? ST.nick() : ""; if (me && names.indexOf(me) < 0) names.unshift(me);
    var k = TC.KINDS[d.kind], c = TC.content(d), body = z.querySelector(".zb"); clear(body);
    z.querySelector("summary").textContent = (G <= 15 ? "第 " + G + " 組專區・" + (names.length || 1) + " 人・第 " : "我的專區・第 ") + (d.step || 1) + " 關" + (d.posted ? "・已上牆" : "") + (advBox(G) ? "・💡老師建議" : "");
    var ab = advBox(G); if (ab) body.appendChild(ab);
    body.appendChild(h("p", {}, [h("b", { text: "組員：" }), document.createTextNode(names.length ? names.join("、") : "（還沒有人留暱稱）")]));
    body.appendChild(h("p", {}, [h("b", { text: "做到：" }), document.createTextNode("第 " + (d.step || 1) + " 關「" + TC.STEPS[Math.max(0, (d.step || 1) - 1)].t + "」・🏅 " + TC.badgeCount(d) + (d.posted ? "・已上牆" : ""))]));
    ST.photoLoad && ST.photoLoad(G, false, rerenderKeep); var zp = ST.photo(G);
    body.appendChild(zp ? h("figure", { class: "zphoto" }, [h("img", { src: zp, alt: "我們的海報照片" }), h("figcaption", { text: "我們的海報（在第 1 關 1C 可以換）" })]) : h("p", { class: "hint", text: "還沒貼海報照片：到第 1 關 1C 按「拍海報貼上」，同組的人都看得到。" }));
    body.appendChild(h("p", {}, [h("b", { text: "樣子：" }), document.createTextNode(k ? k.name : "還沒挑")]));
    body.appendChild(h("p", {}, [h("b", { text: "一句話：" }), document.createTextNode(d.line || "還沒寫")]));
    if (d.aud) body.appendChild(h("p", {}, [h("b", { text: "給誰看：" }), document.createTextNode(d.aud)]));
    var pts = (d.pts || []).filter(function (p) { return p.t; });
    if (pts.length) body.appendChild(h("ol", { class: "zpts" }, pts.map(function (p) { return h("li", { text: p.t + (p.s ? "（出處：" + p.s + "）" : "") }); })));
    if (d.unsure) body.appendChild(h("p", {}, [h("b", { text: "還不確定：" }), document.createTextNode(d.unsure)]));
    if (d.mine) body.appendChild(h("details", { class: "zmine" }, [h("summary", { text: "自己寫的指令（" + d.mine.length + " 字）" }), h("p", { text: d.mine })]));
    if (d.runs && d.runs.length) body.appendChild(h("div", {}, [h("b", { text: "改版紀錄：" }), h("ol", { class: "zpts" }, d.runs.map(function (r) { return h("li", { text: (r.what || "") + (r.diff ? "　→ 差在：" + r.diff : "") }); }))]));
    var ck = TC.CHECKS.map(function (t, i) { return (d.ck && d.ck[i] ? "☑ " : "☐ ") + t; }); body.appendChild(h("p", { class: "hint", text: ck.join("　") }));
    if (d.chg && d.chg.what) body.appendChild(h("p", {}, [h("b", { text: "照回饋改了：" }), document.createTextNode(d.chg.what + "：「" + (d.chg.before || "") + "」→「" + (d.chg.after || "") + "」")]));
    var mine = FEED.filter(function (e) { return e.g === G || e.to === G; }).slice(-5).reverse();
    var lg = myLogs();
    body.appendChild(h("details", { class: "zmine" }, [h("summary", { text: "我的實作紀錄（" + ((ST.nick && ST.nick()) || "我") + "・" + lg.length + " 筆）" }),
      lg.length ? h("ol", { class: "zpts" }, lg.slice().reverse().map(function (e) { return h("li", { text: hm(e.t) + "　" + e.x }); })) : h("p", { class: "hint", text: "還沒有紀錄。複製指令、試做、過關都會記在這裡。" })]));
    if (mine.length) body.appendChild(h("ul", { class: "zfeed" }, mine.map(function (e) { return h("li", { text: hm(e.t) + "　" + (e.to === G && e.g !== G ? "第 " + e.g + " 組留言給你們" : evTxt(e)) }); })));
  }
  function zone() {
    var z = h("details", { class: "gzone", id: "gzone" }, [h("summary", { text: "第 " + G + " 組專區" }), h("div", { class: "zb" })]);
    z.open = zoneOpen; z.addEventListener("toggle", function () { zoneOpen = z.open; }); fillZone(z); return z;
  }

  /* ---------- 換路線練習：試做別種樣子，不動到組裡的作品 ---------- */
  var trk = { fam: "", kind: "", own: true, smp: null }, lastSample = "";
  function famOf(k) { var f = TC.FAMS.filter(function (x) { return x.kinds.indexOf(k) >= 0; })[0]; return f ? f.id : TC.FAMS[0].id; }
  function trackSheet(inn) {
    if (!trk.fam) trk.fam = famOf(DOC.kind || "video");
    var fam = TC.FAMS.filter(function (x) { return x.id === trk.fam; })[0]; if (fam.kinds.indexOf(trk.kind) < 0) trk.kind = fam.kinds[0];
    inn.appendChild(h("p", { class: "hint", text: "隨時可以換一條路線試試看。這裡只是練習，不會改到你們組的作品；喜歡的話再按「改用這個樣子」。" }));
    inn.appendChild(h("div", { class: "trk", role: "group", "aria-label": "選路線" }, TC.FAMS.map(function (f) { return h("button", { type: "button", class: "gchip" + (f.id === trk.fam ? " on" : ""), "aria-pressed": f.id === trk.fam ? "true" : "false", text: f.name, on: { click: function () { trk.fam = f.id; trk.kind = ""; renderSheet(); } } }); })));
    inn.appendChild(h("div", { class: "trk" }, fam.kinds.map(function (k) { return h("button", { type: "button", class: "ghost sm" + (k === trk.kind ? " on" : ""), "aria-pressed": k === trk.kind ? "true" : "false", text: TC.KINDS[k].name + (DOC.kind === k ? "（你們現在用的）" : ""), on: { click: function () { trk.kind = k; renderSheet(); } } }); })));
    var hasOwn = !!(DOC.line || (DOC.pts || []).some(function (p) { return p.t; })), own = trk.own && hasOwn;
    inn.appendChild(h("div", { class: "trk" }, [
      h("button", { type: "button", class: "ghost sm" + (own ? " on" : ""), text: "用我們的內容", on: { click: function () { if (!hasOwn) { toast("還沒填內容，先用示範資料練習。"); return; } trk.own = true; renderSheet(); } } }),
      h("button", { type: "button", class: "ghost sm" + (!own ? " on" : ""), text: own ? "用示範資料" : "換一個範例", on: { click: function () { trk.smp = TC.randomSample(trk.kind, trk.smp && trk.smp.line); trk.own = false; mylog("換路線試做：" + TC.KINDS[trk.kind].name + "（範例）"); renderSheet(); } } })]));
    if (!own && (!trk.smp || trk.smpK !== trk.kind)) { trk.smp = TC.randomSample(trk.kind, trk.smp && trk.smp.line); trk.smpK = trk.kind; }
    var kd = TC.KINDS[trk.kind], tmp = TC.normalize(Object.assign({}, own ? DOC : trk.smp, { g: G, kind: trk.kind, blk: own ? DOC.blk : {} }));
    inn.appendChild(h("p", { class: "hint", text: kd.name + "：適合「" + kd.from + "」的探究，大約 " + kd.mins + " 分鐘。" + (own ? "" : "（示範：" + trk.smp.line + "）") }));
    var wh = h("div", { class: "trk-prev" }); inn.appendChild(wh); K.mount(wh, trk.kind, own ? TC.content(tmp) : trk.smp);
    kindBox(inn, tmp, trk.kind, false);
    if (DOC.kind !== trk.kind) inn.appendChild(h("button", { class: "main", type: "button", text: "改用這個樣子", on: { click: function () { DOC.kind = trk.kind; save(true); mylog("改用樣子：" + kd.name); toast("換成「" + kd.name + "」了，原本填的內容都還在。"); sheet = ""; render(); } } }));
  }
  /* 專屬這種樣子的指令（kindprompts.js） */
  function kindBox(inn, d, k, open) {
    var list = k && window.TCKP && window.TCKP[k];
    if (!list) { inn.appendChild(h("p", { class: "hint", text: "先挑一種樣子，這裡會出現那種樣子專屬的指令。" })); return; }
    var acts = ["", "構想", "製作", "發表"];
    var box = h("details", { class: "kbox" }, [h("summary", { text: "「" + TC.KINDS[k].name + "」專屬指令（" + list.length + " 則）" })].concat(list.map(function (it) {
      return copyCard({ id: it.id, name: acts[it.act] + "｜" + it.name, tool: TOOL[it.tool] ? it.tool : "gm", get: function () { return it.text(P.vars(d)); } }); })));
    box.open = !!open; inn.appendChild(box);
  }
  /* 助教常見問題（搜尋用） */
  var FAQ = [
    ["帳號打不開、登不進 Gemini 或 NotebookLM 怎麼辦？", "先看底下「帳號打得開嗎？」的說明。學校帳號可能沒開這些服務；不要借別人的帳號、不要改生日。打不開就用「不登入、不用 AI 怎麼做」或紙本版，一樣能完成、一樣拿得到大部分成就。"],
    ["Gemini 登不進去，可以改用 ChatGPT 或 Claude 嗎？", "可以。指令都是一般文字，貼過去就能用。ChatGPT 免費版滿 13 歲可用（未滿 18 要家長同意），不登入也能聊天；Claude 免費版要滿 18 歲，多數高中生不能用。展開「Gemini 登不進去？改用 ChatGPT 或 Claude 免費版」看做法。換了 AI，出處和三個打勾一樣要做。"],
    ["ChatGPT 沒有 Canvas 怎麼辦？", "不登入時可能沒有。直接在對話裡貼指令，請它把內容寫出來也可以；要做網頁就加一句「請寫成一個網頁」。"],
    ["按「複製」沒反應？", "有些手機不讓網頁直接複製。按鈕會把文字選起來，長按選取的文字，再按「複製」。也可以展開「看全文」自己選。"],
    ["我們填的內容會不會不見？", "會自動存。同一組的其他手機也會看到最新的內容。重新整理也還在。只有清掉瀏覽器資料才會不見。"],
    ["選錯組了，怎麼換組？", "點上方的「第 N 組」或「個人」，就能回到選組畫面重選。"],
    ["可以不分組、一個人做嗎？", "可以。選組畫面按「不分組，自己做」，畫面會顯示「個人」，一樣可以上牆、被別人留言。"],
    ["想試試別種作品樣子怎麼辦？", "按底下的「換路線」，可以切到說給人聽、畫給人看、讓人走一趟、讓人想一想動一下、公眾倡議。試做不會改到你們組的作品，喜歡再按「改用這個樣子」。"],
    ["還沒有想法，可以先看範例嗎？", "可以。按「隨機抽一個範例」，每按一次換一個主題。範例都有標出處，是給你參考怎麼寫，不是答案。"],
    ["出處要怎麼寫？", "寫得出「從哪裡看到的」就好：書名或網頁名稱、哪一位受訪者、哪一張照片。不確定就寫「還不確定」，不要自己編。"],
    ["什麼是 Gemini 的 Canvas？", "在 Gemini 輸入框下方按「＋」選 Canvas，再貼上指令，右邊會出現可以看、可以改的作品。看不到 Canvas 就直接在對話裡貼，請它寫出內容也可以。"],
    ["NotebookLM 要放什麼資料？", "放你們自己的探究資料：海報文字、訪談筆記、查到的網頁。它只會根據你放的資料回答，答案要回原文核對。"],
    ["AI 說的東西可以直接用嗎？", "不行直接用。每一句都要對回你們的資料或出處；對不上的刪掉，或寫進「還不確定」。"],
    ["怎樣才能上牆？", "第 3 關的三個檢查都打勾（每個重點都有出處、沒有多出來的事、沒有假圖假引言），就能上牆。"],
    ["怎麼給別組留言？", "第 3 關「當別組的觀眾」，點一組有 ● 的作品，選「看懂了／想再看／看不懂哪裡」，寫一句話送出。沒上牆的組，走過去看他們的螢幕也算。"],
    ["收到回饋之後要做什麼？", "挑一句回饋，改一處：一句話或其中一個重點。改完要重新打勾再上牆。"],
    ["一分鐘上台要講什麼？", "先說給誰看、想讓他記得哪一件事，再帶大家看你們的作品哪裡要先看、怎麼操作，最後說一件還不確定的事。"],
    ["成就怎麼拿？", "按底下的 🏅 看全部 15 個成就和拿法。大部分不用 AI 也拿得到，數字旁邊會顯示全班有幾組拿到。"],
    ["上面的時間是什麼？", "從你登入那一刻開始算。建議 90 分鐘內走完構想、製作、發表三關，頂端會提示現在大概該在哪一關。"],
    ["沒有手機或電腦怎麼辦？", "用紙本版，同樣三關、同樣能做出第一版。拍照上傳或拿給老師看都可以。"],
    ["我的暱稱別人看得到嗎？", "同組、作品牆和老師的看板會看到暱稱，不會看到本名。暱稱不要用本名或學號。"]
  ];
  function openSheet(w) { sheet = sheet === w ? "" : w; renderSheet(); }
  function renderSheet() {
    var a = $("sheet"); a.hidden = !sheet; clear(a); if (!sheet) return;
    var inn = h("div", { class: "in" });
    inn.appendChild(h("div", { class: "sh-hd" }, [h("b", { text: sheet === "badge" ? "成就" : sheet === "lib" ? "指令庫" : sheet === "trk" ? "換路線練習" : "問助教" }), h("button", { class: "ghost sm", type: "button", text: "收起來", on: { click: function () { sheet = ""; renderSheet(); } } })]));
    if (sheet === "badge") {
      var list = TC.badges(DOC), n = TC.badgeCount(DOC);
      var all = ST.all().groups || {}, alld = Object.keys(all).map(function (k) { return Object.assign({}, all[k], { g: Number(k) }); }).filter(function (d) { return !d.demo; }), bst = TC.badgeStats(alld);
      inn.appendChild(h("p", { class: "hint", text: "全班 " + alld.length + " 組正在做。成就旁的數字，是已經拿到的組數。" }));
      inn.appendChild(h("p", { class: "rank" }, [h("b", { text: TC.rank(n) }), document.createTextNode("　" + n + " / " + list.length)]));
      var bar = h("div", { class: "prog" }, [h("i")]); bar.firstChild.style.width = (n / list.length * 100) + "%"; inn.appendChild(bar);
      TC.STEPS.forEach(function (s) {
        inn.appendChild(h("b", { class: "actname", text: s.n + " " + s.long }));
        inn.appendChild(h("ul", { class: "bgrid" }, list.filter(function (b) { return b.act === s.n; }).map(function (b) { return h("li", { class: b.got ? "got" : "", "data-b": b.id }, [h("span", { class: "bi", "aria-hidden": "true", text: b.got ? b.icon : "🔒" }), h("b", { text: b.name + (b.got ? " ✓" : "") }), h("small", { text: b.how + (b.core ? "" : "（要用工具）") }), h("em", { class: "bcnt", text: "👥 " + (bst[b.id] || []).length + " 組拿到" })]); })));
      });

    } else if (sheet === "trk") {
      trackSheet(inn);
    } else if (sheet === "lib") {
      kindBox(inn, DOC, DOC.kind, true);
      inn.appendChild(h("p", { class: "hint", text: "每一則會自動帶入你們填的內容。複製後可以自己改。" }));
      ["nb", "idea", "make", "remix", "check", "stage", "help"].forEach(function (id) { inn.appendChild(groupBox(id)); });
    } else {
      var ans = h("div", { class: "ans", text: "點一個問題，看常見的答案。" });
      var here = TC.ask(Math.max(1, step), TC.gaps(DOC)), every = [], seenQ = {};
      [1, 2, 3].forEach(function (n) { TC.ask(n, TC.gaps(DOC)).forEach(function (q) { if (!seenQ[q[0]]) { seenQ[q[0]] = 1; every.push(q); } }); });
      FAQ.forEach(function (q) { if (!seenQ[q[0]]) { seenQ[q[0]] = 1; every.push(q); } });
      var qs = h("input", { type: "search", class: "qsearch", placeholder: "輸入關鍵字，例如：出處、上牆", "aria-label": "搜尋助教問答" });
      var qlist = h("div", { class: "qlist" });
      function drawQ() { var k = qs.value.trim(); clear(qlist);
        var list = k ? every.filter(function (q) { return (q[0] + q[1]).indexOf(k) >= 0; }) : here;
        if (!list.length) qlist.appendChild(h("p", { class: "hint", text: "找不到「" + k + "」。換個字試試，或直接舉手問。" }));
        list.forEach(function (q) { qlist.appendChild(h("button", { class: "qb", type: "button", text: q[0], on: { click: function () { ans.textContent = q[1]; mylog("問助教：" + q[0]); } } })); }); }
      qs.addEventListener("input", drawQ); drawQ();
      inn.appendChild(qs); inn.appendChild(qlist);
      inn.appendChild(ans); inn.appendChild(accountBox());
    }
    a.appendChild(inn);
  }

  /* ---------- 底列 ---------- */
  function renderBar() {
    var bar = $("bar"); clear(bar); if (step === 0) { bar.hidden = true; return; } bar.hidden = false;
    var label, can = true, act;
    if (step === 1) { var g = TC.gaps(DOC); can = !g.length; label = can ? "去第 2 關" : (!DOC.kind ? "先挑一種" : "還差" + g.length + "樣"); act = function () { go(2); }; }
    else if (step === 2) { can = !TC.gaps(DOC).length; label = "去第 3 關"; act = function () { sub = "a"; go(3); }; }
    else if (sub === "a") { can = TC.canPost(DOC); label = DOC.posted ? "已上牆，去看別組" : (can ? "上牆" : "打勾才能上牆"); act = function () { if (!DOC.posted) { DOC.posted = true; save(true); mylog("上牆"); toast("上牆了。"); } sub = "b"; render(); window.scrollTo(0, 0); }; }
    else if (sub === "b") { label = "改一處、上台"; act = function () { sub = "c"; render(); window.scrollTo(0, 0); }; }
    else { label = "看成就"; act = function () { openSheet("badge"); }; }
    var inn = h("div", { class: "in" }, [
      h("button", { class: "ghost sm", id: "bcount", type: "button", text: "🏅 " + TC.badgeCount(DOC), "aria-label": "成就", on: { click: function () { openSheet("badge"); } } }),
      h("button", { class: "ghost sm", type: "button", text: "指令", on: { click: function () { openSheet("lib"); } } }),
      h("button", { class: "ghost sm", type: "button", text: "換路線", "aria-label": "換路線練習", on: { click: function () { openSheet("trk"); } } }),
      h("button", { class: "ghost sm", type: "button", text: "助教", "aria-label": "問助教", on: { click: function () { openSheet("ask"); } } })]);
    var main = h("button", { class: "main", type: "button", text: label, on: { click: function () { act(); } } }); main.disabled = !can; inn.appendChild(main);
    bar.appendChild(inn);
  }
  function go(n) { if (n > (DOC.step || 1)) mylog("進到第 " + n + " 關「" + TC.STEPS[n - 1].t + "」"); step = n; if (!TC.gaps(DOC).length || n === 1) DOC.step = Math.max(DOC.step, n); save(); sheet = ""; render(); window.scrollTo(0, 0); }

  function render() {
    if (pitchT) { clearInterval(pitchT); pitchT = null; }
    K.stopAll(); renderTop(); var v = $("view"); clear(v);
    if (step >= 1 && G) v.appendChild(zone());
    if (step === 0) viewJoin(v); else if (step === 1) viewThink(v); else if (step === 2) viewMake(v); else viewCheck(v);
    document.title = "海報變作品1209";
    renderBar(); renderSheet();
  }

  ST.init(function () {
    var q = new URLSearchParams(location.search), g = Number(lsGet(KEYME)), qg = Number(q.get("g"));
    var last = "";
    ST.watch(function () { if (step === 3 && sub === "b" && !(document.activeElement && document.activeElement.matches("textarea,input"))) { var key = JSON.stringify(Object.keys(ST.all().groups).filter(function (k) { return ST.all().groups[k].posted; })); if (last && key !== last) render(); last = key; } });
    if (ST.onFeed) ST.onFeed(function (a) { FEED = a; fillZone($("gzone")); });
    /* 同組別台手機存了比較新的版本：沒人在這台輸入時，換成新的內容（避免拿舊內容蓋掉組員剛填的） */
    ST.watch(function () {
      fillZone($("gzone"));
      if (!G || !DOC || step === 0) return;
      var r = ST.mine(G); if (!r || !((r.t || 0) > (DOC.t || 0))) return;
      var ae = document.activeElement; if (ae && ae.matches && ae.matches("textarea,input,select,[contenteditable]")) return;
      var y = window.scrollY; if (ST.photoLoad) ST.photoLoad(G, true, rerenderKeep); DOC = loadDoc(G); lsSet(docKey(G), JSON.stringify(DOC)); render(); window.scrollTo(0, y);
    });
    if (qg >= 1 && qg <= 99) pickGroup(qg); else if (g >= 1 && g <= 99) pickGroup(g); else render();
  });
  window.__tc = { get doc() { return DOC; }, get step() { return step; }, render: render };
})();
