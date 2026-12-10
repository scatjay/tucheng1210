/* 學生頁共用：頂部導覽（學習單／成果包／文獻／作品牆）＋一行頁尾 */
(function () {
  try {
    var q = new URLSearchParams(location.search), s = q.get("s") === "test" ? "test" : "1203";
    var keep = q.get("s") === "test" ? "?s=test" : "";
    var g = Number(q.get("g")) || 0;
    if (!g) { try { g = Number(localStorage.getItem("tc3me:" + s)) || 0; } catch (e) {} }
    var file = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
    var cur = file === "slides" ? "index" : file;
    var items = [["index", "index.html" + keep, "學習單"],
      ["group", "group.html" + (g >= 1 && g <= 15 ? "?g=" + g + (keep ? "&s=test" : "") : keep), "成果包"],
      ["library", "library.html" + keep, "文獻"],
      ["wall", "wall.html" + keep, "作品牆"]];
    var nav = document.createElement("nav"); nav.className = "sitenav"; nav.setAttribute("aria-label", "網站導覽");
    items.forEach(function (it) { var a = document.createElement("a"); a.href = it[1]; a.textContent = it[2]; if (it[0] === cur) a.setAttribute("aria-current", "page"); nav.appendChild(a); });
    var host = document.querySelector(".wrap") || document.querySelector(".deck") || document.body;
    host.insertBefore(nav, host.firstChild);
    var f = document.createElement("footer"); f.className = "sitefoot";
    f.innerHTML = '楊智傑｜南臺科技大學 多媒體與電腦娛樂科學系・有問題請來信 <a href="mailto:chihchiehyang@stust.edu.tw">chihchiehyang@stust.edu.tw</a>';
    document.body.appendChild(f);
  } catch (e) {}
})();
