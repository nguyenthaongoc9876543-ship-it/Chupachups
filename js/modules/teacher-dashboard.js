/* NetWiz – teacher-dashboard.js: Bảng điều khiển giảng viên (số liệu lớp, bài chờ chấm, bài tập đã giao) */
(function () {
  "use strict";

  var API = window.NetWizAPI;
  if (!API) return;

  // Trang nằm ở pages/teacher/ nên db.json ở hai cấp trên
  API.config.dbUrl = "../../db.json";

  var TYPE_LABEL = { subnet: "Chia subnet", port: "Cổng dịch vụ", "packet-flow": "Mô phỏng gói tin", binary: "Đổi IP – Binary" };
  var COURSE_STATUS = {
    active: ["badge--success", "Đang dạy"],
    draft: ["badge--warning", "Bản nháp"],
    disabled: ["badge--plain", "Đã ngưng"]
  };
  var EXERCISE_STATUS = {
    active: ["badge--success", "Đang mở"],
    disabled: ["badge--plain", "Đã tắt"]
  };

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
    // Hạn nộp lưu 23:59Z: giữ đúng ngày đã đặt, không đổi sang múi giờ máy
    if (/T23:59:00(\.000)?Z$/.test(iso)) return iso.slice(0, 10).split("-").reverse().join("/");
    return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function fmtScore(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return (Math.round(n * 10) / 10).toLocaleString("vi-VN");
  }
  function badge(map, key) {
    var it = map[key] || ["badge--plain", key || "—"];
    return '<span class="badge ' + it[0] + '">' + esc(it[1]) + "</span>";
  }

  var el = {
    updated: $("td-updated"), errorBox: $("td-error"), errorText: $("td-error-text"), retry: $("td-retry"),
    status: $("td-status"), stats: $("td-stats"),
    coursesBody: $("td-courses-body"), pendingBody: $("td-pending-body"),
    exercisesBody: $("td-exercises-body"), notifBody: $("td-notif-body")
  };
  if (!el.stats || !el.coursesBody) return;

  function announce(msg) { if (el.status) el.status.textContent = msg; }

  /* Giảng viên đang xem: người thật trong users, hoặc giáo viên mẫu của chế độ ?demo=teacher */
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

  /* ---------- Trạng thái đang tải / lỗi ---------- */
  function setBusy(busy) {
    el.stats.setAttribute("aria-busy", String(busy));
    if (!busy) return;
    el.updated.textContent = "Đang tải dữ liệu…";
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat]"), function (node) {
      node.textContent = "…";
      node.setAttribute("aria-label", "Đang tải");
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat-delta]"), function (node) {
      node.textContent = "Đang tải…";
    });
    el.coursesBody.innerHTML = '<tr><td colspan="4"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải học phần…</td></tr>';
    el.exercisesBody.innerHTML = '<tr><td colspan="5"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải bài tập…</td></tr>';
    el.pendingBody.innerHTML = '<p class="muted" style="padding: var(--space-5)"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải bài nộp…</p>';
    el.notifBody.innerHTML = '<p class="muted"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải thông báo…</p>';
    announce("Đang tải dữ liệu giảng dạy…");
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
    el.coursesBody.innerHTML = '<tr><td colspan="4" class="muted">Không tải được danh sách học phần.</td></tr>';
    el.exercisesBody.innerHTML = '<tr><td colspan="5" class="muted">Không tải được danh sách bài tập.</td></tr>';
    el.pendingBody.innerHTML = '<p class="muted" style="padding: var(--space-5)">Không tải được bài nộp.</p>';
    el.notifBody.innerHTML = '<p class="muted">Không tải được thông báo.</p>';
    announce("Không tải được dữ liệu giảng dạy. " + msg);
  }

  function setStat(key, value, delta) {
    var v = document.querySelector('[data-stat="' + key + '"]');
    var d = document.querySelector('[data-stat-delta="' + key + '"]');
    if (v) { v.textContent = value; v.setAttribute("aria-label", value); }
    if (d) d.textContent = delta;
  }

  /* ---------- Nạp & vẽ ---------- */
  function loadAll() {
    hideError();
    setBusy(true);
    return Promise.all([
      API.list("users"),
      API.list("courses"),
      API.list("exercises"),
      API.list("submissions"),
      API.list("notifications"),
      API.list("chapters"),
      API.list("lessons")
    ]).then(function (res) {
      render(res[0], res[1], res[2], res[3], res[4], res[5], res[6]);
    }).catch(showError);
  }

  function render(users, courses, exercises, submissions, notifications, chapters, lessons) {
    var me = currentTeacher(users);
    if (!me) {
      el.updated.textContent = "Chưa có giảng viên trong dữ liệu";
      el.stats.setAttribute("aria-busy", "false");
      el.coursesBody.innerHTML = '<tr><td colspan="4" class="muted">Chưa có tài khoản giảng viên trong db.json.</td></tr>';
      el.exercisesBody.innerHTML = '<tr><td colspan="5" class="muted">Chưa có dữ liệu.</td></tr>';
      el.pendingBody.innerHTML = '<div class="empty-state"><p class="empty-state__title">Chưa có giảng viên</p></div>';
      el.notifBody.innerHTML = '<div class="empty-state"><p class="empty-state__title">Chưa có giảng viên</p></div>';
      announce("Chưa có tài khoản giảng viên trong dữ liệu.");
      return;
    }

    var nameById = {};
    users.forEach(function (u) { nameById[u.id] = u.fullName || u.email || u.id; });

    var myCourses = courses.filter(function (c) { return c.teacherId === me.id; });
    var myExercises = exercises.filter(function (e) { return e.createdBy === me.id; });
    var exerciseById = {};
    myExercises.forEach(function (e) { exerciseById[e.id] = e; });
    var mySubs = submissions.filter(function (s) { return !!exerciseById[s.exerciseId]; });
    var pending = mySubs.filter(function (s) { return s.status === "pending"; });
    var graded = mySubs.filter(function (s) { return s.status !== "pending" && typeof s.score === "number"; });
    // quy đổi về thang 10 vì có bài maxScore = 5
    var avg = graded.length ? graded.reduce(function (t, s) {
      var ex = exerciseById[s.exerciseId] || {};
      return t + (s.score / (Number(ex.maxScore) || 10)) * 10;
    }, 0) / graded.length : null;
    var now = new Date();
    var overdue = pending.filter(function (s) {
      var ex = exerciseById[s.exerciseId];
      return ex && ex.dueDate && new Date(ex.dueDate) < now;
    }).length;

    var activeCourses = myCourses.filter(function (c) { return c.status === "active"; });
    var classes = activeCourses.reduce(function (t, c) { return t + (Number(c.classes) || 0); }, 0);
    var allStudents = users.filter(function (u) { return u.role === "student"; });
    var activeStudents = allStudents.filter(function (u) { return u.status === "active"; });

    /* Thẻ số liệu */
    setStat("classes", fmtNumber(classes), activeCourses.length + " học phần đang mở");
    setStat("students", fmtNumber(activeStudents.length),
      allStudents.length + " tài khoản sinh viên" + (allStudents.length - activeStudents.length ? " · " + (allStudents.length - activeStudents.length) + " đã khóa" : ""));
    setStat("pending", fmtNumber(pending.length), overdue ? overdue + " bài quá hạn" : "Không có bài quá hạn");
    setStat("avg", avg === null ? "—" : fmtScore(avg), "Thang điểm 10 · " + graded.length + " bài đã chấm");
    el.stats.setAttribute("aria-busy", "false");

    /* Học phần phụ trách */
    var lessonsByChapter = {};
    lessons.forEach(function (l) { lessonsByChapter[l.chapterId] = (lessonsByChapter[l.chapterId] || 0) + 1; });
    var lessonsByCourse = {};
    chapters.forEach(function (ch) {
      lessonsByCourse[ch.courseId] = (lessonsByCourse[ch.courseId] || 0) + (lessonsByChapter[ch.id] || 0);
    });
    var sortedCourses = myCourses.slice().sort(function (a, b) {
      var rank = { active: 0, draft: 1, disabled: 2 };
      var ra = rank[a.status] === undefined ? 3 : rank[a.status];
      var rb = rank[b.status] === undefined ? 3 : rank[b.status];
      if (ra !== rb) return ra - rb;
      return String(a.code || "").localeCompare(String(b.code || ""));
    });
    if (!sortedCourses.length) {
      el.coursesBody.innerHTML = '<tr><td colspan="4"><div class="empty-state"><span class="empty-state__icon" aria-hidden="true">📚</span>' +
        '<p class="empty-state__title">Chưa phụ trách học phần nào</p>' +
        '<p class="empty-state__text">Học phần có teacherId trùng với tài khoản giảng viên sẽ hiện ở đây.</p></div></td></tr>';
    } else {
      el.coursesBody.innerHTML = sortedCourses.map(function (c) {
        return "<tr>" +
          "<td><span class=\"teacher-name\">" + esc(c.code || c.id) + '</span><span class="teacher-meta">' + esc(c.title || "") + "</span></td>" +
          '<td class="table__cell--number">' + esc(c.classes == null ? "—" : c.classes) + "</td>" +
          '<td class="table__cell--number">' + fmtNumber(lessonsByCourse[c.id] || 0) + "</td>" +
          "<td>" + badge(COURSE_STATUS, c.status) + "</td>" +
          "</tr>";
      }).join("");
    }

    /* Bài nộp chờ chấm */
    var pendingSorted = pending.slice().sort(function (a, b) {
      return String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""));
    });
    if (!pendingSorted.length) {
      el.pendingBody.innerHTML = '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">✅</span>' +
        '<p class="empty-state__title">Không có bài chờ chấm</p>' +
        '<p class="empty-state__text">Mọi bài nộp của học phần bạn phụ trách đã được chấm.</p></div>';
    } else {
      var ph = '<ul class="list" aria-label="Bài nộp chờ chấm">';
      pendingSorted.forEach(function (s) {
        var ex = exerciseById[s.exerciseId] || {};
        var late = ex.dueDate && new Date(ex.dueDate) < now;
        ph += '<li class="list__item">' +
          '<div class="list__main">' +
          '<p class="list__title">' + esc(nameById[s.studentId] || s.studentId) + "</p>" +
          '<p class="list__meta">' + esc(ex.title || s.exerciseId) + " · Nộp " + esc(fmtDate(s.submittedAt)) + "</p>" +
          "</div>" +
          (late ? '<span class="badge badge--danger">Quá hạn</span>' : '<span class="badge badge--warning">Chờ</span>') +
          ' <a class="btn btn--outline btn--sm" href="teacher-grading.html?id=' + encodeURIComponent(s.id) + '">Chấm</a>' +
          "</li>";
      });
      ph += "</ul>";
      el.pendingBody.innerHTML = ph;
    }

    /* Bài tập đã giao */
    var subsByExercise = {};
    submissions.forEach(function (s) { subsByExercise[s.exerciseId] = (subsByExercise[s.exerciseId] || 0) + 1; });
    var sortedExercises = myExercises.slice().sort(function (a, b) {
      return String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
    });
    if (!sortedExercises.length) {
      el.exercisesBody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><span class="empty-state__icon" aria-hidden="true">📝</span>' +
        '<p class="empty-state__title">Chưa giao bài tập nào</p>' +
        '<p class="empty-state__text">Vào “Xây bài tập” để tạo bài tập đầu tiên.</p></div></td></tr>';
    } else {
      el.exercisesBody.innerHTML = sortedExercises.map(function (e) {
        return "<tr>" +
          "<td><span class=\"teacher-name\">" + esc(e.title || e.id) + "</span></td>" +
          "<td>" + esc(TYPE_LABEL[e.type] || e.type || "—") + "</td>" +
          '<td class="nowrap">' + esc(fmtDate(e.dueDate)) + "</td>" +
          '<td class="table__cell--number">' + fmtNumber(subsByExercise[e.id] || 0) + "</td>" +
          "<td>" + badge(EXERCISE_STATUS, e.status) + "</td>" +
          "</tr>";
      }).join("");
    }

    /* Thông báo của tôi */
    var myNotifs = notifications.filter(function (n) { return n.userId === me.id; })
      .sort(function (a, b) { return String(b.createdAt || "").localeCompare(String(a.createdAt || "")); });
    if (!myNotifs.length) {
      el.notifBody.innerHTML = '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">🔔</span>' +
        '<p class="empty-state__title">Chưa có thông báo</p>' +
        '<p class="empty-state__text">Thông báo dành cho ' + esc(me.fullName || me.email) + ' sẽ hiện ở đây.</p></div>';
    } else {
      var nh = '<div class="timeline">';
      myNotifs.slice(0, 5).forEach(function (n) {
        nh += '<div class="timeline__item"><p><strong>' + esc(n.title || "Thông báo") + "</strong> — " + esc(n.message || "") + "</p>" +
          '<span class="timeline__time">' + esc(fmtDate(n.createdAt)) + (n.read ? "" : " · Chưa đọc") + "</span></div>";
      });
      nh += "</div>";
      el.notifBody.innerHTML = nh;
    }

    el.updated.textContent = "Cập nhật lúc " + fmtDate(new Date().toISOString()) + " · Giảng viên: " + (me.fullName || me.email);
    announce("Đã tải bảng điều khiển giảng viên.");
  }

  if (el.retry) el.retry.addEventListener("click", loadAll);

  window.NetWizTeacherDashboard = { reload: loadAll };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadAll);
  else loadAll();
})();
