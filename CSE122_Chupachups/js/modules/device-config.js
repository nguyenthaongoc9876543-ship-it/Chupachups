/* NetWiz – device-config.js: Cấu hình thiết bị mẫu + chương trình học (CRUD thiết bị, nhật ký thao tác) */
(function () {
  "use strict";

  var API = window.NetWizAPI;
  if (!API) return;

  // Trang nằm ở pages/admin/ nên db.json ở hai cấp trên
  API.config.dbUrl = "../../db.json";

  var TYPE_LABEL = { pc: "PC", switch: "Switch", router: "Router", hub: "Hub", server: "Server", accesspoint: "Access Point" };
  var TYPE_ICON = { pc: "💻", switch: "🔀", router: "📡", hub: "🔌", server: "🗄️", accesspoint: "📶" };
  var DEVICE_STATUS = {
    active: ["badge--success", "Hoạt động"],
    disabled: ["badge--plain", "Đã tắt"]
  };
  var COURSE_STATUS = {
    active: ["badge--success", "Đang dạy"],
    draft: ["badge--warning", "Bản nháp"],
    disabled: ["badge--plain", "Đã ngưng"]
  };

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
  function noAccent(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  }
  function badge(map, key) {
    var it = map[key] || ["badge--plain", key || "—"];
    return '<span class="badge ' + it[0] + '">' + esc(it[1]) + "</span>";
  }
  function errorText(err) {
    return (err && err.message) ? err.message : "Lỗi không xác định.";
  }
  function toast(type, title, message) {
    if (window.NetWizUI && window.NetWizUI.showToast) window.NetWizUI.showToast(type, title, message);
  }

  var el = {
    updated: $("dev-updated"), exportBtn: $("dev-export"), errorBox: $("dev-error"), errorText: $("dev-error-text"), retry: $("dev-retry"),
    status: $("dev-status"), stats: $("dev-stats"),
    filterForm: $("dev-filters"), search: $("dev-search"), typeSel: $("dev-filter-type"), statusSel: $("dev-filter-status"), reset: $("dev-reset-filters"),
    tableWrap: $("dev-table-wrap"), tbody: $("dev-tbody"), count: $("dev-count"),
    curriculumBody: $("curriculum-tbody"), logBody: $("dev-log-body"),
    addBtn: $("btn-add-device"), modal: $("modal-device"), modalTitle: $("modal-device-title"),
    form: $("form-device"), formError: $("form-device-error"),
    id: $("dev-id"), name: $("dev-name"), code: $("dev-code"), type: $("dev-type"), ports: $("dev-ports"),
    statusField: $("dev-status-field"), desc: $("dev-desc"), needsIp: $("dev-needsip"), saveBtn: $("btn-save-device")
  };
  if (!el.tbody || !el.stats) return;

  var state = {
    devices: [], courses: [], chapters: [], lessons: [], users: [], logs: [],
    q: "", type: "", status: "", editingId: null, loaded: false
  };

  function announce(msg) {
    if (el.status) el.status.textContent = msg;
    if (el.count) el.count.textContent = msg;
  }

  /* ---------- Trạng thái đang tải / lỗi ---------- */
  function setBusy(busy) {
    el.stats.setAttribute("aria-busy", String(busy));
    el.tableWrap.setAttribute("aria-busy", String(busy));
    if (el.exportBtn) el.exportBtn.disabled = busy || !state.devices.length;
    if (el.addBtn) el.addBtn.disabled = busy;
    if (!busy) return;
    el.updated.textContent = "Đang tải dữ liệu…";
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat]"), function (node) {
      node.textContent = "…";
      node.setAttribute("aria-label", "Đang tải");
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-stat-delta]"), function (node) {
      node.textContent = "Đang tải…";
    });
    el.tbody.innerHTML = '<tr><td colspan="7"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải thiết bị…</td></tr>';
    el.curriculumBody.innerHTML = '<tr><td colspan="5"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải chương trình học…</td></tr>';
    el.logBody.innerHTML = '<p class="muted"><span class="spinner spinner--sm" aria-hidden="true"></span> Đang tải nhật ký…</p>';
    announce("Đang tải danh sách thiết bị…");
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
    el.tableWrap.setAttribute("aria-busy", "false");
    el.tbody.innerHTML = '<tr><td colspan="7" class="muted">Không tải được danh sách thiết bị.</td></tr>';
    el.curriculumBody.innerHTML = '<tr><td colspan="5" class="muted">Không tải được chương trình học.</td></tr>';
    el.logBody.innerHTML = '<p class="muted">Không tải được nhật ký.</p>';
    if (el.addBtn) el.addBtn.disabled = false;
    announce("Không tải được dữ liệu. " + msg);
  }

  function setStat(key, value, delta) {
    var v = document.querySelector('[data-stat="' + key + '"]');
    var d = document.querySelector('[data-stat-delta="' + key + '"]');
    if (v) { v.textContent = value; v.setAttribute("aria-label", value); }
    if (d) d.textContent = delta;
  }

  /* ---------- Nạp dữ liệu ---------- */
  function loadAll() {
    hideError();
    setBusy(true);
    return Promise.all([
      API.list("devices"),
      API.list("courses"),
      API.list("chapters"),
      API.list("lessons"),
      API.list("users"),
      API.list("adminLogs")
    ]).then(function (res) {
      state.devices = res[0];
      state.courses = res[1];
      state.chapters = res[2];
      state.lessons = res[3];
      state.users = res[4];
      state.logs = res[5];
      state.loaded = true;
      renderAll();
    }).catch(showError);
  }

  /* ---------- Thống kê ---------- */
  function renderStats() {
    var devices = state.devices;
    var active = devices.filter(function (d) { return d.status === "active"; }).length;
    var disabled = devices.filter(function (d) { return d.status === "disabled"; }).length;
    var ports = devices.reduce(function (t, d) { return t + (Number(d.ports) || 0); }, 0);
    var types = {};
    devices.forEach(function (d) { types[d.type] = true; });
    var ifaces = devices.reduce(function (t, d) { return t + (Array.isArray(d.interfaces) ? d.interfaces.length : 0); }, 0);

    setStat("total", fmtNumber(devices.length), Object.keys(types).length + " loại thiết bị");
    setStat("active", fmtNumber(active), "Sẵn sàng cho bài thực hành");
    setStat("disabled", fmtNumber(disabled), disabled ? "Kiểm tra lại trước khi dùng" : "Không có thiết bị nào bị tắt");
    setStat("ports", fmtNumber(ports), ifaces + " giao diện đã cấu hình");
    el.stats.setAttribute("aria-busy", "false");
  }

  /* ---------- Bảng thiết bị ---------- */
  function filteredDevices() {
    var q = noAccent(state.q.trim());
    return state.devices.filter(function (d) {
      if (state.type && d.type !== state.type) return false;
      if (state.status && d.status !== state.status) return false;
      if (!q) return true;
      var hay = noAccent([d.name, d.code, d.description, TYPE_LABEL[d.type], d.type].join(" "));
      return hay.indexOf(q) !== -1;
    }).sort(function (a, b) {
      return String(a.code || a.name || "").localeCompare(String(b.code || b.name || ""));
    });
  }

  function renderTable() {
    var rows = filteredDevices();
    var hasFilter = !!(state.q.trim() || state.type || state.status);
    if (!rows.length) {
      el.tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><span class="empty-state__icon" aria-hidden="true">🧪</span>' +
        '<p class="empty-state__title">' + (hasFilter ? "Không tìm thấy thiết bị phù hợp" : "Chưa có thiết bị mẫu") + "</p>" +
        '<p class="empty-state__text">' + (hasFilter ? "Thử bỏ bớt từ khóa hoặc đặt lại bộ lọc." : "Bấm “Thêm thiết bị” để tạo thiết bị đầu tiên.") + "</p></div></td></tr>";
    } else {
      el.tbody.innerHTML = rows.map(function (d) {
        var icon = d.icon || TYPE_ICON[d.type] || "🔧";
        var ifaces = Array.isArray(d.interfaces) ? d.interfaces.length : 0;
        var isActive = d.status === "active";
        return "<tr>" +
          '<td><div class="dev-name"><span class="dev-icon" aria-hidden="true">' + esc(icon) + "</span>" +
          '<span class="dev-name__text"><span class="dev-name__main">' + esc(d.name || d.id) + '</span><span class="dev-name__meta">' + esc(d.code || d.id) + "</span></span></div></td>" +
          "<td>" + esc(TYPE_LABEL[d.type] || d.type || "—") + "</td>" +
          '<td class="table__cell--number">' + esc(d.ports == null ? "—" : d.ports) + "</td>" +
          "<td>" + (d.needsIp ? "Có" : "Không") + "</td>" +
          '<td class="table__cell--number">' + fmtNumber(ifaces) + "</td>" +
          "<td>" + badge(DEVICE_STATUS, d.status) + "</td>" +
          '<td class="table__cell--actions"><div class="dev-actions">' +
          '<button class="btn btn--outline btn--sm" type="button" data-action="edit" data-id="' + esc(d.id) + '">Sửa</button>' +
          '<button class="btn btn--outline btn--sm" type="button" data-action="toggle" data-id="' + esc(d.id) + '">' + (isActive ? "Tắt" : "Bật") + "</button>" +
          "</div></td>" +
          "</tr>";
      }).join("");
    }
    el.tableWrap.setAttribute("aria-busy", "false");
    announce(hasFilter
      ? "Hiển thị " + rows.length + " trong " + state.devices.length + " thiết bị phù hợp bộ lọc."
      : "Hiển thị " + rows.length + " thiết bị mẫu.");
  }

  /* ---------- Chương trình học ---------- */
  function renderCurriculum() {
    if (!state.courses.length) {
      el.curriculumBody.innerHTML = '<tr><td colspan="5" class="muted">Chưa có học phần trong dữ liệu.</td></tr>';
      return;
    }
    var teacherName = {};
    state.users.forEach(function (u) { teacherName[u.id] = u.fullName || u.email || u.id; });
    var chaptersByCourse = {}, lessonsByChapter = {};
    state.chapters.forEach(function (ch) { chaptersByCourse[ch.courseId] = (chaptersByCourse[ch.courseId] || 0) + 1; });
    state.lessons.forEach(function (l) { lessonsByChapter[l.chapterId] = (lessonsByChapter[l.chapterId] || 0) + 1; });
    var lessonsByCourse = {};
    state.chapters.forEach(function (ch) {
      lessonsByCourse[ch.courseId] = (lessonsByCourse[ch.courseId] || 0) + (lessonsByChapter[ch.id] || 0);
    });
    el.curriculumBody.innerHTML = state.courses.map(function (c) {
      return "<tr>" +
        '<td><div class="dev-name__text"><span class="dev-name__main">' + esc(c.code || c.id) + '</span><span class="dev-name__meta">' + esc(c.title || "") + "</span></div></td>" +
        "<td>" + esc(teacherName[c.teacherId] || "—") + "</td>" +
        '<td class="table__cell--number">' + fmtNumber(chaptersByCourse[c.id] || 0) + "</td>" +
        '<td class="table__cell--number">' + fmtNumber(lessonsByCourse[c.id] || 0) + "</td>" +
        "<td>" + badge(COURSE_STATUS, c.status) + "</td>" +
        "</tr>";
    }).join("");
  }

  /* ---------- Nhật ký ---------- */
  function renderLogs() {
    var logs = state.logs.slice().sort(function (a, b) {
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    }).slice(0, 6);
    if (!logs.length) {
      el.logBody.innerHTML = '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">🗂️</span>' +
        '<p class="empty-state__title">Chưa có hoạt động</p>' +
        '<p class="empty-state__text">Thao tác thêm, sửa, bật/tắt thiết bị sẽ được ghi lại ở đây.</p></div>';
      return;
    }
    var html = '<div class="timeline">';
    logs.forEach(function (l) {
      html += '<div class="timeline__item"><p><strong>' + esc(l.title || "Hoạt động") + "</strong> — " + esc(l.detail || l.targetName || "") + "</p>" +
        '<span class="timeline__time">' + esc(fmtDate(l.createdAt, true)) + (l.actorName ? " · " + esc(l.actorName) : "") + "</span></div>";
    });
    html += "</div>";
    el.logBody.innerHTML = html;
  }

  function renderAll() {
    renderStats();
    renderTable();
    renderCurriculum();
    renderLogs();
    if (el.addBtn) el.addBtn.disabled = false;
    if (el.exportBtn) el.exportBtn.disabled = !state.devices.length;
    el.updated.textContent = "Cập nhật lúc " + fmtDate(new Date().toISOString()) + " · " + state.devices.length + " thiết bị mẫu";
  }

  /* ---------- Ghi nhật ký thao tác ---------- */
  function logAction(action, title, detail, targetId, targetName) {
    var session = window.NetWizAuth && window.NetWizAuth.getSession ? window.NetWizAuth.getSession() : null;
    var actor = (session && session.name) || "Quản trị";
    return API.create("adminLogs", {
      type: "device", action: action, title: title, detail: detail,
      targetId: targetId, targetName: targetName, actorName: actor
    }).catch(function () { /* nhật ký lỗi không chặn thao tác chính */ });
  }

  /* ---------- Bật / tắt thiết bị ---------- */
  function toggleDevice(id) {
    var d = state.devices.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    var turningOn = d.status !== "active";
    var action = turningOn ? "enable" : "disable";
    var title = turningOn ? "Bật thiết bị mẫu" : "Tắt thiết bị mẫu";
    var detail = (turningOn ? "Bật thiết bị " : "Tắt thiết bị ") + (d.name || d.code || d.id);
    API.update("devices", id, { status: turningOn ? "active" : "disabled" }).then(function () {
      return logAction(action, title, detail, d.id, d.name || d.id);
    }).then(function () {
      toast("success", turningOn ? "Đã bật thiết bị" : "Đã tắt thiết bị", (d.name || d.id) + " → " + (turningOn ? "Hoạt động" : "Đã tắt") + ".");
      return loadAll();
    }).catch(function (err) {
      toast("error", "Không đổi được trạng thái", errorText(err));
    });
  }

  /* ---------- Modal thêm / sửa ---------- */
  function fieldError(input, errorEl, msg) {
    if (input) input.setAttribute("aria-invalid", "true");
    if (errorEl) { errorEl.textContent = msg; errorEl.hidden = false; }
  }
  function clearErrors() {
    [["dev-name", "dev-name-error"], ["dev-code", "dev-code-error"], ["dev-ports", "dev-ports-error"]].forEach(function (pair) {
      var input = $(pair[0]), errorEl = $(pair[1]);
      if (input) input.removeAttribute("aria-invalid");
      if (errorEl) { errorEl.textContent = ""; errorEl.hidden = true; }
    });
    el.formError.hidden = true;
    el.formError.textContent = "";
  }

  function openAdd() {
    clearErrors();
    state.editingId = null;
    el.modalTitle.textContent = "Thêm thiết bị";
    el.saveBtn.textContent = "Thêm thiết bị";
    el.name.value = "";
    el.code.value = "";
    el.type.value = "pc";
    el.ports.value = "1";
    el.statusField.value = "active";
    el.desc.value = "";
    el.needsIp.checked = false;
    if (window.NetWizUI) window.NetWizUI.openModal(el.modal);
    el.name.focus();
  }

  function openEdit(id) {
    var d = state.devices.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    clearErrors();
    state.editingId = d.id;
    el.modalTitle.textContent = "Sửa thiết bị";
    el.saveBtn.textContent = "Lưu thay đổi";
    el.name.value = d.name || "";
    el.code.value = d.code || "";
    el.type.value = TYPE_LABEL[d.type] ? d.type : "pc";
    el.ports.value = d.ports == null ? "1" : d.ports;
    el.statusField.value = d.status === "disabled" ? "disabled" : "active";
    el.desc.value = d.description || "";
    el.needsIp.checked = !!d.needsIp;
    if (window.NetWizUI) window.NetWizUI.openModal(el.modal);
    el.name.focus();
  }

  if (el.addBtn) el.addBtn.addEventListener("click", openAdd);

  if (el.form) {
    el.form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors();

      var name = el.name.value.trim();
      var code = el.code.value.trim();
      var type = el.type.value;
      var portsRaw = String(el.ports.value || "").trim();
      var ports = Number(portsRaw);
      var desc = el.desc.value.trim();
      var status = el.statusField.value === "disabled" ? "disabled" : "active";
      var valid = true;

      if (!name) { fieldError(el.name, $("dev-name-error"), "Vui lòng nhập tên thiết bị."); valid = false; }
      if (!code) { fieldError(el.code, $("dev-code-error"), "Vui lòng nhập mã thiết bị."); valid = false; }
      else {
        var dup = state.devices.filter(function (d) {
          return d.id !== state.editingId && String(d.code || "").toLowerCase() === code.toLowerCase();
        })[0];
        if (dup) { fieldError(el.code, $("dev-code-error"), "Mã “" + code + "” đã được dùng cho " + (dup.name || dup.id) + "."); valid = false; }
      }
      if (!/^\d+$/.test(portsRaw) || ports < 1 || ports > 64) {
        fieldError(el.ports, $("dev-ports-error"), "Số cổng là số nguyên từ 1 đến 64.");
        valid = false;
      }

      if (!valid) { announce("Biểu mẫu thiết bị còn lỗi, vui lòng kiểm tra lại."); return; }

      el.saveBtn.disabled = true;
      var wasEditing = !!state.editingId;
      var editingId = state.editingId;
      var current = wasEditing ? state.devices.filter(function (d) { return d.id === editingId; })[0] : null;
      var payload = {
        type: type, code: code, name: name, ports: ports, needsIp: !!el.needsIp.checked,
        description: desc, status: status, icon: (current && current.icon) || TYPE_ICON[type] || "🔧"
      };

      var task = wasEditing
        ? API.update("devices", editingId, payload)
        : API.create("devices", Object.assign({ interfaces: [] }, payload));

      task.then(function (saved) {
        if (wasEditing) {
          var changed = [];
          if (current && current.name !== name) changed.push("tên");
          if (current && current.code !== code) changed.push("mã");
          if (current && current.type !== type) changed.push("loại");
          if (current && Number(current.ports) !== ports) changed.push("số cổng → " + ports);
          if (current && !!current.needsIp !== !!el.needsIp.checked) changed.push("cần IP");
          if (current && (current.status || "") !== status) changed.push("trạng thái");
          if (current && (current.description || "") !== desc) changed.push("mô tả");
          return logAction("update", "Cập nhật thiết bị", "Cập nhật thiết bị " + (saved.name || saved.id) + (changed.length ? ": " + changed.join(", ") : ""), saved.id, saved.name || saved.id);
        }
        return logAction("create", "Thêm thiết bị mẫu", "Thêm thiết bị " + (TYPE_LABEL[type] || type) + " " + name, saved.id, saved.name || saved.id);
      }).then(function () {
        el.saveBtn.disabled = false;
        if (window.NetWizUI) window.NetWizUI.closeModal(el.modal);
        toast("success", wasEditing ? "Đã cập nhật thiết bị" : "Đã thêm thiết bị", (name || code) + " đã được lưu.");
        return loadAll();
      }).catch(function (err) {
        el.saveBtn.disabled = false;
        el.formError.textContent = "Không lưu được thiết bị: " + errorText(err);
        el.formError.hidden = false;
        announce("Không lưu được thiết bị.");
      });
    });
  }

  /* ---------- Bộ lọc ---------- */
  function applyFilters() {
    state.q = el.search ? el.search.value : "";
    state.type = el.typeSel ? el.typeSel.value : "";
    state.status = el.statusSel ? el.statusSel.value : "";
    renderTable();
  }
  if (el.search) el.search.addEventListener("input", applyFilters);
  if (el.typeSel) el.typeSel.addEventListener("change", applyFilters);
  if (el.statusSel) el.statusSel.addEventListener("change", applyFilters);
  if (el.reset) {
    el.reset.addEventListener("click", function () {
      if (el.search) el.search.value = "";
      if (el.typeSel) el.typeSel.value = "";
      if (el.statusSel) el.statusSel.value = "";
      applyFilters();
    });
  }

  /* ---------- Thao tác trên bảng (ủy quyền sự kiện) ---------- */
  el.tbody.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-action]");
    if (!btn) return;
    var id = btn.getAttribute("data-id");
    if (btn.getAttribute("data-action") === "edit") openEdit(id);
    else if (btn.getAttribute("data-action") === "toggle") toggleDevice(id);
  });

  /* ---------- Xuất danh sách CSV ---------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  if (el.exportBtn) {
    el.exportBtn.addEventListener("click", function () {
      var rows = [["Mã", "Tên thiết bị", "Loại", "Số cổng", "Cần IP", "Giao diện", "Trạng thái", "Mô tả"]];
      filteredDevices().forEach(function (d) {
        rows.push([
          d.code || "", d.name || "", TYPE_LABEL[d.type] || d.type || "", d.ports == null ? "" : d.ports,
          d.needsIp ? "Có" : "Không", Array.isArray(d.interfaces) ? d.interfaces.length : 0,
          d.status === "active" ? "Hoạt động" : "Đã tắt", d.description || ""
        ]);
      });
      var csv = "\uFEFF" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
      var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      var d = new Date();
      var name = "thiet-bi-netwiz-" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + ".csv";
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast("success", "Đã xuất danh sách", "Tệp " + name + " đã được tải về máy.");
    });
  }

  if (el.retry) el.retry.addEventListener("click", loadAll);

  window.NetWizDeviceConfig = { reload: loadAll, state: state };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadAll);
  else loadAll();
})();
