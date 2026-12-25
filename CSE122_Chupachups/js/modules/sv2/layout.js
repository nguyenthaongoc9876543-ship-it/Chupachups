// Khung chung: menu bên, thanh trên, các trạng thái đang tải / rỗng / lỗi
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => String(v).replace('.', ',');
const date = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');
const STATUS = { pending: ['warn', 'Đang chờ'], pass: ['ok', 'Đạt'], fail: ['bad', 'Chưa đạt'] };
const badge = (kind, text) => `<span class="badge ${kind}">${esc(text)}</span>`;

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  topology: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 17h6"/>',
  assignments: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h6"/>',
  grading: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  analytics: '<path d="M4 20h16M7 17v-5M12 17V6M17 17v-8"/>',
  profile: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-6 12-6 12 0M16 5a3 3 0 0 1 0 6M18 15c2 1 3 2 3 5"/>',
  settings: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  PC: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v4M8 20h8"/>',
  Switch: '<rect x="2" y="8" width="20" height="8" rx="2"/><path d="M6 12h.1M10 12h.1M14 12h.1M18 12h.1"/>',
  Router: '<rect x="3" y="12" width="18" height="8" rx="2"/><path d="M8 16h.1M12 16h.1M12 4v8M8 7v5M16 7v5"/>',
  Hub: '<rect x="3" y="9" width="18" height="6" rx="2"/><path d="M8 12h.1M12 12h.1M16 12h.1"/>',
  Server: '<rect x="4" y="3" width="16" height="8" rx="2"/><rect x="4" y="13" width="16" height="8" rx="2"/><path d="M8 7h.1M8 17h.1"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

function renderLayout() {
  const page = document.body.dataset.page;
  const item = (key, href, text) => `<a href="${href}" class="${key === page ? 'active' : ''}">${icon(key)}<span>${text}</span></a>`;
  document.body.insertAdjacentHTML('afterbegin', `
    <aside class="sidebar">
      <div class="brand"><b>NW</b> NetWiz</div>
      <nav>
        <p>GIẢNG DẠY</p>
        ${item('dashboard', '../../pages/teacher/teacher-dashboard.html', 'Tổng quan')}
        ${item('topology', '../../pages/teacher/teacher-topology-builder.html', 'Xây tô pô mẫu')}
        ${item('assignments', '../../pages/teacher/teacher-exercise-build.html', 'Xây bài tập')}
        ${item('grading', '../../pages/teacher/teacher-grading.html', 'Chấm bài')}
        ${item('analytics', '../../pages/teacher/teacher-class-analysis.html', 'Phân tích lớp')}
        <p>TÀI KHOẢN</p>
        ${item('profile', '../../pages/common/profile.html', 'Hồ sơ')}
        ${item('settings', '../../pages/common/settings.html', 'Cài đặt')}
      </nav>
      <footer>NetWiz v1.0 · CSE122<a href="#" id="logout">Đăng xuất</a></footer>
    </aside>
    <header class="topbar">
      <button id="menu" aria-label="Ẩn hiện menu">☰</button>
      <div><strong>${document.body.dataset.title}</strong><small>Giảng viên · Học kỳ 2, 2026-2027</small></div>
      <input type="search" placeholder="Tìm lớp học phần, bài tập…">
      <span class="avatar">TH</span><span>Cô Thu Hà</span>
    </header>`);
  $('#menu').onclick = () => document.body.classList.toggle('menu-toggled');
  $('#logout').onclick = (e) => { e.preventDefault(); toast('Phần đăng nhập thuộc trang của thành viên khác.'); };
  applyTheme();
}

function applyTheme(theme) {
  try {
    if (theme) localStorage.setItem('theme', theme);
    document.body.classList.toggle('dark', localStorage.getItem('theme') === 'dark');
  } catch { document.body.classList.toggle('dark', theme === 'dark'); }
}

function toast(text) {
  $('.toast')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${esc(text)}</div>`);
  setTimeout(() => $('.toast')?.remove(), 2500);
}

function pageHead(title, desc, crumb = 'Giảng viên', extra = '') {
  return `<div class="head"><div><small>Học phần CSE122 / ${crumb}</small><h1>${title}</h1><p>${desc}</p></div>${extra}</div>`;
}

function emptyBox(title, desc = '', button = '') {
  return `<div class="empty"><span class="dot">◎</span><h3>${title}</h3><p>${desc}</p>${button}</div>`;
}

// Tải dữ liệu: hiện khung xương, sau đó vẽ trang hoặc báo lỗi
async function load(head, loader, render, errorText) {
  const box = $('#content');
  box.innerHTML = head + '<div class="skeleton"><i></i><i></i><i></i><i></i></div>';
  let data;
  try {
    data = await loader();
  } catch {
    box.innerHTML = `${head}<div class="alert" role="alert"><span>${errorText}</span><button id="retry">Thử lại</button></div>`;
    $('#retry').onclick = () => load(head, loader, render, errorText);
    return;
  }
  render(data);
}

function setError(input, message) {
  const field = input.closest('label');
  $('.error', field)?.remove();
  input.classList.toggle('invalid', !!message);
  if (message) field.insertAdjacentHTML('beforeend', `<span class="error">${message}</span>`);
}

renderLayout();
