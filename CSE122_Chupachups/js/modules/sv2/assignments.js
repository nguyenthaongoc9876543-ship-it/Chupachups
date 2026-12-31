const TYPES = ['Chia subnet', 'Đổi IP–Binary', 'Số cổng (Port)', 'Mô phỏng gói tin'];
const head = pageHead('Xây bài tập', 'Soạn và quản lý bài tập thực hành cho học phần Mạng máy tính.');
const options = (list, first) => `<option value="">${first}</option>` + list.map((v) => `<option>${esc(v)}</option>`).join('');
let list = [], topologies = [], editing = null;

load(head, () => Promise.all([api.get('assignments'), api.get('topologies')]), ([a, t]) => {
  list = a.filter((x) => x.mine); topologies = t;
  $('#content').innerHTML = head + `
    <div class="split"><section>
      <div class="toolbar">
        <input aria-label="Tìm bài tập theo tiêu đề" id="q" type="search" placeholder="Tìm theo tiêu đề...">
        <select id="ftype" aria-label="Loại bài">${options(TYPES, 'Loại bài')}</select>
        <select id="fstatus" aria-label="Trạng thái">${options(['Hoạt động', 'Vô hiệu hóa'], 'Trạng thái')}</select>
        <button class="primary" id="new">Tạo bài tập</button>
      </div>
      <div class="chips">${TYPES.map((t) => `<button data-type="${t}">${t}</button>`).join('')}</div>
      <div id="table" class="table-wrap"></div>
    </section><aside class="card" id="panel"></aside></div>`;
  $('#q').oninput = draw;
  $('#ftype').onchange = draw;
  $('#fstatus').onchange = draw;
  $('#new').onclick = () => openForm();
  $$('.chips button').forEach((b) => (b.onclick = () => {
    $('#ftype').value = $('#ftype').value === b.dataset.type ? '' : b.dataset.type;
    draw();
  }));
  draw();
  $('#panel').hidden = true; $('#panel').parentElement.classList.add('full'); // chỉ mở khi bấm Tạo bài tập hoặc Sửa
}, 'Danh sách bài tập chưa tải được');

function draw() {
  const q = $('#q').value.trim().toLowerCase(), type = $('#ftype').value, st = $('#fstatus').value;
  $$('.chips button').forEach((b) => b.classList.toggle('on', b.dataset.type === type));
  if (!list.length) {
    $('#table').innerHTML = emptyBox('Chưa có bài tập nào', 'Tạo bài tập đầu tiên cho học phần.', '<button class="primary" id="first">Tạo bài tập đầu tiên</button>');
    $('#first').onclick = () => openForm();
    return;
  }
  const rows = list.filter((a) => a.title.toLowerCase().includes(q) && (!type || a.type === type) && (!st || (st === 'Hoạt động') === a.active));
  $('#table').innerHTML = `<table><thead><tr><th>Tiêu đề</th><th>Loại</th><th>Hạn nộp</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
    ${rows.map((a) => `<tr><td><b>${esc(a.title)}</b></td><td>${esc(a.type)}</td><td>${date(a.due)}</td>
      <td>${a.active ? badge('ok', 'Hoạt động') : badge('', 'Vô hiệu hóa')}</td>
      <td><button class="link" data-edit="${a.id}">Sửa</button><button class="link gray" data-toggle="${a.id}">${a.active ? 'Vô hiệu hóa' : 'Kích hoạt'}</button></td></tr>`).join('')
      || '<tr><td colspan="5">Không tìm thấy bài tập phù hợp.</td></tr>'}
    </tbody></table><p class="muted">Hiển thị ${rows.length ? `1–${rows.length}` : 0} trên ${list.length} bài tập</p>`;
  $$('[data-edit]').forEach((b) => (b.onclick = () => openForm(list.find((a) => a.id == b.dataset.edit))));
  $$('[data-toggle]').forEach((b) => (b.onclick = async () => {
    const a = list.find((x) => x.id == b.dataset.toggle);
    try {
      Object.assign(a, await api.update('assignments/' + a.id, { active: !a.active }));
      draw();
    } catch { toast('Không lưu được, hãy thử lại.'); }
  }));
}

function openForm(a) {
  editing = a || null;
  const v = a || { maxScore: 10 };
  const panel = $('#panel');
  panel.hidden = false;
  panel.hidden = false;
  panel.parentElement.classList.remove('full');
  const field = (label, html) => `<label>${label}${html}</label>`;
  panel.innerHTML = `<div class="row between"><h2>${a ? 'Sửa bài tập' : 'Tạo bài tập'}</h2><button id="close" aria-label="Đóng biểu mẫu">✕</button></div>
    <p class="muted">Thêm bài tập thực hành cho học phần của bạn.</p>
    <form id="form" novalidate>
      ${field('Tiêu đề', '<input name="title" placeholder="Nhập tiêu đề bài tập">')}
      ${field('Loại', `<select name="type">${options(TYPES, 'Chọn loại bài')}</select>`)}
      ${field('Sơ đồ mẫu', `<select name="topology">${options(topologies.map((t) => t.name), 'Chọn sơ đồ mẫu (tùy chọn)')}</select>`)}
      ${field('Đề bài', '<textarea name="content" placeholder="Nhập nội dung đề bài"></textarea>')}
      ${field('Đáp án', '<input name="answer" placeholder="Nhập đáp án">')}
      ${field('Lời giải', '<textarea name="solution" placeholder="Nhập lời giải chi tiết"></textarea>')}
      <div class="grid g2" style="margin:0">${field('Điểm tối đa', '<input name="maxScore" type="number" min="1">')}${field('Hạn nộp', '<input name="due" type="date">')}</div>
      <div class="actions"><button type="button" id="cancel">Hủy</button><button class="primary">Lưu</button></div>
    </form>`;
  const form = $('#form');
  for (const el of form.elements) if (el.name) el.value = v[el.name] ?? '';
  const close = () => { panel.hidden = true; panel.parentElement.classList.add('full'); };
  $('#close').onclick = close;
  $('#cancel').onclick = close;
  form.onsubmit = save;
}

async function save(e) {
  e.preventDefault();
  const form = e.target;
  const required = { title: 'Vui lòng nhập tiêu đề bài tập', type: 'Vui lòng chọn loại bài', content: 'Vui lòng nhập đề bài', answer: 'Vui lòng nhập đáp án', maxScore: 'Điểm tối đa phải lớn hơn 0', due: 'Vui lòng chọn hạn nộp' };
  let ok = true;
  for (const [name, message] of Object.entries(required)) {
    const el = form.elements[name];
    const bad = !el.value.trim() || (name === 'maxScore' && Number(el.value) <= 0);
    setError(el, bad ? message : '');
    if (bad) ok = false;
  }
  if (!ok) return;
  const body = Object.fromEntries(new FormData(form));
  body.maxScore = Number(body.maxScore);
  try {
    if (editing) Object.assign(editing, await api.update('assignments/' + editing.id, body));
    else list.push(await api.create('assignments', { ...body, active: true }));
    toast('Đã lưu bài tập');
    $('#panel').hidden = true; $('#panel').parentElement.classList.add('full');
    draw();
  } catch { toast('Không lưu được, hãy thử lại.'); }
}
