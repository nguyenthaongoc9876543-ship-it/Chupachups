/* NetWiz – topology-editor.js (Chạy độc lập với mock data, localStorage & icon SVG nội tuyến) */
(() => {
  const $ = id => document.getElementById(id);
  const TYPES = ['PC', 'Laptop', 'Switch', 'Router', 'Server', 'Hub'];
  const labId = new URLSearchParams(location.search).get('lab') || 'lab-03';
  const userId = () => {
    const id = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id;
    return !id || id === 'u-demo-sv' ? 'u4' : id;
  };
  const storageKey = () => `topology_${userId()}` + (labId === 'lab-03' ? '' : `_${labId}`);
  // Bản lưu theo key cũ chỉ được nhận lại khi ghi rõ đúng chủ sở hữu
  const readLocal = () => {
    const own = JSON.parse(localStorage.getItem(storageKey()) || 'null');
    if (own) return own;
    const old = JSON.parse(localStorage.getItem(`netwiz-topology-${labId}`) || 'null');
    return old && old.ownerId === userId() ? old : null;
  };

  /* ---------- Dữ liệu sơ đồ mẫu Lab 03 ---------- */
  const DEFAULT_TOPOLOGY = {
    name: 'Lab 03 - Mạng văn phòng 2 VLAN',
    nodes: [],
    links: []
  };

  /* ---------- Toast dự phòng khi không có ui.js ---------- */
  const ensureToastStack = () => {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      document.body.append(stack);
    }
    return stack;
  };
  const notify = (type, title, message) => {
    if (window.NetWizUI && typeof window.NetWizUI.showToast === 'function') {
      window.NetWizUI.showToast(type, title, message);
      return;
    }
    const stack = ensureToastStack();
    const toast = document.createElement('div');
    toast.className = `toast toast--${type} is-visible`;
    const iconText = type === 'success' ? '✓' : type === 'error' ? '!' : 'i';
    toast.innerHTML = `<span class="toast__icon">${iconText}</span><div class="toast__content"><div class="toast__title">${title}</div><div class="toast__message">${message}</div></div><button class="toast__close" type="button" aria-label="Đóng">×</button>`;
    toast.querySelector('.toast__close').onclick = () => toast.remove();
    stack.append(toast);
    setTimeout(() => toast.remove(), 3200);
  };

  // Lưu vào bảng topologies dùng chung (giảng viên đọc được) và giữ bản cục bộ cho trang mô phỏng
  const me = userId;
  const recordId = () => `t-${labId}-${me()}`;
  const SX = 600 / 680, SY = 400 / 580; // khung sinh viên 680×580 → khung giảng viên 600×400

  const toShared = data => ({
    title: data.name, labId,
    nodes: data.nodes.map(n => ({ ...n, type: n.type.toLowerCase(), x: Math.round(n.x * SX), y: Math.round(n.y * SY) })),
    links: data.links.map(([from, to, ports], i) => ({ id: 'k' + (i + 1), from, to, ports: ports || {} }))
  });
  const fromShared = t => ({
    name: t.title,
    nodes: (t.nodes || []).map(n => ({ ...n, type: TYPES.find(x => x.toLowerCase() === n.type.toLowerCase()) || n.type, ifs: n.ifs || {}, x: n.x / SX, y: n.y / SY })),
    links: (t.links || []).map(l => [l.from, l.to, l.ports || {}])
  });
  const findRecord = async () => {
    NetWizAPI.config.dbUrl = '../../db.json';
    await NetWizAPI.init();
    return (await NetWizAPI.list('topologies')).find(t => t.id === recordId());
  };

  const service = {
    load: async () => {
      const record = await findRecord();
      const local = readLocal();
      const data = record ? fromShared(record) : local || structuredClone(DEFAULT_TOPOLOGY);
      if (record) localStorage.setItem(storageKey(), JSON.stringify({ ...data, ownerId: me() }));
      return data;
    },
    save: async (data, draft) => {
      const full = { ...data, name: $('labName').textContent };
      const body = { ...toShared(full), status: draft ? 'draft' : 'saved', updatedAt: new Date().toISOString() };
      if (await findRecord()) await NetWizAPI.update('topologies', recordId(), body);
      else await NetWizAPI.create('topologies', { id: recordId(), type: 'student', ownerId: me(), description: 'Bài làm của sinh viên', createdAt: body.updatedAt, ...body });
      localStorage.setItem(storageKey(), JSON.stringify({ ...full, ownerId: me() }));
    }
  };

  const PORTS = ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2'];
  const short = p => p.replace('GigabitEthernet', 'Gi');
  const addresses = n => n.type === 'Router' ? Object.entries(n.ifs || {}).map(([port, v]) => ({ port, ...v })) : [{ ip: n.ip, mask: n.mask }];
  const prefix = mask => mask ? mask.split('.').map(o => (+o).toString(2)).join('').replace(/0/g, '').length : 0;
  const network = (ip, mask) => ip.split('.').map((o, i) => o & mask.split('.')[i]).join('.') + '/' + prefix(mask);

  let zoom = 1;
  let state = { nodes: [], links: [] }, history = [], selected = null, from = null, mode = 'select', drag = null;

  const find = id => state.nodes.find(n => n.id === id);
  const status = text => { $('status').textContent = text; };
  const snapshot = () => { history.push(JSON.stringify(state)); };
  const changed = () => { status('Chưa lưu'); $('results').replaceChildren(); };

  function el(tag, attrs = {}, text) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    return e;
  }

  /* Icon SVG nội tuyến cho thiết bị (không phụ thuộc ../../assets/icons/*.svg) */
  function appendDeviceIcon(parent, type, stroke = '#0f172a') {
    if (type === 'PC') {
      parent.append(
        el('rect', { x: -11, y: -9, width: 22, height: 14, rx: 2, fill: 'none', stroke, 'stroke-width': '1.8' }),
        el('line', { x1: -6, y1: 9, x2: 6, y2: 9, stroke, 'stroke-width': '1.8' }),
        el('line', { x1: 0, y1: 5, x2: 0, y2: 9, stroke, 'stroke-width': '1.8' })
      );
    } else if (type === 'Laptop') {
      parent.append(
        el('rect', { x: -10, y: -8, width: 20, height: 13, rx: 2, fill: 'none', stroke, 'stroke-width': '1.8' }),
        el('line', { x1: -13, y1: 7, x2: 13, y2: 7, stroke, 'stroke-width': '2' })
      );
    } else if (type === 'Switch' || type === 'Hub') {
      parent.append(el('rect', { x: -13, y: -6, width: 26, height: 12, rx: 2, fill: 'none', stroke, 'stroke-width': '1.8' }));
      [-7, -2, 3, 8].forEach(cx => {
        parent.append(el('circle', { cx, cy: 0, r: 1.4, fill: type === 'Switch' ? '#2563eb' : '#f59e0b' }));
      });
    } else if (type === 'Router') {
      parent.append(
        el('circle', { cx: 0, cy: 0, r: 11, fill: 'none', stroke, 'stroke-width': '1.8' }),
        el('line', { x1: -6, y1: -6, x2: 6, y2: 6, stroke, 'stroke-width': '1.6' }),
        el('line', { x1: 6, y1: -6, x2: -6, y2: 6, stroke, 'stroke-width': '1.6' })
      );
    } else {
      parent.append(
        el('rect', { x: -9, y: -11, width: 18, height: 22, rx: 2, fill: 'none', stroke, 'stroke-width': '1.8' }),
        el('line', { x1: -5, y1: -5, x2: 5, y2: -5, stroke: '#2563eb', 'stroke-width': '1.6' }),
        el('line', { x1: -5, y1: 0, x2: 5, y2: 0, stroke, 'stroke-width': '1.6' }),
        el('circle', { cx: 0, cy: 6, r: 1.5, fill: '#16a34a' })
      );
    }
  }

  function makeMiniIcon(type) {
    const s = el('svg', { viewBox: '-16 -16 32 32', width: 20, height: 20 });
    appendDeviceIcon(s, type, '#1e293b');
    return s;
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
      g.append(el('rect', { x: -28, y: -28, width: 56, height: 56, rx: 10 }));
      appendDeviceIcon(g, n.type, n.id === selected ? '#2563eb' : '#0f172a');
      g.append(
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
        y: r.y + (o.y - r.y) * 0.45 - 8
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
      id: (crypto.randomUUID ? crypto.randomUUID() : 'n-' + Date.now() + '-' + Math.random().toString(16).slice(2)),
      type,
      name: type + i,
      ip: '',
      mask: '',
      ifs: {},
      x: x ?? 70 + (c % 5) * 120,
      y: y ?? 80 + (Math.floor(c / 5) % 5) * 110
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
      $('labName').textContent = data?.name ?? DEFAULT_TOPOLOGY.name;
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
    return { x: Math.min(620, Math.max(40, p.x)), y: Math.min(540, Math.max(40, p.y)) };
  };

  TYPES.forEach(type => {
    const b = document.createElement('button');
    b.append(makeMiniIcon(type), type);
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
  // Điện thoại: chạm vào thiết bị để kéo, chạm vùng trống để cuộn khung vẽ
  svg.addEventListener('touchstart', e => { if (e.target.closest('.node')) e.preventDefault(); }, { passive: false });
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
