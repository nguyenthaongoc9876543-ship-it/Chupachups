// Menu hamburger cho các trang khách trên điện thoại
(() => {
  const nav = document.querySelector('.nav-links');
  if (!nav) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nav-toggle';
  btn.textContent = '☰';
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
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  nav.before(btn);
})();
