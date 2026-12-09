/* 指令庫與積木台。每一則都會自動帶入你們組填的題目、材料、對象與樣子。沒有畫面，node 也能跑。 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./tc.js"));
  else root.TCP = factory(root.TC);
})(typeof self !== "undefined" ? self : this, function (TC) {
  "use strict";
  var T = TC.trim;
  var RULE = "只能用我給的材料；沒寫的請寫「資料沒寫」，不要補年份、人名、數字、引言。請全部用臺灣的繁體中文。";

  function vars(d) {
    d = TC.normalize(d);
    var c = TC.content(d), k = TC.KINDS[d.kind];
    return {
      line: T(c.line) || "（在這裡寫你們的一句話）",
      aud: d.aud || "（給誰看）",
      kind: k ? k.name : "（選一種樣子）",
      gem: k ? k.gem : "",
      mats: c.pts.length ? c.pts.map(function (p, i) { return (i + 1) + ". " + p.t + "（出處：" + (p.s || "還不確定") + "）"; }).join("\n") : "1. （在這裡貼上你們的重點與出處）",
      unsure: T(d.unsure) || "（還不確定的事）"
    };
  }
  function pack(v) { return "題目（一句話）：" + v.line + "\n給誰看：" + v.aud + "\n材料：\n" + v.mats + "\n還不確定：" + v.unsure; }

  /* ---------- 積木台 ---------- */
  var SLOTS = [
    { id: "tone", name: "口氣", color: "#2f6fb0", opts: [
      ["像朋友聊天", "口氣像朋友聊天，句子短。"], ["像博物館解說", "口氣像博物館解說牌，安靜、清楚。"],
      ["像新聞快報", "口氣像新聞快報，先講最重要的事，不誇大。"], ["像說給阿嬤聽", "口氣像說給阿嬤聽，不用難詞。"], ["像偵探辦案", "口氣像偵探辦案，一條一條攤開線索。"]] },
    { id: "look", name: "長相", color: "#7a4fb0", opts: [
      ["舊海報風", "畫面像舊海報：米色紙底、磚紅標題、大字。"], ["車站告示風", "畫面像車站告示：深底、大字、箭頭清楚。"],
      ["手帳拼貼風", "畫面像手帳拼貼：便利貼、膠帶、手寫感的框。"], ["極簡大字", "畫面極簡：一次只放一句大字，其他留白。"], ["夜間地圖風", "畫面像夜裡的地圖：深藍底、亮點標位置。"]] },
    { id: "play", name: "看的人做什麼", color: "#a85a12", opts: [
      ["點一下翻開", "看的人點一下卡片才翻開內容。"], ["拉一拉比較", "看的人拉一條拉桿比較兩邊。"],
      ["先猜再看", "看的人先猜一次，再看材料怎麼說。"], ["一站一站走", "看的人按「下一站」一段一段看。"], ["最後留一句", "看完最後讓看的人寫一句想法（只留在自己畫面上，不傳出去）。"]] },
    { id: "extra", name: "加料", color: "#1f7552", opts: [
      ["出處按鈕", "每一段旁邊放「出處」按鈕，按了才展開。"], ["不確定標籤", "不確定的地方貼上醒目的「還不確定」標籤。"],
      ["我能做的小事", "最後給看的人一件今天就做得到的小事。"], ["字很大", "手機直式優先，內文至少 18px，按鈕至少 44px。"], ["30 秒看完", "整個作品要讓人 30 秒內看完重點。"]] }
  ];
  function blockText(slot, id) {
    var s = SLOTS.filter(function (x) { return x.id === slot; })[0]; if (!s) return "";
    var o = s.opts.filter(function (x) { return x[0] === id; })[0]; return o ? o[1] : "";
  }
  /* 組好的指令：任務 → 材料 → 勾起來的積木 → 自己寫的一塊 → 守門 */
  function assemble(d) {
    d = TC.normalize(d); var v = vars(d), lines = [];
    SLOTS.forEach(function (s) { var t = blockText(s.id, d.blk[s.id]); if (t) lines.push("・" + t); });
    if (T(d.blk.own)) lines.push("・" + T(d.blk.own));
    var task = d.kind && TC.KINDS[d.kind].deliver === "script" ? "請直接在 Canvas 寫成文件。" : "請直接在 Canvas 做成一個網頁。";
    return "請幫我們把一張探究海報，做成「" + v.kind + "」。" + v.gem + task + "\n\n" + pack(v) + (lines.length ? "\n\n我們還要：\n" + lines.join("\n") : "") +
      "\n\n守則：" + RULE + "頁尾列「資料來源」與「這裡還不確定」。人物用簡單的剪影或圖示，不拿受苦的人開玩笑。不要加任何需要 AI 或登入才能用的功能。";
  }

  /* ---------- 指令庫 ---------- */
  function P(id, name, fn) { return { id: id, name: name, text: fn }; }
  var GROUPS = [
    { id: "nb", tool: "nb", act: 1, name: "問自己的資料", where: "NotebookLM：先把你們的海報文字或報告放進「來源」，再貼到對話框。", items: [
      P("nb1", "抓出三件事", function (v) { return "只根據我放的來源：給「" + v.aud + "」看的話，最值得記住的三件事是什麼？每一件用一句話，並指出是來源裡的哪一段。來源沒寫的就說沒寫。請用繁體中文。"; }),
      P("nb2", "哪句沒有根據", function () { return "只根據我放的來源：裡面有哪些句子是結論或感想，卻看不到根據？請逐句列出，並說還需要查什麼。請用繁體中文。"; }),
      P("nb3", "十秒一句話", function (v) { return "只根據我放的來源，幫「" + v.aud + "」寫 5 個不同的「十秒內講得完的一句話」。每句下面註明依據哪一段。不要誇大。請用繁體中文。"; }),
      P("nb4", "看的人會問什麼", function (v) { return "假裝你是「" + v.aud + "」，第一次聽到這件事。你最想問的 5 個問題是什麼？哪幾題我的來源回答得了、哪幾題回答不了？請用繁體中文。"; }),
      P("nb5", "另一種說法", function () { return "我的來源裡，對同一件事有沒有不同的說法或不同立場的人？請並排列出，各附來源段落。如果只有一種說法，請直接告訴我缺哪一邊。請用繁體中文。"; }),
      P("nb6", "還不確定的地方", function () { return "請列出我的來源裡互相矛盾、含糊，或只有一個來源撐著的地方。每一點寫：哪裡不確定、可以去哪裡查。請用繁體中文。"; }),
      P("nb7", "意外的一件事", function () { return "只根據我放的來源：哪一件事最容易讓第一次聽到的人感到意外？給 3 個候選，附來源段落。請用繁體中文。"; }),
      P("nb8", "地點、人物、時間表", function () { return "只根據我放的來源，列一張表：時間、地點、人物（只用職稱或身分也可以）、發生什麼、出處段落。查不到的格子寫「資料沒寫」。請用繁體中文。"; }),
      P("nb9", "語音摘要要聽什麼", function (v) { return "請用臺灣的繁體中文（國語），給「" + v.aud + "」聽。只講三件事和一件還不確定的事，不要補來源沒有的內容。"; }),
      P("nb10", "做一張小測驗", function () { return "根據我的來源出 3 題選擇題，讓看完作品的人試試。每題附正確答案的來源段落。請用繁體中文。"; })
    ] },
    { id: "idea", tool: "gm", act: 1, name: "想點子", where: "Gemini：直接貼到對話框。", items: [
      P("i1", "九種樣子各一個點子", function (v) { return "我們要把探究海報轉成別人喜歡看的作品。樣子有：一分鐘短片、聲音故事、五張圖卡、小繪本、地圖導覽、小展覽、拉桿比較、三選一、一封信。請每種各給一個具體點子（一句話），不要寫長篇。\n" + pack(v) + "\n" + RULE; }),
      P("i2", "瘋狂點子 10 個", function (v) { return "不要怕奇怪：給我 10 個把這份材料變成作品的點子，一半要很簡單（30 分鐘做得完），一半要很大膽。每個一句話。\n" + pack(v) + "\n" + RULE; }),
      P("i3", "幫我們三選一", function (v) { return "我們只有 35 分鐘、一支手機或一台電腦、不會寫程式。請在三個做法裡比較哪個最可能做完又讓「" + v.aud + "」喜歡，用三行表格回答。\n" + pack(v) + "\n" + RULE; }),
      P("i4", "先扮看的人", function (v) { return "你現在扮演「" + v.aud + "」，不認識這件事、很容易滑走。看到我們的一句話，你的第一反應是什麼？什麼會讓你停下來？\n" + pack(v) + "\n" + RULE; }),
      P("i5", "加一個限制", function (v) { return "加一個有趣的限制：整個作品每個畫面最多 20 個字。請給 3 種做法。\n" + pack(v) + "\n" + RULE; }),
      P("i6", "反過來想", function (v) { return "反過來想：怎樣的做法一定會讓「" + v.aud + "」看不下去？列 5 個，再各給一個修正方法。\n" + pack(v) + "\n" + RULE; })
    ] },
    { id: "make", tool: "gm", act: 2, name: "做出來", where: "Gemini：在輸入框下方按「＋」選 Canvas，再貼上。", items: [
      P("m1", "直接做目前的樣子", function (v) { return "請直接在 Canvas 把這份材料做成「" + v.kind + "」。" + v.gem + "\n" + pack(v) + "\n" + RULE + "手機直式優先。"; }),
      P("m2", "做三個不同版本", function (v) { return "請直接在 Canvas 做一個網頁，上面有三個按鈕，切換三種完全不同的呈現方式（同一份材料），讓我們挑。\n" + pack(v) + "\n" + RULE; }),
      P("m3", "五張圖卡", function (v) { return "請直接在 Canvas 做 5 張方形圖卡（封面、三個重點、出處），可以左右滑，每張字不超過 30 字。\n" + pack(v) + "\n" + RULE; }),
      P("m4", "一分鐘分鏡", function (v) { return "請在 Canvas 寫一份 60 秒直式短片分鏡表：秒數、畫面要拍什麼、旁白要念的話、字幕。只用手機就能拍，不拍到別人的臉。\n" + pack(v) + "\n" + RULE; }),
      P("m5", "聲音故事講稿", function (v) { return "請在 Canvas 寫 1 分鐘聲音故事講稿，兩個人念，標出停頓和一個音效提示。不要替真實人物編台詞。\n" + pack(v) + "\n" + RULE; }),
      P("m6", "四頁小繪本", function (v) { return "請直接在 Canvas 做四頁可翻頁的小繪本網頁，插圖用簡單的圖形和剪影。\n" + pack(v) + "\n" + RULE; }),
      P("m7", "三點導覽", function (v) { return "請直接在 Canvas 做三個點的導覽網頁，走到那一點才看到內容；地圖畫出三個點的相對位置就好，不用定位、不用放 Google 地圖。\n" + pack(v) + "\n" + RULE; }),
      P("m8", "展覽說明卡", function (v) { return "請直接在 Canvas 做三張展覽說明卡（A6 大小可列印）：標題、50 字內說明、出處。\n" + pack(v) + "\n" + RULE; }),
      P("m9", "倡議信", function (v) { return "請在 Canvas 寫一封一頁的信：一個清楚的請求、三個理由各附出處、有禮貌、不指控個人。\n" + pack(v) + "\n" + RULE; }),
      P("m10", "只畫一張主視覺", function (v) { return "請畫一張主視覺插圖，主題：" + v.line + "。風格是扁平版畫，人物用剪影，不要任何文字，畫成插畫、不要像老照片。"; })
    ] },
    { id: "remix", tool: "gm", act: 2, name: "改一改（黑客區）", where: "Gemini：接在做好的作品後面貼。一次只貼一則，看哪裡變了。", items: [
      P("r1", "只改一處", function () { return "只改一處：（寫你想改的那一處）。其他一律不動。改完用一句話告訴我改了哪裡。"; }),
      P("r2", "字砍一半", function () { return "把畫面上的字砍掉一半，保留所有出處。不要加新內容。改完列出你刪了哪幾句。"; }),
      P("r3", "手機更好按", function () { return "請改成手機直式優先：內文至少 18px、按鈕至少 44px、不能左右捲動。其他不動。"; }),
      P("r4", "看得更清楚", function () { return "檢查文字和背景的對比，改成亮暗環境都看得清楚；不要只用顏色分辨兩種東西。其他不動。"; }),
      P("r5", "加一個小驚喜", function () { return "加一個小小的驚喜互動（例如點三下出現一件事），內容只能用原本的材料。改完告訴我怎麼觸發。"; }),
      P("r6", "加來源抽屜", function () { return "加一個「資料來源」抽屜，按了才展開；每一個重點旁邊標號對應。沒有出處的標「還不確定」。"; }),
      P("r7", "換一種看的人", function () { return "同一份內容改給完全不同的人看（寫是誰：　　　）。只改語氣和順序，事實一個字都不能多。"; }),
      P("r8", "說出你改了什麼", function () { return "請用三行告訴我：上一版和這一版差在哪裡、哪些內容是你自己加的、哪些是我給的。"; })
    ] },
    { id: "check", tool: "check", act: 3, name: "挑毛病", where: "Gemini 或 NotebookLM：把你們的作品文字一起貼上。", items: [
      P("c1", "抓出多出來的事", function (v) { return "下面是我們的原始材料，再下面是作品裡的文字。請逐句比對，列出作品裡有、材料裡沒有的內容（年份、人名、數字、引言、因果）。沒有就說沒有。\n【材料】\n" + v.mats + "\n【作品文字】\n（貼在這裡）"; }),
      P("c2", "挑剔的觀眾", function (v) { return "你是很挑剔的「" + v.aud + "」。看完作品只准說三件看不懂或不相信的事，不要稱讚。\n【作品文字】\n（貼在這裡）"; }),
      P("c3", "會不會讓人不舒服", function () { return "請檢查這份作品：有沒有只講一邊、取笑受苦的人、把一群人講成同一種樣子、或點名真實個人？逐條說明並給改法。\n【作品文字】\n（貼在這裡）"; }),
      P("c4", "十秒測試", function () { return "只看標題和第一個畫面，你以為這個作品在講什麼？用一句話回答，不要猜得太好心。\n【標題與第一個畫面的字】\n（貼在這裡）"; }),
      P("c5", "出處核對清單", function (v) { return "把下面每一個重點做成核對清單：重點、出處、要打開哪裡確認、確認後打勾欄。不要幫我們打勾。\n" + v.mats; })
    ] },
    { id: "stage", tool: "gm", act: 3, name: "準備上台", where: "Gemini：直接貼到對話框。", items: [
      P("s1", "一分鐘關鍵字卡", function (v) { return "幫我們做上台一分鐘的關鍵字卡（不要整篇講稿）：給誰看、最意外的一件事、請大家點哪裡。\n" + pack(v) + "\n" + RULE; }),
      P("s2", "開場一句", function (v) { return "給我 5 個上台開場的第一句話，每句 20 字內，不誇大。\n" + pack(v) + "\n" + RULE; }),
      P("s3", "被問倒怎麼辦", function (v) { return "台下最可能問的 3 個問題是什麼？材料回答不了的，請幫我們寫一句誠實的回答。\n" + pack(v) + "\n" + RULE; })
    ] },
    { id: "help", tool: "gm", act: 2, name: "卡住了", where: "Gemini：哪裡卡住貼哪一則。", items: [
      P("h1", "畫面是空白的", function () { return "剛剛做的預覽是空白或壞掉的。請找出原因、修好，並用一句話說明。不要改內容。"; }),
      P("h2", "它自己亂編", function () { return "你加了我沒給的內容。請全部刪掉，只留我給的材料，沒寫的地方寫「資料沒寫」。"; }),
      P("h3", "出現簡體字或英文", function () { return "請把畫面上所有文字改成臺灣的繁體中文，用詞也用臺灣的說法。其他不動。"; }),
      P("h4", "它說不能做", function () { return "這是高中探究課的作品練習，內容都來自公開資料並附出處。請告訴我哪一句讓你不能做，並建議中性的寫法。"; }),
      P("h5", "太複雜了", function () { return "太複雜了。請改成只有三個畫面、每個畫面一個按鈕的簡單版本。"; })
    ] }
  ];
  /* 填空範本：複製後自己改，再貼到「自己下指令」 */
  var STARTERS = [
    ["四件事填空", "我們要給（誰）看。請幫我（做什麼）。不要（不要什麼）。做好的標準是（怎樣算好）。"],
    ["角色扮演", "你扮演（誰），我給你看我們的作品。只准問（幾）個問題，不要幫我改，只能用我貼的字。"],
    ["限制挑戰", "請把內容做成（樣子），但有一個限制：（限制）。只用我給的材料，看完要讓人記得（一件事）。"]
  ];
  function render(item, d) { return TC.safe(item.text(vars(d))); }
  function find(id) { var r = null; GROUPS.forEach(function (g) { g.items.forEach(function (i) { if (i.id === id) r = i; }); }); return r; }
  return { SLOTS: SLOTS, GROUPS: GROUPS, STARTERS: STARTERS, RULE: RULE, vars: vars, pack: pack, assemble: assemble, blockText: blockText, render: render, find: find };
});
