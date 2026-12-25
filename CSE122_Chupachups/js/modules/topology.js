/* NetWiz – topology-editor.js */
(() => {
  const $ = id => document.getElementById(id);
  const TYPES = ['PC', 'Laptop', 'Switch', 'Router', 'Server', 'Hub'];
  const labId = new URLSearchParams(location.search).get('lab') || 'lab-03';

  const service = {
    load: () => window.api.getTopology(labId),
    save: (data, draft) => window.api.saveTopology(labId, data, { draft })
  };

  const notify = (type, title, message) => {
    if (window.NetWizUI && typeof window.NetWizUI.showToast === 'function') {
      window.NetWizUI.showToast(type, title, message);
    }
  };

  const PORTS = ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2'];
  const icon = type => `../../assets/icons/${type.toLowerCase()}.svg`;
  const short = p => p.replace('GigabitEthernet', 'Gi');
  const addresses = n => n.type === 'Router' ? Object.entries(n.ifs || {}).map(([port, v]) => ({ port, ...v })) : [{ ip: n.ip, mask: n.mask }];
  const prefix = mask => mask.split('.').map(o => (+o).toString(2)).join('').replace(/0/g, '').length;
  const network = (ip, mask) => ip.split('.').map((o, i) => o & mask.split('.')[i]).join('.') + '/' + prefix(mask);

  let zoom = 1;
  let state = { nodes: [], links: [] }, history = [], selected = null, from = null, mode = 'select', drag = null;

  const find = id => state.nodes.find(n => n.id === id);
  const status = text => { $('status').textContent = text; };
  const snapshot = () => { history.push(JSON.stringify(state)); };
  const changed = () => { status('Chưa lưu'); $('results').replaceChildren(); };

  function el(tag, attrs, text) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text) e.textContent = text;
    return e;
  }

  function render(focusId) {
    const svg = $('canvas');
    svg.replaceChildren();
    state.links.forEach(([a, b]) => {
      const p = find(a), q = find(b);
      if (p && q) svg.append(el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y }));
    });
    state.nodes.forEach(n => {
      const g = el('g', {
        class: 'node' + (n.id === selected ? ' sel' : ''),
        transform: `translate(${n.x} ${n.y})`,
        tabindex: 0,
        role: 'button',
        'data-id': n.id,
        'aria-label': `${n.type} ${n.name} ${n.ip}`
      });
      g.append(
        el('rect', { x: -28, y: -28, width: 56, height: 56, rx: 10 }),
        el('image', { href: icon(n.type), x: -13, y: -13, width: 26, height: 26 }),
        el('text', { y: 44 }, n.name),
        el('text', { y: 58 }, n.type === 'Router' ? '' : n.ip)
      );
      svg.append(g);
      if (n.id === focusId) g.focus();
    });
    state.links.forEach(([a, b, ports = {}]) => Object.entries(ports).forEach(([id, port]) => {
      const r = find(id), o = find(id === a ? b : a), v = r?.ifs?.[port];
      if (!r || !o) return;
      svg.append(el('text', {
        class: 'port',
        x: r.x + (o.x - r.x) * 0.45,
        y: r.y + (o.y - r.y) * 0.45
      }, short(port) + (v?.ip ? ` · ${v.ip}/${prefix(v.mask)}` : '')));
    }));

    const router = find(selected)?.type === 'Router' ? find(selected) : null;
    $('routing').hidden = !router;
    if (router) {
      $('routing').querySelector('pre').textContent = addresses(router).filter(v => v.ip)
        .map(v => `C  ${network(v.ip, v.mask)} → ${short(v.port)}`).join('\n') || 'Chưa có interface nào được cấu hình';
    }
    $('empty').hidden = state.nodes.length > 0;
    $('count').textContent = `${state.nodes.length} thiết bị`;
    $('undo').disabled = !history.length;
    $('remove').disabled = !selected;
  }

  function select(id) {
    selected = id;
    const n = find(id), form = $('props');
    form.hidden = !n;
    $('noSelection').hidden = !!n;
    $('formError').hidden = true;
    if (!n) return;
    form.elements.name.value = n.name;
    $('portField').hidden = n.type !== 'Router';
    form.elements.port.value = PORTS[0];
    fillAddress();
  }

  function fillAddress() {
    const f = $('props').elements, n = find(selected);
    const v = n.type === 'Router' ? n.ifs?.[f.port.value] : n;
    f.ip.value = v?.ip ?? '';
    f.mask.value = v?.mask ?? '';
  }

  function add(type, x, y) {
    snapshot();
    let i = 1;
    while (state.nodes.some(n => n.name === type + i)) i++;
    const c = state.nodes.length;
    const node = {
      id: crypto.randomUUID(),
      type,
      name: type + i,
      ip: '',
      mask: '',
      ifs: {},
      x: x ?? 70 + (c % 5) * 120,
      y: y ?? 60 + (Math.floor(c / 5) % 5) * 110
    };
    state.nodes.push(node);
    changed(); select(node.id); render(node.id);
    notify('success', 'Đã thêm thiết bị', `Đã thêm ${node.name} vào sơ đồ.`);
  }

  function activate(id) {
    if (mode === 'cable' && from && from !== id) {
      const exists = state.links.some(l => l.includes(from) && l.includes(id));
      const ports = {};
      let full = '';
      [from, id].filter(x => find(x).type === 'Router').forEach(x => {
        const port = PORTS.find(p => !state.links.some(l => l[2]?.[x] === p));
        if (port) ports[x] = port; else full = find(x).name;
      });
      if (full) {
        status(`${full} đã hết cổng`);
        notify('error', 'Không thể nối cáp', `${full} đã hết cổng trống.`);
      } else if (!exists) {
        snapshot();
        state.links.push([from, id, ports]);
        changed();
        notify('success', 'Đã nối cáp', 'Liên kết mới đã được tạo.');
      }
      from = null;
    } else if (mode === 'cable') {
      from = id;
      notify('info', 'Chọn thiết bị đích', 'Bấm vào thiết bị thứ 2 để hoàn tất nối cáp.');
    }
    select(id); render(id);
  }

  function remove() {
    if (!selected) return;
    snapshot();
    state.nodes = state.nodes.filter(n => n.id !== selected);
    state.links = state.links.filter(l => !l.includes(selected));
    from = null;
    changed(); select(null); render();
    notify('info', 'Đã xoá thiết bị', 'Bấm Hoàn tác nếu cần khôi phục.');
  }

  const octets = s => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every(o => +o <= 255);
  const validMask = s => octets(s) && /^1*0*$/.test(s.split('.').map(o => (+o).toString(2).padStart(8, '0')).join(''));

  function problems() {
    const out = [], ips = {};
    state.nodes.forEach(n => {
      const set = addresses(n).filter(v => v.ip);
      if (!['Switch', 'Hub'].includes(n.type) && !set.length) out.push(`${n.name} chưa cấu hình IP`);
      set.forEach(v => (ips[v.ip] ||= []).push(v.port ? `${n.name} ${short(v.port)}` : n.name));
      if (!state.links.some(l => l.includes(n.id))) out.push(`${n.name} chưa được nối cáp`);
    });
    Object.entries(ips).filter(([, v]) => v.length > 1).forEach(([ip, v]) => out.push(`${v.join(', ')} trùng địa chỉ ${ip}`));
    return out;
  }

  function showResults() {
    const list = state.nodes.length ? problems() : ['Sơ đồ chưa có thiết bị'];
    $('results').replaceChildren(...(list.length ? list : ['Sơ đồ hợp lệ']).map(t => {
      const li = document.createElement('li');
      li.textContent = t;
      if (!list.length) li.className = 'ok';
      return li;
    }));
    if (list.length) notify('error', `Phát hiện ${list.length} vấn đề`, 'Xem chi tiết ở bảng thuộc tính.');
    else notify('success', 'Kiểm tra hoàn tất', 'Sơ đồ hợp lệ.');
  }

  async function save(draft) {
    if (!draft && (!state.nodes.length || problems().length)) { showResults(); return; }
    const sent = JSON.stringify(state);
    status('Đang lưu…');
    $('save').disabled = $('draft').disabled = true;
    try {
      await service.save(JSON.parse(sent), draft);
      const text = sent !== JSON.stringify(state) ? 'Chưa lưu' : draft ? 'Đã lưu nháp' : 'Đã lưu';
      status(text);
      notify(draft ? 'info' : 'success', text, draft ? 'Sơ đồ đã được lưu tạm.' : 'Sơ đồ đã được lưu thành công.');
    } catch {
      status('Lưu thất bại, hãy thử lại');
      notify('error', 'Lưu thất bại', 'Vui lòng thử lại.');
    }
    $('save').disabled = $('draft').disabled = false;
  }

  async function load() {
    $('loading').hidden = false;
    $('loadError').hidden = $('editor').hidden = true;
    ['undo', 'draft', 'save', 'check'].forEach(id => { $(id).disabled = true; });
    try {
      const data = await service.load();
      state = { nodes: data?.nodes ?? [], links: data?.links ?? [] };
      $('labName').textContent = data?.name ?? '';
      history = [];
      $('editor').hidden = false;
      ['draft', 'save', 'check'].forEach(id => { $(id).disabled = false; });
      render();
    } catch (e) {
      console.error(e);
      $('loadError').hidden = false;
    }
    $('loading').hidden = true;
  }

  const point = e => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('canvas').getScreenCTM().inverse());
    return { x: Math.min(600, Math.max(40, p.x)), y: Math.min(550, Math.max(30, p.y)) };
  };

  TYPES.forEach(type => {
    const b = document.createElement('button');
    const img = new Image(16, 16);
    img.src = icon(type);
    img.alt = '';
    b.append(img, type);
    b.draggable = true;
    b.onclick = () => add(type);
    b.ondragstart = e => e.dataTransfer.setData('text/plain', type);
    $('palette').append(b);
  });

  const svg = $('canvas');
  svg.ondragover = e => e.preventDefault();
  svg.ondrop = e => {
    e.preventDefault();
    const type = e.dataTransfer.getData('text/plain');
    if (TYPES.includes(type)) { const p = point(e); add(type, p.x, p.y); }
  };
  svg.onpointerdown = e => {
    const id = e.target.closest('.node')?.dataset.id;
    if (!id) return;
    e.preventDefault();
    activate(id);
    if (mode === 'select') {
      drag = { id, before: JSON.stringify(state), moved: false };
      svg.setPointerCapture(e.pointerId);
    }
  };
  svg.onpointermove = e => {
    if (!drag) return;
    Object.assign(find(drag.id), point(e));
    drag.moved = true;
    render();
  };
  svg.onpointerup = svg.onpointercancel = () => {
    if (drag?.moved) { history.push(drag.before); changed(); render(drag.id); }
    drag = null;
  };
  svg.onkeydown = e => {
    const id = e.target.dataset.id;
    if (!id) return;
    const step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (e.key === 'Enter' || e.key === ' ') activate(id);
    else if (e.key === 'Delete') { selected = id; remove(); }
    else if (step) { snapshot(); const n = find(id); n.x += step[0]; n.y += step[1]; changed(); render(id); }
    else return;
    e.preventDefault();
  };

  document.querySelectorAll('[data-mode]').forEach(b => {
    b.onclick = () => {
      mode = b.dataset.mode; from = null;
      document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b));
    };
  });

  $('props').onsubmit = e => {
    e.preventDefault();
    const f = e.target.elements, name = f.name.value.trim(), ip = f.ip.value.trim(), mask = f.mask.value.trim();
    let error = '';
    if (!name) error = 'Tên thiết bị không được để trống';
    else if (state.nodes.some(n => n.id !== selected && n.name === name)) error = 'Tên thiết bị đã tồn tại';
    else if (ip && !octets(ip)) error = 'Địa chỉ IP không hợp lệ';
    else if ((ip || mask) && !validMask(mask)) error = 'Subnet mask không hợp lệ';
    $('formError').textContent = error;
    $('formError').hidden = !error;
    if (error) return;
    snapshot();
    const n = find(selected);
    n.name = name;
    if (n.type === 'Router') (n.ifs ||= {})[f.port.value] = { ip, mask };
    else Object.assign(n, { ip, mask });
    changed(); render();
    notify('success', 'Đã cập nhật', `Đã lưu cấu hình cho ${name}.`);
  };

  PORTS.forEach(p => $('props').elements.port.append(new Option(p)));
  $('props').elements.port.onchange = fillAddress;

  const setZoom = step => {
    zoom = Math.min(2, Math.max(0.5, zoom + step));
    svg.style.width = `${zoom * 100}%`;
    $('zoom').textContent = `${Math.round(zoom * 100)}%`;
  };
  $('zoomOut').onclick = () => setZoom(-0.25);
  $('zoomIn').onclick = () => setZoom(0.25);

  $('undo').onclick = () => {
    if (!history.length) return;
    state = JSON.parse(history.pop());
    from = null;
    changed(); select(null); render();
    notify('info', 'Đã hoàn tác', 'Đã khôi phục thao tác trước đó.');
  };
  $('remove').onclick = remove;
  $('check').onclick = showResults;
  $('draft').onclick = () => save(true);
  $('save').onclick = () => save(false);
  $('retry').onclick = load;

  load();
})();
