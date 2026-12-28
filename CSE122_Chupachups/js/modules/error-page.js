/* NetWiz – error-page.js: 403 / 404 – hiển thị vai trò hiện tại, trang bị chặn, đưa về đúng trang chủ theo vai trò */
(function () {
  "use strict";

  var AUTH = window.NetWizAuth;
  var ROLE_LABEL = { admin: "Quản trị viên", teacher: "Giảng viên", student: "Sinh viên" };
  var DIR_ROLE = { admin: "Quản trị viên", teacher: "Giảng viên", student: "Sinh viên" };
  var PAGE_RE = /^[a-z0-9_-]+\/[a-z0-9._-]+\.html$/i;

  function $(id) { return document.getElementById(id); }

  function param(name) {
    try { return new URLSearchParams(window.location.search).get(name) || ""; } catch (e) { return ""; }
  }

  function init() {
    var code = document.body.getAttribute("data-error-code") || "404";
    var session = AUTH && AUTH.getSession ? AUTH.getSession() : null;

    var home = $("error-home");
    var back = $("error-back");
    var roleEl = $("error-role");
    var login = $("error-login");
    var foot = $("error-foot");
    var context = $("error-context");

    /* Trang chủ theo vai trò; chưa đăng nhập thì về trang giới thiệu */
    if (home) {
      if (session) {
        var rel = AUTH.homeFor ? AUTH.homeFor(session.role) : "student/student-dashboard.html";
        home.setAttribute("href", "../" + rel);
        home.textContent = code === "403" ? "Về trang tổng quan của tôi" : "Về trang chủ của tôi";
      } else {
        home.setAttribute("href", "../visitor/index.html");
        home.textContent = "Về trang giới thiệu";
      }
    }

    /* Dòng chân trang: vai trò hiện tại + lối đăng nhập tài khoản khác */
    if (session && roleEl) {
      roleEl.textContent = ROLE_LABEL[session.role] || AUTH.roleLabel(session.role);
    } else if (foot) {
      foot.textContent = "";
      var note = document.createElement("span");
      note.textContent = "Bạn chưa đăng nhập. ";
      foot.appendChild(note);
      var link = document.createElement("a");
      link.className = "error-link";
      link.href = "login.html";
      link.textContent = "Đăng nhập";
      foot.appendChild(link);
      if (login) login.remove();
    }

    /* 403: nêu rõ trang vừa bị chặn (main.js chuyển sang kèm ?from=thu-muc/trang.html) */
    if (code === "403" && context) {
      var from = param("from");
      if (PAGE_RE.test(from)) {
        var dir = from.split("/")[0].toLowerCase();
        var need = DIR_ROLE[dir] || "";
        context.innerHTML = "Trang bạn vừa mở: <code>" + from.replace(/</g, "&lt;") + "</code>" +
          (need ? " — chỉ dành cho " + need + "." : ".");
        context.hidden = false;
      }
    }

    /* 404: ghi lại đường dẫn không tồn tại (bỏ qua khi chính là 404.html) */
    if (code === "404" && context) {
      var file = (window.location.pathname.split("/").pop() || "").toLowerCase();
      if (file !== "404.html" && window.location.pathname.length > 1) {
        context.innerHTML = "Đường dẫn: <code>" + window.location.pathname.replace(/</g, "&lt;") + "</code>";
        context.hidden = false;
      }
    }

    /* Nút quay lại: chỉ hiện khi trình duyệt có lịch sử để quay về */
    if (back) {
      if (window.history.length > 1) {
        back.addEventListener("click", function () {
          window.history.back();
        });
      } else {
        back.hidden = true;
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
