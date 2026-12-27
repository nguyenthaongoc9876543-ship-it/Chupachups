/* NetWiz – notifications.js: Hộp thư thông báo của tài khoản đang đăng nhập (lọc, đánh dấu đã đọc, trạng thái tải/rỗng/lỗi) */
(function () {
  "use strict";

  var API = window.NetWizAPI;
  if (!API) return;

  // Trang nằm ở pages/common/ nên db.json ở hai cấp trên
  API.config.dbUrl = "../../db.json";

  var AUTH = window.NetWizAuth;
  var ROLE_LABEL = { admin: "Quản trị viên", teacher: "Giảng viên", student: "Sinh viên" };
  var ICON_BELL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
  var ICON_CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';

  var FILTER_EMPTY = {
    all: { title: "Chưa có thông báo", text: "Khi có bài tập mới hoặc bài được chấm, thông báo sẽ xuất hiện ở đây." },
    unread: { title: "Không có thông báo chưa đọc", text: "Bạn đã xem hết tất cả thông báo." },
    read: { title: "Không có thông báo đã đọc", text: "Các thông báo bạn đã đọc sẽ được lưu ở đây." }
  };

  var state = { user: null, demo: false, items: [], filter: "all", loading: true, error: null, busy: false, focusId: null };

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear() + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function timeAgo(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    var mins = Math.floor((Date.now() - d.getTime()) / 60000);
    if (mins < 1) return "Vừa xong";
    if (mins < 60) return mins + " phút trước";
    var hours = Math.floor(mins / 60);
    if (hours < 24) return hours + " giờ trước";
    var days = Math.floor(hours / 24);
    if (days < 30) return days + " ngày trước";
    return fmtDate(iso).split(" ")[0];
  }
  function toast(type, title, message) {
    if (window.NetWizUI && window.NetWizUI.showToast) window.NetWizUI.showToast(type, title, message);
  }
  function errorText(err) {
    if (!err) return "Lỗi không xác định.";
    return err.message || String(err);
  }

  var el = {
    subtitle: $("notif-subtitle"), owner: $("notif-owner"), markAll: $("btn-mark-all"),
    errorBox: $("notif-error"), errorText: $("notif-error-text"), retry: $("btn-retry"),
    status: $("notif-status"), panel: $("notif-panel"), list: $("notif-list"), filters: $("notif-filters")
  };

  /* ---------- Xác định tài khoản ---------- */
  function resolveUser() {
    var session = AUTH && AUTH.getSession ? AUTH.getSession() : null;
    if (!session) return Promise.reject(new Error("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại."));
    return Promise.all([API.list("users"), API.list("notifications")]).then(function (res) {
      var users = res[0];
      var notifications = res[1];
      var user = null;
      if (session.id) user = users.filter(function (u) { return u.id === session.id; })[0] || null;
      if (!user && session.email) {
        var email = String(session.email).toLowerCase();
        user = users.filter(function (u) { return String(u.email).toLowerCase() === email; })[0] || null;
      }
      if (user) return { user: user, demo: false };
      // Phiên xem thử (?demo=...) không trùng tài khoản thật -> dùng tài khoản cùng vai trò có thông báo để minh họa
      var same = users.filter(function (u) { return u.role === session.role && u.status === "active"; });
      var withNotif = same.filter(function (u) {
        return notifications.some(function (n) { return n.userId === u.id; });
      });
      var pick = withNotif[0] || same[0] || null;
      return pick ? { user: pick, demo: true } : null;
    });
  }

  function load() {
    state.loading = true;
    state.error = null;
    state.items = [];
    el.errorBox.hidden = true;
    el.panel.setAttribute("aria-busy", "true");
    el.subtitle.textContent = "Đang tải thông báo…";
    el.status.textContent = "Đang tải thông báo…";
    el.list.innerHTML = '<li class="list__item notif-loading" role="status"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải thông báo…</li>';
    syncHeader();

    resolveUser().then(function (found) {
      if (!found) {
        state.loading = false;
        state.error = new Error("Không tìm thấy tài khoản tương ứng với phiên đăng nhập.");
        render();
        return null;
      }
      state.user = found.user;
      state.demo = found.demo;
      return API.list("notifications", {
        where: { userId: found.user.id },
        sortBy: "createdAt",
        order: "desc"
      });
    }).then(function (items) {
      if (items === null) return;
      state.items = items;
      state.loading = false;
      el.panel.setAttribute("aria-busy", "false");
      render();
      el.status.textContent = items.length
        ? "Đã tải " + items.length + " thông báo, " + unreadCount() + " chưa đọc."
        : "Chưa có thông báo.";
    }).catch(function (err) {
      state.loading = false;
      state.error = err;
      el.panel.setAttribute("aria-busy", "false");
      el.errorText.textContent = errorText(err);
      el.errorBox.hidden = false;
      render();
      el.status.textContent = "Không tải được thông báo.";
    });
  }

  /* ---------- Đếm & lọc ---------- */
  function unreadCount() {
    return state.items.filter(function (n) { return !n.read; }).length;
  }
  function visibleItems() {
    if (state.filter === "unread") return state.items.filter(function (n) { return !n.read; });
    if (state.filter === "read") return state.items.filter(function (n) { return !!n.read; });
    return state.items;
  }

  /* ---------- Render ---------- */
  function syncHeader() {
    var total = state.items.length;
    var unread = unreadCount();
    if (state.loading) {
      el.owner.textContent = "Đang xác định tài khoản…";
      el.markAll.disabled = true;
      return;
    }
    if (state.error || !state.user) {
      el.owner.textContent = state.user ? "Tài khoản không khả dụng" : "Không xác định được tài khoản";
      el.subtitle.textContent = "Không có dữ liệu thông báo";
      el.markAll.disabled = true;
      return;
    }
    var role = ROLE_LABEL[state.user.role] || state.user.role;
    el.owner.textContent = (state.demo ? "Đang xem thử với tài khoản: " : "Tài khoản: ") +
      state.user.fullName + " (" + state.user.email + ") · " + role;
    el.subtitle.textContent = total
      ? total + " thông báo · " + unread + " chưa đọc"
      : "Chưa có thông báo nào";
    el.markAll.disabled = unread === 0 || state.busy;
  }

  function syncCounts() {
    var counts = { all: state.items.length, unread: unreadCount(), read: state.items.length - unreadCount() };
    Array.prototype.forEach.call(el.filters.querySelectorAll("[data-count]"), function (node) {
      node.textContent = counts[node.getAttribute("data-count")];
    });
    Array.prototype.forEach.call(el.filters.querySelectorAll("[data-filter]"), function (btn) {
      var on = btn.getAttribute("data-filter") === state.filter;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", String(on));
    });
  }

  function itemHtml(n) {
    var unread = !n.read;
    var title = esc(n.title || "Thông báo");
    var html = "";
    html += '<li class="list__item notif-item' + (unread ? " notif-item--unread" : " notif-item--read") + '" data-id="' + esc(n.id) + '" tabindex="-1">';
    html += '<span class="notif-item__icon" aria-hidden="true">' + (unread ? ICON_BELL : ICON_CHECK) + "</span>";
    html += '<div class="list__main">';
    html += '<p class="list__title notif-item__title"><span>' + title + "</span>";
    html += unread
      ? '<span class="badge badge--warning badge--plain">Chưa đọc</span>'
      : '<span class="badge badge--plain">Đã đọc</span>';
    html += "</p>";
    html += '<p class="notif-item__message">' + esc(n.message) + "</p>";
    html += '<p class="list__meta notif-item__meta"><time datetime="' + esc(n.createdAt) + '">' + fmtDate(n.createdAt) + "</time> · " + esc(timeAgo(n.createdAt)) + "</p>";
    html += "</div>";
    if (unread) {
      html += '<div class="notif-item__actions">';
      html += '<button class="btn btn--outline btn--sm" type="button" data-action="read" data-id="' + esc(n.id) + '" aria-label="Đánh dấu đã đọc thông báo ' + title + '"' + (state.busy ? " disabled" : "") + ">Đánh dấu đã đọc</button>";
      html += "</div>";
    }
    html += "</li>";
    return html;
  }

  function render() {
    syncHeader();
    syncCounts();

    if (state.loading) return;

    if (state.error) {
      el.list.innerHTML = '<li class="list__item notif-loading">Không tải được dữ liệu thông báo.</li>';
      return;
    }

    var items = visibleItems();
    if (!items.length) {
      var copy = FILTER_EMPTY[state.filter] || FILTER_EMPTY.all;
      var action = state.filter === "all"
        ? ""
        : '<button class="btn btn--outline btn--sm" type="button" data-action="show-all">Xem tất cả thông báo</button>';
      el.list.innerHTML = '<li class="notif-empty"><div class="empty-state">' +
        '<span class="empty-state__icon" aria-hidden="true">' + (state.filter === "all" ? "🔔" : "📭") + "</span>" +
        '<p class="empty-state__title">' + copy.title + "</p>" +
        '<p class="empty-state__text">' + copy.text + "</p>" + action + "</div></li>";
      return;
    }

    el.list.innerHTML = items.map(itemHtml).join("");

    if (state.focusId) {
      var target = el.list.querySelector('.notif-item[data-id="' + state.focusId + '"]');
      state.focusId = null;
      if (target) target.focus();
    }
  }

  /* ---------- Hành động ---------- */
  function setFilter(filter) {
    if (!FILTER_EMPTY[filter] || state.filter === filter) return;
    state.filter = filter;
    render();
    el.status.textContent = "Đang xem " + (filter === "all" ? "tất cả thông báo" : filter === "unread" ? "thông báo chưa đọc" : "thông báo đã đọc") + ".";
  }

  function markOne(id) {
    if (state.busy) return;
    var item = state.items.filter(function (n) { return n.id === id; })[0];
    if (!item || item.read) return;
    state.busy = true;
    el.markAll.disabled = true;
    API.markNotificationRead(id).then(function () {
      item.read = true;
      state.busy = false;
      state.focusId = id;
      render();
      el.status.textContent = "Đã đánh dấu đã đọc: " + item.title + ".";
      toast("success", "Đã đánh dấu đã đọc", "“" + item.title + "” đã chuyển vào mục Đã đọc.");
    }).catch(function (err) {
      state.busy = false;
      syncHeader();
      toast("error", "Không cập nhật được", errorText(err));
    });
  }

  function markAll() {
    if (state.busy || !state.user) return;
    var unread = unreadCount();
    if (!unread) {
      toast("info", "Không còn thông báo chưa đọc", "Tất cả thông báo của bạn đã được đánh dấu đã đọc.");
      return;
    }
    state.busy = true;
    el.markAll.disabled = true;
    API.markNotificationRead("all", state.user.id).then(function (changed) {
      state.items.forEach(function (n) { n.read = true; });
      state.busy = false;
      render();
      el.status.textContent = "Đã đánh dấu " + changed + " thông báo là đã đọc.";
      toast("success", "Đã đánh dấu tất cả đã đọc", "Đã cập nhật " + changed + " thông báo.");
    }).catch(function (err) {
      state.busy = false;
      syncHeader();
      toast("error", "Không cập nhật được", errorText(err));
    });
  }

  /* ---------- Sự kiện ---------- */
  el.filters.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-filter]");
    if (!btn) return;
    setFilter(btn.getAttribute("data-filter"));
  });

  el.list.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-action]");
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    if (action === "read") markOne(btn.getAttribute("data-id"));
    else if (action === "show-all") {
      state.filter = "all";
      render();
      var active = el.filters.querySelector('[data-filter="all"]');
      if (active) active.focus();
    }
  });

  el.markAll.addEventListener("click", markAll);
  el.retry.addEventListener("click", load);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", load);
  } else {
    load();
  }
})();
