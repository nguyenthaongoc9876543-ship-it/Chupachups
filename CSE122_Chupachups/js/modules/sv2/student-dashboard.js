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

  var MODULES = [["subnet", "Chia subnet", "network-calculation.html", "var(--sd-blue-fill)"], ["port", "Cổng dịch vụ", "protocol-flashcards.html", "var(--sd-purple-fill)"], ["packet-flow", "Mô phỏng gói tin", "packet-sim.html", "var(--sd-teal-fill)"]];
  var ICONS = {
    blue: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    purple: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
    teal: '<path d="M9 11l3 3 8-8M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>'
  };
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
      tr.append(td, node("td", s.submittedAt ? new Date(s.submittedAt).toLocaleDateString("vi-VN") : "—"), statusCell(s.status), node("td", typeof s.score === "number" ? s.score + "/" + (ex.maxScore || 10) : "—"));
      el("rows").appendChild(tr);
    });
    if (!list.length) { var row = document.createElement("tr"), cell = node("td", "Chưa có bài nộp nào."); cell.colSpan = 4; row.appendChild(cell); el("rows").appendChild(row); }
  }
  function statusCell(status) {
    var td = document.createElement("td");
    var mark = { passed: "✓ ", pending: "◷ ", failed: "✗ " }[status] || "";
    td.appendChild(node("span", mark + (STATUS[status] || status), STATUS[status] ? "sd-status sd-status--" + status : ""));
    return td;
  }
  function moduleBar(m, p) {
    var box = node("div", "", "sd-module"), top = node("div", "", "sd-module__top"), bar = document.createElement("progress");
    bar.max = 100; bar.value = p.value; bar.setAttribute("aria-label", m[1] + ": " + p.value + "%, " + p.done + "/" + p.total + " bài đạt");
    box.style.setProperty("--sd-fill", m[3]);
    top.append(node("span", m[1]), node("span", p.value + "% · " + p.done + "/" + p.total, "sd-pill"));
    box.append(top, bar);
    return box;
  }
  function chart(graded) {
    var box = node("div", "", "sd-chart"), axis = node("div", "", "sd-axis"), scroll = node("div", "", "sd-scroll"), list = node("ul", "", "sd-cols");
    axis.setAttribute("aria-hidden", "true");
    [0, 2.5, 5, 7.5, 10].forEach(function (v) { var t = node("span", String(v).replace(".", ",")); t.style.bottom = v * 10 + "%"; axis.appendChild(t); });
    scroll.tabIndex = 0; scroll.setAttribute("role", "region"); scroll.setAttribute("aria-label", "Biểu đồ cột điểm các bài đã chấm");
    graded.forEach(function (s) {
      var li = node("li", "", "sd-col"), plot = node("div", "", "sd-col__plot"), col = node("div", "", "sd-col__bar"), value = score10(s);
      col.style.height = Math.min(100, Math.max(0, value * 10)) + "%";
      col.appendChild(node("b", String(value).replace(".", ",")));
      plot.appendChild(col);
      li.append(plot, node("span", find(s.exerciseId).title, "sd-col__label"));
      list.appendChild(li);
    });
    scroll.appendChild(list); box.append(axis, scroll);
    return box;
  }
  function start() {
    load(["exercises", "submissions", "chapters", "lessons"], function (r) {
      exercises = r[0];
      mine = r[1].filter(function (s) { return s.studentId === me(); });
      var chapters = r[2], lessons = r[3];
      var active = exercises.filter(function (x) { return x.status === "active"; });
      var graded = mine.filter(function (s) { return typeof s.score === "number"; });
      var all = percent(active);
      var avg = graded.length ? (graded.reduce(function (t, s) { return t + score10(s); }, 0) / graded.length).toFixed(1).replace(".", ",") : "—";
      el("stats").textContent = "";
      [["Tiến độ học tập", all.value + "%", "blue", "Tiến độ tổng của các module"], ["Điểm trung bình", avg, "purple", "Từ các bài đã chấm"], ["Bài đã nộp", mine.length, "teal", "Bài nộp trong học kỳ"]].forEach(function (x) {
        var card = node("div", "", "stat-card sd-stat sd-stat--" + x[2]), icon = node("span", "", "sd-stat__icon"), value = node("p", x[1], "stat-card__value");
        icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[x[2]] + "</svg>";
        if (x[2] === "purple" && graded.length) value.appendChild(node("small", " / 10"));
        card.append(node("span", x[0], "stat-card__label"), icon, value, node("span", x[3], "sd-stat__note"));
        el("stats").appendChild(card);
      });
      el("modules").textContent = "";
      MODULES.forEach(function (m) {
        el("modules").appendChild(moduleBar(m, percent(active.filter(function (x) { return x.type === m[0]; }))));
      });
      el("chart").textContent = "";
      el("chart").appendChild(graded.length ? chart(graded) : node("p", "Chưa có điểm để vẽ biểu đồ."));
      rows();
      renderPath(chapters, lessons, active);
      el("state").hidden = true; el("app").hidden = false;
    });
  }
  function renderPath(chapters, lessons, active) {
    var box = el("path");
    if (!box) return;
    var myChapters = chapters.filter(function (c) { return c.courseId === "c1"; }).sort(function (a, b) { return a.order - b.order; });
    var byCh = {};
    lessons.forEach(function (l) { (byCh[l.chapterId] = byCh[l.chapterId] || []).push(l); });
    var MOD2TYPE = { protocol: ["port"], packet: ["packet-flow"], subnet: ["subnet"], topology: ["packet-flow"] };
    var MOD2PAGE = {
      protocol: ["protocol-flashcards.html", "Thẻ giao thức & trắc nghiệm"],
      packet: ["packet-sim.html", "Mô phỏng gói tin"],
      subnet: ["network-calculation.html", "Bài tập tính toán subnet"],
      topology: ["topology-editor.html", "Xây tô pô"]
    };
    var TYPE_LABEL = { theory: "Lý thuyết", practice: "Thực hành" };
    var doneCh = 0;
    box.textContent = "";
    myChapters.forEach(function (ch) {
      var ls = (byCh[ch.id] || []).slice().sort(function (a, b) { return a.order - b.order; });
      var types = {};
      ls.forEach(function (l) { (MOD2TYPE[l.module] || []).forEach(function (t) { types[t] = true; }); });
      var exs = active.filter(function (x) { return types[x.type]; });
      var p = percent(exs);
      if (p.total && p.done === p.total) doneCh++;

      var item = document.createElement("details");
      item.className = "sd-path__item";
      var sum = document.createElement("summary");
      sum.className = "sd-path__sum";
      sum.appendChild(node("span", "Chương " + ch.order, "sd-path__no"));
      var main = node("div", "", "sd-path__main");
      main.appendChild(node("b", ch.title, "sd-path__title"));
      main.appendChild(node("small", ls.length + " bài học · " + (p.total ? p.done + "/" + p.total + " bài tập đạt" : "chưa có bài tập") + " · bấm để xem bài học", "sd-path__meta"));
      sum.appendChild(main);
      sum.appendChild(node("span", p.total ? p.value + "%" : "—", "sd-pill"));
      item.appendChild(sum);

      var ul = document.createElement("ul");
      ul.className = "sd-path__lessons";
      ls.forEach(function (l) {
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sd-lesson-btn";
        btn.setAttribute("aria-expanded", "false");
        btn.appendChild(node("span", l.order + ".", "sd-lesson__no"));
        btn.appendChild(node("span", l.title, "sd-lesson__title"));
        btn.appendChild(node("span", (TYPE_LABEL[l.type] || l.type) + " · " + (l.durationMin || 0) + " phút", "sd-lesson__meta"));
        var detail = node("div", "", "sd-lesson__detail");
        detail.hidden = true;
        btn.onclick = function () {
          var open = detail.hidden;
          detail.hidden = !open;
          btn.setAttribute("aria-expanded", String(open));
          btn.classList.toggle("is-open", open);
          if (open && !detail.firstChild) {
            detail.appendChild(node("p", l.content || "Chưa có nội dung bài học.", "sd-lesson__content"));
            detail.appendChild(node("small", "Nguồn: " + (l.source || "D11740") + " · module " + (l.module || "—"), "sd-lesson__src"));
            var mp = MOD2PAGE[l.module];
            if (mp) {
              var a = document.createElement("a");
              a.href = mp[0];
              a.className = "btn btn--primary btn--sm";
              a.textContent = "Mở công cụ: " + mp[1] + " →";
              detail.appendChild(a);
            }
          }
        };
        li.append(btn, detail);
        ul.appendChild(li);
      });
      if (!ls.length) ul.appendChild(node("li", "Chương này chưa có bài học.", "sd-path__meta"));
      item.appendChild(ul);
      box.appendChild(item);
    });
    if (el("path-pill")) el("path-pill").textContent = doneCh + "/" + myChapters.length + " chương xong";
  }

  el("filter").onchange = rows;
  el("retry").onclick = start;
  start();
})();
