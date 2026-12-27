/* NetWiz – teacher-class-analysis.js: Phân tích lớp (điểm, tỉ lệ đạt, phân bố điểm theo bài tập / học viên) */
(function () {
  "use strict";

  var API = window.NetWizAPI;
  if (!API) return;

  // Trang nằm ở pages/teacher/ nên db.json ở hai cấp trên
  API.config.dbUrl = "../../db.json";

  var TYPE_LABEL = { subnet: "Chia subnet", port: "Cổng dịch vụ", "packet-flow": "Mô phỏng gói tin", binary: "Đổi IP – Binary" };
  var BUCKETS = [
    { label: "0 – <3", test: function (s) { return s < 3; } },
    { label: "3 – <5", test: function (s) { return s >= 3 && s < 5; } },
    { label: "5 – <7", test: function (s) { return s >= 5 && s < 7; } },
    { label: "7 – <9", test: function (s) { return s >= 7 && s < 9; } },
    { label: "9 – 10", test: function (s) { return s >= 9; } }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function fmtNumber(n) { return Number(n || 0).toLocaleString("vi-VN"); }
  function fmtDate(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function fmtScore(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return (Math.round(n * 10) / 10).toLocaleString("vi-VN");
  }
  function pct(part, whole) { return whole ? Math.round((part / whole) * 100) : 0; }

  var el = {
    updated: $("ta-updated"), errorBox: $("ta-error"), errorText: $("ta-error-text"), retry: $("ta-retry"),
    status: $("ta-status"), stats: $("ta-stats"), exportBtn: $("ta-export"),
    filterForm: $("ta-filter"), exerciseSel: $("ta-exercise"), resetBtn: $("ta-reset"),
    distBody: $("ta-dist-body"), distSub: $("ta-dist-sub"), summaryBody: $("ta-summary-body"),
    byExBody: $("ta-byex-body"), byStuBody: $("ta-bystu-body"), byStuSub: $("ta-bystu-sub")
  };
  if (!el.stats || !el.byExBody) return;

  var state = { users: [], exercises: [], submissions: [], teacher: null, exerciseId: "" };

  function announce(msg) { if (el.status) el.status.textContent = msg; }

  function currentTeacher(users) {
    var session = window.NetWizAuth && window.NetWizAuth.getSession ? window.NetWizAuth.getSession() : null;
    var teachers = users.filter(function (u) { return u.role === "teacher"; });
    if (!teachers.length) return null;
    if (session) {
      var byId = teachers.filter(function (u) { return u.id === session.id; })[0];
      if (byId) return byId;
      if (session.id === "u-demo-gv") {
        var demo = teachers.filter(function (u) { return u.id === "u3"; })[0];
        if (demo) return demo;
      }
    }
    return teachers.filter(function (u) { return u.status === "active"; })[0] || teachers[0];
  }

  /* Điểm quy đổi về thang 10 để so sánh được bài có maxScore khác nhau (5 hoặc 10) */
  function score10(sub, exercise) {
    if (!sub || sub.score === null || sub.score === undefined || isNaN(sub.score)) return null;
    var max = exercise && exercise.maxScore ? Number(exercise.maxScore) : 10;
    return max ? (Number(sub.score) / max) * 10 : Number(sub.score);
  }

  /* ---------- Trạng thái đang tải / lỗi ---------- */
  function setBusy(busy) {
    el.stats.setAttribute("aria-busy", String(busy));
    if (el.exportBtn) el.exportBtn.disabled = true;
    if (el.exerciseSel) el.exerciseSel.disabled = busy;
    if (!busy) return;
    el.updated.textContent = "Đang tải dữ liệu…";
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat]"), function (node) {
      node.textContent = "…";
      node.setAttribute("aria-label", "Đang tải");
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat-delta]"), function (node) {
      node.textContent = "Đang tải…";
    });
    el.distBody.innerHTML = '<p class="muted"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải biểu đồ…</p>';
    el.summaryBody.innerHTML = '<p class="muted"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải tóm tắt…</p>';
    el.byExBody.innerHTML = '<tr><td colspan="7"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải bài tập…</td></tr>';
    el.byStuBody.innerHTML = '<tr><td colspan="6"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải học viên…</td></tr>';
    announce("Đang tải dữ liệu phân tích lớp…");
  }

  function hideError() {
    el.errorBox.hidden = true;
    el.errorText.textContent = "";
  }

  function showError(err) {
    var msg = (err && err.message) ? err.message : "Lỗi không xác định.";
    el.errorBox.hidden = false;
    el.errorText.textContent = msg + " Nhấn “Thử lại” hoặc kiểm tra kết nối rồi tải lại trang.";
    el.updated.textContent = "Không tải được dữ liệu";
    el.stats.setAttribute("aria-busy", "false");
    el.distBody.innerHTML = '<p class="muted">Không đọc được dữ liệu biểu đồ.</p>';
    el.summaryBody.innerHTML = '<p class="muted">Không đọc được số liệu tổng quan.</p>';
    el.byExBody.innerHTML = '<tr><td colspan="7" class="muted">Không tải được danh sách bài tập.</td></tr>';
    el.byStuBody.innerHTML = '<tr><td colspan="6" class="muted">Không tải được danh sách học viên.</td></tr>';
    if (el.exerciseSel) el.exerciseSel.disabled = false;
    announce("Không tải được dữ liệu phân tích. " + msg);
  }

  function setStat(key, value, delta) {
    var v = document.querySelector('[data-stat="' + key + '"]');
    var d = document.querySelector('[data-stat-delta="' + key + '"]');
    if (v) { v.textContent = value; v.setAttribute("aria-label", value); }
    if (d) d.textContent = delta;
  }

  function progressBar(label, valueText, percent, tone, ariaLabel) {
    var bar = "progress__bar" + (tone ? " progress__bar--" + tone : "");
    return '<div class="health-row"><span class="muted">' + esc(label) + '</span><span class="mono strong">' + esc(valueText) + "</span></div>" +
      '<div class="progress" role="progressbar" aria-label="' + esc(ariaLabel || label) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '">' +
      '<div class="progress__track"><div class="' + bar + '" style="width: ' + percent + '%"></div></div></div>';
  }

  function passCell(passed, graded) {
    if (!graded) return '<span class="muted">—</span>';
    var p = pct(passed, graded);
    var tone = p >= 70 ? "success" : p >= 40 ? "warning" : "danger";
    return '<div class="teacher-progress"><div class="progress" role="progressbar" aria-label="Tỉ lệ đạt ' + p + '%" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '">' +
      '<div class="progress__track"><div class="progress__bar progress__bar--' + tone + '" style="width: ' + p + '%"></div></div></div>' +
      '<span class="teacher-progress__value teacher-score">' + p + "%</span></div>";
  }

  /* ---------- Nạp dữ liệu ---------- */
  function loadAll() {
    hideError();
    setBusy(true);
    return Promise.all([API.list("users"), API.list("exercises"), API.list("submissions")]).then(function (res) {
      state.users = res[0];
      state.exercises = res[1];
      state.submissions = res[2];
      state.teacher = currentTeacher(state.users);

      var myExercises = state.teacher
        ? state.exercises.filter(function (e) { return e.createdBy === state.teacher.id; })
        : [];
      myExercises.sort(function (a, b) { return String(a.dueDate || "").localeCompare(String(b.dueDate || "")); });

      if (el.exerciseSel) {
        el.exerciseSel.innerHTML = '<option value="">Tất cả bài tập</option>' + myExercises.map(function (e) {
          return '<option value="' + esc(e.id) + '">' + esc(e.title || e.id) + "</option>";
        }).join("");
        el.exerciseSel.value = state.exerciseId;
        el.exerciseSel.disabled = false;
      }
      render(myExercises);
    }).catch(showError);
  }

  /* ---------- Vẽ toàn bộ ---------- */
  function render(myExercises) {
    var teacher = state.teacher;
    if (!teacher) {
      el.updated.textContent = "Chưa có giảng viên trong dữ liệu";
      el.stats.setAttribute("aria-busy", "false");
      el.distBody.innerHTML = '<div class="empty-state"><p class="empty-state__title">Chưa có giảng viên</p></div>';
      el.summaryBody.innerHTML = '<p class="muted">Chưa có dữ liệu.</p>';
      el.byExBody.innerHTML = '<tr><td colspan="7" class="muted">Chưa có tài khoản giảng viên trong db.json.</td></tr>';
      el.byStuBody.innerHTML = '<tr><td colspan="6" class="muted">Chưa có dữ liệu.</td></tr>';
      if (el.exportBtn) el.exportBtn.disabled = true;
      announce("Chưa có tài khoản giảng viên trong dữ liệu.");
      return;
    }

    var nameById = {}, exerciseById = {};
    state.users.forEach(function (u) { nameById[u.id] = u.fullName || u.email || u.id; });
    myExercises.forEach(function (e) { exerciseById[e.id] = e; });

    var allSubs = state.submissions.filter(function (s) { return !!exerciseById[s.exerciseId]; });
    var filtered = state.exerciseId
      ? allSubs.filter(function (s) { return s.exerciseId === state.exerciseId; })
      : allSubs;

    var graded = filtered.filter(function (s) { return s.status !== "pending"; });
    var pending = filtered.filter(function (s) { return s.status === "pending"; });
    var passed = graded.filter(function (s) { return s.status === "passed"; });
    var failed = graded.filter(function (s) { return s.status === "failed"; });
    var points = graded.map(function (s) { return score10(s, exerciseById[s.exerciseId]); })
      .filter(function (v) { return v !== null && !isNaN(v); });
    var avg = points.length ? points.reduce(function (t, v) { return t + v; }, 0) / points.length : null;

    /* Thẻ số liệu */
    setStat("subs", fmtNumber(filtered.length), state.exerciseId ? "Của bài tập đang chọn" : "Của " + myExercises.length + " bài tập đã giao");
    setStat("graded", fmtNumber(graded.length), graded.length ? pct(graded.length, filtered.length) + "% bài nộp đã chấm" : "Chưa chấm bài nào");
    setStat("pending", fmtNumber(pending.length), pending.length ? "Cần chấm sớm" : "Không còn bài chờ chấm");
    setStat("avg", avg === null ? "—" : fmtScore(avg), "Thang điểm 10 · " + points.length + " bài đã chấm");
    el.stats.setAttribute("aria-busy", "false");

    /* Biểu đồ phân bố điểm */
    var counts = BUCKETS.map(function (b) { return points.filter(function (v) { return b.test(v); }).length; });
    var max = Math.max.apply(null, counts.concat([0]));
    el.distSub.textContent = "Số bài đã chấm theo khoảng điểm (thang 10)" + (state.exerciseId && exerciseById[state.exerciseId] ? " · " + exerciseById[state.exerciseId].title : "");
    if (!points.length) {
      el.distBody.innerHTML = '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">📊</span>' +
        '<p class="empty-state__title">Chưa có bài đã chấm</p>' +
        '<p class="empty-state__text">Điểm sẽ hiển thị ở đây sau khi bài nộp được chấm.</p></div>';
    } else {
      var aria = "Phân bố điểm: " + BUCKETS.map(function (b, i) { return b.label + " có " + counts[i] + " bài"; }).join(", ");
      var dh = '<div class="bar-chart" role="img" aria-label="' + esc(aria) + '">';
      BUCKETS.forEach(function (b, i) {
        var p = max ? Math.round((counts[i] / max) * 100) : 0;
        var cls = "bar-chart__bar" + (counts[i] === 0 ? " bar-chart__bar--muted" : (counts[i] === max ? " bar-chart__bar--secondary" : ""));
        dh += '<div class="bar-chart__item" title="' + esc(b.label + " điểm: " + counts[i] + " bài") + '">' +
          '<div class="' + cls + '" style="--bar-height: ' + p + '%"></div>' +
          '<span class="bar-chart__label">' + esc(b.label) + "</span></div>";
      });
      dh += "</div>";
      dh += '<div class="chart-legend mt-4">' +
        '<span class="chart-legend__item"><span class="chart-legend__dot"></span> Số bài đã chấm: ' + points.length + "</span>" +
        '<span class="chart-legend__item"><span class="chart-legend__dot chart-legend__dot--secondary"></span> Khoảng đông nhất: ' +
        esc(BUCKETS[counts.indexOf(max)].label) + " · " + max + " bài</span>" +
        "</div>";
      el.distBody.innerHTML = dh;
    }

    /* Tổng quan kết quả */
    var passPct = pct(passed.length, graded.length);
    var sh = "";
    sh += progressBar("Tỉ lệ đạt", graded.length ? passPct + "%" : "—", passPct, passPct >= 70 ? "success" : passPct >= 40 ? "warning" : "danger", "Tỉ lệ bài đạt trên số bài đã chấm");
    sh += progressBar("Đã chấm bài", graded.length + " / " + filtered.length, pct(graded.length, filtered.length), pct(graded.length, filtered.length) >= 80 ? "success" : "warning", "Tỉ lệ bài nộp đã chấm");
    sh += '<div class="divider"></div>';
    sh += '<div class="health-row"><span class="muted">Bài đạt</span><span class="mono strong">' + fmtNumber(passed.length) + "</span></div>";
    sh += '<div class="health-row"><span class="muted">Bài chưa đạt</span><span class="mono strong">' + fmtNumber(failed.length) + "</span></div>";
    sh += '<div class="health-row"><span class="muted">Điểm cao nhất</span><span class="mono strong">' + (points.length ? fmtScore(Math.max.apply(null, points)) : "—") + "</span></div>";
    sh += '<div class="health-row"><span class="muted">Điểm thấp nhất</span><span class="mono strong">' + (points.length ? fmtScore(Math.min.apply(null, points)) : "—") + "</span></div>";
    el.summaryBody.innerHTML = sh;

    /* Bảng theo bài tập */
    var subsByEx = {};
    allSubs.forEach(function (s) { (subsByEx[s.exerciseId] = subsByEx[s.exerciseId] || []).push(s); });
    if (!myExercises.length) {
      el.byExBody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><span class="empty-state__icon" aria-hidden="true">📝</span>' +
        '<p class="empty-state__title">Chưa có bài tập nào</p>' +
        '<p class="empty-state__text">Tạo bài tập ở “Xây bài tập” để xem thống kê.</p></div></td></tr>';
    } else {
      el.byExBody.innerHTML = myExercises.map(function (e) {
        var subs = subsByEx[e.id] || [];
        var g = subs.filter(function (s) { return s.status !== "pending"; });
        var p = subs.filter(function (s) { return s.status === "pending"; });
        var ps = g.filter(function (s) { return s.status === "passed"; });
        var pts = g.map(function (s) { return score10(s, e); }).filter(function (v) { return v !== null; });
        var mean = pts.length ? pts.reduce(function (t, v) { return t + v; }, 0) / pts.length : null;
        return "<tr>" +
          '<td><span class="teacher-name">' + esc(e.title || e.id) + '</span><span class="teacher-meta">Hạn ' + esc(fmtDate(e.dueDate)) + "</span></td>" +
          "<td>" + esc(TYPE_LABEL[e.type] || e.type || "—") + "</td>" +
          '<td class="table__cell--number">' + fmtNumber(subs.length) + "</td>" +
          '<td class="table__cell--number">' + fmtNumber(g.length) + "</td>" +
          '<td class="table__cell--number">' + fmtNumber(p.length) + "</td>" +
          '<td class="table__cell--number teacher-score">' + fmtScore(mean) + "</td>" +
          "<td>" + passCell(ps.length, g.length) + "</td>" +
          "</tr>";
      }).join("");
    }

    /* Bảng theo học viên (theo bộ lọc) */
    var byStu = {};
    filtered.forEach(function (s) { (byStu[s.studentId] = byStu[s.studentId] || []).push(s); });
    var stuRows = Object.keys(byStu).map(function (sid) {
      var subs = byStu[sid];
      var g = subs.filter(function (s) { return s.status !== "pending"; });
      var p = subs.filter(function (s) { return s.status === "pending"; });
      var ps = g.filter(function (s) { return s.status === "passed"; });
      var pts = g.map(function (s) { return score10(s, exerciseById[s.exerciseId]); }).filter(function (v) { return v !== null; });
      var mean = pts.length ? pts.reduce(function (t, v) { return t + v; }, 0) / pts.length : null;
      return { id: sid, name: nameById[sid] || sid, subs: subs.length, graded: g.length, pending: p.length, avg: mean, passed: ps.length };
    }).sort(function (a, b) {
      if (a.avg === null) return 1;
      if (b.avg === null) return -1;
      return b.avg - a.avg || a.name.localeCompare(b.name);
    });
    el.byStuSub.textContent = state.exerciseId && exerciseById[state.exerciseId]
      ? "Bài tập đang chọn: " + exerciseById[state.exerciseId].title
      : "Điểm và tỉ lệ đạt của từng học viên";
    if (!stuRows.length) {
      el.byStuBody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><span class="empty-state__icon" aria-hidden="true">🙋</span>' +
        '<p class="empty-state__title">Chưa có bài nộp nào</p>' +
        '<p class="empty-state__text">Học viên nộp bài sẽ xuất hiện ở đây cùng điểm trung bình.</p></div></td></tr>';
    } else {
      el.byStuBody.innerHTML = stuRows.map(function (r) {
        return "<tr>" +
          '<td><span class="teacher-name">' + esc(r.name) + "</span></td>" +
          '<td class="table__cell--number">' + fmtNumber(r.subs) + "</td>" +
          '<td class="table__cell--number">' + fmtNumber(r.graded) + "</td>" +
          '<td class="table__cell--number">' + fmtNumber(r.pending) + "</td>" +
          '<td class="table__cell--number teacher-score">' + fmtScore(r.avg) + "</td>" +
          "<td>" + passCell(r.passed, r.graded) + "</td>" +
          "</tr>";
      }).join("");
    }

    el.updated.textContent = "Cập nhật lúc " + fmtDate(new Date().toISOString()) + " · Giảng viên: " + (teacher.fullName || teacher.email);
    if (el.exportBtn) el.exportBtn.disabled = !myExercises.length;
    announce("Đã tải phân tích lớp.");
  }

  /* ---------- Sự kiện lọc ---------- */
  if (el.exerciseSel) {
    el.exerciseSel.addEventListener("change", function () {
      state.exerciseId = el.exerciseSel.value;
      var myExercises = state.teacher
        ? state.exercises.filter(function (e) { return e.createdBy === state.teacher.id; })
        : [];
      myExercises.sort(function (a, b) { return String(a.dueDate || "").localeCompare(String(b.dueDate || "")); });
      render(myExercises);
    });
  }
  if (el.resetBtn) {
    el.resetBtn.addEventListener("click", function () {
      if (!state.exerciseId && !el.exerciseSel.value) return;
      el.exerciseSel.value = "";
      state.exerciseId = "";
      el.exerciseSel.dispatchEvent(new Event("change"));
    });
  }

  /* ---------- Xuất báo cáo CSV (theo bài tập) ---------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  if (el.exportBtn) {
    el.exportBtn.addEventListener("click", function () {
      if (!state.teacher) return;
      var myExercises = state.exercises.filter(function (e) { return e.createdBy === state.teacher.id; });
      var exerciseById = {};
      myExercises.forEach(function (e) { exerciseById[e.id] = e; });
      var allSubs = state.submissions.filter(function (s) { return !!exerciseById[s.exerciseId]; });
      var subsByEx = {};
      allSubs.forEach(function (s) { (subsByEx[s.exerciseId] = subsByEx[s.exerciseId] || []).push(s); });

      var rows = [["Bài tập", "Loại", "Bài nộp", "Đã chấm", "Chờ chấm", "Điểm TB (thang 10)", "Tỉ lệ đạt (%)"]];
      myExercises.forEach(function (e) {
        var subs = subsByEx[e.id] || [];
        var g = subs.filter(function (s) { return s.status !== "pending"; });
        var p = subs.filter(function (s) { return s.status === "pending"; });
        var ps = g.filter(function (s) { return s.status === "passed"; });
        var pts = g.map(function (s) { return score10(s, e); }).filter(function (v) { return v !== null; });
        var mean = pts.length ? pts.reduce(function (t, v) { return t + v; }, 0) / pts.length : "";
        rows.push([e.title || e.id, TYPE_LABEL[e.type] || e.type || "", subs.length, g.length, p.length, mean === "" ? "" : fmtScore(mean), g.length ? pct(ps.length, g.length) : ""]);
      });
      var csv = "\uFEFF" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
      var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      var d = new Date();
      var name = "phan-tich-lop-netwiz-" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + ".csv";
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      if (window.NetWizUI && window.NetWizUI.showToast) window.NetWizUI.showToast("success", "Đã xuất báo cáo", "Tệp " + name + " đã được tải về máy.");
    });
  }

  if (el.retry) el.retry.addEventListener("click", loadAll);

  window.NetWizTeacherClassAnalysis = { reload: loadAll, state: state };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadAll);
  else loadAll();
})();
