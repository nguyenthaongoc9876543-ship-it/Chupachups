/* NetWiz – auth.js: Đăng nhập, Đăng ký, Quên mật khẩu (validate + gọi NetWizAPI) */
(function () {
  "use strict";

  var API = window.NetWizAPI;
  var AUTH = window.NetWizAuth;
  if (!API) return;

  // Trang nằm ở pages/common/ nên db.json ở hai cấp trên
  API.config.dbUrl = "../../db.json";

  var EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
  var MIN_PASSWORD = 8;

  var MSG = {
    emailInvalid: "Vui lòng nhập email hợp lệ, ví dụ ten@truong.edu.vn.",
    emailFormat: "Email chưa đúng định dạng.",
    passwordEmpty: "Mật khẩu không được để trống.",
    passwordShort: "Mật khẩu cần tối thiểu 8 ký tự.",
    passwordMix: "Mật khẩu cần gồm cả chữ và số.",
    confirmEmpty: "Vui lòng nhập lại mật khẩu.",
    confirmMismatch: "Mật khẩu nhập lại không khớp.",
    nameEmpty: "Vui lòng nhập họ và tên.",
    forgotEmpty: "Vui lòng nhập email đã đăng ký."
  };

  function $(id) {
    return document.getElementById(id);
  }

  function field(inputId, errorId, helpId) {
    return { input: $(inputId), error: $(errorId), help: helpId ? $(helpId) : null };
  }

  function showError(f, message) {
    f.input.setAttribute("aria-invalid", "true");
    f.error.textContent = message;
    f.error.hidden = false;
    if (f.help) f.help.hidden = true;
  }

  function clearError(f) {
    f.input.removeAttribute("aria-invalid");
    f.error.textContent = "";
    f.error.hidden = true;
    if (f.help) f.help.hidden = false;
  }

  function clearOnInput(f) {
    f.input.addEventListener("input", function () {
      if (f.input.getAttribute("aria-invalid") === "true") clearError(f);
    });
  }

  function bindPasswordToggles() {
    var buttons = document.querySelectorAll("[data-password-toggle]");
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener("click", function () {
        var input = $(btn.getAttribute("data-password-toggle"));
        if (!input) return;
        var show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.textContent = show ? "Ẩn" : "Hiện";
        btn.setAttribute("aria-pressed", String(show));
      });
    });
  }

  function toast(type, title, message) {
    if (window.NetWizUI && window.NetWizUI.showToast) window.NetWizUI.showToast(type, title, message);
  }

  function maskEmail(email) {
    var at = email.indexOf("@");
    if (at < 1) return email;
    return email.charAt(0) + "…" + email.slice(at);
  }

  /* ---------- Đăng nhập ---------- */
  function initLogin() {
    var form = $("login-form");
    if (!form) return;

    var email = field("login-email", "login-email-error");
    var password = field("login-password", "login-password-error");
    var alertBox = $("login-alert");
    var alertTitle = $("login-alert-title");
    var alertMessage = $("login-alert-message");
    var submit = form.querySelector(".auth-submit");

    clearOnInput(email);
    clearOnInput(password);

    // Tài khoản gợi ý theo vai trò: bấm để điền sẵn email + mật khẩu
    Array.prototype.forEach.call(document.querySelectorAll("[data-login-fill]"), function (btn) {
      btn.addEventListener("click", function () {
        var em = btn.getAttribute("data-login-fill") || "";
        var pw = btn.getAttribute("data-login-pass") || "";
        email.input.value = em;
        password.input.value = pw;
        clearError(email);
        clearError(password);
        if (alertBox) alertBox.hidden = true;
        var note = document.getElementById("login-fill-note");
        if (note) { note.hidden = false; note.textContent = "Đã điền tài khoản " + em + ". Bấm Đăng nhập để vào."; }
        if (submit) submit.focus();
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      alertBox.hidden = true;

      var emailValue = email.input.value.trim();
      var passwordValue = password.input.value;
      var valid = true;

      if (!EMAIL_RE.test(emailValue)) { showError(email, MSG.emailInvalid); valid = false; }
      if (!passwordValue) { showError(password, MSG.passwordEmpty); valid = false; }
      if (!valid) return;

      submit.disabled = true;
      API.login(emailValue, passwordValue).then(function (result) {
        if (AUTH && AUTH.setSession) AUTH.setSession(result.user);
        window.location.href = loginTarget(result);
      }).catch(function (error) {
        submit.disabled = false;
        var code = error && error.code;
        // Chỉ gợi ý đặt lại khi sai email/mật khẩu; nhớ email để trang sau điền sẵn
        $("login-reset").hidden = code !== "INVALID_CREDENTIALS";
        if (code === "INVALID_CREDENTIALS") {
          try { sessionStorage.setItem("netwiz_reset_email", emailValue); } catch (e) { /* bỏ qua */ }
        }
        alertTitle.textContent = "Đăng nhập không thành công";
        if (code === "INVALID_CREDENTIALS") {
          alertMessage.textContent = "Email hoặc mật khẩu không đúng. Vui lòng thử lại.";
        } else if (code === "ACCOUNT_DISABLED") {
          alertMessage.textContent = "Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên.";
        } else {
          alertMessage.textContent = (error && error.message) || "Vui lòng thử lại.";
        }
        alertBox.hidden = false;
      });
    });
  }

  function loginTarget(result) {
    var next = "";
    try { next = new URLSearchParams(window.location.search).get("next") || ""; } catch (e) { next = ""; }
    if (/^[a-z0-9_-]+\/[a-z0-9._-]+\.html([?#].*)?$/i.test(next)) return "../" + next;
    var role = result && result.user ? result.user.role : "";
    var home = AUTH && AUTH.homeFor ? AUTH.homeFor(role) : "student/student-dashboard.html";
    return "../" + home;
  }

  /* ---------- Đăng ký ---------- */
  function initRegister() {
    var form = $("register-form");
    if (!form) return;

    var name = field("register-name", "register-name-error");
    var email = field("register-email", "register-email-error");
    var password = field("register-password", "register-password-error", "register-password-help");
    var confirm = field("register-confirm", "register-confirm-error");
    var successBox = $("register-alert");
    var errorBox = $("register-error");
    var errorMessage = $("register-error-message");
    var submit = form.querySelector(".auth-submit");

    [name, email, password, confirm].forEach(clearOnInput);

    /* Đánh dấu từng điều kiện mật khẩu ngay khi gõ */
    function updateRules() {
      var v = password.input.value;
      var ok = { length: v.length >= MIN_PASSWORD, letter: /[a-z]/i.test(v), number: /\d/.test(v) };
      Object.keys(ok).forEach(function (key) {
        password.help.querySelector('[data-rule="' + key + '"]').classList.toggle("is-met", ok[key]);
      });
    }
    password.input.addEventListener("input", updateRules);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      successBox.hidden = true;
      errorBox.hidden = true;

      var fullName = name.input.value.trim();
      var emailValue = email.input.value.trim();
      var passwordValue = password.input.value;
      var confirmValue = confirm.input.value;
      var valid = true;

      if (!fullName) { showError(name, MSG.nameEmpty); valid = false; }
      if (!EMAIL_RE.test(emailValue)) { showError(email, MSG.emailFormat); valid = false; }
      if (!passwordValue) { showError(password, MSG.passwordEmpty); valid = false; }
      else if (passwordValue.length < MIN_PASSWORD) { showError(password, MSG.passwordShort); valid = false; }
      else if (!/[a-z]/i.test(passwordValue) || !/\d/.test(passwordValue)) { showError(password, MSG.passwordMix); valid = false; }
      if (!confirmValue) { showError(confirm, MSG.confirmEmpty); valid = false; }
      else if (confirmValue !== passwordValue) { showError(confirm, MSG.confirmMismatch); valid = false; }
      if (!valid) return;

      submit.disabled = true;
      API.register({ fullName: fullName, email: emailValue, password: passwordValue }).then(function () {
        submit.disabled = false;
        password.input.value = "";
        confirm.input.value = "";
        updateRules();
        successBox.hidden = false;
      }).catch(function (error) {
        submit.disabled = false;
        if (error && error.code === "DUPLICATE_EMAIL") {
          showError(email, error.message || "Email đã được sử dụng.");
        } else {
          errorMessage.textContent = (error && error.message) || "Vui lòng thử lại.";
          errorBox.hidden = false;
        }
      });
    });
  }

  /* ---------- Quên mật khẩu ---------- */
  function initForgot() {
    var form = $("forgot-form");
    if (!form) return;

    var email = field("forgot-email", "forgot-email-error");
    var subtitle = $("forgot-subtitle");
    var sentBox = $("forgot-sent");
    var backLink = $("forgot-back");
    var footer = $("forgot-footer");
    var footerSent = $("forgot-footer-sent");
    var resend = $("forgot-resend");
    var submit = form.querySelector(".auth-submit");
    var sentEmail = "";

    clearOnInput(email);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var emailValue = email.input.value.trim();
      if (!emailValue) { showError(email, MSG.forgotEmpty); return; }
      if (!EMAIL_RE.test(emailValue)) { showError(email, MSG.emailInvalid); return; }

      submit.disabled = true;
      API.forgotPassword(emailValue).then(function () {
        submit.disabled = false;
        sentEmail = emailValue;
        showSent();
      }).catch(function (error) {
        submit.disabled = false;
        showError(email, (error && error.message) || "Không gửi được liên kết. Vui lòng thử lại.");
      });
    });

    function showSent() {
      subtitle.hidden = true;
      form.hidden = true;
      footer.hidden = true;
      sentBox.hidden = false;
      backLink.hidden = false;
      footerSent.hidden = false;
    }

    if (resend) {
      resend.addEventListener("click", function () {
        API.forgotPassword(sentEmail).then(function () {
          toast("success", "Đã gửi lại email", "Kiểm tra hộp thư của " + maskEmail(sentEmail) + " (kể cả thư rác).");
        }).catch(function (error) {
          toast("error", "Không gửi lại được", (error && error.message) || "Vui lòng thử lại.");
        });
      });
    }
  }

  function init() {
    bindPasswordToggles();
    var page = document.body.getAttribute("data-auth-page");
    if (page === "forgot") {
      try {
        var saved = sessionStorage.getItem("netwiz_reset_email");
        if (saved && $("forgot-email")) $("forgot-email").value = saved;
        sessionStorage.removeItem("netwiz_reset_email");
      } catch (e) { /* bỏ qua */ }
    }
    if (page === "login") initLogin();
    else if (page === "register") initRegister();
    else if (page === "forgot") initForgot();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
