/* NetWiz – main.js: phiên đăng nhập, phân quyền, dựng shell (sidebar + header) theo vai trò, sáng/tối (vanilla JS) */
(function () {
  "use strict";

  var SESSION_KEY = "netwiz_session";
  var THEME_KEY = "netwiz_theme";
  var AUTH_FILES = ["login.html", "register.html", "forgot-password.html"];
  var PUBLIC_FILES = ["403.html", "404.html"].concat(AUTH_FILES);

  var ICONS = {
    overview: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    device: '<rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 14V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8M6 18h.01M10 18h.01"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    chart: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
    grading: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    openBook: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01"/>',
    cards: '<rect x="2" y="6" width="16" height="12" rx="2"/><path d="M22 4v16"/>',
    // Icon sát nghĩa cho 3 công cụ sinh viên: node mạng / máy tính / xếp thẻ
    network: '<circle cx="5" cy="6" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M6.9 7.5l3.7 8.6M17.1 7.5l-3.7 8.6M7.2 6h9.6"/>',
    computer: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    stack: '<rect x="5" y="8" width="12" height="13" rx="2"/><path d="M9 4h8a2 2 0 0 1 2 2v10"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
  };

  function icon(name) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' + ICONS[name] + "</svg>";
  }

  // Menu theo vai trò, khớp mockup Figma: vai trò → Hệ thống (Cài đặt); avatar → Hồ sơ, chuông → Thông báo
  var ROLE_UI = {
    student: {
      aria: "Điều hướng sinh viên",
      foot: "NetWiz v1.0 · CSE122",
      breadcrumb: "Sinh viên · Học kỳ 2, 2026–2027",
      search: "Tìm bài học, giao thức, bài tập…",
      sections: [
        {
          title: "Sinh viên",
          items: [
            { href: "student/student-dashboard.html", icon: "overview", label: "Tổng quan" },
            { href: "student/topology-editor.html", icon: "network", label: "Xây tô pô" },
            { href: "student/packet-sim.html", icon: "send", label: "Mô phỏng gói tin" },
            { href: "student/network-calculation.html", icon: "computer", label: "Bài tập tính toán" },
            { href: "student/protocol-flashcards.html", icon: "stack", label: "Thẻ giao thức" }
          ]
        },
        { title: "Hệ thống", items: [{ href: "common/settings.html", icon: "gear", label: "Cài đặt" }] }
      ]
    },
    teacher: {
      aria: "Điều hướng giảng viên",
      foot: "NetWiz v1.0 · CSE122",
      breadcrumb: "Giảng viên · Học kỳ 2, 2026–2027",
      search: "Tìm lớp, sinh viên, bài tập…",
      sections: [
        {
          title: "Giảng dạy",
          items: [
            { href: "teacher/teacher-dashboard.html", icon: "overview", label: "Tổng quan" },
            { href: "teacher/teacher-topology-builder.html", icon: "openBook", label: "Xây tô pô mẫu" },
            { href: "teacher/teacher-exercise-build.html", icon: "compass", label: "Xây bài tập" },
            { href: "teacher/teacher-grading.html", icon: "grading", label: "Chấm bài" },
            { href: "teacher/teacher-class-analysis.html", icon: "chart", label: "Phân tích lớp" }
          ]
        },
        { title: "Hệ thống", items: [{ href: "common/settings.html", icon: "gear", label: "Cài đặt" }] }
      ]
    },
    admin: {
      aria: "Điều hướng quản trị",
      foot: "NetWiz v1.0 · CSE122",
      breadcrumb: "Quản trị viên · Toàn hệ thống",
      search: "Tìm người dùng, email…",
      sections: [
        {
          title: "Quản trị",
          items: [
            { href: "admin/admin-dashboard.html", icon: "overview", label: "Tổng quan" },
            { href: "admin/admin-user-management.html", icon: "users", label: "Người dùng" },
            { href: "admin/admin-device-config.html", icon: "device", label: "Thiết bị mẫu" },
            { href: "admin/admin-device-config.html#curriculum", icon: "book", label: "Chương trình học" },
            { href: "admin/admin-dashboard.html#bao-cao", icon: "chart", label: "Báo cáo" }
          ]
        },
        { title: "Hệ thống", items: [{ href: "common/settings.html", icon: "gear", label: "Cài đặt" }] }
      ]
    }
  };

  /* ---------- Tiện ích ---------- */
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function currentFile() {
    return (window.location.pathname.split("/").pop() || "").toLowerCase();
  }

  function pageDir() {
    var parts = window.location.pathname.split("/");
    return (parts[parts.length - 2] || "").toLowerCase();
  }

  function toRoot(rel) {
    return "../" + rel;
  }

  function forEachNode(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  /* ---------- Phiên đăng nhập ---------- */
  function normRole(role) {
    var s = String(role == null ? "" : role).toLowerCase();
    if (/admin|quản trị|quantri/.test(s)) return "admin";
    if (/teacher|giảng viên|giangvien|\bgv\b/.test(s)) return "teacher";
    if (/student|sinh viên|sinhvien|\bsv\b/.test(s)) return "student";
    return "";
  }

  function roleLabel(role) {
    var r = normRole(role);
    return r === "admin" ? "Quản trị viên" : r === "teacher" ? "Giảng viên" : r === "student" ? "Sinh viên" : "Khách";
  }

  function homeFor(role) {
    var r = normRole(role);
    if (r === "admin") return "admin/admin-dashboard.html";
    if (r === "teacher") return "teacher/teacher-dashboard.html";
    return "student/student-dashboard.html";
  }

  function initialsOf(name) {
    var parts = String(name || "").trim().split(/\s+/);
    if (!parts[0]) return "NW";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function getSession() {
    var raw;
    try {
      raw = window.localStorage.getItem(SESSION_KEY);
    } catch (e) {
      return null;
    }
    if (!raw) return null;
    var data;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      return null;
    }
    if (!data || typeof data !== "object") return null;
    var role = normRole(data.role || data.roleCode || data.role_code);
    if (!role) return null;
    var name = data.name || data.fullName || data.full_name || data.username || data.email || "Người dùng";
    return {
      id: data.id != null ? data.id : "",
      name: String(name),
      email: data.email ? String(data.email) : "",
      role: role,
      initials: String(data.initials || initialsOf(name)).toUpperCase()
    };
  }

  function setSession(user) {
    var data = user && typeof user === "object" ? user : {};
    var role = normRole(data.role || data.roleCode || data.role_code);
    if (!role) throw new Error("Vai trò không hợp lệ (chỉ nhận student, teacher, admin).");
    var name = data.name || data.fullName || data.full_name || data.username || data.email || "Người dùng";
    var clean = {
      id: data.id != null ? data.id : "",
      name: String(name),
      email: data.email ? String(data.email) : "",
      role: role
    };
    if (data.initials) clean.initials = String(data.initials).toUpperCase();
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(clean));
    } catch (e) {
      /* trình duyệt chặn localStorage thì phiên không được lưu */
    }
    return getSession();
  }

  function clearSession() {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch (e) {
      /* bỏ qua */
    }
  }

  /* ---------- Sáng/tối ---------- */
  function getTheme() {
    try {
      return window.localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch (e) {
      return "light";
    }
  }

  function applyTheme(mode, persist) {
    var theme = mode === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    if (persist) {
      try {
        window.localStorage.setItem(THEME_KEY, theme);
      } catch (e) {
        /* bỏ qua */
      }
    }
    var label = theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
    forEachNode(document.querySelectorAll("[data-theme-toggle]"), function (btn) {
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.setAttribute("aria-pressed", String(theme === "dark"));
      btn.innerHTML = icon(theme === "dark" ? "sun" : "moon");
    });
  }

  function toggleTheme() {
    applyTheme(getTheme() === "dark" ? "light" : "dark", true);
  }

  /* ---------- Menu đang mở ---------- */
  function activeHref(role) {
    var ui = ROLE_UI[role];
    if (!ui) return "";
    var key = pageDir() + "/" + currentFile();
    var hash = window.location.hash;
    var sameFile = [];
    ui.sections.forEach(function (section) {
      section.items.forEach(function (item) {
        if (item.href.split("#")[0] === key) sameFile.push(item.href);
      });
    });
    if (!sameFile.length) {
      // Trang bài học là trang con của lộ trình: giữ active nhẹ ở mục Tổng quan
      if (role === "student" && currentFile() === "lesson.html") return "student/student-dashboard.html";
      return "";
    }
    if (hash) {
      for (var i = 0; i < sameFile.length; i++) {
        var at = sameFile[i].indexOf("#");
        if (at !== -1 && sameFile[i].slice(at) === hash) return sameFile[i];
      }
    }
    for (var j = 0; j < sameFile.length; j++) {
      if (sameFile[j].indexOf("#") === -1) return sameFile[j];
    }
    return sameFile[0];
  }

  // Trang bài học (con của lộ trình) → mục Tổng quan chỉ active nhẹ, không tô đậm như trang hiện tại
  function isSoftActive(role) {
    return role === "student" && currentFile() === "lesson.html";
  }

  function syncActive(role) {
    var active = activeHref(role);
    var soft = isSoftActive(role);
    forEachNode(document.querySelectorAll(".sidebar .nav-link[data-nav]"), function (link) {
      var on = link.getAttribute("data-nav") === active;
      link.classList.toggle("is-active", on);
      link.classList.toggle("is-active--soft", on && soft);
      if (on) link.setAttribute("aria-current", soft ? "true" : "page");
      else link.removeAttribute("aria-current");
    });
  }

  /* ---------- Shell: sidebar + header ---------- */
  function isLessonPage() {
    return pageDir() === "student" && currentFile() === "lesson.html";
  }

  function pageTitle() {
    // Trang bài học: topbar là breadcrumb ngắn do lesson.js điền (tránh lặp tiêu đề với H1)
    if (isLessonPage()) return document.body.getAttribute("data-topbar-title") || "Lộ trình học phần";
    var h1 = document.querySelector("main h1") || document.querySelector("h1");
    return h1 ? h1.textContent.trim() : (document.title.split("|")[0] || "NetWiz").trim();
  }

  function sidebarHtml(role) {
    var ui = ROLE_UI[role];
    var active = activeHref(role);
    var soft = isSoftActive(role);
    var html = "";
    html += '<aside class="sidebar" aria-label="' + ui.aria + '">';
    html += '<div class="sidebar__brand">';
    html += '<span class="sidebar__brand-logo" aria-hidden="true">NW</span>';
    html += '<span class="sidebar__brand-name">NetWiz</span>';
    html += "</div>";
    html += '<nav class="sidebar__nav" aria-label="' + ui.aria + '">';
    ui.sections.forEach(function (section) {
      html += '<p class="sidebar__section-title">' + section.title + "</p>";
      section.items.forEach(function (item) {
        var on = item.href === active;
        html += '<a class="nav-link' + (on ? " is-active" + (soft ? " is-active--soft" : "") : "") + '" href="' + toRoot(item.href) + '" data-nav="' + item.href + '"' + (on ? ' aria-current="' + (soft ? "true" : "page") + '"' : "") + ">";
        html += '<span class="nav-link__icon" aria-hidden="true">' + icon(item.icon) + "</span>";
        html += '<span class="nav-link__label">' + item.label + "</span>";
        html += "</a>";
      });
    });
    html += "</nav>";
    html += '<div class="sidebar__footer">' + ui.foot + "<br>";
    html += '<a class="sidebar__logout" href="' + toRoot("common/login.html") + '" data-logout>Đăng xuất</a>';
    html += "</div>";
    html += "</aside>";
    html += '<div class="sidebar-overlay" aria-hidden="true"></div>';
    return html;
  }

  function headerHtml(session) {
    var ui = ROLE_UI[session.role];
    var avatarClass = "avatar" + (session.role === "admin" ? " avatar--warning" : "");
    var html = "";
    html += '<header class="header">';
    html += '<button class="icon-btn" type="button" data-sidebar-toggle aria-label="Mở/ẩn menu" aria-expanded="true">' + icon("menu") + "</button>";
    html += "<div>";
    html += '<p class="header__title">' + escapeHtml(pageTitle()) + "</p>";
    html += '<p class="header__breadcrumb">' + ui.breadcrumb + "</p>";
    html += "</div>";
    html += '<div class="header__actions">';
    html += '<button class="icon-btn" type="button" data-theme-toggle aria-label="Chuyển sang giao diện tối">' + icon("moon") + "</button>";
    html += '<a class="icon-btn" href="' + toRoot("common/notifications.html") + '" aria-label="Thông báo" title="Thông báo">' + icon("bell") + "</a>";
    html += '<a class="header__user" href="' + toRoot("common/profile.html") + '" title="Hồ sơ cá nhân">';
    html += '<span class="' + avatarClass + '" aria-hidden="true">' + escapeHtml(session.initials) + "</span>";
    html += '<span class="header__user-name">' + escapeHtml(session.name) + "</span>";
    html += "</a>";
    html += "</div>";
    html += "</header>";
    return html;
  }

  function injectShell(session) {
    var main = document.querySelector("main.page") || document.querySelector("main");
    if (!main || document.querySelector(".app")) return;
    if (!main.id) main.id = "main";

    var wrapper = document.createElement("div");
    wrapper.className = "app";
    wrapper.innerHTML = sidebarHtml(session.role) + '<div class="app__main">' + headerHtml(session) + "</div>";
    wrapper.querySelector(".app__main").appendChild(main);
    main.classList.add("page");

    var skip = document.createElement("a");
    skip.className = "skip-link";
    skip.href = "#main";
    skip.textContent = "Bỏ qua điều hướng";
    document.body.insertBefore(skip, document.body.firstChild);
    document.body.insertBefore(wrapper, skip.nextSibling);

    if (!document.querySelector(".toast-stack")) {
      var stack = document.createElement("div");
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
  }

  function bindLogout() {
    forEachNode(document.querySelectorAll("[data-logout]"), function (btn) {
      btn.addEventListener("click", function (event) {
        event.preventDefault();
        clearSession();
        window.location.href = toRoot("common/login.html");
      });
    });
  }

  function bindTheme() {
    forEachNode(document.querySelectorAll("[data-theme-toggle]"), function (btn) {
      btn.addEventListener("click", toggleTheme);
    });
  }

  /* ---------- Nạp ui.js dự phòng (khi trang thiếu thẻ script ui.js) ---------- */
  function uiFallback() {
    if (window.NetWizUI || window.__netwizUiFallback) return;
    window.__netwizUiFallback = true;
    var script = document.createElement("script");
    script.src = toRoot("js/ui.js");
    script.defer = true;
    script.onload = function () {
      window.__netwizUiFallback = false;
    };
    document.body.appendChild(script);
  }

  /* ---------- Xem trước không cần đăng nhập: thêm ?demo=student|teacher|admin vào địa chỉ ---------- */
  // initials lấy theo mockup Figma (AD / TH / MA), vì không suy ra được từ họ tên
  var DEMO_USERS = {
    student: { id: "u-demo-sv", name: "Nguyễn Minh Anh", email: "minhanh@hust.edu.vn", role: "student", initials: "MA" },
    teacher: { id: "u-demo-gv", name: "Cô Thu Hà", email: "thuha@example.com", role: "teacher", initials: "TH" },
    admin: { id: "u-demo-ad", name: "Quản trị", email: "admin@netwiz.edu.vn", role: "admin", initials: "AD" }
  };

  function seedDemo() {
    var params = new URLSearchParams(window.location.search);
    var demo = params.get("demo");
    if (!demo) return false;
    var user = DEMO_USERS[demo.toLowerCase()];
    if (!user) return false;
    setSession(user);
    params.delete("demo");
    var query = params.toString();
    window.location.replace(window.location.pathname + (query ? "?" + query : "") + window.location.hash);
    return true;
  }

  /* ---------- Luồng chính ---------- */
  function boot() {
    var file = currentFile();
    var dir = pageDir();

    applyTheme(getTheme(), false);

    // Trang khách (visitor/): công khai, không dựng shell, ai cũng xem được
    if (dir === "visitor") return;

    if (PUBLIC_FILES.indexOf(file) !== -1) return;

    // Trang lỗi được máy chủ trả về tại đường dẫn không tồn tại: không cần đăng nhập, không kiểm tra vai trò
    if (document.body.getAttribute("data-error-code")) return;

    if (seedDemo()) return;

    var session = getSession();
    if (!session) {
      var next = encodeURIComponent(dir + "/" + file + window.location.search + window.location.hash);
      window.location.replace(toRoot("common/login.html") + "?next=" + next);
      return;
    }

    var required = dir === "admin" ? "admin" : dir === "teacher" ? "teacher" : dir === "student" ? "student" : "";
    if (required && session.role !== "admin" && session.role !== required) {
      window.location.replace(toRoot("common/403.html") + "?from=" + encodeURIComponent(dir + "/" + file));
      return;
    }

    injectShell(session);
    // applyTheme ở đầu boot() chạy trước khi có nút sáng/tối trong header -> đồng bộ lại biểu tượng/nhãn
    applyTheme(getTheme(), false);
    bindLogout();
    bindTheme();
    window.addEventListener("hashchange", function () {
      syncActive(session.role);
    });
  }

  window.NetWizAuth = {
    getSession: getSession,
    setSession: setSession,
    login: setSession,
    logout: clearSession,
    clearSession: clearSession,
    homeFor: homeFor,
    roleLabel: roleLabel,
    normRole: normRole
  };

  window.NetWizTheme = {
    get: getTheme,
    set: function (mode) {
      applyTheme(mode, true);
    },
    toggle: toggleTheme
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      boot();
      uiFallback();
    });
  } else {
    boot();
    // ui.js cũng chạy defer ngay sau main.js: chỉ nạp bù nếu sau DOMContentLoaded vẫn chưa có NetWizUI
    document.addEventListener("DOMContentLoaded", uiFallback);
  }
})();
