/* NetWiz – admin-dashboard.js: Bảng điều khiển Admin (số liệu, biểu đồ, quản lý tài khoản, trạng thái tải/rỗng/lỗi) */
(function () {
  "use strict";

  var API = window.NetWizAPI;
  if (!API) return;

  // Trang nằm ở pages/admin/ nên db.json ở hai cấp trên
  API.config.dbUrl = "../../db.json";

  var PAGE_SIZE = 5;
  var GROWTH_MONTHS = 7;
  var STORAGE_QUOTA = 5 * 1024 * 1024; // 5 MB – hạn mức localStorage thông thường
  var ROLE_LABEL = { admin: "Quản trị", teacher: "Giảng viên", student: "Sinh viên" };
  var EMAIL_RE = /^[a-z0-9._%+-]+@netwiz\.edu\.vn$/i;
  var CODE_RE = { student: /^SV\d{3}$/, teacher: /^GV\d{3}$/ };

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function fmtNumber(n) { return Number(n || 0).toLocaleString("vi-VN"); }
  function fmtDate(iso, withTime) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    var s = pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear();
    if (withTime) s += " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    return s;
  }
  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "NW";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }
  function toast(type, title, message) {
    if (window.NetWizUI && window.NetWizUI.showToast) window.NetWizUI.showToast(type, title, message);
  }
  function errorText(err) {
    if (!err) return "Lỗi không xác định.";
    return err.message || String(err);
  }

  /* ---------- Tham chiếu DOM ---------- */
  var el = {
    updated: $("dash-updated"), exportBtn: $("btn-export"),
    errorBox: $("dash-error"), errorText: $("dash-error-text"), retry: $("btn-retry"),
    status: $("dash-status"), stats: $("dash-stats"),
    roleFilter: $("role-filter"), filterBtn: $("btn-filter"),
    accountsBody: $("accounts-body"), pagination: $("accounts-pagination"),
    range: $("accounts-range"), pages: $("accounts-pages"),
    healthBadge: $("health-badge"), healthBody: $("health-body"),
    growthBody: $("growth-body"), activityBody: $("activity-body"),
    reportGrid: $("report-grid"),
    addModal: $("modal-add-user"), addForm: $("form-add-user"), addError: $("form-add-error"),
    addName: $("new-name"), addEmail: $("new-email"), addRole: $("new-role"), addCode: $("new-code"), addPassword: $("new-password"),
    addSubmit: $("btn-create-user"),
    editModal: $("modal-edit-user"), editForm: $("form-edit-user"), editError: $("form-edit-error"),
    editRole: $("edit-role"), editStatus: $("edit-status"), editDesc: $("edit-user-desc"), editNote: $("edit-user-note"),
    editSubmit: $("btn-save-user")
  };
  if (!el.accountsBody || !el.stats) return;

  var state = {
    roleFilter: "",
    page: 1,
    allUsers: [],
    lastSummary: null,
    editingId: null,
    loading: false
  };

  function announce(msg) { if (el.status) el.status.textContent = msg; }

  /* ---------- Trạng thái đang tải ---------- */
  function setBusy(busy) {
    state.loading = busy;
    el.stats.setAttribute("aria-busy", String(busy));
    if (el.exportBtn) el.exportBtn.disabled = busy || !state.lastSummary;
    if (el.roleFilter) el.roleFilter.disabled = busy;
    if (el.filterBtn) el.filterBtn.disabled = busy;
    if (!busy) return;
    el.updated.textContent = "Đang tải dữ liệu…";
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat]"), function (node) {
      node.textContent = "…";
      node.setAttribute("aria-label", "Đang tải");
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat-delta]"), function (node) {
      node.textContent = "Đang tải…";
    });
    el.accountsBody.innerHTML = '<tr><td colspan="5" role="status"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải tài khoản…</td></tr>';
    el.pagination.hidden = true;
    el.healthBadge.className = "badge badge--info";
    el.healthBadge.textContent = "Đang kiểm tra";
    el.healthBody.innerHTML = '<p class="muted"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải số liệu…</p>';
    el.growthBody.innerHTML = '<p class="muted"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải biểu đồ…</p>';
    el.activityBody.innerHTML = '<p class="muted"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải hoạt động…</p>';
    el.reportGrid.innerHTML = '<p class="muted"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải báo cáo…</p>';
    announce("Đang tải dữ liệu hệ thống…");
  }

  function hideError() {
    el.errorBox.hidden = true;
    el.errorText.textContent = "";
  }

  function showError(err) {
    var msg = errorText(err);
    el.errorBox.hidden = false;
    el.errorText.textContent = msg + " Nhấn “Thử lại” hoặc kiểm tra kết nối rồi tải lại trang.";
    el.updated.textContent = "Không tải được dữ liệu";
    el.stats.setAttribute("aria-busy", "false");
    el.healthBadge.className = "badge badge--danger";
    el.healthBadge.textContent = "Không khả dụng";
    el.healthBody.innerHTML = '<p class="muted">Không đọc được số liệu hệ thống.</p>';
    el.growthBody.innerHTML = '<p class="muted">Không đọc được dữ liệu biểu đồ.</p>';
    el.activityBody.innerHTML = '<p class="muted">Không đọc được dữ liệu hoạt động.</p>';
    el.reportGrid.innerHTML = '<p class="muted">Không đọc được báo cáo tổng quan.</p>';
    el.accountsBody.innerHTML =
      '<tr><td colspan="5"><div class="cluster" role="alert"><span aria-hidden="true">⚠</span> ' +
      '<span class="muted">Không tải được danh sách tài khoản.</span>' +
      '<button class="btn btn--outline btn--sm" type="button" data-action="retry-accounts">Thử lại</button></div></td></tr>';
    el.pagination.hidden = true;
    if (el.exportBtn) el.exportBtn.disabled = true;
    if (el.roleFilter) el.roleFilter.disabled = false;
    if (el.filterBtn) el.filterBtn.disabled = false;
    state.loading = false;
    announce("Không tải được dữ liệu hệ thống. " + msg);
  }

  /* ---------- Thẻ số liệu ---------- */
  function renderStats(ov, users) {
    var now = new Date();
    var thisMonth = now.getFullYear() + "-" + pad2(now.getMonth() + 1);
    var newThisMonth = users.filter(function (u) {
      var d = new Date(u.createdAt);
      return !isNaN(d.getTime()) && (d.getFullYear() + "-" + pad2(d.getMonth() + 1)) === thisMonth;
    });
    var countRole = function (role) { return newThisMonth.filter(function (u) { return u.role === role; }).length; };
    var active = Math.max(0, ov.users - ov.disabledUsers);
    var activePct = ov.users ? Math.round((active / ov.users) * 100) : 0;

    var values = {
      users: [fmtNumber(ov.users), newThisMonth.length ? "▲ " + newThisMonth.length + " tài khoản mới tháng này" : "Không thay đổi trong tháng này", fmtNumber(ov.users) + " tài khoản"],
      teachers: [fmtNumber(ov.teachers), countRole("teacher") ? "▲ " + countRole("teacher") + " giảng viên mới tháng này" : "Không thay đổi trong tháng này", fmtNumber(ov.teachers) + " giảng viên"],
      students: [fmtNumber(ov.students), countRole("student") ? "▲ " + countRole("student") + " sinh viên mới tháng này" : "Không thay đổi trong tháng này", fmtNumber(ov.students) + " sinh viên"],
      active: [fmtNumber(active), activePct + "% tổng tài khoản", fmtNumber(active) + " tài khoản đang hoạt động"]
    };
    Object.keys(values).forEach(function (key) {
      var v = document.querySelector('[data-stat="' + key + '"]');
      var d = document.querySelector('[data-stat-delta="' + key + '"]');
      if (v) { v.textContent = values[key][0]; v.setAttribute("aria-label", values[key][2]); }
      if (d) d.textContent = values[key][1];
    });
    if (ov.disabledUsers > 0) {
      var delta = document.querySelector('[data-stat-delta="active"]');
      if (delta) delta.textContent = activePct + "% tổng tài khoản · " + fmtNumber(ov.disabledUsers) + " đã khóa";
    }
  }

  /* ---------- Sức khỏe hệ thống ---------- */
  function progressRow(label, valueText, pct, tone, ariaLabel) {
    var p = Math.max(0, Math.min(100, Math.round(pct)));
    var barClass = "progress__bar" + (tone ? " progress__bar--" + tone : "");
    return '<div class="health-row"><span class="muted">' + esc(label) + '</span><span class="mono strong">' + esc(valueText) + "</span></div>" +
      '<div class="progress" role="progressbar" aria-label="' + esc(ariaLabel || label) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '">' +
      '<div class="progress__track"><div class="' + barClass + '" style="width: ' + p + '%"></div></div></div>';
  }

  function renderHealth(ov, users, submissions, totalRecords, storageBytes) {
    var active = Math.max(0, ov.users - ov.disabledUsers);
    var activePct = ov.users ? (active / ov.users) * 100 : 0;
    var graded = submissions.filter(function (s) { return s.status !== "pending"; }).length;
    var gradedPct = submissions.length ? (graded / submissions.length) * 100 : 0;
    var pending = ov.pendingSubmissions || 0;
    var pendingPct = submissions.length ? (pending / submissions.length) * 100 : 0;
    var storagePct = (storageBytes / STORAGE_QUOTA) * 100;

    var stable = activePct >= 80 && pendingPct <= 50;
    el.healthBadge.className = "badge " + (stable ? "badge--success" : "badge--warning");
    el.healthBadge.textContent = stable ? "Ổn định" : "Cần chú ý";

    var html = "";
    html += progressRow("Tài khoản hoạt động", activePct.toFixed(0) + "%", activePct, activePct >= 80 ? "success" : activePct >= 50 ? "warning" : "danger", "Tỷ lệ tài khoản đang hoạt động");
    html += progressRow("Bài nộp đã chấm", graded + " / " + submissions.length, gradedPct, gradedPct >= 80 ? "success" : "warning", "Tỷ lệ bài nộp đã chấm");
    html += progressRow("Tác vụ chờ xử lý", pending + " / " + submissions.length, pendingPct, pendingPct > 50 ? "warning" : "", "Tỷ lệ bài nộp đang chờ chấm");
    html += progressRow("Dung lượng lưu trữ", (storageBytes / 1024).toFixed(1).replace(".", ",") + " KB", storagePct, storagePct >= 60 ? "warning" : "", "Dung lượng localStorage đã dùng");
    html += '<hr class="divider">';
    html += '<div class="cluster" style="justify-content: space-between"><span class="small muted">Phiên bản API</span><span class="mono small">Mock API · localStorage</span></div>';
    html += '<div class="cluster mt-2" style="justify-content: space-between"><span class="small muted">Bản ghi dữ liệu</span><span class="mono small">' + fmtNumber(totalRecords) + "</span></div>";
    el.healthBody.innerHTML = html;
  }

  /* ---------- Biểu đồ tăng trưởng ---------- */
  function renderGrowth(users) {
    var counts = {}; // 'YYYY-MM' -> số tài khoản tạo trong tháng
    users.forEach(function (u) {
      var d = new Date(u.createdAt);
      if (isNaN(d.getTime())) return;
      var key = d.getFullYear() + "-" + pad2(d.getMonth() + 1);
      counts[key] = (counts[key] || 0) + 1;
    });
    var keys = Object.keys(counts).sort();
    var end = keys.length ? keys[keys.length - 1] : (new Date().getFullYear() + "-" + pad2(new Date().getMonth() + 1));
    var parts = end.split("-");
    var endYear = parseInt(parts[0], 10);
    var endMonth = parseInt(parts[1], 10); // 1..12

    var months = [];
    for (var i = GROWTH_MONTHS - 1; i >= 0; i--) {
      var m = endMonth - i;
      var y = endYear;
      while (m <= 0) { m += 12; y -= 1; }
      var k = y + "-" + pad2(m);
      months.push({ key: k, year: y, month: m, label: "T" + m, full: "T" + m + "/" + y, count: counts[k] || 0 });
    }

    var max = 0;
    months.forEach(function (mo) { if (mo.count > max) max = mo.count; });
    var peak = null;
    months.forEach(function (mo) { if (mo.count > 0 && (!peak || mo.count >= peak.count)) peak = mo; });

    var subtitle = el.growthBody.parentElement.querySelector(".card__subtitle");
    if (subtitle) subtitle.textContent = "Số tài khoản mới theo tháng · " + months[0].full + " – " + months[months.length - 1].full;

    var aria = "Số tài khoản mới theo tháng: " + months.map(function (mo) { return mo.full + " có " + mo.count; }).join(", ");

    var html = '<div class="bar-chart" role="img" aria-label="' + esc(aria) + '">';
    months.forEach(function (mo) {
      var pct = max ? Math.round((mo.count / max) * 100) : 0;
      var cls = "bar-chart__bar";
      if (mo.count > 0 && mo === peak) cls += " bar-chart__bar--secondary";
      else if (mo.count === 0) cls += " bar-chart__bar--muted";
      html += '<div class="bar-chart__item" title="' + esc(mo.full + ": " + mo.count + " tài khoản") + '">' +
        '<div class="' + cls + '" style="--bar-height: ' + pct + '%"></div>' +
        '<span class="bar-chart__label">' + mo.label + "</span></div>";
    });
    html += "</div>";

    if (!max) {
      html = '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">📊</span>' +
        '<p class="empty-state__title">Chưa có dữ liệu tăng trưởng</p>' +
        '<p class="empty-state__text">Chưa tài khoản nào được tạo trong ' + GROWTH_MONTHS + " tháng gần đây.</p></div>";
    } else {
      html += '<div class="chart-legend mt-4">' +
        '<span class="chart-legend__item"><span class="chart-legend__dot"></span> Tài khoản mới theo tháng</span>' +
        '<span class="chart-legend__item"><span class="chart-legend__dot chart-legend__dot--secondary"></span> Cao nhất: ' + esc(peak.full) + " · " + peak.count + " tài khoản</span>" +
        "</div>";
    }
    el.growthBody.innerHTML = html;
  }

  /* ---------- Hoạt động gần đây ---------- */
  function renderActivity(notifications) {
    if (!notifications.length) {
      el.activityBody.innerHTML = '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">🔔</span>' +
        '<p class="empty-state__title">Chưa có hoạt động</p>' +
        '<p class="empty-state__text">Thông báo của hệ thống sẽ xuất hiện ở đây khi có thay đổi dữ liệu.</p></div>';
      return;
    }
    var html = '<div class="timeline">';
    notifications.slice(0, 4).forEach(function (n) {
      var who = n.user && n.user.fullName ? " · " + esc(n.user.fullName) : "";
      html += '<div class="timeline__item"><p><strong>' + esc(n.title || "Thông báo") + "</strong> — " + esc(n.message || "") + "</p>" +
        '<span class="timeline__time">' + esc(fmtDate(n.createdAt, true)) + who + (n.read ? "" : " · Chưa đọc") + "</span></div>";
    });
    html += "</div>";
    el.activityBody.innerHTML = html;
  }

  /* ---------- Báo cáo tổng quan ---------- */
  function renderReport(ov, courses, exercises, topologies) {
    var activeCourses = courses.filter(function (c) { return c.status === "active"; }).length;
    var hiddenEx = Math.max(0, exercises.length - ov.exercises);
    var templates = topologies.filter(function (t) { return t.type === "template"; }).length;
    var iconBook = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';
    var iconCheck = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>';
    var iconSend = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>';
    var iconTopo = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v4M12 11l-5 6M12 11l5 6"/></svg>';
    var cards = [
      ["Khóa học", fmtNumber(ov.courses), activeCourses + " đang hoạt động", iconBook, "stat-card__icon--info"],
      ["Bài tập đang mở", fmtNumber(ov.exercises), hiddenEx ? hiddenEx + " bài đã ẩn" : "Tất cả bài tập đều đang mở", iconCheck, "stat-card__icon--success"],
      ["Bài nộp", fmtNumber(ov.submissions), ov.pendingSubmissions + " bài chờ chấm", iconSend, "stat-card__icon--warning"],
      ["Sơ đồ tô pô", fmtNumber(ov.topologies), templates + " sơ đồ mẫu giảng viên", iconTopo, ""]
    ];
    el.reportGrid.innerHTML = cards.map(function (c) {
      return '<div class="stat-card"><div class="stat-card__top"><span class="stat-card__label">' + esc(c[0]) + "</span>" +
        '<span class="stat-card__icon ' + c[4] + '" aria-hidden="true">' + c[3] + "</span></div>" +
        '<p class="stat-card__value">' + esc(c[1]) + '</p><p class="stat-card__delta">' + esc(c[2]) + "</p></div>";
    }).join("");
  }

  /* ---------- Bảng tài khoản + phân trang ---------- */
  function roleBadge(role) {
    return '<span class="badge badge--primary badge--plain">' + esc(ROLE_LABEL[role] || role) + "</span>";
  }
  function statusBadge(status) {
    if (status === "active") return '<span class="badge badge--success">Hoạt động</span>';
    if (status === "disabled") return '<span class="badge badge--danger">Đã khóa</span>';
    if (status === "pending") return '<span class="badge badge--warning">Chờ duyệt</span>';
    return '<span class="badge badge--plain">' + esc(status || "—") + "</span>";
  }
  function avatarClass(role) {
    if (role === "admin") return "avatar avatar--sm avatar--warning";
    if (role === "teacher") return "avatar avatar--sm avatar--success";
    return "avatar avatar--sm";
  }

  function renderAccounts(result) {
    var items = result.items || [];
    if (!items.length) {
      var filtered = !!state.roleFilter;
      el.accountsBody.innerHTML = '<tr><td colspan="5"><div class="empty-state">' +
        '<span class="empty-state__icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg></span>' +
        '<p class="empty-state__title">' + (filtered ? "Không có tài khoản phù hợp" : "Chưa có tài khoản nào") + "</p>" +
        '<p class="empty-state__text">' + (filtered ? "Không tìm thấy người dùng với vai trò “" + esc(ROLE_LABEL[state.roleFilter] || state.roleFilter) + "”. Thử vai trò khác hoặc xóa bộ lọc." : "Hãy thêm tài khoản đầu tiên bằng nút “Thêm người dùng”.") + "</p>" +
        (filtered ? '<button class="btn btn--outline btn--sm mt-2" type="button" data-action="clear-filter">Xóa bộ lọc</button>' : "") +
        "</div></td></tr>";
      el.pagination.hidden = true;
      return;
    }

    el.accountsBody.innerHTML = items.map(function (u) {
      return "<tr>" +
        '<td><span class="cluster" style="gap: var(--space-2)"><span class="' + avatarClass(u.role) + '" aria-hidden="true">' + esc(initials(u.fullName)) + "</span> " + esc(u.fullName || "—") + "</span></td>" +
        '<td class="table__cell--mono">' + esc(u.email || "—") + "</td>" +
        "<td>" + roleBadge(u.role) + "</td>" +
        "<td>" + statusBadge(u.status) + "</td>" +
        '<td class="table__cell--actions"><button class="btn btn--ghost btn--sm" type="button" data-action="edit" data-id="' + esc(u.id) + '" aria-label="Sửa tài khoản ' + esc(u.fullName || "") + '">Sửa</button></td>' +
        "</tr>";
    }).join("");

    var total = result.total || 0;
    var page = result.page || 1;
    var totalPages = result.totalPages || 1;
    var from = (page - 1) * (result.limit || PAGE_SIZE) + 1;
    var to = Math.min(total, from + items.length - 1);
    el.range.textContent = "Hiển thị " + from + "–" + to + " / " + fmtNumber(total);

    var start = Math.max(1, Math.min(page - 2, totalPages - 4));
    var end = Math.min(totalPages, start + 4);
    var html = '<button class="pagination__btn" type="button" data-page="' + (page - 1) + '" aria-label="Trang trước"' + (page <= 1 ? " disabled" : "") + ">‹</button>";
    for (var p = start; p <= end; p++) {
      html += '<button class="pagination__btn' + (p === page ? " is-active" : "") + '" type="button" data-page="' + p + '"' + (p === page ? ' aria-current="page"' : "") + ' aria-label="Trang ' + p + '">' + p + "</button>";
    }
    html += '<button class="pagination__btn" type="button" data-page="' + (page + 1) + '" aria-label="Trang sau"' + (page >= totalPages ? " disabled" : "") + ">›</button>";
    el.pages.innerHTML = html;
    el.pagination.hidden = false;
  }

  function loadAccounts() {
    var opts = { sortBy: "createdAt", order: "desc", page: state.page, limit: PAGE_SIZE };
    if (state.roleFilter) opts.where = { role: state.roleFilter };
    var body = el.accountsBody;
    body.innerHTML = '<tr><td colspan="5" role="status"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải tài khoản…</td></tr>';
    return API.listPage("users", opts).then(function (result) {
      if (state.page > result.totalPages) {
        state.page = result.totalPages;
        return loadAccounts();
      }
      renderAccounts(result);
      return result;
    }).catch(function (err) {
      body.innerHTML = '<tr><td colspan="5"><div class="cluster" role="alert"><span aria-hidden="true">⚠</span> ' +
        '<span class="muted">Không tải được danh sách tài khoản: ' + esc(errorText(err)) + "</span>" +
        '<button class="btn btn--outline btn--sm" type="button" data-action="retry-accounts">Thử lại</button></div></td></tr>';
      el.pagination.hidden = true;
      return null;
    });
  }

  /* ---------- Nạp toàn bộ dữ liệu ---------- */
  function loadAll() {
    if (!API) return Promise.resolve();
    hideError();
    setBusy(true);
    state.lastSummary = null;

    return API.init().then(function () {
      return Promise.all([
        API.overview(),
        API.list("users", { sortBy: "createdAt", order: "desc" }),
        API.list("submissions"),
        API.list("notifications", { sortBy: "createdAt", order: "desc", expand: ["user"] }),
        API.list("courses"),
        API.list("exercises"),
        API.list("topologies"),
        API.exportDb()
      ]);
    }).then(function (res) {
      var ov = res[0], users = res[1], submissions = res[2], notifications = res[3];
      var courses = res[4], exercises = res[5], topologies = res[6], db = res[7];
      state.allUsers = users;
      state.lastSummary = ov;

      var totalRecords = 0;
      Object.keys(db || {}).forEach(function (k) { if (Array.isArray(db[k])) totalRecords += db[k].length; });
      var storageBytes = 0;
      try {
        var raw = window.localStorage.getItem(API.config.storageKey);
        storageBytes = raw ? raw.length * 2 : 0; // xấp xỉ UTF-16
      } catch (e) { storageBytes = 0; }

      renderStats(ov, users);
      renderHealth(ov, users, submissions, totalRecords, storageBytes);
      renderGrowth(users);
      renderActivity(notifications);
      renderReport(ov, courses, exercises, topologies);

      el.updated.textContent = "Cập nhật lúc " + fmtDate(new Date().toISOString(), true) + " · Dữ liệu từ mock API";
      setBusy(false);
      announce("Đã tải xong dữ liệu hệ thống.");

      return loadAccounts().then(function () {
        if (el.exportBtn) el.exportBtn.disabled = false;
      });
    }).catch(function (err) {
      showError(err);
    });
  }

  /* ---------- Lọc + phân trang ---------- */
  if (el.roleFilter) {
    el.roleFilter.addEventListener("change", function () {
      state.roleFilter = el.roleFilter.value;
      state.page = 1;
      loadAccounts();
    });
  }
  if (el.filterBtn) {
    el.filterBtn.addEventListener("click", function () {
      state.roleFilter = el.roleFilter ? el.roleFilter.value : "";
      state.page = 1;
      loadAccounts();
      toast("info", "Đã lọc danh sách", state.roleFilter ? "Đang xem vai trò: " + (ROLE_LABEL[state.roleFilter] || state.roleFilter) + "." : "Đang xem tất cả vai trò.");
    });
  }
  el.pages.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-page]") : null;
    if (!btn || btn.disabled) return;
    var page = parseInt(btn.getAttribute("data-page"), 10);
    if (!page || page === state.page) return;
    state.page = page;
    loadAccounts();
  });
  el.accountsBody.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-action]") : null;
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    if (action === "edit") openEdit(btn.getAttribute("data-id"));
    if (action === "retry-accounts") loadAccounts();
    if (action === "clear-filter") {
      state.roleFilter = "";
      state.page = 1;
      if (el.roleFilter) el.roleFilter.value = "";
      loadAccounts();
    }
  });
  if (el.retry) el.retry.addEventListener("click", loadAll);

  /* ---------- Kiểm tra hợp lệ biểu mẫu ---------- */
  function setFieldError(input, errorId, msg) {
    var errNode = $(errorId);
    if (!input || !errNode) return;
    if (msg) {
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
      errNode.textContent = msg;
      errNode.hidden = false;
    } else {
      input.classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
      errNode.textContent = "";
      errNode.hidden = true;
    }
  }
  function clearFormErrors(form) {
    if (!form) return;
    Array.prototype.forEach.call(form.querySelectorAll(".form-error"), function (n) { n.textContent = ""; n.hidden = true; });
    Array.prototype.forEach.call(form.querySelectorAll("[aria-invalid]"), function (n) {
      n.classList.remove("is-invalid");
      n.removeAttribute("aria-invalid");
    });
  }

  /* ---------- Thêm người dùng ---------- */
  function openAddCleanup() {
    // ui.js mở modal bằng data-modal-open; ở đây chỉ dọn lỗi cũ và đặt lại trạng thái nút
    clearFormErrors(el.addForm);
    if (el.addError) { el.addError.hidden = true; el.addError.textContent = ""; }
    if (el.addSubmit) { el.addSubmit.disabled = false; el.addSubmit.textContent = "Tạo tài khoản"; }
  }
  var addOpenBtn = document.querySelector('[data-modal-open="#modal-add-user"]');
  if (addOpenBtn) addOpenBtn.addEventListener("click", openAddCleanup);

  if (el.addRole) {
    el.addRole.addEventListener("change", function () {
      if (!el.addCode) return;
      el.addCode.placeholder = el.addRole.value === "teacher" ? "GV003" : "SV006";
      setFieldError(el.addCode, "new-code-error", "");
    });
  }

  function validateAddForm() {
    var errors = [];
    var name = el.addName ? el.addName.value.trim() : "";
    var email = el.addEmail ? el.addEmail.value.trim() : "";
    var code = el.addCode ? el.addCode.value.trim().toUpperCase() : "";
    var password = el.addPassword ? el.addPassword.value : "";
    var role = el.addRole ? el.addRole.value : "student";

    if (!name) errors.push([el.addName, "new-name-error", "Vui lòng nhập họ và tên."]);
    else if (name.length < 2) errors.push([el.addName, "new-name-error", "Họ và tên cần ít nhất 2 ký tự."]);
    else if (name.length > 60) errors.push([el.addName, "new-name-error", "Họ và tên tối đa 60 ký tự."]);

    if (!email) errors.push([el.addEmail, "new-email-error", "Vui lòng nhập email trường."]);
    else if (!EMAIL_RE.test(email)) errors.push([el.addEmail, "new-email-error", "Email phải có dạng ten.ho@netwiz.edu.vn."]);
    else if (state.allUsers.some(function (u) { return String(u.email || "").toLowerCase() === email.toLowerCase(); })) {
      errors.push([el.addEmail, "new-email-error", "Email này đã được sử dụng."]);
    }

    if (el.addCode) {
      if (code && !(CODE_RE[role] && CODE_RE[role].test(code))) {
        errors.push([el.addCode, "new-code-error", role === "teacher" ? "Mã giảng viên phải có dạng GV + 3 chữ số (ví dụ GV003)." : "Mã sinh viên phải có dạng SV + 3 chữ số (ví dụ SV006)."]);
      } else if (code && state.allUsers.some(function (u) { return String(u.code || "").toUpperCase() === code; })) {
        errors.push([el.addCode, "new-code-error", "Mã người dùng này đã tồn tại."]);
      }
    }

    if (!password) errors.push([el.addPassword, "new-password-error", "Vui lòng nhập mật khẩu tạm."]);
    else if (password.length < 6) errors.push([el.addPassword, "new-password-error", "Mật khẩu tối thiểu 6 ký tự."]);

    setFieldError(el.addName, "new-name-error", "");
    setFieldError(el.addEmail, "new-email-error", "");
    setFieldError(el.addCode, "new-code-error", "");
    setFieldError(el.addPassword, "new-password-error", "");
    errors.forEach(function (e) { setFieldError(e[0], e[1], e[2]); });

    return { valid: errors.length === 0, first: errors.length ? errors[0][0] : null, data: { fullName: name, email: email.toLowerCase(), role: role, code: code, password: password } };
  }

  [el.addName, el.addEmail, el.addCode, el.addPassword].forEach(function (input, idx) {
    if (!input) return;
    input.addEventListener("input", function () {
      setFieldError(input, ["new-name-error", "new-email-error", "new-code-error", "new-password-error"][idx], "");
    });
  });

  if (el.addForm) {
    el.addForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (el.addError) { el.addError.hidden = true; el.addError.textContent = ""; }
      var check = validateAddForm();
      if (!check.valid) {
        announce("Biểu mẫu còn lỗi, vui lòng kiểm tra lại.");
        if (check.first) check.first.focus();
        return;
      }
      el.addSubmit.disabled = true;
      el.addSubmit.textContent = "Đang tạo…";
      API.create("users", {
        fullName: check.data.fullName,
        email: check.data.email,
        role: check.data.role,
        code: check.data.code,
        password: check.data.password,
        status: "active"
      }).then(function (created) {
        toast("success", "Đã tạo tài khoản", (created.fullName || check.data.email) + " có thể đăng nhập bằng mật khẩu tạm.");
        el.addForm.reset();
        clearFormErrors(el.addForm);
        if (el.addSubmit) { el.addSubmit.disabled = false; el.addSubmit.textContent = "Tạo tài khoản"; }
        if (window.NetWizUI) window.NetWizUI.closeModal(el.addModal);
        state.roleFilter = "";
        state.page = 1;
        if (el.roleFilter) el.roleFilter.value = "";
        return loadAll();
      }).catch(function (err) {
        if (el.addSubmit) { el.addSubmit.disabled = false; el.addSubmit.textContent = "Tạo tài khoản"; }
        var msg = errorText(err);
        if (err && err.code === "DUPLICATE_EMAIL") setFieldError(el.addEmail, "new-email-error", "Email này đã được sử dụng.");
        if (el.addError) { el.addError.textContent = "Không tạo được tài khoản: " + msg; el.addError.hidden = false; }
        announce("Không tạo được tài khoản. " + msg);
      });
    });
  }

  /* ---------- Sửa tài khoản ---------- */
  function openEdit(id) {
    var user = state.allUsers.filter(function (u) { return u.id === id; })[0];
    if (!user) { toast("danger", "Không tìm thấy tài khoản", "Tài khoản có thể đã bị thay đổi. Hãy tải lại dữ liệu."); return; }
    state.editingId = id;
    clearFormErrors(el.editForm);
    if (el.editError) { el.editError.hidden = true; el.editError.textContent = ""; }
    if (el.editDesc) el.editDesc.textContent = "Cập nhật vai trò và trạng thái cho " + (user.fullName || user.email) + " (" + (user.email || "") + ").";
    if (el.editRole) el.editRole.value = user.role || "student";
    if (el.editStatus) el.editStatus.value = user.status === "disabled" ? "disabled" : "active";
    if (el.editSubmit) { el.editSubmit.disabled = false; el.editSubmit.textContent = "Lưu thay đổi"; }
    if (window.NetWizUI) window.NetWizUI.openModal(el.editModal);
  }

  if (el.editForm) {
    el.editForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!state.editingId) return;
      var user = state.allUsers.filter(function (u) { return u.id === state.editingId; })[0];
      if (!user) return;
      var newRole = el.editRole ? el.editRole.value : user.role;
      var newStatus = el.editStatus ? el.editStatus.value : user.status;
      if (el.editError) { el.editError.hidden = true; el.editError.textContent = ""; }

      if (newRole === user.role && newStatus === user.status) {
        if (window.NetWizUI) window.NetWizUI.closeModal(el.editModal);
        toast("info", "Không có thay đổi", "Bạn chưa đổi vai trò hay trạng thái của tài khoản này.");
        return;
      }

      // Trạng thái nghiệp vụ: không được khóa/hạ quyền quản trị viên cuối cùng còn hoạt động
      var willStopAdmin = user.role === "admin" && user.status === "active" && (newRole !== "admin" || newStatus !== "active");
      if (willStopAdmin) {
        var otherAdmins = state.allUsers.filter(function (u) { return u.id !== user.id && u.role === "admin" && u.status === "active"; }).length;
        if (otherAdmins === 0) {
          var msg = "Không thể khóa hoặc hạ quyền quản trị viên cuối cùng đang hoạt động.";
          if (el.editError) { el.editError.textContent = msg; el.editError.hidden = false; }
          announce(msg);
          return;
        }
      }

      el.editSubmit.disabled = true;
      el.editSubmit.textContent = "Đang lưu…";
      API.update("users", user.id, { role: newRole, status: newStatus }).then(function (updated) {
        toast("success", "Đã cập nhật tài khoản", (updated.fullName || updated.email) + " → " + (ROLE_LABEL[updated.role] || updated.role) + ", " + (updated.status === "disabled" ? "đã khóa" : "hoạt động") + ".");
        if (el.editSubmit) { el.editSubmit.disabled = false; el.editSubmit.textContent = "Lưu thay đổi"; }
        state.editingId = null;
        if (window.NetWizUI) window.NetWizUI.closeModal(el.editModal);
        return loadAll();
      }).catch(function (err) {
        if (el.editSubmit) { el.editSubmit.disabled = false; el.editSubmit.textContent = "Lưu thay đổi"; }
        var msg2 = "Không lưu được thay đổi: " + errorText(err);
        if (el.editError) { el.editError.textContent = msg2; el.editError.hidden = false; }
        announce(msg2);
      });
    });
  }

  /* ---------- Xuất báo cáo CSV ---------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  if (el.exportBtn) {
    el.exportBtn.addEventListener("click", function () {
      var ov = state.lastSummary;
      if (!ov) return;
      var active = Math.max(0, ov.users - ov.disabledUsers);
      var rows = [
        ["Chỉ số", "Giá trị"],
        ["Tổng người dùng", ov.users],
        ["Giảng viên", ov.teachers],
        ["Sinh viên", ov.students],
        ["Đang hoạt động", active],
        ["Đã khóa", ov.disabledUsers],
        ["Khóa học", ov.courses],
        ["Bài tập đang mở", ov.exercises],
        ["Bài nộp", ov.submissions],
        ["Bài nộp chờ chấm", ov.pendingSubmissions],
        ["Sơ đồ tô pô", ov.topologies]
      ];
      var csv = "\uFEFF" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
      var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      var d = new Date();
      var name = "bao-cao-netwiz-" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + ".csv";
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast("success", "Đã xuất báo cáo", "Tệp " + name + " đã được tải về máy.");
    });
  }

  /* ---------- Khởi động ---------- */
  window.NetWizAdminDashboard = {
    reload: loadAll,
    state: state
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadAll);
  else loadAll();
})();
