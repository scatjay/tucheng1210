/* 資料薄層（黑客松版）。
   現在 ONLINE=false：不連任何外部服務，資料只存在這台裝置。要全班同步，必須先在線上資料庫加上
   rules_v3_proposal.json 的區塊、驗過，再把 ONLINE 改成 true。
   原本的兩種模式：
   ?demo=1：完全不連外，用記憶體＋localStorage（三個頁面互通），內含兩組標「示範」的假資料。
   一般：Firebase RTDB（tucheng1203/{場次}/v2/…；SDK 在這裡才動態載入），連不上就安靜退回 localStorage。
   學生網址不可能誤連模擬器：?emu=1 只在 localhost 生效。 */
(function (root) {
  "use strict";
  var TC = root.TC, q = new URLSearchParams(location.search);
  var ONLINE = true;
  var DEMO = q.get("demo") === "1";
  var SESS = q.get("s") === "test" ? "test" : "1203";
  var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var EMU = isLocal && q.get("emu") === "1";
  var CFG = { apiKey: "AIzaSyBwPR0oE5VK0eBlqq8JY1B56UXy3R9cyng", authDomain: "gen-lang-client-0929530380.firebaseapp.com",
    databaseURL: "https://gen-lang-client-0929530380-default-rtdb.asia-southeast1.firebasedatabase.app", projectId: "gen-lang-client-0929530380" };
  var KEY = "tc3:" + (DEMO ? "demo" : SESS);
  /* 課堂代碼：資料庫位置＝場次-代碼，代碼只存在資料庫規則裡；輸入後先試讀一次，讀得到才算對 */
  var CODEKEY = "tc3code";
  function codeGet() { var k = (q.get("k") || "").trim(); if (k) return k; try { return localStorage.getItem(CODEKEY) || ""; } catch (e) { return ""; } }
  function dbSess(c) { return SESS === "test" ? "test" : SESS + "-" + c; }
  var DBSESS = dbSess(codeGet());
  var NICKKEY = "tc3nick", DEVKEY = "tc3dev";
  var NEEDNICK = !/(wall|teacher|paper)\.html$/.test(location.pathname);
  function nickGet() { try { return localStorage.getItem(NICKKEY) || ""; } catch (e) { return ""; } }
  function devId() { try { var d = localStorage.getItem(DEVKEY); if (!d) { d = Math.random().toString(36).slice(2, 12).replace(/[^a-z0-9]/g, "x"); while (d.length < 8) d += "x"; localStorage.setItem(DEVKEY, d); } return d; } catch (e) { return "nostore01"; } }
  var mem = { groups: {}, hidden: {}, photos: {} }, subs = [], db = null, ready = false;

  function lsGet() { try { var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function lsSet() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 沒有儲存空間也能用 */ } }
  function fire() { subs.forEach(function (f) { try { f(mem); } catch (e) {} }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  /* 組號是數字時，資料庫會把留言回成陣列、空位是 null；整理成物件，畫面才不會壞 */
  function tidy(d) { if (d && d.reacts) { var o = {}; Object.keys(d.reacts).forEach(function (k) { if (d.reacts[k]) o[k] = d.reacts[k]; }); d.reacts = o; } return d; }

  function seed() {
    var a = TC.sampleContent("slide"), b = TC.sampleContent("letter");
    function mk(g, kind, c, extra) {
      var d = TC.normalize({ g: g, kind: kind, line: c.line, aud: c.aud, pts: c.pts, ck: [true, true, true], posted: true, step: 3, t: Date.now() - g * 60000, demo: true });
      for (var k in extra) d[k] = extra[k]; return d;
    }
    mem.groups[7] = mk(7, "slide", a, { reacts: { 8: { c: "got", s: "一拉就懂，兩邊都有講到", t: Date.now() - 30000 } } });
    mem.groups[8] = mk(8, "letter", b, { reacts: { 7: { c: "more", s: "想看寄出去之後市府怎麼說", t: Date.now() - 20000 } },
      chg: { what: "一句話", before: "安南區的公車，想請你們改一件事", after: "請讓安南醫院和學校都有查得到時間的車" } });
  }

  function loadFirebase(cb) {
    var n = 0, urls = ["https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"];
    function next() {
      if (n >= urls.length) return cb(true);
      var s = document.createElement("script"); s.src = urls[n++]; s.onload = next; s.onerror = function () { cb(false); }; document.head.appendChild(s);
    }
    next();
  }
  function ref(p) { return db ? db.ref("tucheng1203/" + DBSESS + "/v3" + (p ? "/" + p : "")) : null; }

  var API = {
    demo: DEMO, sess: SESS, live: false, online: ONLINE,
    init: function (cb) {
      var saved = lsGet(); if (saved) { mem = saved; mem.groups = mem.groups || {}; mem.hidden = mem.hidden || {}; mem.photos = mem.photos || {}; Object.keys(mem.groups).forEach(function (g) { tidy(mem.groups[g]); }); }
      if (DEMO || !ONLINE) {
        if (DEMO && !mem.groups[7] && !mem.groups[8]) seed();
        lsSet(); ready = true;
        window.addEventListener("storage", function (e) { if (e.key === KEY) { var s = lsGet(); if (s) { mem = s; fire(); } } });
        cb && cb(); return;
      }
      /* 先等第一次讀回全班資料再開頁面（最多 6 秒），同組換手機或第二台才不會拿空白蓋掉已填的內容 */
      var opened = false; function open() { if (opened) return; opened = true; ready = true; cb && cb(); }
      loadFirebase(function (ok) {
        try {
          if (ok && root.firebase) {
            if (!firebase.apps.length) firebase.initializeApp(CFG);
            db = firebase.database(); if (EMU) db.useEmulator("127.0.0.1", Number(q.get("emuport")) || 9000);
            return askCode(function () { start(); });
          }
        } catch (e) { db = null; }
        if (!db) open();
        function start() {
          try {
            ref("groups").on("value", function (s) { var v = s.val() || {}; Object.keys(v).forEach(function (g) { mem.groups[g] = tidy(v[g]); }); API.live = true; lsSet(); fire(); open(); }, function () { API.live = false; open(); });
            ref("hidden").on("value", function (s) { mem.hidden = s.val() || {}; fire(); }, function () {});
          } catch (e) { db = null; open(); }
          setTimeout(open, 6000);
        }
        function askCode(done) {
          var c = codeGet();
          function close() { var b = document.getElementById("tc-code"); if (b) b.remove(); done(); }
          function tryCode(c, ok, fail) {
            DBSESS = dbSess(c);
            ref("groups").once("value").then(function () { try { localStorage.setItem(CODEKEY, c); } catch (e) {} ok(); },
              function () { DBSESS = dbSess(""); fail(); });
          }
          function show(needCode) {
            var b = document.createElement("div"); b.id = "tc-code";
            b.setAttribute("style", "position:fixed;inset:0;z-index:9999;background:#f3ead8;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto");
            var inp = "width:100%;box-sizing:border-box;font-size:24px;text-align:center;padding:10px;border:2px solid #c9b48f;border-radius:10px;min-height:52px;margin-bottom:6px;color:#2b2118;background:#fff";
            b.innerHTML = '<form style="background:#fffaf0;color:#2b2118;border-radius:16px;padding:20px;max-width:360px;width:100%;font-size:18px;box-shadow:0 8px 30px rgba(0,0,0,.18);margin:auto 0">' +
              '<div style="font-weight:700;font-size:24px;color:#b03a2e;text-align:center">海報變作品</div>' +
              '<div style="text-align:center;margin:2px 0 6px;color:#6b5a45;font-size:15px">土城高中・探究與實作的成果視覺化展示</div>' +
              (NEEDNICK ? '<div id="tc-morph" style="text-align:center;margin:4px 0 10px"><div id="tc-morph-hint" style="color:#6b5a45;font-size:14px">點一下變成 QR，掃了就能進來</div></div>' : '') +
              (needCode && SESS !== "test" ? '<label style="display:block;margin-bottom:4px">課堂代碼（寫在黑板上）</label><input id="tc-code-in" inputmode="numeric" autocomplete="off" maxlength="12" style="' + inp + ';letter-spacing:6px">' : '') +
              (NEEDNICK && !nickGet() ? '<label style="display:block;margin:8px 0 4px">你的暱稱（大家會看到，不用寫本名）</label><input id="tc-nick-in" autocomplete="off" maxlength="12" style="' + inp + '">' : '') +
              '<div id="tc-code-msg" style="min-height:24px;color:#b3261e;margin:8px 0"></div>' +
              '<button id="tc-go" type="submit" style="width:100%;min-height:48px;font-size:20px;border:0;border-radius:10px;background:#1f6f6a;color:#fff">進入</button></form>';
            document.body.appendChild(b);
            mountMorph(b.querySelector("#tc-morph"));
            var msg = b.querySelector("#tc-code-msg");
            b.querySelector("form").addEventListener("submit", function (e) {
              e.preventDefault();
              var ni = b.querySelector("#tc-nick-in"), nk = ni ? ni.value.trim() : "";
              if (ni && !nk) { msg.textContent = "請寫一個暱稱"; ni.focus(); return; }
              function saveNick() { if (ni) { try { localStorage.setItem(NICKKEY, nk.slice(0, 12)); } catch (e) {} } }
              var ci = b.querySelector("#tc-code-in");
              if (!ci) { saveNick(); return close(); }
              var v = ci.value.trim(); if (!v) { msg.textContent = "請輸入課堂代碼"; ci.focus(); return; }
              msg.textContent = "確認中…";
              tryCode(v, function () { saveNick(); close(); }, function () { msg.textContent = "代碼不對，再看一次黑板"; ci.focus(); });
            });
            setTimeout(function () { var i = b.querySelector("input"); if (i) i.focus(); }, 50);
          }
          function mountMorph(w) {
            if (!w) return;
            try {
              if (!window.qrcode || !window.WalkMorph3D || !WalkMorph3D.supported()) throw 0;
              var url = location.origin + location.pathname.replace(/[^/]*$/, ""), hint = w.querySelector("#tc-morph-hint");
              var api = WalkMorph3D.mount(w, url, false, { onToggle: function (toQR) { hint.textContent = toQR ? "掃這個就能進來・再點一下回場景" : "點一下變成 QR，掃了就能進來"; } }, null);
              if (!api) throw 0; var sb = w.querySelector("#sfx-btn"); if (sb) sb.remove(); var cv = api.canvas || w.querySelector("canvas"); if (cv) { cv.style.margin = "0 auto"; cv.style.display = "block"; cv.style.maxWidth = "100%"; w.insertBefore(cv, hint); }
            } catch (e) { try { var q2 = qrcode(0, "M"); q2.addData(location.origin + location.pathname.replace(/[^/]*$/, "")); q2.make(); w.insertAdjacentHTML("afterbegin", q2.createSvgTag({ cellSize: 6, margin: 2 })); w.querySelector("#tc-morph-hint").textContent = "掃這個就能進來"; } catch (e2) { w.style.display = "none"; } }
          }
          function afterCode() { if (NEEDNICK && !nickGet()) show(false); else done(); }
          if (SESS === "test" && q.get("qr") !== "1") return afterCode();
          if (q.get("qr") === "1") { DBSESS = dbSess(""); return show(true); }
          if (c) tryCode(c, afterCode, function () { try { localStorage.removeItem(CODEKEY); } catch (e) {} show(true); }); else show(true);
        }
      });
    },
    watch: function (f) { subs.push(f); f(mem); },
    all: function () { return mem; },
    saveGroup: function (g, doc) {
      var d = clone(doc); mem.groups[g] = d; lsSet(); fire();
      var r = ref("groups/" + g), d2 = clone(d); delete d2.reacts; if (r && d2.kind) { delete d2.who; r.update(d2).then(function () { var nk = nickGet(); if (nk) ref("groups/" + g + "/who/" + devId()).set(nk).catch(function () {}); }).catch(function () {}); } /* 還沒挑樣子時資料庫不收，先只存這台 */
    },
    react: function (toG, fromG, r) {
      var d = mem.groups[toG]; if (!d) return; d.reacts = d.reacts || {}; d.reacts[fromG] = r; lsSet(); fire();
      var rf = ref("groups/" + toG + "/reacts/" + fromG); if (rf) rf.set(r).catch(function () {});
    },
    login: function (cb) { if (!db || !firebase.auth) return cb(null, "還沒連上"); firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(function (r) { cb(r.user.email); }).catch(function (e) { cb(null, e.code || "登入失敗"); }); },
    who: function (cb) { if (db && firebase.auth) firebase.auth().onAuthStateChanged(function (u) { cb(u ? u.email : ""); }); },
    hide: function (g, on) { if (on) mem.hidden[g] = true; else delete mem.hidden[g]; lsSet(); fire(); var r = ref("hidden/" + g); if (r) (on ? r.set(true) : r.remove()).catch(function () {}); },
    photo: function (g, data) { if (data === undefined) return mem.photos[g] || ""; try { mem.photos[g] = data; lsSet(); } catch (e) {} fire(); var r = ref("photos/" + g); if (r) r.set(data).catch(function () {}); },
    nick: nickGet,
    names: function (d) { var w = (d && d.who) || {}; return Object.keys(w).map(function (k) { return w[k]; }).filter(Boolean); },
    mine: function (g) { return mem.groups[g] || null; }
  };
  root.TCStore = API;
})(window);
