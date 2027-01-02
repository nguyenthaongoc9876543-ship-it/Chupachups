// Menu dùng chung cả đồ án: menu ☰ của trang khách và sidebar của các trang đăng nhập
(() => {
  // ---------- Màu (sửa tại đây để đổi cho mọi trang) ----------
  const style = document.createElement('style');
  style.textContent = `
    :root { --nav-bg: linear-gradient(180deg,#E4F2FF 0%,#C5E0FF 60%,#D4F5F0 100%); --nav-text:#334155; --nav-strong:#0F172A; --nav-hover:rgba(255,255,255,.7); --nav-line:#C5E0FF; --nav-active:#1A6DFF; }
    :root.dark, [data-theme="dark"] { --nav-bg: linear-gradient(180deg,#0F172A 0%,#111827 100%); --nav-text:#CBD5E1; --nav-strong:#F8FAFC; --nav-hover:rgba(30,41,59,.8); --nav-line:#334155; }
    .sidebar { background: var(--nav-bg); }
    .sidebar .nav-link, .sidebar__section-title, .sidebar__footer, .sidebar__logout { color: var(--nav-text); }
    .sidebar__brand-name { color: var(--nav-strong); }
    .sidebar .nav-link:hover { background: var(--nav-hover); color: var(--nav-strong); }
    .sidebar .nav-link.is-active { background: var(--nav-active); color: #fff; }
    .navbar .nav-toggle { background: var(--nav-bg); color: var(--nav-strong); border-color: var(--nav-line); }
    .nav-close { position:absolute; top:14px; right:10px; width:36px; height:36px; border:0; border-radius:10px; background:transparent; color:var(--nav-strong); cursor:pointer; }
    .nav-close:hover { background: var(--nav-hover); }
    @media (min-width:1024px) { .nav-close { display:none; } }
    @media (max-width:600px) { .navbar .nav-inner { column-gap:8px; } .navbar .nav-toggle { order:3; margin:0; } .navbar .nav-actions { margin-left:auto; } .navbar .nav-actions .btn { padding:8px 10px; font-size:13px; } .navbar .nav-links { order:4; } }`;
  document.head.append(style);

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

  // ---------- Trang khách ----------
  const nav = document.querySelector('.nav-links');
  if (nav) {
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
  if (shell) {
    const overlay = document.querySelector('.sidebar-overlay');
    const close = () => { if (shell.classList.contains('is-open')) overlay.click(); };
    closeButton(shell, close);
    shell.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    onEscape(close);
  }
})();
