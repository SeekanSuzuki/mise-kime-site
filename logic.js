/* 行った記録の計算。画面に触れない部分だけをここに置く。 */
(function (root) {
  "use strict";

  var AGAIN = { 1: "また行きたい", 2: "どちらでも", 3: "もう行かなくていい" };
  var DAY = 24 * 60 * 60 * 1000;

  /* "YYYY-MM-DD" を正午の時刻にする。形が違えば null。 */
  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s === "string" ? s : "");
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
    return isNaN(d.getTime()) || d.getMonth() !== Number(m[2]) - 1 ? null : d;
  }

  function toDay(d) {
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  /* 最後に行った日が、今日から days 日以内なら true。記録が無い・読めない店は false。 */
  function isRecent(shop, days, now) {
    var v = parseDay(shop && shop.lastVisit);
    if (!v) return false;
    var today = parseDay(toDay(now));
    var diff = Math.round((today - v) / DAY);
    return diff <= days;
  }

  function excludeRecent(list, days, now) {
    return list.filter(function (s) { return !isRecent(s, days, now); });
  }

  function visitLabel(shop) {
    var v = parseDay(shop && shop.lastVisit);
    if (!v) return "未訪問";
    var a = AGAIN[shop.again];
    return "最後に行った日 " + toDay(v) + (a ? "(" + a + ")" : "");
  }

  /* まとめて追加: 1 行 1 店。「店名, エリア, ジャンル, 予算(1〜4), 行った日(YYYY-MM-DD)」。
     区切りは , 、 タブ。予算と行った日は省略できる(予算の既定は 2)。 */
  function parseBulk(text) {
    var items = [], errors = [];
    String(text || "").split(/\r?\n/).forEach(function (raw, i) {
      var line = raw.trim();
      if (!line) return;
      var f = line.split(/[,、，\t]/).map(function (x) { return x.trim(); });
      var bad = function (why) { errors.push({ line: i + 1, reason: why }); };
      if (f.length < 3 || !f[0] || !f[1] || !f[2]) return bad("店名・エリア・ジャンルが要ります");
      if (f.length > 5) return bad("項目が多すぎます");
      if (f[0].length > 40 || f[1].length > 20 || f[2].length > 20) return bad("文字数が長すぎます");
      var budget = 2;
      if (f[3]) {
        if (!/^[1-4]$/.test(f[3])) return bad("予算は 1〜4 で書いてください");
        budget = Number(f[3]);
      }
      var shop = { name: f[0], area: f[1], genre: f[2], budget: budget, people: ["solo", "small"], memo: "" };
      if (f[4]) {
        if (!parseDay(f[4])) return bad("行った日は 2030-01-31 の形で書いてください");
        shop.lastVisit = f[4];
      }
      items.push(shop);
    });
    return { items: items, errors: errors };
  }

  var api = { parseBulk: parseBulk, AGAIN: AGAIN, parseDay: parseDay, toDay: toDay, isRecent: isRecent, excludeRecent: excludeRecent, visitLabel: visitLabel };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MiseLogic = api;
})(typeof window !== "undefined" ? window : this);
