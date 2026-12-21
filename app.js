/* 店決め: 登録した店から条件に合うものを 3 つ選ぶ。データはこの端末の中にだけ置く。 */
(function () {
  "use strict";

  var KEY = "mise-kime:v1";
  var BUDGET = { 1: "1,000円まで", 2: "3,000円まで", 3: "5,000円まで", 4: "5,000円より上" };
  var PEOPLE = { solo: "1人", small: "2〜4人", large: "5人以上" };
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

  function describe(s) {
    var people = ["solo", "small", "large"].filter(function (k) { return s.people && s.people.indexOf(k) >= 0; })
      .map(function (k) { return PEOPLE[k]; }).join("・");
    var parts = [s.area, s.genre, BUDGET[s.budget] || "", people];
    if (s.memo) parts.push(s.memo);
    return parts.filter(Boolean).join(" / ");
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
    $("count").textContent = shops.length ? shops.length + " 軒" : "";
    var ul = $("shops");
    ul.textContent = "";
    shops.forEach(function (s) {
      var li = el("li");
      var box = el("div");
      box.append(el("div", "name", s.name), el("div", "meta", describe(s)));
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
      li.append(box, del);
      ul.append(li);
    });
  }

  function pick(ev) {
    ev.preventDefault();
    var q = { area: $("q-area").value, genre: $("q-genre").value, people: $("q-people").value, budget: $("q-budget").value };
    var hit = matches(shops, q);
    var out = $("picks");
    out.textContent = "";
    if (!hit.length) {
      $("pick-note").textContent = "条件に合う店がありません。条件をゆるめるか、店を登録してください。";
      return;
    }
    var chosen = sample(hit, 3);
    $("pick-note").textContent = "合う店は " + hit.length + " 軒。" + (hit.length > 3 ? "もう一度押すと選び直します。" : "");
    chosen.forEach(function (s) {
      var li = el("li");
      li.append(el("div", "name", s.name), el("div", "meta", describe(s)));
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

  $("pick-form").addEventListener("submit", pick);
  $("pick-form").addEventListener("change", function () { $("pick-btn").textContent = "3つに絞る"; });
  $("add-form").addEventListener("submit", add);
  renderAll();
})();
