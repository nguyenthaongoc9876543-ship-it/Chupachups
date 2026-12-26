const head = pageHead('Xây tô pô mẫu', 'Thiết kế sơ đồ mạng và lưu lại để dùng làm học liệu cho học phần.');
const TOOLS = ['PC', 'Switch', 'Router', 'Hub', 'Server'];
const TOPO_STATUS = { saved: ['ok', 'Đã lưu'], draft: ['warn', 'Bản nháp'], archived: ['', 'Lưu trữ'] };
let saved = [], topo, selected = null, linking = false, linkFrom = null, zoom = 1;
const copy = (t) => JSON.parse(JSON.stringify(t));
const blank = () => ({ name: '', description: '', devices: [], links: [] });

load(head, () => api.get('topologies'), (data) => {
  saved = data;
  topo = saved[0] ? copy(saved[0]) : blank();
  $('#content').innerHTML = head + `<div id="warning"></div>
    <div class="builder">
      <section class="card"><h3>Thiết bị</h3><small>Kéo vào khung vẽ</small>
        ${TOOLS.map((t) => `<button class="tool" draggable="true" data-tool="${t}">${icon(t)}${t}</button>`).join('')}
        <button class="tool" id="wire">${icon('link')}Nối dây</button></section>
      <section class="card"><div class="row between"><h3>Khung vẽ tô pô</h3><span class="badge" id="count"></span></div>
        <div class="canvas" id="canvas"><div class="stage" id="stage"></div><div id="hint"></div>
          <div class="zoom"><button id="out" aria-label="Thu nhỏ">−</button><button id="reset">100%</button><button id="in" aria-label="Phóng to">+</button></div></div></section>
      <section class="card" id="props"></section>
    </div>
    <section class="card" id="saved"></section>`;
  $$('[data-tool]').forEach((b) => {
    b.ondragstart = (e) => e.dataTransfer.setData('text/plain', b.dataset.tool);
    // bấm cũng thêm được thiết bị (dùng cho điện thoại)
    b.onclick = () => addDevice(b.dataset.tool, 15 + (topo.devices.length % 6) * 14, 55);
  });
  $('#canvas').ondragover = (e) => e.preventDefault();
  $('#canvas').ondrop = (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('text/plain');
    if (TOOLS.includes(type)) addDevice(type, ...point(e));
  };
  $('#wire').onclick = () => { linking = !linking; linkFrom = null; $('#wire').classList.toggle('on', linking); if (linking) toast('Bấm lần lượt 2 thiết bị để nối'); };
  const setZoom = (z) => { zoom = Math.min(1.5, Math.max(0.5, z)); $('#stage').style.transform = `scale(${zoom})`; $('#reset').textContent = Math.round(zoom * 100) + '%'; };
  $('#in').onclick = () => setZoom(zoom + 0.1);
  $('#out').onclick = () => setZoom(zoom - 0.1);
  $('#reset').onclick = () => setZoom(1);
  selected = topo.devices[0]?.id || null;
  draw(); drawProps(); drawSaved();
}, 'Không tải được dữ liệu tô pô mẫu');

function point(e) {
  const r = $('#stage').getBoundingClientRect();
  const clamp = (v) => Math.min(95, Math.max(5, v));
  return [clamp(((e.clientX - r.left) / r.width) * 100), clamp(((e.clientY - r.top) / r.height) * 100)];
}

function addDevice(type, x, y) {
  let n = 1;
  while (topo.devices.some((d) => d.name === type + n)) n++;
  const d = { id: 'd' + Date.now(), type, name: type + n, x, y, ip: '', mask: '' };
  topo.devices.push(d);
  selected = d.id;
  draw(); drawProps();
}

