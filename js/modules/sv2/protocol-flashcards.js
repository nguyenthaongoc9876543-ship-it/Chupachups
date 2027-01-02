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

  var cards = [], allCards = [], i = 0, back = false, known = {}, key, quiz = null;
  function shuffle(a) { for (var j = a.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), t = a[j]; a[j] = a[k]; a[k] = t; } return a; }
  function show() {
    var c = cards[i], front = el("card-front"), rear = el("card-back"), facts = node("span", "", "fc-facts");
    front.textContent = ""; rear.textContent = "";
    [front, rear].forEach(function (side) {
      var top = node("span", "", "fc-top");
      top.append(node("span", "Tầng " + c.layer, "fc-tag"), node("span", "Thẻ " + (i + 1) + " / " + cards.length, "fc-tag"));
      side.appendChild(top);
    });
    front.append(node("strong", c.name), node("span", c.fullName, "fc-full"), node("small", "↻ Bấm để lật thẻ"));
    ["Cổng: " + (c.port || "—"), "Giao vận: " + (c.transport || "—")].forEach(function (t) { facts.appendChild(node("span", t)); });
    rear.append(node("span", c.description, "fc-desc"), facts, node("small", "↻ Bấm để lật lại"));
    var n = cards.filter(function (x) { return known[x.id]; }).length;
    el("progress").max = cards.length; el("progress").value = n;
    el("known-count").textContent = n + " / " + cards.length + " thẻ";
    el("known-state").textContent = "Đã nhớ" + (c.id in known ? (known[c.id] ? " · thẻ này: đã nhớ" : " · thẻ này: chưa nhớ") : "");
    face();
  }
  // Chỉ đổi mặt, không vẽ lại thẻ, để hiệu ứng lật chạy được
  function face() {
    var shown = el(back ? "card-back" : "card-front");
    el("card").classList.toggle("is-flipped", back);
    el("card-front").setAttribute("aria-hidden", String(back));
    el("card-back").setAttribute("aria-hidden", String(!back));
    el("card-live").textContent = Array.prototype.map.call(shown.querySelectorAll("strong, small, span:not(.fc-facts):not(.fc-top)"), function (x) { return x.textContent; }).join(". ");
  }
  // Sang thẻ khác: úp về mặt trước ngay, không để lộ đáp án của thẻ mới trong lúc xoay
  function move(step) {
    var inner = el("card").firstElementChild;
    i = (i + step + cards.length) % cards.length; back = false;
    inner.style.transition = "none"; show(); void inner.offsetWidth; inner.style.transition = "";
  }
  function mark(value) {
    known[cards[i].id] = value;
    try { localStorage.setItem(key, JSON.stringify(known)); } catch (e) { /* chỉ mất tiến độ đã lưu */ }
    move(1);
  }
  function ask() {
    el("q-result").textContent = ""; el("q-options").textContent = ""; el("q-next").hidden = true;
    el("q-summary").hidden = true; el("q-summary").textContent = "";
    el("q-progress").hidden = false; el("q-progress").max = quiz.list.length; el("q-progress").value = quiz.at;
    if (quiz.at >= quiz.list.length) {
      el("q-info").textContent = "Hoàn thành " + quiz.list.length + "/" + quiz.list.length + " câu";
      el("q-text").textContent = "";
      el("q-summary").append(node("span", "Kết thúc! Bạn được"), node("strong", quiz.score + "/" + quiz.list.length), node("span", "điểm"));
      el("q-summary").hidden = false;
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
        el("q-options").querySelectorAll("button").forEach(function (x) { x.disabled = true; if (x.textContent === c.name) { x.textContent = "✓ " + c.name; x.classList.add("is-right"); } });
        if (!ok) { b.textContent = "✗ " + o.name; b.classList.add("is-wrong"); }
        el("q-result").textContent = ok ? "Đúng!" : "Sai. Đáp án đúng là " + c.name + ".";
        el("q-info").textContent = "Câu " + (quiz.at + 1) + "/" + quiz.list.length + " · Điểm: " + quiz.score;
        quiz.at++; el("q-progress").value = quiz.at; el("q-next").textContent = quiz.at < quiz.list.length ? "Câu tiếp" : "Xem tổng điểm"; el("q-next").hidden = false; el("q-next").focus();
      };
      el("q-options").appendChild(b);
    });
  }
  function start() {
    load(["protocols", "exercises"], function (r) {
      allCards = r[0].filter(function (c) { return c.name && c.description; });
      cards = allCards;
      if (!cards.length) { message("Chưa có thẻ giao thức nào.", "info"); return; }
      key = "netwiz_flash_" + me();
      try { known = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { known = {}; }
      var layers = [];
      allCards.forEach(function (c) { if (layers.indexOf(c.layer) === -1) layers.push(c.layer); });
      var sel = el("fc-layer");
      if (sel) { layers.forEach(function (l) { var o = document.createElement("option"); o.value = l; o.textContent = l; sel.appendChild(o); }); sel.onchange = applyLayer; }
      applyLayer();
      // Link từ trang bài học/protocol-flashcards.html?id=e5 → mở thẳng thẻ giao thức của bài tập đó (hoặc id giao thức p2)
      var want = new URLSearchParams(location.search).get("id");
      if (want) {
        var ex = (r[1] || []).filter(function (e) { return e.id === want; })[0];
        var pid = ex && ex.params && ex.params.protocolId ? ex.params.protocolId : want;
        var fi = cards.map(function (c) { return c.id; }).indexOf(pid);
        if (fi === -1 && sel && sel.value) { sel.value = ""; applyLayer(); fi = cards.map(function (c) { return c.id; }).indexOf(pid); }
        if (fi !== -1) { i = fi; back = false; show(); }
      }
      if (cards.length < 4) { el("q-next").disabled = true; el("q-info").textContent = "Cần ít nhất 4 thẻ để chơi."; }
    });
  }
  function applyLayer() {
    var sel = el("fc-layer"), layer = sel ? sel.value : "";
    cards = allCards.filter(function (c) { return !layer || c.layer === layer; });
    i = 0; back = false;
    if (!cards.length) { message("Không có thẻ nào ở tầng này.", "info"); return; }
    el("state").hidden = true; el("app").hidden = false; show();
  }
  el("card").onclick = function () { back = !back; face(); };
  el("prev").onclick = function () { move(-1); };
  el("next").onclick = function () { move(1); };
  el("yes").onclick = function () { mark(true); };
  el("no").onclick = function () { mark(false); };
  el("q-next").onclick = function () { if (!quiz || quiz.done) quiz = { list: shuffle(cards.slice()).slice(0, 10), at: 0, score: 0 }; ask(); };
  el("retry").onclick = start;
  start();
})();
