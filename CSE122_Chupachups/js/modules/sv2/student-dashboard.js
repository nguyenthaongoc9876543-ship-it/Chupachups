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

  var MODULES = [["subnet", "Chia subnet", "network-calculation.html"], ["port", "Cổng dịch vụ", "protocol-flashcards.html"], ["packet-flow", "Mô phỏng gói tin", "packet-sim.html"]];
  var STATUS = { pending: "Đang chờ", passed: "Đạt", failed: "Chưa đạt" };
  var exercises = [], mine = [];
  function find(id) { return exercises.find(function (x) { return x.id === id; }) || { title: "Bài đã xóa", maxScore: 10 }; }
  function score10(s) { return Math.round(s.score / (find(s.exerciseId).maxScore || 10) * 100) / 10; }
  function percent(list) {
    var done = list.filter(function (x) { return mine.some(function (s) { return s.exerciseId === x.id && s.status === "passed"; }); }).length;
    return { done: done, total: list.length, value: list.length ? Math.round(done / list.length * 100) : 0 };
  }
  function rows() {
    var list = mine.filter(function (s) { return !el("filter").value || s.status === el("filter").value; });
    el("rows").textContent = "";
    list.forEach(function (s) {
      var tr = document.createElement("tr"), ex = find(s.exerciseId), mod = MODULES.find(function (m) { return m[0] === ex.type; }), td = document.createElement("td");
      if (mod) { var a = node("a", ex.title); a.href = mod[2]; td.appendChild(a); } else td.textContent = ex.title;
      tr.append(td, node("td", s.submittedAt ? new Date(s.submittedAt).toLocaleDateString("vi-VN") : "—"), node("td", STATUS[s.status] || s.status), node("td", typeof s.score === "number" ? s.score + "/" + (ex.maxScore || 10) : "—"));
      el("rows").appendChild(tr);
    });
    if (!list.length) { var row = document.createElement("tr"), cell = node("td", "Chưa có bài nộp nào."); cell.colSpan = 4; row.appendChild(cell); el("rows").appendChild(row); }
  }
  function bar(label, value, max, text) {
    var box = node("div", "", "bar"), p = document.createElement("progress");
    p.max = max; p.value = value; p.setAttribute("aria-label", label + ": " + text);
    box.append(node("span", label), p, node("span", text));
    return box;
  }
  function start() {
    load(["exercises", "submissions"], function (r) {
      exercises = r[0];
      mine = r[1].filter(function (s) { return s.studentId === me(); });
      var active = exercises.filter(function (x) { return x.status === "active"; });
      var graded = mine.filter(function (s) { return typeof s.score === "number"; });
      var all = percent(active);
      var avg = graded.length ? (graded.reduce(function (t, s) { return t + score10(s); }, 0) / graded.length).toFixed(1).replace(".", ",") : "—";
      el("stats").textContent = "";
      [["Tiến độ học tập", all.value + "%"], ["Điểm trung bình", avg], ["Bài đã nộp", mine.length]].forEach(function (x) {
        var card = node("div", "", "stat-card");
        card.append(node("span", x[0], "stat-card__label"), node("p", x[1], "stat-card__value"));
        el("stats").appendChild(card);
      });
      el("modules").textContent = "";
      MODULES.forEach(function (m) {
        var p = percent(active.filter(function (x) { return x.type === m[0]; }));
        el("modules").appendChild(bar(m[1], p.value, 100, p.value + "% (" + p.done + "/" + p.total + " bài đạt)"));
      });
      el("chart").textContent = "";
      graded.forEach(function (s) { el("chart").appendChild(bar(find(s.exerciseId).title, score10(s), 10, String(score10(s)))); });
      if (!graded.length) el("chart").appendChild(node("p", "Chưa có điểm để vẽ biểu đồ."));
      rows();
      el("state").hidden = true; el("app").hidden = false;
    });
  }
  el("filter").onchange = rows;
  el("retry").onclick = start;
  start();
})();
