const head = pageHead('Cài đặt', '', 'Cài đặt');
const DEFAULTS = { email: true, app: true, remind: true, theme: 'light', lang: 'vi', twoFactor: false };

load(head, () => api.get('settings'), (s) => {
  if (!('theme' in s)) {
    $('#content').innerHTML = head + `<div class="card">${emptyBox('Chưa có cài đặt nào', '', '<button class="primary" id="restore">Khôi phục mặc định</button>')}</div>`;
    $('#restore').onclick = () => draw({ ...DEFAULTS });
    return;
  }
  draw(s);
}, 'Không tải được cài đặt');

function draw(s) {
  const toggle = (name, text) => `<label class="setting">${text}<input type="checkbox" name="${name}" ${s[name] ? 'checked' : ''}></label>`;
  $('#content').innerHTML = head + `<form id="form">
    <div class="grid g2">
      <section class="card"><h2>Thông báo</h2>${toggle('email', 'Thông báo email')}${toggle('app', 'Thông báo trong ứng dụng')}${toggle('remind', 'Nhắc hạn nộp bài')}</section>
      <section class="card"><h2>Giao diện</h2><div class="row between"><small>Bản xem trước</small><div class="tabs"><button type="button" data-theme="light">Sáng</button><button type="button" data-theme="dark">Tối</button></div></div>
        <div class="row" style="margin-top:14px"><div class="preview">NetWiz · Sáng</div><div class="preview night">NetWiz · Tối</div></div></section>
      <section class="card"><h2>Ngôn ngữ</h2><select aria-label="Ngôn ngữ" name="lang" style="max-width:304px"><option value="vi">Tiếng Việt</option><option value="en">English</option></select><p><small>Bản tiếng Anh chưa được dịch.</small></p></section>
      <section class="card"><h2>Bảo mật</h2>${toggle('twoFactor', 'Xác thực hai bước')}<p><button type="button" class="danger" id="signout">Đăng xuất mọi thiết bị</button></p></section>
    </div>
    <div class="actions"><button class="primary">Lưu cài đặt</button></div></form>`;
  const form = $('#form');
  form.elements.lang.value = s.lang;
  let theme = window.NetWizTheme ? window.NetWizTheme.get() : s.theme;
  const markTheme = () => $$('[data-theme]').forEach((b) => b.classList.toggle('on', b.dataset.theme === theme));
  markTheme();
  $$('[data-theme]').forEach((b) => (b.onclick = () => { theme = b.dataset.theme; markTheme(); applyTheme(theme); }));
  $('#signout').onclick = () => { if (confirm('Đăng xuất khỏi mọi thiết bị?')) toast('Bản mô phỏng: chưa có đăng nhập thật'); };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = form.elements;
    try {
      await api.update('settings', { email: f.email.checked, app: f.app.checked, remind: f.remind.checked, twoFactor: f.twoFactor.checked, lang: f.lang.value, theme });
      applyTheme(theme);
      toast('Đã lưu cài đặt');
    } catch { toast('Không lưu được, hãy thử lại.'); }
  };
}
