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
  function ref(p) { return db ? db.ref("tucheng1203/" + SESS + "/v3" + (p ? "/" + p : "")) : null; }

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
            ref("groups").on("value", function (s) { var v = s.val() || {}; Object.keys(v).forEach(function (g) { mem.groups[g] = tidy(v[g]); }); API.live = true; lsSet(); fire(); open(); }, function () { API.live = false; open(); });
            ref("hidden").on("value", function (s) { mem.hidden = s.val() || {}; fire(); }, function () {});
          }
        } catch (e) { db = null; }
        if (!db) open(); else setTimeout(open, 6000);
      });
    },
    watch: function (f) { subs.push(f); f(mem); },
    all: function () { return mem; },
    saveGroup: function (g, doc) {
      var d = clone(doc); mem.groups[g] = d; lsSet(); fire();
      var r = ref("groups/" + g), d2 = clone(d); delete d2.reacts; if (r && d2.kind) { r.update(d2).catch(function () {}); } /* 還沒挑樣子時資料庫不收，先只存這台 */
    },
    react: function (toG, fromG, r) {
      var d = mem.groups[toG]; if (!d) return; d.reacts = d.reacts || {}; d.reacts[fromG] = r; lsSet(); fire();
      var rf = ref("groups/" + toG + "/reacts/" + fromG); if (rf) rf.set(r).catch(function () {});
    },
    login: function (cb) { if (!db || !firebase.auth) return cb(null, "還沒連上"); firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(function (r) { cb(r.user.email); }).catch(function (e) { cb(null, e.code || "登入失敗"); }); },
    who: function (cb) { if (db && firebase.auth) firebase.auth().onAuthStateChanged(function (u) { cb(u ? u.email : ""); }); },
    hide: function (g, on) { if (on) mem.hidden[g] = true; else delete mem.hidden[g]; lsSet(); fire(); var r = ref("hidden/" + g); if (r) (on ? r.set(true) : r.remove()).catch(function () {}); },
    photo: function (g, data) { if (data === undefined) return mem.photos[g] || ""; try { mem.photos[g] = data; lsSet(); } catch (e) {} fire(); var r = ref("photos/" + g); if (r) r.set(data).catch(function () {}); },
    mine: function (g) { return mem.groups[g] || null; }
  };
  root.TCStore = API;
})(window);
