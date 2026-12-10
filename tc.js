/* 海報變作品 黑客松版：資料與規則（沒有畫面，node 也能跑）。
   範例文字只用 bus/cards.json 定稿的句子，不另加史實。 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TC = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var FAMS = [
    { id: "say", name: "說給人聽", kinds: ["video", "voice"] },
    { id: "draw", name: "畫給人看", kinds: ["info", "book"] },
    { id: "walk", name: "讓人走一趟", kinds: ["map", "expo"] },
    { id: "think", name: "讓人想一想、動一下", kinds: ["slide", "pick"] },
    { id: "other", name: "公眾倡議", kinds: ["letter"] }
  ];

  /* from＝這種樣子適合哪種海報；mins＝大約要多久；deliver＝script 表示成品是講稿／分鏡，不是網頁 */
  var KINDS = {
    video:  { name: "一分鐘短片",   from: "來龍去脈", mins: 15, fam: "say",   deliver: "script", gem: "請把它排成 60 秒短片的分鏡與講稿：三個畫面，每個畫面一句要念的話與要拍的東西，標上秒數。" },
    voice:  { name: "聲音故事",     from: "說法不同", mins: 12, fam: "say",   deliver: "script", gem: "請把它寫成一段 1 分鐘、可以念出來的聲音故事講稿：一段一段，每段不超過 2 句，標明誰在說。" },
    info:   { name: "一張圖看懂",   from: "幾個重點", mins: 10, fam: "draw",  deliver: "page",   gem: "請把每一段文字縮短到 15 字以內，排成 5 張方形圖卡（封面、三個重點、出處），不加新資料。" },
    book:   { name: "小繪本",       from: "慢慢發生", mins: 12, fam: "draw",  deliver: "page",   gem: "請做成四頁可翻頁的小繪本網頁：每頁一個畫面與一句話，畫面用簡單的圖形和圖示。" },
    map:    { name: "地圖導覽",     from: "有地點",   mins: 12, fam: "walk",  deliver: "page",   gem: "請做成三個點的導覽網頁：走到那個點，才看到那一段內容。地圖畫出三個點的相對位置就好，不用放 Google 地圖。" },
    expo:   { name: "小展覽",       from: "有東西",   mins: 10, fam: "walk",  deliver: "page",   gem: "請做成一面牆、一件展品、一張說明卡的展覽網頁，說明卡可以印出來擺。" },
    slide:  { name: "拉一拉比比看", from: "兩種說法", mins: 8,  fam: "think", deliver: "page",   gem: "請做成一條拉桿：拉到左邊看第一種說法，拉到右邊看第二種，兩邊都要講得通。" },
    pick:   { name: "做選擇",       from: "要做決定", mins: 10, fam: "think", deliver: "page",   gem: "請做成三選一的小互動：選一個，看到那一個的內容與出處，也能看到沒選的。（這一種比較像遊戲）" },
    letter: { name: "倡議信", from: "想改變", mins: 8,  fam: "other", deliver: "page",   gem: "請做成一封一頁的信：一句想請對方做的事，三個理由各附出處，可以印出來。" }
  };
  var ORDER = ["video", "voice", "info", "book", "map", "expo", "slide", "pick", "letter"];
  var AUD = ["同學", "家人", "社區的人", "不認識的人"];
  var STEPS = [{ n: 1, t: "構想", long: "構想：挑樣子、整理材料", mins: 30 }, { n: 2, t: "製作", long: "製作：做出第一版、再改一版", mins: 35 }, { n: 3, t: "發表", long: "發表：檢查、上牆、互看、上台", mins: 25 }];
  var CHECKS = ["每個重點都有出處", "沒有多出來的事", "沒有假圖、假引言"];
  var REACTS = [{ id: "got", t: "看懂了" }, { id: "more", t: "想再看" }, { id: "lost", t: "看不懂哪裡" }];
  var LIM = { line: 60, pt: 120, src: 60, react: 80, html: 300000, own: 600, diff: 80, unsure: 80 };

  /* ---------- 範例（每種一份，句子來自 cards.json） ---------- */
  var SAMPLES = {
    video: { line: "1874 年，日本為什麼出兵？", aud: "同學", pts: [
      { t: "1867 年羅妹號事件；日本稱那裡是「無主番界」", s: "維基〈牡丹社事件〉；學長姐報告，還沒查原文" },
      { t: "1873 年日本向清朝交涉，清方回應「生番係我化外之民」", s: "維基〈牡丹社事件〉註解" },
      { t: "出兵的說法很多：安撫士族、掠奪資源、殖民擴張、語言誤會……", s: "維基〈牡丹社事件〉" }] },
    voice: { line: "1915 年，為什麼有人相信余清芳？", aud: "家人", pts: [
      { t: "有人說：日本人稅收太重，所以加入（這是學長姐的看法，還沒查證）", s: "學長姐報告，還沒查原文" },
      { t: "康豹文章列的原因：糖廍關閉、林地國有、兩次颱風與米價、救世信仰", s: "研之有物〈當活不下去成為事實，抗爭就是義務〉" },
      { t: "也有學者認為，這是自發的抗爭", s: "維基〈西來庵事件〉（沒有指名是哪位學者）" }] },
    info: { line: "鴉片專賣：總督府為什麼要賣？", aud: "同學", pts: [
      { t: "1897 年開始專賣；總督府要的是利潤", s: "學長姐報告，還沒查原文" },
      { t: "用煙膏取代鴉片", s: "學長姐報告，還沒查原文" },
      { t: "連橫 1930 年寫文章，讚成新的鴉片政策", s: "維基文庫〈新阿片政策謳歌論〉" }] },
    book: { line: "一格漫畫，怎麼變成一件案子？", aud: "社區的人", pts: [
      { t: "郭衣洞翻譯了大力水手", s: "學長姐報告，還沒查原文" },
      { t: "後來他入獄了", s: "學長姐報告，還沒查原文" },
      { t: "報告的同學曾聯繫、訪問當事人的家屬", s: "學長姐報告，還沒查原文" }], extra: { unsure: "起訴與判決的日期、罪名，還要回原始文件核對" } },
    map: { line: "安南區的公車，要怎麼改一件事？", aud: "社區的人", pts: [
      { t: "綠33 從潭頂（新市郊區）出發，開到安南醫院", s: "Newtalk 1046210" },
      { t: "直達學校的只有 11 號一班，當年報告說平均約 1 小時 20 分一班", s: "2024 年學長姐報告，還沒查原文" },
      { t: "預約要 2 人以上共乘，最遲前一日下午 5 點前電話預約", s: "Newtalk 1046210" }], extra: { places: ["潭頂", "學校", "安南醫院"] } },
    expo: { line: "砲擊下的金門居民，怎麼熬過？", aud: "家人", pts: [
      { t: "自製防空洞", s: "學長姐報告，未查到來源" },
      { t: "學童來台就讀", s: "學長姐報告，未查到來源" },
      { t: "這一件，等你補口述", s: "報告沒有" }], extra: { objs: ["bunker", "bag", "blank"] } },
    slide: { line: "嘉南大圳：誰得到光、誰在影子裡？", aud: "同學", pts: [
      { t: "水利工程，當時東亞首屈一指", s: "《南瀛探索》第八章第三節" },
      { t: "水租與強制三年輪作，是農民最反感的事", s: "《南瀛探索》第八章第三節" },
      { t: "1919 年成立組合，1930 年 5 月全部竣工", s: "《南瀛探索》第八章第三節" }], extra: { labels: ["光", "影"] } },
    pick: { line: "1935 年的選舉：你有資格參加嗎？", aud: "同學", pts: [
      { t: "25 歲以上的男子", s: "報導寫法不一，法規原文還沒查" },
      { t: "居住滿半年、能獨立生計", s: "報導寫法不一，法規原文還沒查" },
      { t: "年繳市街庄稅 5 圓以上、為日本帝國臣民", s: "報導寫法不一，法規原文還沒查" }],
      extra: { people: [
        { who: "32 歲男子，米店老闆", age: 32, male: true, tax: 6, months: 24, ok: true },
        { who: "24 歲男子，剛出社會", age: 24, male: true, tax: 7, months: 36, ok: false, why: "未滿 25 歲" },
        { who: "40 歲女子，布莊老闆", age: 40, male: false, tax: 9, months: 60, ok: false, why: "不是男子" },
        { who: "45 歲男子，剛搬來三個月", age: 45, male: true, tax: 8, months: 3, ok: false, why: "居住未滿半年" },
        { who: "38 歲男子，一年繳稅 4 圓", age: 38, male: true, tax: 4, months: 48, ok: false, why: "年繳稅未滿 5 圓" },
        { who: "29 歲男子，開雜貨店", age: 29, male: true, tax: 5, months: 30, ok: true }
      ] } },
    letter: { line: "安南區的公車，想請你們改一件事", aud: "不認識的人", pts: [
      { t: "學長姐報告：直達安南醫院的公車沒有（2026 年 7 月已有預約制的綠33）", s: "2024 年學長姐報告；Newtalk 1046210" },
      { t: "市府回覆：3、10 號延駛到校不可行（停靠站多、校前雙黃線不能迴轉）", s: "學長姐報告轉述，還沒查原文" },
      { t: "綠33 需 2 人以上共乘，前一日下午 5 點前電話預約", s: "Newtalk 1046210" }] }
  };

  /* ---------- 文件 ---------- */
  function trim(s) { return String(s == null ? "" : s).replace(/^\s+|\s+$/g, ""); }
  function clamp(s, n) { s = String(s == null ? "" : s); return s.length > n ? s.slice(0, n) : s; }
  function newDoc(g) {
    return { g: g, v: 3, step: 1, kind: "", line: "", aud: "", pts: [{ t: "", s: "" }, { t: "", s: "" }, { t: "", s: "" }],
      ck: [false, false, false], posted: false, t: 0, html: "", use: "base", chg: null,
      seen: {}, unsure: "", blk: {}, mine: "", used: {}, runs: [], gave: {}, pitched: false, hand: false };
  }
  function normalize(d) {
    d = d && typeof d === "object" ? d : {};
    var o = newDoc(d.g || 0);
    o.step = Math.max(1, Math.min(3, Number(d.step) || 1));
    o.kind = KINDS[d.kind] ? d.kind : "";
    o.line = clamp(d.line, LIM.line); o.aud = AUD.indexOf(d.aud) >= 0 ? d.aud : "";
    for (var i = 0; i < 3; i++) { var p = (d.pts && d.pts[i]) || {}; o.pts[i] = { t: clamp(p.t, LIM.pt), s: clamp(p.s, LIM.src) }; }
    o.ck = [!!(d.ck && d.ck[0]), !!(d.ck && d.ck[1]), !!(d.ck && d.ck[2])];
    o.posted = !!d.posted; o.t = Number(d.t) || 0; o.html = typeof d.html === "string" ? d.html.slice(0, LIM.html) : "";
    o.use = d.use === "html" ? "html" : "base";
    if (d.chg && d.chg.what) o.chg = { what: clamp(d.chg.what, 8), before: clamp(d.chg.before, LIM.pt), after: clamp(d.chg.after, LIM.pt) };
    o.seen = flags(d.seen, ORDER); o.unsure = clamp(d.unsure, LIM.unsure); o.mine = clamp(d.mine, LIM.own); o.pitched = !!d.pitched; o.hand = !!d.hand; if (d.who && typeof d.who === "object") { o.who = {}; Object.keys(d.who).slice(0, 12).forEach(function (k) { if (/^[a-z0-9]{8,16}$/.test(k) && typeof d.who[k] === "string") o.who[k] = clamp(d.who[k], 12); }); }
    var b = d.blk || {}; Object.keys(b).forEach(function (k) { if (/^[a-z]{1,8}$/.test(k) && typeof b[k] === "string") o.blk[k] = clamp(b[k], k === "own" ? 200 : 40); });
    var u = d.used || {}; ["nb", "gm", "blk", "mine", "check"].forEach(function (k) { if (u[k]) o.used[k] = true; });
    (Array.isArray(d.runs) ? d.runs : []).slice(0, 6).forEach(function (r) { if (r && (r.what || r.diff)) o.runs.push({ what: clamp(r.what, LIM.diff), diff: clamp(r.diff, LIM.diff) }); });
    var gv = d.gave || {}; Object.keys(gv).forEach(function (k) { if (gv[k]) o.gave[k] = true; });
    if (d.demo) o.demo = true;
    return o;
  }
  function flags(x, keys) { var o = {}; x = x || {}; keys.forEach(function (k) { if (x[k]) o[k] = true; }); return o; }
  /* 把文件變成作品畫面要的內容；空的重點略過 */
  function content(d, opt) {
    d = normalize(d);
    var pts = d.pts.filter(function (p) { return trim(p.t); }).map(function (p) { return { t: trim(p.t), s: trim(p.s) }; });
    var c = { line: trim(d.line), aud: d.aud, pts: pts, extra: { unsure: trim(d.unsure) } };
    var sm = SAMPLES[d.kind];
    if (opt && opt.extra && sm && sm.extra) c.extra = sm.extra;
    return c;
  }
  /* 隨機範例：這種樣子的專屬範例＋各主題資料包，避開上一個 */
  function randomSample(kind, avoid) {
    var c = [], s = SAMPLES[kind]; if (s) c.push({ line: s.line, aud: s.aud, pts: s.pts, extra: s.extra || {} });
    ((typeof window !== "undefined" && window.TC_POOL) || []).forEach(function (p) { c.push({ line: p.line, aud: AUD[Math.floor(Math.random() * AUD.length)], pts: p.pts, extra: {} }); });
    var ok = c.filter(function (x) { return x.line !== avoid; }); if (!ok.length) ok = c;
    var r = ok[Math.floor(Math.random() * ok.length)]; return { line: r.line, aud: r.aud, pts: r.pts.map(function (p) { return { t: p.t, s: p.s }; }), extra: r.extra };
  }
  function sampleContent(kind) { var s = SAMPLES[kind]; return { line: s.line, aud: s.aud, pts: s.pts, extra: s.extra || {} }; }

  /* ---------- 必填與檢查 ---------- */
  var CELLS = ["line", "pts", "aud"];
  function gaps(d) {
    d = normalize(d); var g = [];
    if (!d.kind) g.push("樣子");
    if (!trim(d.line)) g.push("一句話");
    var withT = d.pts.filter(function (p) { return trim(p.t); });
    if (!withT.length) g.push("重點");
    else if (withT.some(function (p) { return !trim(p.s); })) g.push("出處");
    if (!d.aud) g.push("給誰看");
    return g;
  }
  function filledCells(d) { d = normalize(d); var n = 0; if (trim(d.line)) n++; if (d.pts.some(function (p) { return trim(p.t) && trim(p.s); })) n++; if (d.aud) n++; return n; }
  var RE_NUM = /\d+/g;
  /* 一句話裡出現的數字，要在重點裡找得到，否則提醒「多出來的事」 */
  function extras(d) {
    d = normalize(d);
    var pool = d.pts.map(function (p) { return p.t + " " + p.s; }).join(" ");
    var out = [], m = d.line.match(RE_NUM) || [];
    m.forEach(function (x) { if (pool.indexOf(x) < 0) out.push(x); });
    return out;
  }
  function canPost(d) { d = normalize(d); return !gaps(d).length && d.ck[0] && d.ck[1] && d.ck[2]; }

  /* ---------- Gemini 提示（三則，各 ≤350 字；避開會被拒絕的詞） ---------- */
  var GLIM = 350;
  var SAFE = [[/投票權/g, "參加資格"], [/投票/g, "推選"], [/選舉/g, "推選"], [/選民/g, "有資格的人"]];
  function safe(s) { SAFE.forEach(function (r) { s = s.replace(r[0], r[1]); }); return s; }
  function cut(s, n) { s = trim(s).replace(/\s+/g, " "); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function geminiMsgs(d) {
    d = normalize(d); var k = KINDS[d.kind] || KINDS.video, c = content(d);
    var mats = c.pts.map(function (p, i) { return (i + 1) + ". " + cut(p.t, 70) + "（出處：" + cut(p.s || "還不確定", 28) + "）"; }).join("\n");
    var m1 = "我們在把一張探究海報，變成給「" + (d.aud || "同學") + "」看的作品。\n題目：" + cut(c.line, 40) + "\n我們只有這些材料：\n" + mats + "\n接下來我會請你幫忙。只能用這些材料；沒寫的，請寫「資料沒寫」，不要補年份、人名、數字。如果懂了，請回「收到」。";
    var m2 = "請做「" + k.name + "」。" + k.gem + "\n只用上面的材料，繁體中文，離線也能開、手機直式優先、按鈕至少 44px。頁尾要有「資料來源」和「這裡不確定」兩欄。\n請對立的兩邊都講得通，不取笑受苦的人，不點名真實的個人。";
    var m3 = "只改一處：（寫你想改的那一處）。其他一律不動。改完請告訴我改了哪裡。";
    return [m1, m2, m3].map(function (m) { m = safe(m); return { text: m.slice(0, GLIM), len: Math.min(m.length, GLIM) }; });
  }

  var BLKDEF = { tone: "", look: "", play: "", extra: "" };
  function blockCount(d) { var n = 0; Object.keys(d.blk || {}).forEach(function (k) { if (trim(d.blk[k])) n++; }); return n; }

  /* ---------- 反應與統計 ---------- */
  function reactCount(d) { var r = (d && d.reacts) || {}, n = { got: 0, more: 0, lost: 0 }; Object.keys(r).forEach(function (k) { if (n[r[k].c] != null) n[r[k].c]++; }); return n; }
  function kindStats(docs) { var o = {}; docs.forEach(function (d) { if (d && d.kind) o[d.kind] = (o[d.kind] || 0) + 1; }); return o; }
  function minutesLeft() { return 0; }

  /* ---------- 自己寫的指令：四件事檢查（只看有沒有提到，不評好壞） ---------- */
  var MINE = [["who", "給誰看", /給|對象|同學|家人|阿公|阿嬤|社區|不認識|看的人|觀眾|國中|大人|小朋友/],
    ["what", "做什麼", /做|排|改|寫|畫|設計|產生|生成|列出|整理|扮/],
    ["no", "不要什麼", /不要|不能|不可|只用|只能|別|禁止|不加/],
    ["good", "怎樣算好", /要能|讓|看完|看得懂|字|按鈕|秒|分鐘|句|張|頁|大小|手機/]];
  function mineCheck(t) { t = trim(t); return MINE.map(function (m) { return { id: m[0], name: m[1], ok: t.length >= 20 && m[2].test(t) }; }); }
  function mineScore(t) { return mineCheck(t).filter(function (x) { return x.ok; }).length; }

  /* ---------- 成就：全部從作品內容算出來。core＝不用 AI 也拿得到 ---------- */
  var BADGES = [
    { id: "look", act: 1, core: true, icon: "👀", name: "逛樣子", how: "點開 3 種樣子的小作品", ok: function (d) { return Object.keys(d.seen).length >= 3; } },
    { id: "three", act: 1, core: true, icon: "🧳", name: "三樣到齊", how: "一句話、重點（附出處）、給誰看", ok: function (d) { return !gaps(d).filter(function (x) { return x !== "樣子"; }).length; } },
    { id: "src", act: 1, core: true, icon: "🔎", name: "出處偵探", how: "三個重點都寫了查得到的出處", ok: function (d) { return d.pts.every(function (p) { return trim(p.t) && trim(p.s) && p.s.indexOf("不確定") < 0; }); } },
    { id: "honest", act: 1, core: true, icon: "🤔", name: "敢說不確定", how: "寫下一件你們還不確定的事", ok: function (d) { return trim(d.unsure).length >= 4; } },
    { id: "ask", act: 1, core: false, icon: "📚", name: "問過資料", how: "複製一則 NotebookLM 指令去用", ok: function (d) { return !!d.used.nb; } },
    { id: "first", act: 2, core: true, icon: "🌱", name: "第一版", how: "選好樣子，在「製作」看到自己的作品", ok: function (d) { return !!d.kind && d.step >= 2 && !gaps(d).length; } },
    { id: "lego", act: 2, core: false, icon: "🧱", name: "積木手", how: "換掉 3 塊積木，再按複製", ok: function (d) { return !!d.used.blk && blockCount(d) >= 3; } },
    { id: "mine", act: 2, core: true, icon: "✍️", name: "自己下指令", how: "自己寫一則指令，四件事都提到", ok: function (d) { return mineScore(d.mine) === 4; } },
    { id: "hack", act: 2, core: true, icon: "🔁", name: "改版黑客", how: "記下 2 次「我改了什麼、結果差在哪」", ok: function (d) { return d.runs.filter(function (r) { return trim(r.what) && trim(r.diff); }).length >= 2; } },
    { id: "hand", act: 2, core: true, icon: "🖍️", name: "手作派", how: "畫在紙上或用手機拍、錄一版，打勾", ok: function (d) { return d.hand; } },
    { id: "gate", act: 3, core: true, icon: "🚦", name: "過三關", how: "三個檢查都打勾", ok: function (d) { return d.ck[0] && d.ck[1] && d.ck[2]; } },
    { id: "post", act: 3, core: true, icon: "🖼️", name: "上牆", how: "把作品放上作品牆", ok: function (d) { return d.posted; } },
    { id: "viewer", act: 3, core: true, icon: "💬", name: "好觀眾", how: "給 2 個別組留話", ok: function (d) { return Object.keys(d.gave).length >= 2; } },
    { id: "listen", act: 3, core: true, icon: "👂", name: "聽進去了", how: "照別人的話改一處", ok: function (d) { return !!d.chg; } },
    { id: "stage", act: 3, core: true, icon: "🎤", name: "一分鐘上台", how: "用計時器練完一次一分鐘", ok: function (d) { return d.pitched; } }
  ];
  var RANKS = [[0, "出發"], [3, "見習轉譯手"], [6, "轉譯手"], [9, "轉譯高手"], [12, "轉譯黑客"], [15, "全破"]];
  function badges(d) { d = normalize(d); return BADGES.map(function (b) { return { id: b.id, act: b.act, core: b.core, icon: b.icon, name: b.name, how: b.how, got: !!b.ok(d) }; }); }
  function badgeCount(d) { return badges(d).filter(function (b) { return b.got; }).length; }
  function rank(n) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (n >= x[0]) r = x[1]; }); return r; }

  /* ---------- 助教（規則引導，不是 AI） ---------- */
  var ASK = {
    1: [["哪一種樣子適合我們？", "看你們的海報最多的是什麼：一件事的經過選「短片」，兩種說法選「拉一拉」，有地點選「地圖」。"], ["AI 打不開怎麼辦？", "照樣能做。三格自己填，作品用網頁內建的版本。"], ["出處寫什麼？", "海報上看到的書名、網站，或「學長姐報告」。找不到就寫「還不確定」。"]],
    2: [["指令怎麼寫比較好？", "說四件事：給誰看、做什麼、不要什麼、怎樣算好。"], ["AI 做的跟我想的不一樣？", "一次只改一塊積木，再跑一次，比較哪裡變了。"], ["AI 亂加東西？", "貼「抓出多出來的事」那一則，刪掉材料裡沒有的句子。"]],
    3: [["三個勾怎麼判斷？", "每個重點能指回海報或來源的一處，才打勾。"], ["別組看不懂？", "很正常。挑一處改，改前改後會並排給大家看。"], ["上台講什麼？", "三件事：給誰看、最意外的一件事、請大家點哪裡。"]]
  };
  function ask(step, gapList) {
    var a = (ASK[step] || []).slice();
    if (gapList && gapList.length) a.unshift(["我卡在哪？", "還缺：" + gapList.join("、") + "。"]);
    return a;
  }

  /* 1–15 是組，16–99 是不分組的個人 */
  function gname(g, names) { g = Number(g) || 0; if (g >= 1 && g <= 15) return "第 " + g + " 組"; var n = names && names.length ? names[0] : ""; return "個人" + (n ? "・" + n : "（" + g + "）"); }
  /* 全班成就統計：每個成就有哪幾組（含個人）拿到；示範資料不算 */
  function badgeStats(docs) { var o = {}; BADGES.forEach(function (b) { o[b.id] = []; });
    (docs || []).forEach(function (d) { if (!d || d.demo) return; badges(d).forEach(function (b) { if (b.got) o[b.id].push(Number(d.g)); }); }); return o; }
  return { badgeStats: badgeStats, randomSample: randomSample, gname: gname, FAMS: FAMS, KINDS: KINDS, ORDER: ORDER, AUD: AUD, STEPS: STEPS, CHECKS: CHECKS, REACTS: REACTS, LIM: LIM, SAMPLES: SAMPLES,
    newDoc: newDoc, normalize: normalize, content: content, sampleContent: sampleContent, gaps: gaps, filledCells: filledCells, extras: extras,
    canPost: canPost, badges: badges, badgeCount: badgeCount, rank: rank, mineCheck: mineCheck, mineScore: mineScore, BADGES: BADGES, geminiMsgs: geminiMsgs, safe: safe, cut: cut, trim: trim, clamp: clamp, reactCount: reactCount, kindStats: kindStats, ask: ask, GLIM: GLIM, minutesLeft: minutesLeft };
});
