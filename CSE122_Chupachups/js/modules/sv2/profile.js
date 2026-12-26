const head = pageHead('Hồ sơ', '', 'Hồ sơ');

load(head, () => api.get('profile'), (p) => {
  if (!p.name) {
    $('#content').innerHTML = head + `<div class="card">${emptyBox('Chưa có thông tin hồ sơ', '', '<button class="primary" id="fill">Cập nhật hồ sơ</button>')}</div>`;
    $('#fill').onclick = () => draw({ name: '', email: '', code: '', role: 'Giảng viên' });
    return;
  }
  draw(p);
}, 'Không tải được hồ sơ');

function draw(p) {
  $('#content').innerHTML = head + `
    <form class="card" id="info" novalidate style="margin-bottom:24px"><h2>Thông tin cá nhân</h2>
      <div class="row" style="margin-bottom:16px"><span class="avatar" id="photo" style="width:56px;height:56px;background-size:cover">TH</span><button type="button" id="change">Đổi ảnh</button><input aria-label="Chọn ảnh đại diện" type="file" id="file" accept="image/*" hidden></div>
      <div class="grid g2" style="margin:0">
        <label>Họ tên<input name="name"></label><label>Email<input name="email" type="email"></label>
        <label>Mã số / Lớp<input name="code"></label><label>Vai trò<input name="role" disabled></label></div>
      <div class="actions"><button class="primary">Lưu thay đổi</button></div></form>
    <form class="card" id="pass" novalidate><h2>Đổi mật khẩu</h2>
      <div class="grid g3" style="margin:0">
        <label>Mật khẩu hiện tại<input name="old" type="password" placeholder="Nhập mật khẩu hiện tại"></label>
        <label>Mật khẩu mới<input name="next" type="password" placeholder="Nhập mật khẩu mới"></label>
        <label>Nhập lại mật khẩu<input name="again" type="password" placeholder="Nhập lại mật khẩu mới"></label></div>
      <div class="actions"><button class="primary">Cập nhật mật khẩu</button></div></form>`;
  const info = $('#info'), pass = $('#pass');
  for (const k of ['name', 'email', 'code', 'role']) info.elements[k].value = p[k];
  $('#change').onclick = () => $('#file').click();
  $('#file').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    $('#photo').style.backgroundImage = `url(${URL.createObjectURL(file)})`;
    $('#photo').textContent = '';
    toast('Ảnh chỉ xem trước, chưa được lưu');
  };
  info.onsubmit = async (e) => {
    e.preventDefault();
    const name = info.elements.name, email = info.elements.email;
    const badName = !name.value.trim(), badEmail = !/^\S+@\S+\.\S+$/.test(email.value);
    setError(name, badName ? 'Vui lòng nhập họ tên' : '');
    setError(email, badEmail ? 'Email không hợp lệ' : '');
    if (badName || badEmail) return;
    try {
      await api.update('profile', { name: name.value.trim(), email: email.value, code: info.elements.code.value });
      toast('Đã lưu hồ sơ');
    } catch { toast('Không lưu được, hãy thử lại.'); }
  };
  pass.onsubmit = async (e) => {
    e.preventDefault();
    const { old, next, again } = pass.elements;
    setError(old, old.value ? '' : 'Vui lòng nhập mật khẩu hiện tại');
    setError(next, next.value.length >= 8 ? '' : 'Mật khẩu mới tối thiểu 8 ký tự');
    setError(again, again.value === next.value ? '' : 'Mật khẩu nhập lại không khớp');
    if (!old.value || next.value.length < 8 || again.value !== next.value) return;
    try {
      await api.password(old.value, next.value);
      pass.reset();
      toast('Đã đổi mật khẩu');
    } catch (err) {
      if (err.code === 'INVALID_CREDENTIALS') setError(old, err.message);
      else toast('Không đổi được mật khẩu, hãy thử lại.');
    }
  };
}
