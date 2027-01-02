/* NetWiz – ui.js: sidebar, modal, toast dùng chung (vanilla JS, không thư viện) */
(function () {
  "use strict";

  var MOBILE_QUERY = window.matchMedia("(max-width: 768px)");

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  /* ---------- Sidebar ---------- */
  var sidebar = $(".sidebar");
  var overlay = $(".sidebar-overlay");
  var toggles = $$("[data-sidebar-toggle]");

  function openSidebar() {
    if (!sidebar) return;
    sidebar.classList.add("is-open");
    if (overlay) overlay.classList.add("is-visible");
    document.body.classList.add("is-locked");
    toggles.forEach(function (btn) {
      btn.setAttribute("aria-expanded", "true");
    });
  }

  function closeSidebar() {
    if (!sidebar) return;
    sidebar.classList.remove("is-open");
    if (overlay) overlay.classList.remove("is-visible");
    if (!$(".modal.is-open")) document.body.classList.remove("is-locked");
    toggles.forEach(function (btn) {
      btn.setAttribute("aria-expanded", "false");
    });
  }

  toggles.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (MOBILE_QUERY.matches) {
        if (sidebar && sidebar.classList.contains("is-open")) closeSidebar();
        else openSidebar();
      } else if (sidebar) {
        var collapsed = sidebar.classList.toggle("is-collapsed");
        btn.setAttribute("aria-expanded", String(!collapsed));
      }
    });
  });

  if (overlay) overlay.addEventListener("click", closeSidebar);

  MOBILE_QUERY.addEventListener("change", function (event) {
    if (!event.matches) closeSidebar();
  });

  /* ---------- Modal ---------- */
  var lastFocused = null;

  function openModal(modal) {
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    var focusable = $("input, select, textarea, button, [href]", modal);
    if (focusable) focusable.focus();
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!$(".modal.is-open")) document.body.classList.remove("is-locked");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  $$("[data-modal-open]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openModal($(btn.getAttribute("data-modal-open")));
    });
  });

  $$("[data-modal-close]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      closeModal(btn.closest(".modal"));
    });
  });

  $$(".modal").forEach(function (modal) {
    var overlayEl = $(".modal__overlay", modal);
    if (overlayEl) {
      overlayEl.addEventListener("click", function () {
        closeModal(modal);
      });
    }
    modal.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeModal(modal);
        return;
      }
      if (event.key !== "Tab") return;
      var items = $$("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])", modal);
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  });

  /* ---------- Toast ---------- */
  function showToast(type, title, message, timeout) {
    var stack = $(".toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    var toast = document.createElement("div");
    toast.className = "toast toast--" + (type || "info");
    toast.setAttribute("role", "status");
    toast.innerHTML =
      '<span class="toast__icon" aria-hidden="true">i</span>' +
      '<div class="toast__content">' +
      '<p class="toast__title"></p>' +
      '<p class="toast__message"></p>' +
      "</div>" +
      '<button type="button" class="toast__close" aria-label="Đóng thông báo">×</button>';
    $(".toast__title", toast).textContent = title || "";
    $(".toast__message", toast).textContent = message || "";
    $(".toast__close", toast).addEventListener("click", function () {
      toast.classList.remove("is-visible");
      window.setTimeout(function () {
        toast.remove();
      }, 200);
    });
    stack.appendChild(toast);
    window.requestAnimationFrame(function () {
      toast.classList.add("is-visible");
    });
    if (timeout !== 0) {
      window.setTimeout(function () {
        toast.classList.remove("is-visible");
        window.setTimeout(function () {
          toast.remove();
        }, 200);
      }, timeout || 4000);
    }
    return toast;
  }

  $$("[data-toast]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      showToast(
        btn.getAttribute("data-toast"),
        btn.getAttribute("data-toast-title") || "Thông báo",
        btn.getAttribute("data-toast-message") || ""
      );
    });
  });

  /* ---------- ESC đóng sidebar mobile ---------- */
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && sidebar && sidebar.classList.contains("is-open")) {
      closeSidebar();
    }
  });

  window.NetWizUI = {
    openSidebar: openSidebar,
    closeSidebar: closeSidebar,
    openModal: openModal,
    closeModal: closeModal,
    showToast: showToast
  };
})();
