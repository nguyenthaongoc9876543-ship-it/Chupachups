/* NetWiz – topology.js: mã riêng của trang topology-editor.html (đã rút gọn) */
let nodes = [
  { id: 'n1', label: 'PC-1', type: 'PC', x: 100, y: 210, ip: '192.168.1.10', mask: '255.255.255.0', gw: '192.168.1.1', status: 'UP', mac: 'AA:BB:CC:01:10:01' },
  { id: 'n2', label: 'Switch-1', type: 'Switch', x: 280, y: 120, ip: '192.168.1.2', mask: '255.255.255.0', gw: '192.168.1.1', status: 'UP', mac: 'AA:BB:CC:02:20:02' },
  { id: 'n3', label: 'Router-1', type: 'Router', x: 460, y: 210, ip: '192.168.1.1', mask: '255.255.255.0', gw: '10.0.0.1', status: 'UP', mac: 'AA:BB:CC:03:30:03' },
  { id: 'n4', label: 'Server-1', type: 'Server', x: 640, y: 140, ip: '10.0.0.100', mask: '255.255.255.0', gw: '10.0.0.1', status: 'UP', mac: 'AA:BB:CC:04:40:04' }
];
let links = [
  { id: 'l1', from: 'n1', to: 'n2' },
  { id: 'l2', from: 'n2', to: 'n3' },
  { id: 'l3', from: 'n3', to: 'n4' }
];
let selectedNodeId = 'n1';
let linkMode = false;
let linkSourceId = null;
let nodeCounter = 5;

const KEY = 'netwiz_topology';
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (Array.isArray(saved?.nodes) && saved.nodes.length && Array.isArray(saved.links)) {
    nodes = saved.nodes;
    links = saved.links;
    nodeCounter = saved.nodeCounter || nodes.length + 1;
    selectedNodeId = nodes[0].id;
  }
} catch (e) { console.warn('Không đọc được tô pô đã lưu', e); }

function persist() {
  const isValid = nodes.every(n => (['Switch', 'Hub'].includes(n.type) || n.ip.trim()) && n.status !== 'DOWN');
  try {
    localStorage.setItem(KEY, JSON.stringify({ nodes, links, nodeCounter, isValid, validatedAt: new Date().toISOString() }));
  } catch (e) { console.warn('Không lưu được tô pô', e); }
}

function switchView(view) {
  if (view === 'topology') return toggleSidebar(false);
  persist();
  location.href = './packet-sim.html';
}

function getDeviceIcon(type) {
  if (type === 'PC' || type === 'Laptop') return `<svg class="w-6 h-6 text-netwiz-blue" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>`;
  if (type === 'Switch' || type === 'Hub') return `<svg class="w-6 h-6 text-amber-500" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 12h.01M10 12h.01M14 12h.01M18 12h.01"/></svg>`;
  if (type === 'Router') return `<svg class="w-6 h-6 text-netwiz-purple" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12h8m-4-4v8"/></svg>`;
  return `<svg class="w-6 h-6 text-netwiz-green" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/></svg>`;
}

function getDeviceBadgeBg(type) {
  if (type === 'PC') return 'bg-blue-50 dark:bg-blue-900/30';
  if (type === 'Switch' || type === 'Hub') return 'bg-amber-50 dark:bg-amber-900/30';
  if (type === 'Router') return 'bg-purple-50 dark:bg-purple-900/30';
  return 'bg-emerald-50 dark:bg-emerald-900/30';
}

function showView() {
  document.getElementById('view-topology')?.classList.remove('hidden');
  document.getElementById('view-packet')?.classList.add('hidden');
  const headerTitle = document.getElementById('header-title');
  if (headerTitle) headerTitle.textContent = 'Thiết kế tô pô';
  renderTopology();
  toggleSidebar(false);
}

function toggleSidebar(force) {
  const sb = document.getElementById('sidebar');
  const bd = document.getElementById('sidebar-backdrop');
  if (!sb || !bd) return;
  const next = typeof force === 'boolean' ? force : sb.classList.contains('-translate-x-full');
  sb.classList.toggle('-translate-x-full', !next);
  bd.classList.toggle('hidden', !next);
}