function draw() {
  const at = (id) => topo.devices.find((d) => d.id === id);
  $('#stage').innerHTML = `<svg class="wires">${topo.links.map(([a, b], i) => `<line data-link="${i}" x1="${at(a).x}%" y1="${at(a).y}%" x2="${at(b).x}%" y2="${at(b).y}%"/>`).join('')}</svg>
    ${topo.devices.map((d) => `<button class="node ${d.id === selected ? 'on' : ''}" data-node="${d.id}" style="left:${d.x}%;top:${d.y}%"><span>${icon(d.type)}</span>${esc(d.name)}</button>`).join('')}`;
  $$('[data-link]').forEach((l) => {
    l.setAttribute('tabindex', '0');
    l.setAttribute('role', 'button');
    l.setAttribute('aria-label', 'Dây nối ' + (Number(l.dataset.link) + 1) + ', nhấn Delete để xóa');
    l.onkeydown = (e) => {
      if (!['Delete', 'Enter'].includes(e.key)) return;
      e.preventDefault();
      if (confirm('Xóa dây nối này?')) { topo.links.splice(l.dataset.link, 1); draw(); }
    };
  });
  $('#count').textContent = `${topo.devices.length} thiết bị`;
  $('#hint').innerHTML = topo.devices.length ? '' : '<div class="canvas-hint"><b>Kéo thiết bị vào đây để bắt đầu</b><br>Chọn thiết bị ở khung bên trái</div>';
  $$('[data-link]').forEach((l) => (l.onclick = () => { if (confirm('Xóa dây nối này?')) { topo.links.splice(l.dataset.link, 1); draw(); } }));
  $$('[data-node]').forEach((el) => (el.onpointerdown = (e) => drag(e, el, at(el.dataset.node))));
  $$('[data-node]').forEach((el) => (el.onkeydown = (e) => {
    const step = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
    if (!step) return;
    e.preventDefault();
    const d = at(el.dataset.node);
    d.x = Math.min(95, Math.max(5, d.x + step[0]));
    d.y = Math.min(92, Math.max(8, d.y + step[1]));
    draw();
    $(`[data-node="${d.id}"]`).focus();
  }));
}

function drag(e, el, d) {
  if (linking) {
    if (linkFrom && linkFrom !== d.id) {
      if (!topo.links.some(([a, b]) => (a === linkFrom && b === d.id) || (a === d.id && b === linkFrom))) topo.links.push([linkFrom, d.id]);
      linkFrom = null;
    } else linkFrom = d.id;
    selected = d.id;
    draw(); drawProps();
    return;
  }
  selected = d.id;
  drawProps();
  $$('.node').forEach((n) => n.classList.toggle('on', n === el));
  el.setPointerCapture(e.pointerId);
  el.onpointermove = (ev) => {
    [d.x, d.y] = point(ev);
    el.style.left = d.x + '%';
    el.style.top = d.y + '%';
    $$('[data-link]').forEach((l) => {
      const [a, b] = topo.links[l.dataset.link];
      if (a === d.id) { l.setAttribute('x1', d.x + '%'); l.setAttribute('y1', d.y + '%'); }
      if (b === d.id) { l.setAttribute('x2', d.x + '%'); l.setAttribute('y2', d.y + '%'); }
    });
  };
  el.onpointerup = () => (el.onpointermove = null);
}

function drawProps() {
  const d = topo.devices.find((x) => x.id === selected);
  $('#props').innerHTML = `<div class="row between"><h3>Thuộc tính</h3>${d ? badge('info', d.name) : ''}</div>
    ${d ? `<label>Tên<input id="dname" value="${esc(d.name)}"></label>
      <div class="grid g2" style="margin:0;gap:8px"><label>IP<input id="dip" value="${esc(d.ip)}" placeholder="Nhập địa chỉ IP"></label><label>Subnet mask<input id="dmask" value="${esc(d.mask)}"></label></div>
      <button class="link danger" id="del" style="border:0">Xóa thiết bị</button>`
    : '<p class="muted">Chọn một thiết bị để xem và chỉnh sửa thuộc tính.</p>'}
    <hr><h3>Thông tin học liệu</h3>
    <label>Tên tô pô<input id="tname" value="${esc(topo.name)}" placeholder="Nhập tên tô pô"></label>
    <label>Mô tả<input id="tdesc" value="${esc(topo.description)}" placeholder="Nhập mô tả"></label>
    <button class="primary" id="publish" style="width:100%;margin-bottom:8px">Lưu làm học liệu</button>
    <button class="teal" id="draft" style="width:100%">Lưu nháp</button>`;
  if (d) {
    $('#dname').onchange = (e) => { d.name = e.target.value.trim() || d.name; draw(); drawProps(); };
    $('#dip').oninput = (e) => (d.ip = e.target.value.trim());
    $('#dmask').oninput = (e) => (d.mask = e.target.value.trim());
    $('#del').onclick = () => {
      topo.devices = topo.devices.filter((x) => x !== d);
      topo.links = topo.links.filter(([a, b]) => a !== d.id && b !== d.id);
      selected = linkFrom = null;
      draw(); drawProps();
    };
  }
  $('#tname').oninput = (e) => (topo.name = e.target.value);
  $('#tdesc').oninput = (e) => (topo.description = e.target.value);
  $('#publish').onclick = () => save('saved');
  $('#draft').onclick = () => save('draft');
}

