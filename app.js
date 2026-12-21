/* 店決め: 登録した店から条件に合うものを 3 つ選ぶ。データはこの端末の中にだけ置く。 */
(function () {
  "use strict";

  var KEY = "mise-kime:v1";
  var BUDGET = { 1: "1,000円まで", 2: "3,000円まで", 3: "5,000円まで", 4: "5,000円より上" };
  var PEOPLE = { solo: "1人", small: "2〜4人", large: "5人以上" };
  var L = window.MiseLogic;
  var $ = function (id) { return document.getElementById(id); };

  var shops = load();

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "{}");
      return Array.isArray(raw.shops) ? raw.shops : [];
    } catch (e) { return []; }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ shops: shops })); return true; }
    catch (e) { return false; }
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function uniq(field) {
    var seen = {};
    shops.forEach(function (s) { if (s[field]) seen[s[field]] = true; });
    return Object.keys(seen).sort();
  }

  function fillSelect(sel, values, anyLabel) {
    var keep = sel.value;
    sel.textContent = "";
    var any = el("option", null, anyLabel); any.value = ""; sel.append(any);
    values.forEach(function (v) { var o = el("option", null, v); o.value = v; sel.append(o); });
    sel.value = values.indexOf(keep) >= 0 ? keep : "";
  }

  function fillDatalist(list, values) {
    list.textContent = "";
    values.forEach(function (v) { var o = document.createElement("option"); o.value = v; list.append(o); });
  }

  /* 店の条件を、小さい札(チップ)の並びにする。 */
  function chips(s) {
    var wrap = el("div", "chips");
    var people = ["solo", "small", "large"].filter(function (k) { return s.people && s.people.indexOf(k) >= 0; })
      .map(function (k) { return PEOPLE[k]; }).join("・");
    [s.area, s.genre, BUDGET[s.budget] || "", people].filter(Boolean).forEach(function (t) { wrap.append(el("span", "chip", t)); });
    return wrap;
  }

  function showTab(name) {
    ["pick", "add", "list"].forEach(function (k) { $("tab-" + k).hidden = k !== name; });
    if (name !== "add") $("bulk").hidden = true;
    Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) {
      if (b.dataset.tab === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }

  /* 条件に合う店だけを返す。予算は「その金額までに収まる店」。 */
  function matches(list, q) {
    return list.filter(function (s) {
      if (q.area && s.area !== q.area) return false;
      if (q.genre && s.genre !== q.genre) return false;
      if (q.people && !(s.people && s.people.indexOf(q.people) >= 0)) return false;
      if (q.budget && Number(s.budget) > Number(q.budget)) return false;
      return true;
    });
  }

  function sample(list, n) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a.slice(0, n);
  }

  function renderAll() {
    fillSelect($("q-area"), uniq("area"), "どこでも");
    fillSelect($("q-genre"), uniq("genre"), "なんでも");
    fillDatalist($("areas"), uniq("area"));
    fillDatalist($("genres"), uniq("genre"));
    $("pick-btn").disabled = shops.length === 0;
    $("empty").hidden = shops.length > 0;
    $("count").textContent = "(" + shops.length + "件)";
    $("tab-count").textContent = shops.length ? String(shops.length) : "";
    $("no-shops").hidden = shops.length > 0;
    var ul = $("shops");
    ul.textContent = "";
    shops.forEach(function (s) {
      var li = el("li");
      var box = el("div");
      box.append(el("div", "name", s.name), chips(s));
      if (s.memo) box.append(el("div", "meta", s.memo));
      box.append(el("div", "meta visit", L.visitLabel(s)));
      var rec = el("button", "small", "記録"); rec.type = "button";
      rec.addEventListener("click", function () { toggleVisitForm(box, s, rec); });
      var del = el("button", "small", "消す"); del.type = "button";
      del.addEventListener("click", function () {
        if (!del.dataset.armed) {
          del.dataset.armed = "1"; del.textContent = "本当に消す"; del.classList.add("danger");
          setTimeout(function () {
            if (del.isConnected) { delete del.dataset.armed; del.textContent = "消す"; del.classList.remove("danger"); }
          }, 4000);
          return;
        }
        shops = shops.filter(function (x) { return x.id !== s.id; });
        save(); renderAll();
      });
      var btns = el("div", "btns"); btns.append(rec, del);
      li.append(box, btns);
      ul.append(li);
    });
  }

  function toggleVisitForm(box, s, btn) {
    var old = box.querySelector("form");
    if (old) { old.remove(); return; }
    var f = el("form", "visitform");
    var d = document.createElement("input"); d.type = "date"; d.required = true;
    d.value = L.parseDay(s.lastVisit) ? s.lastVisit : L.toDay(new Date());
    d.setAttribute("aria-label", "行った日");
    var a = document.createElement("select"); a.setAttribute("aria-label", "また行きたいか");
    [1, 2, 3].forEach(function (k) { var o = el("option", null, L.AGAIN[k]); o.value = String(k); a.append(o); });
    a.value = String(L.AGAIN[s.again] ? s.again : 2);
    var ok = el("button", "small", "保存"); ok.type = "submit";
    var msg = el("p", "note");
    f.append(d, a, ok, msg);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!L.parseDay(d.value)) { msg.textContent = "行った日を入れてください。"; return; }
      var prev = { lastVisit: s.lastVisit, again: s.again };
      s.lastVisit = d.value; s.again = Number(a.value);
      if (!save()) {
        s.lastVisit = prev.lastVisit; s.again = prev.again;
        msg.textContent = "保存できませんでした。";
        return;
      }
      renderAll();
    });
    box.append(f);
    d.focus();
  }

  function pick(ev) {
    ev.preventDefault();
    var q = { area: $("q-area").value, genre: $("q-genre").value, people: $("q-people").value, budget: $("q-budget").value };
    var pool = shops;
    var skip = $("q-skip").checked;
    if (skip) pool = L.excludeRecent(shops, Number($("q-days").value), new Date());
    var hit = matches(pool, q);
    var out = $("picks");
    out.textContent = "";
    if (!hit.length) {
      var rest = matches(shops, q).length;
      $("pick-note").textContent = skip && rest
        ? "最近行った店を外したため、候補がありません。外す設定を切るか、「最近」を短くしてください。"
        : "条件に合う店がありません。条件をゆるめるか、店を登録してください。";
      return;
    }
    var chosen = sample(hit, 3);
    $("pick-note").textContent = "合う店は " + hit.length + " 軒。" + (hit.length > 3 ? "もう一度押すと選び直します。" : "");
    chosen.forEach(function (s) {
      var li = el("li");
      li.append(el("div", "name", s.name), chips(s));
      if (s.memo) li.append(el("div", "meta", s.memo));
      out.append(li);
    });
    $("pick-btn").textContent = hit.length > 3 ? "選び直す" : "3つに絞る";
  }

  function add(ev) {
    ev.preventDefault();
    var name = $("a-name").value.trim(), area = $("a-area").value.trim(), genre = $("a-genre").value.trim();
    var people = [];
    if ($("a-solo").checked) people.push("solo");
    if ($("a-small").checked) people.push("small");
    if ($("a-large").checked) people.push("large");
    var note = $("add-note");
    if (!name || !area || !genre) { note.textContent = "店の名前・エリア・ジャンルを入れてください。"; return; }
    if (!people.length) { note.textContent = "向いている人数を1つ以上選んでください。"; return; }
    shops.push({
      id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name, area: area, genre: genre, budget: Number($("a-budget").value), people: people,
      memo: $("a-memo").value.trim()
    });
    if (!save()) {
      shops.pop();
      note.textContent = "保存できませんでした。ブラウザの設定で、このページの保存が止められていないか確かめてください。";
      return;
    }
    note.textContent = "登録しました: " + name;
    $("a-name").value = ""; $("a-memo").value = "";
    renderAll();
    $("a-name").focus();
  }

  /* まとめて追加。店名とエリアが同じ店はすでにあるので飛ばす。 */
  function bulk(ev) {
    ev.preventDefault();
    var r = L.parseBulk($("b-text").value);
    var have = {};
    shops.forEach(function (s) { have[s.name + "\n" + s.area] = true; });
    var added = [], dup = 0;
    r.items.forEach(function (it) {
      var k = it.name + "\n" + it.area;
      if (have[k]) { dup++; return; }
      have[k] = true;
      it.id = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      added.push(it);
    });
    var note = $("bulk-note"), errs = $("bulk-errors");
    errs.textContent = "";
    if (added.length) {
      var before = shops;
      shops = shops.concat(added);
      if (!save()) { shops = before; note.textContent = "保存できませんでした。"; return; }
    }
    note.textContent = added.length + " 件を登録しました。" + (dup ? "すでにある店 " + dup + " 件は飛ばしました。" : "") +
      (r.errors.length ? "読み取れない行が " + r.errors.length + " 行あります。" : "");
    if (!r.errors.length) $("b-text").value = "";
    else {
      var keep = $("b-text").value.split(/\r?\n/).filter(function (l, i) {
        return r.errors.some(function (e) { return e.line === i + 1; });
      });
      $("b-text").value = keep.join("\n");
      r.errors.forEach(function (e) { errs.append(el("li", null, "もとの " + e.line + " 行目: " + e.reason)); });
    }
    renderAll();
  }

  $("bulk-form").addEventListener("submit", bulk);
  $("open-bulk").addEventListener("click", function () {
    $("bulk").hidden = !$("bulk").hidden;
    if (!$("bulk").hidden) $("b-text").focus();
  });
  $("pick-form").addEventListener("submit", pick);
  $("pick-form").addEventListener("change", function () { $("pick-btn").textContent = "3つに絞る"; });
  $("add-form").addEventListener("submit", add);
  Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) {
    b.addEventListener("click", function () { showTab(b.dataset.tab); });
  });
  renderAll();
})();
