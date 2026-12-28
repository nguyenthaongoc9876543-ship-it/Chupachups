(function () {
  function el(id) { return document.getElementById(id); }
  function node(tag, text, cls) { var n = document.createElement(tag); n.textContent = text == null ? "" : text; if (cls) n.className = cls; return n; }
  function me() { var id = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id; return /^u\d+$/.test(id) ? id : "u4"; } // phiên demo dùng sinh viên u4
  function message(text, type) { el("state").hidden = false; el("state").className = "alert alert--" + type; el("state").textContent = text; }
  function load(tables, done) {
    el("retry").hidden = true; el("app").hidden = true; message("Đang tải dữ liệu…", "info");
    NetWizAPI.config.dbUrl = "../../db.json";
    NetWizAPI.init().then(function () { return Promise.all(tables.map(function (t) { return NetWizAPI.list(t); })); })
      .then(done).catch(function () { message("Không tải được dữ liệu.", "danger"); el("retry").hidden = false; });
  }

  var cards = [], i = 0, back = false, known = {}, key, quiz = null;
  function shuffle(a) { for (var j = a.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), t = a[j]; a[j] = a[k]; a[k] = t; } return a; }
  function show() {
    var c = cards[i], box = el("card");
    box.textContent = "";
    if (back) [c.description, "Tầng: " + c.layer, "Cổng: " + (c.port || "—"), "Giao vận: " + (c.transport || "—")].forEach(function (t) { box.appendChild(node("span", t)); });
    else box.append(node("strong", c.name), node("span", c.fullName), node("small", "Bấm để lật thẻ"));
    var n = cards.filter(function (x) { return known[x.id]; }).length;
    el("progress").max = cards.length; el("progress").value = n;
    el("progress-text").textContent = "Thẻ " + (i + 1) + "/" + cards.length + " · Đã nhớ " + n + "/" + cards.length + (c.id in known ? (known[c.id] ? " · Thẻ này: đã nhớ" : " · Thẻ này: chưa nhớ") : "");
  }
  function move(step) { i = (i + step + cards.length) % cards.length; back = false; show(); }
  function mark(value) {
    known[cards[i].id] = value;
    try { localStorage.setItem(key, JSON.stringify(known)); } catch (e) { /* chỉ mất tiến độ đã lưu */ }
    move(1);
  }
  function ask() {
    el("q-result").textContent = ""; el("q-options").textContent = ""; el("q-next").hidden = true;
    if (quiz.at >= quiz.list.length) {
      el("q-text").textContent = "Kết thúc: bạn được " + quiz.score + "/" + quiz.list.length + " điểm.";
      el("q-next").textContent = "Chơi lại"; el("q-next").hidden = false; quiz.done = true; el("q-next").focus(); return;
    }
    var c = quiz.list[quiz.at];
    el("q-info").textContent = "Câu " + (quiz.at + 1) + "/" + quiz.list.length + " · Điểm: " + quiz.score;
    el("q-text").textContent = "Giao thức nào khớp mô tả: “" + c.description + "”";
    var others = shuffle(cards.filter(function (x) { return x.id !== c.id; })).slice(0, 3);
    shuffle(others.concat(c)).forEach(function (o) {
      var b = node("button", o.name, "btn btn--outline"); b.type = "button";
      b.onclick = function () {
        var ok = o.id === c.id;
        if (ok) quiz.score++;
        el("q-options").querySelectorAll("button").forEach(function (x) { x.disabled = true; if (x.textContent === c.name) x.textContent = "✓ " + c.name; });
        if (!ok) b.textContent = "✗ " + o.name;
        el("q-result").textContent = ok ? "Đúng!" : "Sai. Đáp án đúng là " + c.name + ".";
        el("q-info").textContent = "Câu " + (quiz.at + 1) + "/" + quiz.list.length + " · Điểm: " + quiz.score;
        quiz.at++; el("q-next").textContent = quiz.at < quiz.list.length ? "Câu tiếp" : "Xem tổng điểm"; el("q-next").hidden = false; el("q-next").focus();
      };
      el("q-options").appendChild(b);
    });
  }
  function start() {
    load(["protocols"], function (r) {
      cards = r[0].filter(function (c) { return c.name && c.description; });
      if (!cards.length) { message("Chưa có thẻ giao thức nào.", "info"); return; }
      key = "netwiz_flash_" + me();
      try { known = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { known = {}; }
      el("state").hidden = true; el("app").hidden = false; show();
      if (cards.length < 4) { el("q-next").disabled = true; el("q-info").textContent = "Cần ít nhất 4 thẻ để chơi."; }
    });
  }
  el("card").onclick = function () { back = !back; show(); };
  el("prev").onclick = function () { move(-1); };
  el("next").onclick = function () { move(1); };
  el("yes").onclick = function () { mark(true); };
  el("no").onclick = function () { mark(false); };
  el("q-next").onclick = function () { if (!quiz || quiz.done) quiz = { list: shuffle(cards.slice()).slice(0, 10), at: 0, score: 0 }; ask(); };
  el("retry").onclick = start;
  start();
})();