const validIp = (ip) => /^(\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split('.').every((n) => n <= 255);

async function save(status) {
  $('#warning').innerHTML = '';
  if (!topo.name.trim()) return setError($('#tname'), 'Vui lòng nhập tên tô pô');
  setError($('#tname'), '');
  // Chỉ bắt buộc IP hợp lệ với PC, Router, Server khi lưu làm học liệu
  const missing = status === 'saved' && topo.devices.find((d) => ['PC', 'Router', 'Server'].includes(d.type) && !validIp(d.ip));
  if (missing) {
    selected = missing.id;
    draw(); drawProps();
    $(`[data-node="${missing.id}"]`).classList.add('missing');
    $('#warning').innerHTML = `<div class="alert" role="alert">${esc(missing.name)} chưa có địa chỉ IP hợp lệ</div>`;
    return;
  }
  const body = { ...topo, status, date: new Date().toLocaleDateString('en-CA') };
  try {
    const result = topo.id ? await api.update('topologies/' + topo.id, body) : await api.create('topologies', body);
    topo.id = result.id;
    const i = saved.findIndex((t) => t.id == result.id);
    if (i < 0) saved.push(result); else saved[i] = result;
    drawSaved();
    toast(status === 'saved' ? 'Đã lưu làm học liệu' : 'Đã lưu nháp');
  } catch { toast('Không lưu được, hãy thử lại.'); }
}

function drawSaved() {
  $('#saved').innerHTML = `<div class="row between"><div><h3>Tô pô mẫu đã lưu</h3><small>Các sơ đồ đã tạo cho học phần CSE122</small></div>
      <div class="row"><small>${saved.length} tô pô</small><button id="fresh">Tạo mới</button></div></div>
    ${saved.length ? `<div class="table-wrap"><table><tbody>${saved.map((t) => `<tr><td><b>${esc(t.name)}</b></td><td>${badge(...(TOPO_STATUS[t.status] || ['', t.status || 'Không rõ']))}</td><td>${date(t.date)}</td>
      <td><button class="link" data-edit="${t.id}">Sửa</button><button class="link gray" data-archive="${t.id}">Lưu trữ</button></td></tr>`).join('')}</tbody></table></div>`
    : emptyBox('Chưa có tô pô mẫu nào', 'Sơ đồ đã lưu sẽ xuất hiện ở đây.')}`;
  const open = (t) => { topo = t; selected = null; linkFrom = null; $('#warning').innerHTML = ''; draw(); drawProps(); };
  $('#fresh').onclick = () => open(blank());
  $$('[data-edit]').forEach((b) => (b.onclick = () => open(copy(saved.find((t) => t.id == b.dataset.edit)))));
  $$('[data-archive]').forEach((b) => (b.onclick = async () => {
    try {
      const t = await api.update('topologies/' + b.dataset.archive, { status: 'archived' });
      saved[saved.findIndex((x) => x.id == t.id)] = t;
      if (topo.id == t.id) topo.status = t.status;
      drawSaved();
    } catch { toast('Không lưu được, hãy thử lại.'); }
  }));
}