function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem('netwiz_theme', dark ? 'dark' : 'light'); } catch (e) {}
  renderTopology();
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const colors = {
    success: 'bg-emerald-600 text-white',
    info: 'bg-slate-900 dark:bg-blue-600 text-white',
    warn: 'bg-amber-500 text-white'
  };
  const el = document.createElement('div');
  el.className = `px-4 py-3 rounded-xl shadow-lg text-[13px] font-semibold flex items-center gap-2 transition-all duration-300 translate-y-2 opacity-0 ${colors[type] || colors.info}`;
  el.innerHTML = `<span>${msg}</span>`;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.remove('translate-y-2', 'opacity-0'));
  setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

// --- Topology Editor Rendering & Interaction ---
function renderTopology() {
  const svg = document.getElementById('topology-svg');
  const nodeLayer = document.getElementById('topology-nodes');
  if (!svg || !nodeLayer) return;
  persist();

  document.getElementById('kpi-nodes').textContent = nodes.length;
  document.getElementById('kpi-links').textContent = links.length;
  const errCount = nodes.filter(n => (!['Switch', 'Hub'].includes(n.type) && !n.ip.trim()) || n.status === 'DOWN').length;
  document.getElementById('kpi-errors').textContent = errCount;
  document.getElementById('kpi-error-badge').textContent = errCount === 0 ? 'Cấu hình IP hợp lệ' : `${errCount} thiết bị cần kiểm tra`;

  const isDark = document.documentElement.classList.contains('dark');
  svg.innerHTML = links.map(l => {
    const a = nodes.find(n => n.id === l.from);
    const b = nodes.find(n => n.id === l.to);
    if (!a || !b) return '';
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${isDark ? '#475569' : '#94A3B8'}" stroke-width="3" stroke-linecap="round" class="link-line" />`;
  }).join('');

  nodeLayer.innerHTML = '';
  nodes.forEach(n => {
    const el = document.createElement('div');
    el.className = `node-card absolute -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-800 border-2 ${n.id === selectedNodeId ? 'selected' : 'border-slate-200 dark:border-slate-700'} ${linkSourceId === n.id ? 'ring-4 ring-amber-400/50' : ''} rounded-2xl px-3 py-2.5 flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing shadow-soft min-w-[96px]`;
    el.style.left = `${n.x}px`;
    el.style.top = `${n.y}px`;
    el.innerHTML = `
      <div class="w-10 h-10 rounded-xl ${getDeviceBadgeBg(n.type)} flex items-center justify-center relative">
        ${getDeviceIcon(n.type)}
        <span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-800 ${n.status === 'UP' ? 'bg-emerald-500' : 'bg-red-500'}"></span>
      </div>
      <span class="text-[12px] font-bold text-slate-800 dark:text-slate-100 leading-tight">${n.label}</span>
      <span class="text-[10px] font-mono text-slate-500 dark:text-slate-400">${n.ip}</span>
    `;
    el.addEventListener('pointerdown', (e) => handleNodePointerDown(e, n));
    nodeLayer.appendChild(el);
  });

  syncInspector();
}

