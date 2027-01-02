/* NetWiz – admin-users.js: Quản lý tài khoản (Admin) – thống kê, tìm kiếm, lọc, thêm/sửa/phân quyền/khóa */
(function () {
  "use strict";

  var API = window.NetWizAPI;
  if (!API) return;

  // Trang nằm ở pages/admin/ nên db.json ở hai cấp trên
  API.config.dbUrl = "../../db.json";

  var PAGE_SIZE = 5;
  var DEFAULT_PASSWORD = "123456";
  var ROLE_LABEL = { admin: "Quản trị", teacher: "Giảng viên", student: "Sinh viên" };
  var STATUS_LABEL = { active: "Hoạt động", pending: "Chờ duyệt", disabled: "Đã khóa" };
  var EMAIL_RE = /^[a-z0-9._%+-]+@netwiz\.edu\.vn$/i;
  var SEARCH_FIELDS = ["fullName", "email"];
  // Quyền hiển thị theo vai trò: [lớp & bài tập, chấm điểm & phân tích, thiết bị mẫu]
  var ROLE_PERMS = {
    admin: [true, true, true],
    teacher: [true, true, false],
    student: [false, false, false]
  };
  var LAST_ADMIN_MSG = "Không thể khóa hoặc hạ quyền quản trị viên cuối cùng đang hoạt động.";
  var SELF_LOCK_MSG = "Bạn không thể tự khóa tài khoản đang đăng nhập.";

  var USERS_ICON = '<span class="empty-state__icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg></span>';
  var CHEVRON_ICON = '<svg class="users-row__chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function fmtNumber(n) { return Number(n || 0).toLocaleString("vi-VN"); }
  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "NW";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function fmtLastLogin(iso) {
    if (!iso) return "Chưa đăng nhập";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "Chưa đăng nhập";
    var diffDays = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000);
    var time = pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    if (diffDays === 0) return "Hôm nay, " + time;
    if (diffDays === 1) return "Hôm qua, " + time;
    return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + ", " + time;
  }
  function toast(type, title, message) {
    if (window.NetWizUI && window.NetWizUI.showToast) window.NetWizUI.showToast(type, title, message);
  }
  function errorText(err) {
    if (!err) return "Lỗi không xác định.";
    return err.message || String(err);
  }
  function getSession() {
    return window.NetWizAuth && typeof window.NetWizAuth.getSession === "function" ? window.NetWizAuth.getSession() : null;
  }

  /* ---------- Tham chiếu DOM ---------- */
  var el = {
    addBtn: $("btn-add-user"),
    errorBox: $("users-error"), errorText: $("users-error-text"), retry: $("btn-retry"), status: $("users-status"),
    stats: $("users-stats"),
    filters: $("users-filters"), search: $("users-search"), roleSel: $("users-filter-role"), statusSel: $("users-filter-status"), reset: $("btn-reset-filters"),
    chips: $("users-role-chips"),
    tableWrap: $("users-table-wrap"), tbody: $("users-tbody"), list: $("users-list"), mobileCount: $("users-mobile-count"),
    pagination: $("users-pagination"), range: $("users-range"), pages: $("users-pages"),
    exportBtn: $("btn-export-users"),
    addModal: $("modal-add-user"), addForm: $("form-add-user"), addError: $("add-user-error"),
    addFullname: $("add-fullname"), addEmail: $("add-email"), addRole: $("add-role"), addSubmit: $("btn-create-user"),
    editModal: $("modal-edit-user"), editForm: $("form-edit-user"), editError: $("edit-user-error"),
    editFullname: $("edit-fullname"), editEmail: $("edit-email"), editRole: $("edit-role"), editSubmit: $("btn-save-edit"),
    permModal: $("modal-permission-user"), permForm: $("form-permission-user"), permError: $("perm-user-error"), permDesc: $("perm-user-desc"),
    permRole: $("perm-role"), permSubmit: $("btn-save-perm"),
    permChecks: [$("perm-course"), $("perm-grade"), $("perm-device")],
    lockModal: $("modal-lock-user"), lockForm: $("form-lock-user"), lockError: $("lock-user-error"), lockChip: $("lock-user-chip"), lockSubmit: $("btn-confirm-lock"),
    unlockModal: $("modal-unlock-user"), unlockForm: $("form-unlock-user"), unlockError: $("unlock-user-error"), unlockChip: $("unlock-user-chip"), unlockSubmit: $("btn-confirm-unlock")
  };
  if (!el.tbody || !el.stats) return;

  var state = {
    q: "", role: "", status: "", page: 1,
    allUsers: [],
    result: null,
    loading: false,
    editingId: null, permId: null, lockId: null, unlockId: null,
    expandedId: null,
    focusAfter: null,
    focusPage: null
  };
  var reqSeq = 0;
  var searchTimer = null;

  function announce(msg) { if (el.status) el.status.textContent = msg; }

  // Modal chuyển visibility sau một frame nên focus() ngay lúc mở có thể bị bỏ qua
  function focusInModal(modal, node) {
    if (!modal || !node) return;
    var tries = 0;
    (function attempt() {
      if (!modal.classList.contains("is-open")) return;
      node.focus();
      if (document.activeElement === node) return;
      if (++tries < 20) window.setTimeout(attempt, 25);
    })();
  }
  function modalCancelBtn(modal) {
    return modal ? modal.querySelector(".modal__footer .btn--outline") : null;
  }

  /* ---------- Đang tải / lỗi ---------- */
  function setBusy(busy) {
    state.loading = busy;
    el.stats.setAttribute("aria-busy", String(busy));
    el.tableWrap.setAttribute("aria-busy", String(busy));
    el.list.setAttribute("aria-busy", String(busy));
    if (!busy) return;
    el.pagination.hidden = true;
    el.mobileCount.textContent = "Đang tải…";
    el.tbody.innerHTML = '<tr><td colspan="6" role="status"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải tài khoản…</td></tr>';
    el.list.innerHTML = '<li class="users-list__state"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải tài khoản…</li>';
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat]"), function (node) {
      node.textContent = "…";
      node.setAttribute("aria-label", "Đang tải");
    });
    announce("Đang tải danh sách tài khoản…");
  }

  function hideError() {
    el.errorBox.hidden = true;
    el.errorText.textContent = "Kiểm tra kết nối và thử lại.";
  }

  function showError(err) {
    var msg = errorText(err);
    state.loading = false;
    el.errorBox.hidden = false;
    el.errorText.textContent = msg;
    el.stats.setAttribute("aria-busy", "false");
    el.tableWrap.setAttribute("aria-busy", "false");
    el.list.setAttribute("aria-busy", "false");
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat]"), function (node) {
      node.textContent = "—";
      node.setAttribute("aria-label", "Không có dữ liệu");
    });
    var block = '<div class="empty-state">' + USERS_ICON +
      '<p class="empty-state__title">Không tải được danh sách</p>' +
      '<p class="empty-state__text">Nhấn “Thử lại” để nạp lại dữ liệu tài khoản.</p></div>';
    el.tbody.innerHTML = '<tr class="users-empty-row"><td colspan="6">' + block + "</td></tr>";
    el.list.innerHTML = '<li class="users-list__state users-list__state--empty">' + block + "</li>";
    el.pagination.hidden = true;
    el.mobileCount.textContent = "Không tải được";
    el.retry.disabled = false;
    announce("Không tải được danh sách tài khoản. " + msg);
  }

  /* ---------- Thẻ thống kê ---------- */
  function renderStats(users) {
    var total = users.length;
    var active = 0, teachers = 0, students = 0;
    users.forEach(function (u) {
      if (u.status === "active") active++;
      if (u.role === "teacher") teachers++;
      if (u.role === "student") students++;
    });
    var values = {
      total: [fmtNumber(total), fmtNumber(total) + " tài khoản"],
      active: [fmtNumber(active), fmtNumber(active) + " tài khoản đang hoạt động"],
      teachers: [fmtNumber(teachers), fmtNumber(teachers) + " giảng viên"],
      students: [fmtNumber(students), fmtNumber(students) + " sinh viên"]
    };
    Object.keys(values).forEach(function (key) {
      var node = document.querySelector('[data-stat="' + key + '"]');
      if (!node) return;
      node.textContent = values[key][0];
      node.setAttribute("aria-label", values[key][1]);
    });
    el.stats.setAttribute("aria-busy", "false");
  }

  /* ---------- Dòng bảng (desktop/tablet) + danh sách (mobile) ---------- */
  function roleBadge(role) {
    if (role === "admin") return '<span class="badge badge--primary badge--plain">' + esc(ROLE_LABEL[role]) + "</span>";
    if (role === "teacher") return '<span class="badge badge--info badge--plain">' + esc(ROLE_LABEL[role]) + "</span>";
    if (role === "student") return '<span class="badge badge--plain">' + esc(ROLE_LABEL[role]) + "</span>";
    return '<span class="badge badge--plain">' + esc(role || "—") + "</span>";
  }
  function statusBadge(status) {
    if (status === "active") return '<span class="badge badge--success">Hoạt động</span>';
    if (status === "pending") return '<span class="badge badge--warning">Chờ duyệt</span>';
    if (status === "disabled") return '<span class="badge badge--danger">Đã khóa</span>';
    return '<span class="badge badge--plain">' + esc(status || "—") + "</span>";
  }
  function actionBtn(action, id, label, aria) {
    return '<button class="users-action" type="button" data-action="' + action + '" data-id="' + esc(id) + '" aria-label="' + esc(aria) + '">' + esc(label) + "</button>";
  }
  function rowHtml(u) {
    var name = esc(u.fullName || "—");
    var disabled = u.status === "disabled";
    var actions = actionBtn("edit", u.id, "Sửa", "Sửa tài khoản " + name) +
      actionBtn("permission", u.id, "Phân quyền", "Phân quyền tài khoản " + name) +
      (disabled ? actionBtn("unlock", u.id, "Mở khóa", "Mở khóa tài khoản " + name)
                : actionBtn("lock", u.id, "Khóa", "Khóa tài khoản " + name));
    return '<tr class="user-row" data-id="' + esc(u.id) + '">' +
      '<td><span class="users-person"><span class="avatar" aria-hidden="true">' + esc(initials(u.fullName)) + '</span><span class="users-name">' + name + "</span></span></td>" +
      '<td class="users-email">' + esc(u.email || "—") + "</td>" +
      "<td>" + roleBadge(u.role) + "</td>" +
      "<td>" + statusBadge(u.status) + "</td>" +
      '<td class="users-col-lastlogin users-lastlogin">' + esc(fmtLastLogin(u.lastLoginAt)) + "</td>" +
      '<td class="table__cell--actions"><span class="users-actions">' + actions + "</span></td>" +
      "</tr>";
  }
  function listRowHtml(u) {
    var open = state.expandedId === u.id;
    var disabled = u.status === "disabled";
    var id = esc(u.id);
    var name = esc(u.fullName || "—");
    var pid = "users-panel-" + id;
    var mobileAction = function (action, label, extra) {
      return '<button class="btn btn--outline btn--sm' + (extra || "") + '" type="button" data-action="' + action + '" data-id="' + id + '" aria-label="' + esc(label + " " + name) + '">' + esc(label) + "</button>";
    };
    return '<li class="user-row' + (open ? " is-open" : "") + '" data-id="' + id + '">' +
      '<button class="users-row__main" type="button" data-action="toggle" data-id="' + id + '" aria-expanded="' + String(open) + '" aria-controls="' + pid + '">' +
        '<span class="avatar users-row__avatar" aria-hidden="true">' + esc(initials(u.fullName)) + "</span>" +
        '<span class="users-row__info"><span class="users-row__name">' + name + '</span><span class="users-row__email">' + esc(u.email || "") + "</span></span>" +
        CHEVRON_ICON +
      "</button>" +
      '<div class="users-row__actions" id="' + pid + '"' + (open ? "" : " hidden") + ">" +
        mobileAction("edit", "Sửa") +
        mobileAction("permission", "Phân quyền") +
        (disabled ? mobileAction("unlock", "Mở khóa", " users-row__action--danger") : mobileAction("lock", "Khóa", " users-row__action--danger")) +
      "</div>" +
      "</li>";
  }

  function renderPages(page, totalPages) {
    var start = Math.max(1, Math.min(page - 2, totalPages - 4));
    var end = Math.min(totalPages, start + 4);
    var html = '<button class="pagination__btn" type="button" data-page="' + (page - 1) + '" aria-label="Trang trước"' + (page <= 1 ? " disabled" : "") + ">‹</button>";
    for (var p = start; p <= end; p++) {
      html += '<button class="pagination__btn' + (p === page ? " is-active" : "") + '" type="button" data-page="' + p + '"' + (p === page ? ' aria-current="page"' : "") + ' aria-label="Trang ' + p + '">' + p + "</button>";
    }
    html += '<button class="pagination__btn" type="button" data-page="' + (page + 1) + '" aria-label="Trang sau"' + (page >= totalPages ? " disabled" : "") + ">›</button>";
    el.pages.innerHTML = html;
    if (state.focusPage) {
      var target = el.pages.querySelector('[data-page="' + state.focusPage + '"]');
      if (!target || target.disabled) target = el.pages.querySelector(".pagination__btn.is-active");
      state.focusPage = null;
      if (target) target.focus();
    }
  }

  function renderEmpty() {
    var filtered = !!(state.q || state.role || state.status);
    var title = filtered ? "Không có tài khoản phù hợp" : "Chưa có tài khoản nào";
    var text = filtered
      ? "Không tìm thấy người dùng nào khớp bộ lọc hiện tại. Thử từ khóa khác hoặc xóa bộ lọc."
      : "Nhấn “Thêm tài khoản” để tạo tài khoản đầu tiên cho NetWiz.";
    var clear = filtered ? '<button class="btn btn--outline btn--sm mt-2" type="button" data-action="clear-filters">Xóa bộ lọc</button>' : "";
    var block = '<div class="empty-state">' + USERS_ICON +
      '<p class="empty-state__title">' + title + "</p>" +
      '<p class="empty-state__text">' + text + "</p>" + clear + "</div>";
    el.tbody.innerHTML = '<tr class="users-empty-row"><td colspan="6">' + block + "</td></tr>";
    el.list.innerHTML = '<li class="users-list__state users-list__state--empty">' + block + "</li>";
    el.pagination.hidden = true;
    el.mobileCount.textContent = "0 tài khoản";
    el.tableWrap.setAttribute("aria-busy", "false");
    el.list.setAttribute("aria-busy", "false");
    announce(title + ". " + text);
  }

  function renderTable(result) {
    state.result = result;
    var items = result.items || [];
    if (!items.length) { renderEmpty(); return; }
    el.tbody.innerHTML = items.map(rowHtml).join("");
    el.list.innerHTML = items.map(listRowHtml).join("");
    var total = result.total || 0;
    var page = result.page || 1;
    var from = (page - 1) * PAGE_SIZE + 1;
    var to = Math.min(total, from + items.length - 1);
    el.range.textContent = "Hiển thị " + from + "–" + to + " trong " + fmtNumber(total) + " tài khoản";
    el.mobileCount.textContent = fmtNumber(total) + " tài khoản";
    renderPages(page, result.totalPages || 1);
    el.pagination.hidden = false;
    el.tableWrap.setAttribute("aria-busy", "false");
    el.list.setAttribute("aria-busy", "false");
    announce("Hiển thị " + from + " đến " + to + " trong " + fmtNumber(total) + " tài khoản.");
  }

  /* ---------- Nạp dữ liệu ---------- */
  function queryOpts(page) {
    var o = { sortBy: "createdAt", order: "desc", page: page, limit: PAGE_SIZE, searchFields: SEARCH_FIELDS };
    if (state.q) o.search = state.q;
    var where = {};
    if (state.role) where.role = state.role;
    if (state.status) where.status = state.status;
    if (Object.keys(where).length) o.where = where;
    return o;
  }

  function loadAll() {
    hideError();
    setBusy(true);
    var token = ++reqSeq;
    return Promise.all([API.list("users"), API.listPage("users", queryOpts(state.page))]).then(function (res) {
      if (token !== reqSeq) return;
      state.allUsers = res[0];
      renderStats(res[0]);
      var result = res[1];
      if (state.page > (result.totalPages || 1)) {
        state.page = result.totalPages || 1;
        setBusy(false);
        return reloadTable();
      }
      renderTable(result);
      setBusy(false);
      restoreFocus();
    }).catch(function (err) {
      if (token !== reqSeq) return;
      showError(err);
    });
  }

  function reloadTable() {
    el.tableWrap.setAttribute("aria-busy", "true");
    el.list.setAttribute("aria-busy", "true");
    var token = ++reqSeq;
    return API.listPage("users", queryOpts(state.page)).then(function (result) {
      if (token !== reqSeq) return;
      if (state.page > (result.totalPages || 1)) {
        state.page = result.totalPages || 1;
        return reloadTable();
      }
      renderTable(result);
      restoreFocus();
    }).catch(function (err) {
      if (token !== reqSeq) return;
      showError(err);
    });
  }

  function restoreFocus() {
    var f = state.focusAfter;
    if (!f) return;
    state.focusAfter = null;
    var candidates = [
      '#users-tbody [data-action="' + f.action + '"][data-id="' + f.id + '"]',
      '#users-list [data-action="' + f.action + '"][data-id="' + f.id + '"]',
      '#users-list [data-action="toggle"][data-id="' + f.id + '"]',
      "#users-tbody .users-action",
      '#users-tbody [data-action="clear-filters"]',
      '#users-list [data-action="toggle"]'
    ];
    for (var i = 0; i < candidates.length; i++) {
      var node = document.querySelector(candidates[i]);
      if (node && node.offsetParent !== null) { node.focus(); return; }
    }
    if (el.addBtn) el.addBtn.focus();
  }

  function findUser(id) {
    if (!id) return null;
    return state.allUsers.filter(function (u) { return u.id === id; })[0] || null;
  }

  /* ---------- Lọc ---------- */
  function syncChips() {
    if (!el.chips) return;
    Array.prototype.forEach.call(el.chips.querySelectorAll(".users-chip"), function (chip) {
      var on = (chip.getAttribute("data-role") || "") === state.role;
      chip.classList.toggle("is-active", on);
      chip.setAttribute("aria-pressed", String(on));
    });
  }

  function clearFilterState() {
    window.clearTimeout(searchTimer);
    state.q = ""; state.role = ""; state.status = ""; state.page = 1;
    if (el.search) el.search.value = "";
    if (el.roleSel) el.roleSel.value = "";
    if (el.statusSel) el.statusSel.value = "";
    syncChips();
  }

  /* ---------- Lỗi biểu mẫu ---------- */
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
  function showFormAlert(box, msg) {
    if (!box) return;
    if (msg) { box.textContent = msg; box.hidden = false; }
    else { box.textContent = ""; box.hidden = true; }
  }

  function validateName(value) {
    var v = String(value || "").trim();
    if (!v) return "Vui lòng nhập họ và tên.";
    if (v.length < 2) return "Họ và tên cần ít nhất 2 ký tự.";
    if (v.length > 60) return "Họ và tên tối đa 60 ký tự.";
    return "";
  }
  function validateEmail(value, exceptId) {
    var v = String(value || "").trim();
    if (!v) return "Vui lòng nhập email trường.";
    if (!EMAIL_RE.test(v)) return "Email phải có dạng ten.ho@netwiz.edu.vn.";
    var dup = state.allUsers.some(function (u) {
      return u.id !== exceptId && String(u.email || "").toLowerCase() === v.toLowerCase();
    });
    if (dup) return "Email này đã được sử dụng.";
    return "";
  }
  function validateRole(value) {
    return ROLE_LABEL[value] ? "" : "Vui lòng chọn vai trò.";
  }

  /* ---------- Quy ước nghiệp vụ ---------- */
  function otherActiveAdmins(userId) {
    return state.allUsers.filter(function (u) {
      return u.id !== userId && u.role === "admin" && u.status === "active";
    }).length;
  }
  function isLastActiveAdmin(user, newRole) {
    return !!user && user.role === "admin" && user.status === "active" && newRole !== "admin" && otherActiveAdmins(user.id) === 0;
  }
  function nextCode(role) {
    var prefix = role === "admin" ? "AD" : role === "teacher" ? "GV" : "SV";
    var max = 0;
    state.allUsers.forEach(function (u) {
      var m = String(u.code || "").toUpperCase().match(new RegExp("^" + prefix + "(\\d+)$"));
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    var n = String(max + 1);
    return prefix + (n.length >= 3 ? n : ("000" + n).slice(-3));
  }

  /* ---------- Thêm tài khoản ---------- */
  function resetAddForm() {
    clearFormErrors(el.addForm);
    showFormAlert(el.addError, "");
    if (el.addSubmit) { el.addSubmit.disabled = false; el.addSubmit.textContent = "Tạo tài khoản"; }
  }
  if (el.addBtn) {
    el.addBtn.addEventListener("click", function () {
      resetAddForm();
      if (el.addForm) el.addForm.reset();
      focusInModal(el.addModal, el.addFullname);
    });
  }
  [el.addFullname, el.addEmail, el.addRole].forEach(function (input) {
    if (!input) return;
    input.addEventListener("input", function () { clearFormErrors(el.addForm); showFormAlert(el.addError, ""); });
    input.addEventListener("change", function () { clearFormErrors(el.addForm); showFormAlert(el.addError, ""); });
  });

  if (el.addForm) {
    el.addForm.addEventListener("submit", function (event) {
      event.preventDefault();
      showFormAlert(el.addError, "");
      var nameMsg = validateName(el.addFullname.value);
      var emailMsg = validateEmail(el.addEmail.value, null);
      var roleMsg = validateRole(el.addRole.value);
      setFieldError(el.addFullname, "add-fullname-error", nameMsg);
      setFieldError(el.addEmail, "add-email-error", emailMsg);
      setFieldError(el.addRole, "add-role-error", roleMsg);
      var first = nameMsg ? el.addFullname : emailMsg ? el.addEmail : roleMsg ? el.addRole : null;
      if (first) {
        announce("Biểu mẫu còn lỗi, vui lòng kiểm tra lại.");
        first.focus();
        return;
      }
      var fullName = el.addFullname.value.trim();
      var email = el.addEmail.value.trim().toLowerCase();
      var role = el.addRole.value;
      el.addSubmit.disabled = true;
      el.addSubmit.textContent = "Đang tạo…";
      API.create("users", {
        fullName: fullName, email: email, role: role, code: nextCode(role),
        password: DEFAULT_PASSWORD, status: "active", phone: "", avatar: "", lastLoginAt: null
      }).then(function (created) {
        el.addSubmit.disabled = false;
        el.addSubmit.textContent = "Tạo tài khoản";
        el.addForm.reset();
        clearFormErrors(el.addForm);
        if (window.NetWizUI) window.NetWizUI.closeModal(el.addModal);
        clearFilterState();
        state.page = 1;
        state.focusAfter = { action: "edit", id: created.id };
        toast("success", "Đã tạo tài khoản", "Tài khoản " + (created.fullName || created.email) + " đã được tạo. Mật khẩu tạm: " + DEFAULT_PASSWORD + ".");
        announce("Đã tạo tài khoản " + (created.fullName || created.email) + ".");
        return loadAll(true);
      }).catch(function (err) {
        el.addSubmit.disabled = false;
        el.addSubmit.textContent = "Tạo tài khoản";
        if (err && err.code === "DUPLICATE_EMAIL") setFieldError(el.addEmail, "add-email-error", "Email này đã được sử dụng.");
        var msg = "Không tạo được tài khoản: " + errorText(err);
        showFormAlert(el.addError, msg);
        announce(msg);
      });
    });
  }

  /* ---------- Sửa tài khoản ---------- */
  function openEdit(id) {
    var user = findUser(id);
    if (!user) { toast("error", "Không tìm thấy tài khoản", "Tài khoản có thể đã bị thay đổi. Hãy tải lại dữ liệu."); return; }
    state.editingId = id;
    clearFormErrors(el.editForm);
    showFormAlert(el.editError, "");
    el.editFullname.value = user.fullName || "";
    el.editEmail.value = user.email || "";
    el.editRole.value = ROLE_LABEL[user.role] ? user.role : "student";
    el.editSubmit.disabled = false;
    el.editSubmit.textContent = "Lưu thay đổi";
    if (window.NetWizUI) window.NetWizUI.openModal(el.editModal);
    focusInModal(el.editModal, el.editFullname);
  }

  [el.editFullname, el.editEmail, el.editRole].forEach(function (input) {
    if (!input) return;
    input.addEventListener("input", function () { clearFormErrors(el.editForm); showFormAlert(el.editError, ""); });
    input.addEventListener("change", function () { clearFormErrors(el.editForm); showFormAlert(el.editError, ""); });
  });

  if (el.editForm) {
    el.editForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var user = findUser(state.editingId);
      if (!user) return;
      showFormAlert(el.editError, "");
      var fullName = el.editFullname.value.trim();
      var email = el.editEmail.value.trim().toLowerCase();
      var role = el.editRole.value;
      var nameMsg = validateName(fullName);
      var emailMsg = validateEmail(el.editEmail.value, user.id);
      var roleMsg = validateRole(role);
      setFieldError(el.editFullname, "edit-fullname-error", nameMsg);
      setFieldError(el.editEmail, "edit-email-error", emailMsg);
      setFieldError(el.editRole, "edit-role-error", roleMsg);
      var first = nameMsg ? el.editFullname : emailMsg ? el.editEmail : roleMsg ? el.editRole : null;
      if (first) { announce("Biểu mẫu còn lỗi, vui lòng kiểm tra lại."); first.focus(); return; }

      if (fullName === (user.fullName || "") && email === String(user.email || "").toLowerCase() && role === user.role) {
        if (window.NetWizUI) window.NetWizUI.closeModal(el.editModal);
        state.editingId = null;
        toast("info", "Không có thay đổi", "Bạn chưa thay đổi thông tin của tài khoản này.");
        return;
      }
      if (isLastActiveAdmin(user, role)) {
        showFormAlert(el.editError, LAST_ADMIN_MSG);
        announce(LAST_ADMIN_MSG);
        return;
      }
      el.editSubmit.disabled = true;
      el.editSubmit.textContent = "Đang lưu…";
      API.update("users", user.id, { fullName: fullName, email: email, role: role }).then(function (updated) {
        el.editSubmit.disabled = false;
        el.editSubmit.textContent = "Lưu thay đổi";
        state.editingId = null;
        if (window.NetWizUI) window.NetWizUI.closeModal(el.editModal);
        state.focusAfter = { action: "edit", id: updated.id };
        toast("success", "Đã cập nhật tài khoản", "Tài khoản " + (updated.fullName || updated.email) + " đã được cập nhật.");
        announce("Đã cập nhật tài khoản " + (updated.fullName || updated.email) + ".");
        return loadAll(true);
      }).catch(function (err) {
        el.editSubmit.disabled = false;
        el.editSubmit.textContent = "Lưu thay đổi";
        if (err && err.code === "DUPLICATE_EMAIL") {
          setFieldError(el.editEmail, "edit-email-error", "Email này đã được sử dụng.");
          el.editEmail.focus();
          return;
        }
        var msg = "Không lưu được thay đổi: " + errorText(err);
        showFormAlert(el.editError, msg);
        announce(msg);
      });
    });
  }

  /* ---------- Phân quyền ---------- */
  function applyPermChecks(role) {
    var perms = ROLE_PERMS[role] || [false, false, false];
    el.permChecks.forEach(function (box, i) { if (box) box.checked = !!perms[i]; });
  }
  function openPermission(id) {
    var user = findUser(id);
    if (!user) { toast("error", "Không tìm thấy tài khoản", "Tài khoản có thể đã bị thay đổi. Hãy tải lại dữ liệu."); return; }
    state.permId = id;
    showFormAlert(el.permError, "");
    setFieldError(el.permRole, "perm-role-error", "");
    el.permDesc.textContent = "Quyền áp dụng cho tài khoản " + (user.fullName || user.email) + ".";
    el.permRole.value = ROLE_LABEL[user.role] ? user.role : "student";
    applyPermChecks(el.permRole.value);
    el.permSubmit.disabled = false;
    el.permSubmit.textContent = "Lưu phân quyền";
    if (window.NetWizUI) window.NetWizUI.openModal(el.permModal);
    focusInModal(el.permModal, el.permRole);
  }

  if (el.permRole) {
    el.permRole.addEventListener("change", function () {
      applyPermChecks(el.permRole.value);
      setFieldError(el.permRole, "perm-role-error", "");
      showFormAlert(el.permError, "");
    });
  }
  if (el.permForm) {
    el.permForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var user = findUser(state.permId);
      if (!user) return;
      showFormAlert(el.permError, "");
      var role = el.permRole.value;
      var roleMsg = validateRole(role);
      setFieldError(el.permRole, "perm-role-error", roleMsg);
      if (roleMsg) { announce("Biểu mẫu còn lỗi, vui lòng kiểm tra lại."); el.permRole.focus(); return; }
      if (role === user.role) {
        if (window.NetWizUI) window.NetWizUI.closeModal(el.permModal);
        state.permId = null;
        toast("info", "Không có thay đổi", "Vai trò của tài khoản không thay đổi.");
        return;
      }
      if (isLastActiveAdmin(user, role)) {
        showFormAlert(el.permError, LAST_ADMIN_MSG);
        announce(LAST_ADMIN_MSG);
        return;
      }
      el.permSubmit.disabled = true;
      el.permSubmit.textContent = "Đang lưu…";
      API.update("users", user.id, { role: role }).then(function (updated) {
        el.permSubmit.disabled = false;
        el.permSubmit.textContent = "Lưu phân quyền";
        state.permId = null;
        if (window.NetWizUI) window.NetWizUI.closeModal(el.permModal);
        state.focusAfter = { action: "permission", id: updated.id };
        toast("success", "Đã cập nhật phân quyền", "Tài khoản " + (updated.fullName || updated.email) + " đã được phân quyền " + ROLE_LABEL[updated.role] + ".");
        announce("Đã phân quyền " + ROLE_LABEL[updated.role] + " cho " + (updated.fullName || updated.email) + ".");
        return loadAll(true);
      }).catch(function (err) {
        el.permSubmit.disabled = false;
        el.permSubmit.textContent = "Lưu phân quyền";
        var msg = "Không lưu được phân quyền: " + errorText(err);
        showFormAlert(el.permError, msg);
        announce(msg);
      });
    });
  }

  /* ---------- Khóa / mở khóa ---------- */
  function targetChip(user) {
    return '<span class="avatar" aria-hidden="true">' + esc(initials(user.fullName)) + "</span>" +
      '<span class="users-target__info">' +
        '<span class="users-target__name">' + esc(user.fullName || user.email) + "</span>" +
        '<span class="users-target__meta">' + esc(ROLE_LABEL[user.role] || user.role) + " · " + esc(user.email || "") + "</span>" +
      "</span>";
  }
  function lockBlockReason(user) {
    var session = getSession();
    if (session && session.id && session.id === user.id) return SELF_LOCK_MSG;
    if (isLastActiveAdmin(user, "student")) return LAST_ADMIN_MSG;
    return "";
  }
  function openLock(id) {
    var user = findUser(id);
    if (!user) { toast("error", "Không tìm thấy tài khoản", "Tài khoản có thể đã bị thay đổi. Hãy tải lại dữ liệu."); return; }
    state.lockId = id;
    el.lockChip.innerHTML = targetChip(user);
    var reason = lockBlockReason(user);
    showFormAlert(el.lockError, reason);
    el.lockSubmit.disabled = !!reason;
    el.lockSubmit.textContent = "Khóa";
    if (window.NetWizUI) window.NetWizUI.openModal(el.lockModal);
    focusInModal(el.lockModal, modalCancelBtn(el.lockModal));
  }
  function openUnlock(id) {
    var user = findUser(id);
    if (!user) { toast("error", "Không tìm thấy tài khoản", "Tài khoản có thể đã bị thay đổi. Hãy tải lại dữ liệu."); return; }
    state.unlockId = id;
    el.unlockChip.innerHTML = targetChip(user);
    showFormAlert(el.unlockError, "");
    el.unlockSubmit.disabled = false;
    el.unlockSubmit.textContent = "Mở khóa";
    if (window.NetWizUI) window.NetWizUI.openModal(el.unlockModal);
    focusInModal(el.unlockModal, modalCancelBtn(el.unlockModal));
  }

  if (el.lockForm) {
    el.lockForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var user = findUser(state.lockId);
      if (!user) return;
      var reason = lockBlockReason(user);
      showFormAlert(el.lockError, reason);
      if (reason) { el.lockSubmit.disabled = true; announce(reason); return; }
      el.lockSubmit.disabled = true;
      el.lockSubmit.textContent = "Đang khóa…";
      API.disable("users", user.id).then(function (updated) {
        el.lockSubmit.disabled = false;
        el.lockSubmit.textContent = "Khóa";
        state.lockId = null;
        if (window.NetWizUI) window.NetWizUI.closeModal(el.lockModal);
        state.focusAfter = { action: "unlock", id: updated.id };
        toast("success", "Đã khóa tài khoản", "Tài khoản " + (updated.fullName || updated.email) + " đã bị khóa.");
        announce("Đã khóa tài khoản " + (updated.fullName || updated.email) + ".");
        return loadAll(true);
      }).catch(function (err) {
        el.lockSubmit.disabled = false;
        el.lockSubmit.textContent = "Khóa";
        var msg = "Không khóa được tài khoản: " + errorText(err);
        showFormAlert(el.lockError, msg);
        announce(msg);
      });
    });
  }
  if (el.unlockForm) {
    el.unlockForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var user = findUser(state.unlockId);
      if (!user) return;
      el.unlockSubmit.disabled = true;
      el.unlockSubmit.textContent = "Đang mở khóa…";
      API.enable("users", user.id).then(function (updated) {
        el.unlockSubmit.disabled = false;
        el.unlockSubmit.textContent = "Mở khóa";
        state.unlockId = null;
        if (window.NetWizUI) window.NetWizUI.closeModal(el.unlockModal);
        state.focusAfter = { action: "lock", id: updated.id };
        toast("success", "Đã mở khóa tài khoản", "Tài khoản " + (updated.fullName || updated.email) + " đã được mở khóa.");
        announce("Đã mở khóa tài khoản " + (updated.fullName || updated.email) + ".");
        return loadAll(true);
      }).catch(function (err) {
        el.unlockSubmit.disabled = false;
        el.unlockSubmit.textContent = "Mở khóa";
        var msg = "Không mở khóa được tài khoản: " + errorText(err);
        showFormAlert(el.unlockError, msg);
        announce(msg);
      });
    });
  }

  /* ---------- Xuất CSV ---------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  if (el.exportBtn) {
    el.exportBtn.addEventListener("click", function () {
      if (state.loading) return;
      var opts = queryOpts(1);
      delete opts.page; delete opts.limit;
      el.exportBtn.disabled = true;
      API.list("users", opts).then(function (rows) {
        el.exportBtn.disabled = false;
        if (!rows.length) { toast("info", "Không có dữ liệu", "Không có tài khoản nào khớp bộ lọc hiện tại để xuất."); return; }
        var lines = [["Họ và tên", "Email", "Mã", "Vai trò", "Trạng thái", "Đăng nhập cuối"]].concat(rows.map(function (u) {
          return [u.fullName || "", u.email || "", u.code || "", ROLE_LABEL[u.role] || u.role || "", STATUS_LABEL[u.status] || u.status || "", u.lastLoginAt ? fmtLastLogin(u.lastLoginAt) : "Chưa đăng nhập"];
        }));
        var csv = "\uFEFF" + lines.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
        var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        var d = new Date();
        var name = "netwiz-nguoi-dung-" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + ".csv";
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast("success", "Đã xuất danh sách", "Tệp " + name + " đã được tải về máy (" + rows.length + " tài khoản).");
      }).catch(function (err) {
        el.exportBtn.disabled = false;
        toast("error", "Không xuất được danh sách", errorText(err));
      });
    });
  }

  /* ---------- Sự kiện danh sách, bộ lọc, phân trang ---------- */
  function onListAction(event) {
    var btn = event.target.closest ? event.target.closest("[data-action]") : null;
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    var id = btn.getAttribute("data-id");
    if (action === "toggle") {
      state.expandedId = state.expandedId === id ? null : id;
      if (state.result) renderTable(state.result);
      var again = el.list.querySelector('[data-action="toggle"][data-id="' + id + '"]');
      if (again) again.focus();
      return;
    }
    if (action === "edit") openEdit(id);
    if (action === "permission") openPermission(id);
    if (action === "lock") openLock(id);
    if (action === "unlock") openUnlock(id);
    if (action === "clear-filters") { clearFilterState(); state.page = 1; reloadTable(); }
  }
  el.tbody.addEventListener("click", onListAction);
  el.list.addEventListener("click", onListAction);

  el.pages.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-page]") : null;
    if (!btn || btn.disabled) return;
    var page = parseInt(btn.getAttribute("data-page"), 10);
    var totalPages = state.result ? state.result.totalPages : 1;
    if (!page || page === state.page || page < 1 || page > totalPages) return;
    state.page = page;
    state.focusPage = page;
    state.expandedId = null;
    reloadTable();
  });

  if (el.search) {
    el.search.addEventListener("input", function () {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(function () {
        var q = el.search.value.trim();
        if (q === state.q) return;
        state.q = q;
        state.page = 1;
        state.expandedId = null;
        reloadTable();
      }, 200);
    });
    el.search.addEventListener("keydown", function (event) {
      if (event.key !== "Enter") return;
      event.preventDefault();
      window.clearTimeout(searchTimer);
      var q = el.search.value.trim();
      if (q === state.q) { reloadTable(); return; }
      state.q = q;
      state.page = 1;
      state.expandedId = null;
      reloadTable();
    });
  }
  if (el.roleSel) {
    el.roleSel.addEventListener("change", function () {
      state.role = el.roleSel.value;
      state.page = 1;
      state.expandedId = null;
      syncChips();
      reloadTable();
    });
  }
  if (el.statusSel) {
    el.statusSel.addEventListener("change", function () {
      state.status = el.statusSel.value;
      state.page = 1;
      state.expandedId = null;
      reloadTable();
    });
  }
  if (el.chips) {
    el.chips.addEventListener("click", function (event) {
      var chip = event.target.closest ? event.target.closest(".users-chip") : null;
      if (!chip) return;
      var role = chip.getAttribute("data-role") || "";
      state.role = role;
      state.page = 1;
      state.expandedId = null;
      if (el.roleSel) el.roleSel.value = role;
      syncChips();
      reloadTable();
    });
  }
  if (el.reset) {
    el.reset.addEventListener("click", function () {
      clearFilterState();
      state.expandedId = null;
      reloadTable();
    });
  }
  if (el.filters) {
    el.filters.addEventListener("submit", function (event) { event.preventDefault(); });
  }
  if (el.retry) el.retry.addEventListener("click", function () { loadAll(); });
  if (el.errorRetry) el.errorRetry.addEventListener("click", function () { loadAll(); });

  /* ---------- Khởi động ---------- */
  window.NetWizAdminUsers = {
    reload: function () { return loadAll(); },
    state: state
  };

  function boot() {
    syncChips();
    loadAll();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
