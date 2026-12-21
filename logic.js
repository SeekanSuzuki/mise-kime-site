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

  var api = { AGAIN: AGAIN, parseDay: parseDay, toDay: toDay, isRecent: isRecent, excludeRecent: excludeRecent, visitLabel: visitLabel };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MiseLogic = api;
})(typeof window !== "undefined" ? window : this);