function handleNodePointerDown(e, node) {
  e.stopPropagation();
  if (linkMode) {
    if (!linkSourceId) {
      linkSourceId = node.id;
      document.getElementById('canvas-hint').textContent = `Đã chọn nguồn: ${node.label}. Hãy nhấn vào thiết bị đích để nối cáp.`;
      renderTopology();
    } else if (linkSourceId !== node.id) {
      const exists = links.some(l => (l.from === linkSourceId && l.to === node.id) || (l.from === node.id && l.to === linkSourceId));
      if (!exists) {
        links.push({ id: 'l' + Date.now(), from: linkSourceId, to: node.id });
        showToast(`Đã nối cáp thành công tới ${node.label}.`, 'success');
      } else {
        showToast('Kết nối này đã tồn tại.', 'warn');
      }
      linkSourceId = null;
      linkMode = false;
      updateLinkButtonUI();
      renderTopology();
    }
    return;
  }

  selectedNodeId = node.id;
  renderTopology();
  const startX = e.clientX, startY = e.clientY, origX = node.x, origY = node.y;
  function onMove(ev) {
    node.x = origX + (ev.clientX - startX) / view.s;
    node.y = origY + (ev.clientY - startY) / view.s;
    renderTopology();
  }
  function onUp() {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}

function addNode(type) {
  const id = 'n' + nodeCounter++;
  const x = Math.round((board.clientWidth * (0.25 + Math.random() * 0.5) - view.x) / view.s);
  const y = Math.round((board.clientHeight * (0.25 + Math.random() * 0.5) - view.y) / view.s);
  const ipLast = 10 + nodeCounter;
  const newNode = {
    id, label: `${type}-${nodeCounter - 1}`, type, x, y,
    ip: type === 'Hub' ? '' : `192.168.1.${ipLast}`,
    mask: type === 'Hub' ? '' : '255.255.255.0',
    gw: type === 'Hub' ? '' : '192.168.1.1',
    status: 'UP',
    mac: `AA:BB:CC:0${nodeCounter % 9}:${ipLast}:FF`
  };
  nodes.push(newNode);
  selectedNodeId = id;
  renderTopology();
  showToast(`Đã thêm ${newNode.label} vào sơ đồ.`, 'success');
}

function toggleLinkMode() {
  linkMode = !linkMode;
  linkSourceId = null;
  updateLinkButtonUI();
  renderTopology();
}

function updateLinkButtonUI() {
  const btn = document.getElementById('btn-link-mode');
  const hint = document.getElementById('canvas-hint');
  if (linkMode) {
    btn.className = 'w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-netwiz-blue text-white text-[13px] font-semibold shadow-pill transition';
    hint.textContent = 'Chế độ Nối cáp: Nhấn chọn thiết bị thứ nhất.';
  } else {
    btn.className = 'w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition';
    hint.textContent = 'Kéo thiết bị để sắp xếp · Nhấn vào thiết bị để chỉnh sửa IP';
  }
}

function deleteSelectedNode() {
  if (!selectedNodeId || nodes.length <= 1) return showToast('Cần giữ lại ít nhất 1 thiết bị trên sơ đồ.', 'warn');
  nodes = nodes.filter(n => n.id !== selectedNodeId);
  links = links.filter(l => l.from !== selectedNodeId && l.to !== selectedNodeId);
  selectedNodeId = nodes[0]?.id || null;
  renderTopology();
  showToast('Đã xóa thiết bị và các dây nối liên quan.', 'info');
}

function syncInspector() {
  const node = nodes.find(n => n.id === selectedNodeId);
  if (!node) return;
  document.getElementById('insp-type-badge').textContent = node.type;
  document.getElementById('insp-name').value = node.label;
  document.getElementById('insp-ip').value = node.ip;
  document.getElementById('insp-mask').value = node.mask;
  document.getElementById('insp-gw').value = node.gw;
  document.getElementById('insp-status').value = node.status;
}

function updateSelectedNode(field, value) {
  const node = nodes.find(n => n.id === selectedNodeId);
  if (!node) return;
  node[field] = value;
  renderTopology();
}

function validateAndSave() {
  const errCount = findIssues().length;
  showToast(
    errCount > 0 ? `Phát hiện ${errCount} lỗi cấu hình, xem mục Kiểm tra bài lab.` : 'Đã lưu sơ đồ tô pô & cấu hình hoàn toàn hợp lệ!',
    errCount > 0 ? 'warn' : 'success'
  );
}

function exportTopologyJSON() {
  const ta = document.createElement('textarea');
  ta.value = JSON.stringify({ nodes, links }, null, 2);
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  showToast('Đã sao chép cấu trúc JSON của tô pô vào clipboard!', 'success');
}

window.addEventListener('load', showView);

// --- Kéo và phóng to / thu nhỏ không gian sơ đồ ---
const view = { x: 0, y: 0, s: 1 };
const board = document.getElementById('topology-canvas').closest('.dot-canvas');
const world = document.createElement('div');
world.className = 'pz-world';
world.append(...board.children);
board.append(world);
board.classList.add('pz-canvas');

const apply = () => { world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`; };
function zoomAt(factor, cx = board.clientWidth / 2, cy = board.clientHeight / 2) {
  const s = Math.min(2.5, Math.max(0.3, view.s * factor));
  view.x = cx - (cx - view.x) * s / view.s;
  view.y = cy - (cy - view.y) * s / view.s;
  view.s = s;
  apply();
}
function fitView() {
  if (!nodes.length || !board.clientWidth) return;
  const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
  const x0 = Math.min(...xs) - 70, x1 = Math.max(...xs) + 70, y0 = Math.min(...ys) - 80, y1 = Math.max(...ys) + 70;
  view.s = Math.min(1, board.clientWidth / (x1 - x0), board.clientHeight / (y1 - y0));
  view.x = (board.clientWidth - (x0 + x1) * view.s) / 2;
  view.y = (board.clientHeight - (y0 + y1) * view.s) / 2;
  apply();
}

const tools = document.createElement('div');
tools.className = 'pz-tools';
[['−', 'Thu nhỏ', () => zoomAt(0.8)], ['+', 'Phóng to', () => zoomAt(1.25)], ['Vừa khung', 'Hiện toàn bộ sơ đồ', fitView]].forEach(([text, title, fn]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = text; b.title = title; b.onclick = fn;
  tools.append(b);
});
board.append(tools);

board.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const r = board.getBoundingClientRect();
  zoomAt(Math.exp(-Math.max(-25, Math.min(25, e.deltaY)) * 0.01), e.clientX - r.left, e.clientY - r.top);
}, { passive: false });

const fingers = new Map();
board.addEventListener('pointerdown', e => {
  if (e.target.closest('.pz-tools, .node-card')) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  board.setPointerCapture(e.pointerId);
  board.classList.add('panning');
});
board.addEventListener('pointermove', e => {
  const old = fingers.get(e.pointerId);
  if (!old) return;
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (other) {
    const r = board.getBoundingClientRect();
    const before = Math.hypot(old.x - other.x, old.y - other.y);
    const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
    if (before) zoomAt(after / before, (e.clientX + other.x) / 2 - r.left, (e.clientY + other.y) / 2 - r.top);
  } else {
    view.x += e.clientX - old.x;
    view.y += e.clientY - old.y;
    apply();
  }
});
const release = e => { fingers.delete(e.pointerId); if (!fingers.size) board.classList.remove('panning'); };
board.addEventListener('pointerup', release);
board.addEventListener('pointercancel', release);
window.addEventListener('load', fitView);

// --- Nạp tô pô từ db.json ---
const TYPE = { pc: 'PC', laptop: 'Laptop', switch: 'Switch', hub: 'Hub', router: 'Router', server: 'Server' };
function useTopology(t) {
  nodes = t.nodes.map((n, i) => ({
    id: n.id, label: n.name, type: TYPE[n.type.toLowerCase()] || n.type, x: n.x, y: n.y,
    ip: n.ip || '', mask: n.mask || '', gw: n.gw || '', status: 'UP',
    ifaces: n.ifaces, routes: n.routes,
    mac: 'AA:BB:CC:00:00:' + (i + 1).toString(16).padStart(2, '0').toUpperCase()
  }));
  links = t.links.map(l => ({ id: l.id, from: l.from, to: l.to }));
  nodeCounter = nodes.length + 1;
  while (nodes.some(n => n.id === 'n' + nodeCounter)) nodeCounter++;
  selectedNodeId = nodes[0]?.id || null;
  showView();
  fitView();
}

window.addEventListener('load', async () => {
  if (!window.NetWizAPI || !window.NetWizData) return;
  let gitTopologies = [];
  NetWizData.status('loading', 'Đang tải dữ liệu…');
  try {
    const list = await NetWizAPI.list('topologies');
    NetWizData.status();
    gitTopologies = list.filter(t => t.type === 'template' ? t.status === 'saved' : t.ownerId === NetWizData.id && t.status !== 'archived');
    if (!list.some(t => t.type === 'template' && t.status === 'saved')) NetWizData.status('empty', 'Giảng viên chưa lưu tô pô mẫu nào.');
  } catch (e) {
    NetWizData.status('error', 'Không tải được danh sách tô pô.');
  }

  const pick = document.createElement('select');
  pick.setAttribute('aria-label', 'Mở sơ đồ từ dữ liệu repo');
  pick.style.cssText = 'max-width:180px;height:32px;background:transparent;color:inherit';
  pick.add(new Option('Mở sơ đồ…', ''));
  let previous = null;
  function fillPick() {
    pick.length = 1;
    pick.querySelectorAll('optgroup').forEach(g => g.remove());
    [['Tô pô mẫu của giảng viên', t => t.type === 'template'], ['Bài làm của bạn', t => t.type !== 'template']].forEach(([label, match]) => {
      const group = document.createElement('optgroup');
      group.label = label;
      gitTopologies.filter(match).forEach(t => group.append(new Option(t.title, t.id)));
      if (group.children.length) pick.append(group);
    });
    if (previous) pick.add(new Option('↩ Sơ đồ trước đó', 'back'));
  }
  window.addEventListener('storage', e => { if (e.key === 'netwiz_db_v4') location.reload(); });
  fillPick();
  pick.onchange = () => {
    const t = pick.value === 'back' ? previous : gitTopologies.find(x => x.id === pick.value);
    pick.value = '';
    if (!t) return;
    previous = { nodes: nodes.map(n => ({ ...n, name: n.label })), links: links.map(l => ({ ...l })) };
    fillPick();
    useTopology(t);
    showToast(`Đã mở: ${t.title || 'sơ đồ trước đó'}`, 'success');
  };
  document.querySelector('.pz-tools').prepend(pick);

  const isDemo = nodes.map(n => n.label).join() === 'PC-1,Switch-1,Router-1,Server-1';
  const mine = gitTopologies.find(t => t.type === 'student' && t.ownerId === NetWizData.id) || gitTopologies[0];
  if (isDemo && mine) useTopology(mine);
});

// --- Đặt công cụ sát khung vẽ; đưa nút lưu / mô phỏng xuống sau phần thiết kế ---
{
  const canvas = document.getElementById('topology-canvas');
  const linkBtn = document.getElementById('btn-link-mode');
  const bar = document.createElement('div');
  bar.id = 'canvas-tools';
  const deviceBtns = [...document.querySelectorAll('[onclick^="addNode("]')];
  const palette = deviceBtns[0].parentElement.parentElement;
  deviceBtns.forEach(b => { b.className += ' device-btn'; b.title = 'Thêm vào sơ đồ'; });
  const divider = document.createElement('span');
  divider.className = 'tool-divider';
  bar.append(...deviceBtns, divider, linkBtn, document.querySelector('[onclick="deleteSelectedNode()"]'));
  canvas.before(bar);
  palette.remove();

  const actions = document.querySelector('[onclick="exportTopologyJSON()"]').parentElement;
  actions.removeAttribute('class');
  actions.id = 'main-actions';
  let workspace = canvas;
  while (workspace.parentElement.id !== 'view-topology') workspace = workspace.parentElement;
  workspace.after(actions);
}

// --- Lịch sử sơ đồ ---
(() => {
  const STORE = 'netwiz_history_topology';
  const copy = v => JSON.parse(JSON.stringify(v));
  const snapshot = auto => ({ time: Date.now(), nodes: copy(nodes), links: copy(links), auto });
  const same = i => i && JSON.stringify([i.nodes, i.links]) === JSON.stringify([nodes, links]);
  const box = document.createElement('div');
  box.className = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-soft p-4 mt-5';
  box.innerHTML = '<div class="flex items-center justify-between gap-3"><h3 class="text-[14px] font-bold text-slate-900 dark:text-white">Lịch sử sơ đồ</h3><button type="button" class="text-[12px] font-semibold text-red-600">Xóa tất cả</button></div><ul class="mt-3 space-y-2 max-h-72 overflow-y-auto"></ul>';
  document.getElementById('view-topology').append(box);
  let items = (() => { try { const v = JSON.parse(localStorage.getItem(STORE)); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(items)); } catch (e) { showToast('Trình duyệt không cho lưu lịch sử.', 'warn'); } };
  const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
  function draw() {
    const ul = box.querySelector('ul');
    ul.replaceChildren();
    if (!items.length) ul.append(el('li', 'text-[12px] italic text-slate-400 text-center py-3', 'Chưa có bản lưu. Nhấn "Lưu & Kiểm tra" để lưu.'));
    items.forEach(item => {
      const li = el('li', 'flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-[12px]');
      const info = el('div', 'text-slate-800 dark:text-slate-100');
      info.append(el('div', 'font-bold', `${item.nodes.length} thiết bị · ${item.links.length} kết nối${item.auto ? ' · tự lưu trước khi mở lại' : ''}`), el('div', 'text-slate-500 dark:text-slate-400', new Date(item.time).toLocaleString('vi-VN')));
      const acts = el('div', 'flex gap-3 font-semibold');
      const open = el('button', 'text-netwiz-blue', 'Mở lại');
      open.onclick = () => {
        if (!items.some(same)) add(snapshot(true));
        nodes = copy(item.nodes); links = copy(item.links);
        nodeCounter = nodes.length + 1;
        while (nodes.some(n => n.id === 'n' + nodeCounter)) nodeCounter++;
        selectedNodeId = nodes[0]?.id || null;
        showView(); fitView();
        showToast('Đã mở lại sơ đồ.', 'success');
      };
      const del = el('button', 'text-red-600', 'Xóa');
      del.onclick = () => { items = items.filter(x => x !== item); save(); draw(); };
      acts.append(open, del);
      li.append(info, acts);
      ul.append(li);
    });
  }
  const add = item => { items.unshift(item); items = items.slice(0, 20); save(); draw(); };
  box.querySelector('h3 + button').onclick = () => { items = []; save(); draw(); };
  const original = validateAndSave;
  validateAndSave = () => { original(); if (!same(items[0])) add(snapshot(false)); };
  draw();
})();

// --- Kiểm tra cấu hình, cổng router & bài lab ---
const isL2 = n => n.type === 'Switch' || n.type === 'Hub';
const byId = id => nodes.find(n => n.id === id);
const ipNum = s => { const p = String(s || '').trim().split('.'); return p.length === 4 && p.every(x => /^\d{1,3}$/.test(x) && +x <= 255) ? p.reduce((a, x) => a * 256 + +x, 0) : null; };
const maskOk = s => { const m = ipNum(s); return !!m && /^1+0*$/.test(m.toString(2).padStart(32, '0')); };
const sameNet = (a, b, mask) => ((ipNum(a) & ipNum(mask)) >>> 0) === ((ipNum(b) & ipNum(mask)) >>> 0);
const other = (l, id) => byId(l.from === id ? l.to : l.from);
const linksOf = id => links.filter(l => (l.from === id || l.to === id) && byId(l.from) && byId(l.to));
const neighbours = id => linksOf(id).map(l => other(l, id));
const ipOk = (ip, mask) => ipNum(ip) !== null && maskOk(mask);

function segment(linkId, fromId) {
  const first = links.find(l => l.id === linkId), queue = [[other(first, fromId), first]], seen = new Set([fromId]), members = [];
  while (queue.length) {
    const [n, via] = queue.shift();
    if (!isL2(n)) { members.push({ node: n, link: via.id }); continue; }
    if (seen.has(n.id)) continue;
    seen.add(n.id);
    linksOf(n.id).forEach(l => queue.push([other(l, n.id), l]));
  }
  return members;
}
function ensurePorts() {
  nodes.filter(n => n.type === 'Router').forEach(r => {
    const mine = linksOf(r.id), ports = r.ifaces || {}, fresh = !Object.keys(ports).length;
    Object.keys(ports).forEach(id => { if (!mine.some(l => l.id === id)) delete ports[id]; });
    mine.forEach(l => {
      if (ports[l.id]) return;
      let k = 0;
      while (Object.values(ports).some(p => p.name === 'G0/' + k)) k++;
      ports[l.id] = { name: 'G0/' + k, ip: '', mask: '255.255.255.0', up: true, mac: `${r.mac.slice(0, -2)}${(160 + k).toString(16).toUpperCase()}` };
    });
    if (fresh && mine.length && ipOk(r.ip, r.mask)) {
      const match = mine.find(l => segment(l.id, r.id).some(m => m.node.type !== 'Router' && ipOk(m.node.ip, r.mask) && sameNet(m.node.ip, r.ip, r.mask))) || mine[0];
      ports[match.id].ip = r.ip;
      ports[match.id].mask = r.mask;
    }
    r.ifaces = ports;
    if (mine.length) r.ip = Object.values(ports).map(p => p.ip).find(Boolean) || '';
  });
}
const addresses = () => nodes.flatMap(n => isL2(n) ? [] : n.type === 'Router'
  ? Object.values(n.ifaces || {}).map(p => ({ node: n, ip: p.ip, mask: p.mask, name: `${n.label} ${p.name}` }))
  : [{ node: n, ip: n.ip, mask: n.mask, name: n.label }]);
const parseRoutes = r => String(r.routes || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => {
  const [net, mask, via] = s.split(/\s+/);
  return { text: s, net, mask, via, ok: ipNum(net) !== null && ipNum(mask) !== null && (ipNum(mask) === 0 || maskOk(mask)) && ipNum(via) !== null };
});

function findIssues() {
  ensurePorts();
  const out = [], all = addresses();
  nodes.forEach(n => {
    if (n.status === 'DOWN') out.push(`${n.label}: thiết bị đang DOWN.`);
    if (nodes.length > 1 && !linksOf(n.id).length) out.push(`${n.label}: chưa nối cáp.`);
    if (n.type !== 'Router') return;
    const ports = Object.values(n.ifaces);
    ports.forEach(p => { if (!p.up) out.push(`${n.label} ${p.name}: cổng đang tắt.`); });
    ports.forEach((p, i) => ports.slice(i + 1).forEach(q => {
      if (ipOk(p.ip, p.mask) && ipOk(q.ip, q.mask) && sameNet(p.ip, q.ip, p.mask)) out.push(`${n.label}: ${p.name} và ${q.name} trùng subnet.`);
    }));
    parseRoutes(n).filter(x => !x.ok).forEach(x => out.push(`${n.label}: dòng route sai định dạng "${x.text}".`));
  });
  all.forEach(a => {
    const ip = ipNum(a.ip);
    if (ip === null) return out.push(`${a.name}: IP trống hoặc sai định dạng (ví dụ đúng: 192.168.1.1).`);
    if (all.some(o => o !== a && ipNum(o.ip) === ip)) out.push(`${a.name}: trùng địa chỉ IP ${a.ip}.`);
    if (!maskOk(a.mask)) return out.push(`${a.name}: Subnet Mask trống hoặc không hợp lệ.`);
    const host = (ip & ~ipNum(a.mask)) >>> 0, max = (~ipNum(a.mask)) >>> 0;
    if (max > 1 && (host === 0 || host === max)) out.push(`${a.name}: ${a.ip} là địa chỉ mạng hoặc broadcast.`);
  });
  nodes.filter(n => n.type !== 'Router' && !isL2(n) && ipOk(n.ip, n.mask)).forEach(h => linksOf(h.id).forEach(l => {
    const peers = segment(l.id, h.id);
    const gates = peers.filter(m => m.node.type === 'Router').map(m => m.node.ifaces[m.link]);
    const list = gates.length ? gates : peers.map(m => m.node);
    if (list.length && !list.some(x => ipOk(x.ip, x.mask) && sameNet(x.ip, h.ip, h.mask)))
      out.push(`${h.label}: khác subnet với ${gates.length ? 'cổng router' : 'các máy'} trong cùng mạng.`);
  }));
  return out;
}

const readJSON = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };
const signature = () => JSON.stringify([nodes.map(n => [n.id, n.type, n.ip, n.mask, n.gw || '', n.status, n.ifaces || 0, n.routes || '']), links.map(l => [l.from, l.to])]);
const setText = (id, text) => { const e = document.getElementById(id); if (e) e.textContent = text; };

const portBox = document.createElement('div');
document.getElementById('insp-status').parentElement.before(portBox);
const plainFields = ['insp-ip', 'insp-mask', 'insp-gw'].map(id => document.getElementById(id).parentElement);
let portKey = '';
function drawPorts() {
  ensurePorts();
  const r = byId(selectedNodeId), isRouter = r?.type === 'Router';
  plainFields.forEach(f => f.style.display = isRouter ? 'none' : '');
  portBox.style.display = isRouter ? '' : 'none';
  if (!isRouter) { portKey = ''; return; }
  const key = JSON.stringify([r.id, linksOf(r.id).map(l => [l.id, other(l, r.id).label]), r.ifaces, r.routes || '']);
  if (key === portKey || portBox.contains(document.activeElement)) return;
  portKey = key;
  const make = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  const field = (tag, value, label, save) => {
    const e = make(tag, 'w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px] font-mono');
    e.value = value; e.placeholder = label; e.setAttribute('aria-label', label);
    e.onchange = () => { save(e.value.trim()); renderTopology(); };
    return e;
  };
  portBox.replaceChildren(make('div', 'text-[12px] font-bold', 'Các cổng của router'));
  const mine = linksOf(r.id);
  if (!mine.length) portBox.append(make('div', 'text-[12px] text-slate-500 mt-1', 'Nối cáp để có cổng cấu hình.'));
  mine.forEach(l => {
    const p = r.ifaces[l.id], card = make('div', 'mt-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700');
    const head = make('label', 'flex items-center justify-between gap-2 text-[12px] font-semibold');
    const up = make('input', ''); up.type = 'checkbox'; up.checked = p.up;
    up.onchange = () => { p.up = up.checked; up.blur(); renderTopology(); };
    const state = make('span', 'flex items-center gap-1', 'Bật'); state.prepend(up);
    head.append(make('span', '', `${p.name} → ${other(l, r.id).label}`), state);
    card.append(head, field('input', p.ip, `IP cổng ${p.name}`, v => p.ip = v), field('input', p.mask, `Mask cổng ${p.name}`, v => p.mask = v));
    portBox.append(card);
  });
  const routes = field('textarea', r.routes || '', 'Mạng  Mask  Next-hop', v => r.routes = v);
  routes.rows = 3;
  portBox.append(make('div', 'text-[12px] font-bold mt-3', 'Route tĩnh (mỗi dòng: mạng mask next-hop)'), routes);
}
const fillInspector = syncInspector;
syncInspector = () => { fillInspector(); drawPorts(); };

const checkBox = document.createElement('div');
checkBox.className = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-soft p-4 mt-5 text-[12.5px] text-slate-700 dark:text-slate-200 space-y-1.5';
document.getElementById('view-topology').insertBefore(checkBox, document.getElementById('view-topology').lastElementChild);
function updateLearning() {
  const issues = findIssues();
  const hosts = nodes.filter(n => !isL2(n) && n.type !== 'Router');
  const checks = [
    ['Có ít nhất 2 máy và 1 switch', hosts.length >= 2 && nodes.some(n => n.type === 'Switch')],
    ['Mọi thiết bị đều đã nối cáp', nodes.length > 1 && nodes.every(n => neighbours(n.id).length)],
    ['IP và Subnet Mask hợp lệ, không trùng', hosts.length > 0 && !issues.some(t => /IP|Subnet Mask|subnet|broadcast/.test(t))],
    ['Không có cổng DOWN', nodes.length > 0 && nodes.every(n => n.status !== 'DOWN')],
    ['Mô phỏng thành công với sơ đồ hiện tại', readJSON('netwiz_lab_ping', '') === signature()]
  ];
  const done = checks.filter(c => c[1]).length;
  setText('kpi-lab', `${done * 100 / checks.length}%`);
  setText('kpi-lab-note', `Đạt ${done}/${checks.length} tiêu chí`);
  setText('kpi-up', `${nodes.filter(n => n.status !== 'DOWN').length}/${nodes.length} đang UP`);
  setText('kpi-errors', issues.length);
  setText('kpi-error-badge', issues.length ? 'Xem cách sửa bên dưới' : 'Cấu hình hợp lệ');
  const line = (text, cls = '') => { const d = document.createElement('div'); d.textContent = text; d.className = cls; return d; };
  checkBox.replaceChildren(line('Kiểm tra bài lab', 'text-[14px] font-bold'),
    ...checks.map(([t, ok]) => line(`${ok ? '✓' : '✗'} ${t}`, ok ? 'text-emerald-600' : 'text-slate-500')),
    ...issues.map(t => line('• ' + t, 'text-red-600')));
}
const drawTopology = renderTopology;
renderTopology = () => { drawTopology(); updateLearning(); };
window.addEventListener('pageshow', () => setTimeout(updateLearning, 100));

// --- Hiển thị tên sinh viên ở hero nếu có ---
document.addEventListener('DOMContentLoaded', async () => {
  if (!window.NetWizAuth || !window.NetWizAPI) return;
  const hero = document.getElementById('hero-student');
  if (!hero) return;
  const session = NetWizAuth.getSession() || {};
  hero.textContent = session.name || '';
  try {
    const user = (await NetWizAPI.list('users')).find(u => u.id === session.id);
    if (user) hero.textContent = user.code ? `${user.fullName} (${user.code})` : user.fullName;
  } catch (e) {
    if (window.NetWizData) NetWizData.status('error', 'Không tải được thông tin sinh viên.');
  }
});
