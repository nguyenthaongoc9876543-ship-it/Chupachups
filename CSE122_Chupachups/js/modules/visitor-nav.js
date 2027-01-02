// Menu dùng chung cả đồ án: menu ☰ của trang khách và sidebar của các trang đăng nhập
// Tự chứa toàn bộ CSS sáng/tối (không cần sửa style.css)
(() => {
  // ---------- Màu (sửa tại đây để đổi cho mọi trang nạp file này) ----------
  const styleId = 'netwiz-visitor-nav-style';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      :root {
        --nav-bg: linear-gradient(180deg, #E4F2FF 0%, #C5E0FF 60%, #D4F5F0 100%);
        --nav-text: #334155;
        --nav-strong: #0F172A;
        --nav-muted: #475569;
        --nav-hover: rgba(255, 255, 255, 0.7);
        --nav-line: #C5E0FF;
        --nav-active: #1A6DFF;
        --nav-active-text: #FFFFFF;
        --nav-bar-bg: #FFFFFF;
        --nav-bar-border: #DDE6F5;

        --color-sidebar-bg: var(--nav-bg);
        --color-sidebar-bg-hover: var(--nav-hover);
        --color-sidebar-text: var(--nav-text);
        --color-sidebar-text-strong: var(--nav-strong);
        --color-sidebar-border: var(--nav-line);
        --color-sidebar-active: var(--nav-active);
      }

      :root.dark,
      :root[data-theme="dark"],
      [data-theme="dark"],
      body.dark {
        --nav-bg: linear-gradient(180deg, #0F172A 0%, #111827 100%);
        --nav-text: #CBD5E1;
        --nav-strong: #F8FAFC;
        --nav-muted: #94A3B8;
        --nav-hover: rgba(30, 41, 59, 0.8);
        --nav-line: #334155;
        --nav-active: #1A6DFF;
        --nav-active-text: #FFFFFF;
        --nav-bar-bg: #0F172A;
        --nav-bar-border: #334155;

        --color-sidebar-bg: var(--nav-bg);
        --color-sidebar-bg-hover: var(--nav-hover);
        --color-sidebar-text: var(--nav-text);
        --color-sidebar-text-strong: var(--nav-strong);
        --color-sidebar-border: var(--nav-line);
        --color-sidebar-active: var(--nav-active);
      }

      /* Sidebar dùng chung (ghi đè an toàn style.css mà không cần sửa style.css) */
      aside.sidebar {
        background: var(--nav-bg);
        color: var(--nav-text);
        border-right-color: var(--nav-line);
        transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease, width 0.24s ease, transform 0.24s ease;
      }
      aside.sidebar .sidebar__brand {
        color: var(--nav-strong);
        border-bottom-color: var(--nav-line);
      }
      aside.sidebar .sidebar__brand-name {
        color: var(--nav-strong);
      }
      aside.sidebar .sidebar__brand-logo {
        background-color: var(--nav-active);
        color: var(--nav-active-text);
      }
      aside.sidebar .sidebar__section-title {
        color: var(--nav-muted);
      }
      aside.sidebar .nav-link {
        color: var(--nav-text);
      }
      aside.sidebar .nav-link:hover {
        background: var(--nav-hover);
        color: var(--nav-strong);
      }
      aside.sidebar .nav-link.is-active {
        background: var(--nav-active);
        color: var(--nav-active-text);
      }
      aside.sidebar .nav-link.is-active--soft {
        background: var(--nav-hover);
        color: var(--nav-strong);
        box-shadow: inset 3px 0 0 var(--nav-active);
      }
      aside.sidebar .sidebar__footer {
        color: var(--nav-muted);
        border-top-color: var(--nav-line);
      }
      aside.sidebar .sidebar__logout {
        color: var(--nav-text);
      }
      aside.sidebar .sidebar__logout:hover {
        color: var(--nav-strong);
      }

      /* Thanh điều hướng trang khách (tự đổi màu khi bật sáng/tối) */
      .navbar .nav-toggle {
        background: var(--nav-bg);
        color: var(--nav-strong);
        border-color: var(--nav-line);
      }
      [data-theme="dark"] body .navbar,
      :root.dark body .navbar,
      body.dark .navbar {
        background: var(--nav-bar-bg);
        border-bottom-color: var(--nav-bar-border);
      }
      [data-theme="dark"] body .navbar .brand,
      :root.dark body .navbar .brand,
      body.dark .navbar .brand {
        color: var(--nav-strong);
      }
      [data-theme="dark"] body .navbar .nav-links a,
      :root.dark body .navbar .nav-links a,
      body.dark .navbar .nav-links a {
        color: var(--nav-text);
      }
      [data-theme="dark"] body .navbar .nav-links a:hover,
      :root.dark body .navbar .nav-links a:hover,
      body.dark .navbar .nav-links a:hover {
        background: var(--nav-hover);
        color: var(--nav-strong);
      }
      [data-theme="dark"] body .navbar .nav-links a.active,
      :root.dark body .navbar .nav-links a.active,
      body.dark .navbar .nav-links a.active {
        color: var(--nav-strong);
        border-bottom-color: #F5A524;
      }

      /* Nút đóng sidebar trên mobile/tablet */
      .nav-close {
        position: absolute;
        top: 14px;
        right: 10px;
        width: 36px;
        height: 36px;
        border: 0;
        border-radius: 10px;
        background: transparent;
        color: var(--nav-strong);
        cursor: pointer;
      }
      .nav-close:hover {
        background: var(--nav-hover);
      }
      @media (min-width: 1024px) {
        .nav-close { display: none; }
      }
      @media (max-width: 600px) {
        .navbar .nav-inner { column-gap: 8px; }
        .navbar .nav-toggle { order: 3; margin: 0; }
        .navbar .nav-actions { margin-left: auto; }
        .navbar .nav-actions .btn { padding: 8px 10px; font-size: 13px; }
        .navbar .nav-links { order: 4; }
      }
    `;
    document.head.append(style);
  }

  const onEscape = fn => document.addEventListener('keydown', e => { if (e.key === 'Escape') fn(); });
  const closeButton = (side, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'nav-close';
    b.textContent = '✕';
    b.setAttribute('aria-label', 'Đóng menu');
    b.onclick = fn;
    side.append(b);
  };

  function init() {
    // ---------- Trang khách ----------
    const nav = document.querySelector('.nav-links');
    if (nav && !document.querySelector('.nav-toggle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-toggle';
      nav.id = 'visitorNav';
      btn.setAttribute('aria-controls', nav.id);
      const set = open => {
        nav.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
        btn.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
        btn.textContent = open ? '✕' : '☰';
      };
      set(false);
      btn.onclick = () => set(!nav.classList.contains('is-open'));
      nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
      onEscape(() => set(false));
      nav.before(btn);
    }

    // ---------- Sidebar dựng bởi main.js (ui.js đã lo nút ☰ và lớp phủ) ----------
    const shell = document.querySelector('.sidebar');
    if (shell && !shell.querySelector('.nav-close')) {
      const overlay = document.querySelector('.sidebar-overlay');
      const close = () => { if (shell.classList.contains('is-open') && overlay) overlay.click(); };
      closeButton(shell, close);
      shell.addEventListener('click', e => { if (e.target.closest('a')) close(); });
      onEscape(close);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
