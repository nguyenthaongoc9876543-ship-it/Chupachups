figma.showUI(__html__, { width: 600, height: 680 });

const GREEN_OLD = '15803d', GREEN_NEW = '166534';
const AMBER_OLD = 'b45309', AMBER_NEW = '92400e';
const ARROW_COLOR = '475569';
const ARROW_BAD = new Set(['878a94', '93a3b8', '94a3b8', '9ca3af', 'a1a1aa']);
const ARROWS = new Set(['\u2039', '\u203a']);

function toHex(c) {
  return [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}
function fromHex(h) {
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255
  };
}
function norm(s) {
  return String(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}
function clip(s) {
  return s.length > 70 ? s.slice(0, 70) + '…' : s;
}

async function loadAllPages() {
  const pages = [];
  for (const p of figma.root.children) {
    if (p.type !== 'PAGE') continue;
    await p.loadAsync();
    pages.push(p);
  }
  return pages;
}

function collectTexts(node) {
  if (!node) return [];
  if (node.type === 'TEXT') return [node];
  if (typeof node.findAll === 'function') {
    try { return node.findAll(n => n.type === 'TEXT'); } catch (e) {}
  }
  const acc = [];
  if (Array.isArray(node.children)) {
    for (const c of node.children) acc.push(...collectTexts(c));
  }
  return acc;
}

function textSummary(node) {
  const texts = collectTexts(node);
  const uniq = [];
  const seen = new Set();
  for (const t of texts) {
    const s = norm(t.characters);
    if (!seen.has(s)) { seen.add(s); uniq.push(s); }
  }
  return { total: texts.length, uniq };
}

async function scan() {
  const out = [];
  out.push('# NetWiz — báo cáo quét Figma (NetWiz SV3 Fixer)');
  out.push('# thời gian: ' + new Date().toISOString());
  const pages = await loadAllPages();
  for (const page of pages) {
    out.push('');
    out.push('=== PAGE: ' + page.name + ' (' + page.children.length + ' node cấp 1) ===');
    for (const top of page.children) {
      try {
        const dims = top.width ? Math.round(top.width) + 'x' + Math.round(top.height) : '';
        out.push('- [' + top.type + '] "' + top.name + '" ' + dims + ' id=' + top.id);
        if (top.type === 'SECTION') {
          for (const c of top.children) {
            const cd = c.width ? Math.round(c.width) + 'x' + Math.round(c.height) : '';
            out.push('    · [' + c.type + '] "' + c.name + '" ' + cd + ' id=' + c.id);
            const sum = textSummary(c);
            if (sum.uniq.length) out.push('      texts(' + sum.total + '): ' + sum.uniq.slice(0, 60).map(clip).join(' | '));
          }
          continue;
        }
        const sum = textSummary(top);
        if (sum.uniq.length) out.push('    texts(' + sum.total + '): ' + sum.uniq.slice(0, 140).map(clip).join(' | '));
      } catch (e) {
        out.push('    (lỗi khi đọc node: ' + e.message + ')');
      }
    }
  }
  out.push('');
  out.push('=== MŨI TÊN PHÂN TRANG (text ‹ / ›) ===');
  const arrows = [];
  for (const page of pages) {
    for (const n of collectTexts(page).filter(t => ARROWS.has(norm(t.characters)))) {
      const fills = (n.fills || []).filter(f => f.type === 'SOLID');
      const hexes = fills.map(f => '#' + toHex(f.color));
      arrows.push(page.name + ' :: "' + norm(n.characters) + '" [' + n.name + '] ' + (hexes.join(',') || '(không phải solid)'));
    }
  }
  out.push(arrows.length ? arrows.join('\n') : '(không tìm thấy)');
  return out.join('\n');
}

async function fixColors() {
  const pages = await loadAllPages();
  const changed = [], skipped = [], errors = [];
  for (const page of pages) {
    for (const n of collectTexts(page)) {
      const raw = norm(n.characters);
      const isArrow = ARROWS.has(raw);
      const fills = n.fills;
      if (!Array.isArray(fills) || !fills.length) continue;
      const edits = [];
      const next = fills.map(f => {
        if (f.type !== 'SOLID') return f;
        const hex = toHex(f.color);
        let target = null;
        if (hex === GREEN_OLD) target = GREEN_NEW;
        else if (hex === AMBER_OLD) target = AMBER_NEW;
        else if (isArrow && ARROW_BAD.has(hex)) target = ARROW_COLOR;
        if (!target) return f;
        edits.push({ hex, target });
        return Object.assign({}, f, { color: fromHex(target) });
      });
      if (!edits.length) continue;
      const label = page.name + ' :: "' + raw.slice(0, 40) + '" [' + n.name + ']';
      const styleBound = typeof n.fillStyleId === 'string' && n.fillStyleId !== '';
      const varBound = n.boundVariables && n.boundVariables.fills && n.boundVariables.fills.length > 0;
      if (styleBound || varBound) {
        skipped.push(label + ' ' + edits.map(e => '#' + e.hex + '->#' + e.target).join(', ') + (styleBound ? ' (gắn Fill style)' : ' (gắn variable)'));
        continue;
      }
      try {
        n.fills = next;
        for (const e of edits) changed.push(label + ' #' + e.hex + ' -> #' + e.target);
      } catch (e) {
        errors.push(label + ' lỗi: ' + e.message);
      }
    }
  }
  const out = [];
  out.push('ĐÃ SỬA: ' + changed.length + ' | BỎ QUA: ' + skipped.length + ' | LỖI: ' + errors.length);
  if (changed.length) out.push('', '--- Đã sửa ---', changed.join('\n'));
  if (skipped.length) out.push('', '--- Bỏ qua (cần sửa ở style/variable) ---', skipped.join('\n'));
  if (errors.length) out.push('', '--- Lỗi ---', errors.join('\n'));
  if (!changed.length && !skipped.length && !errors.length) out.push('', 'Không tìm thấy màu nào cần đổi.');
  return out.join('\n');
}

const INSPECT_IDS = [
  ['22:249', 'teacher-dashboard'],
  ['20:606', 'teacher-dashboard · mobile'],
  ['355:4391', 'teacher-class-analysis · loading'],
  ['355:4691', 'teacher-class-analysis · empty'],
  ['355:4991', 'teacher-class-analysis · error'],
  ['353:947', 'admin-curriculum · mobile · loading'],
  ['353:1013', 'admin-curriculum · mobile · empty'],
  ['353:1079', 'admin-curriculum · mobile · error'],
  ['333:1427', 'admin-curriculum'],
  ['22:579', 'admin-device-config'],
  ['22:481', 'admin-user-management'],
  ['22:1629', 'admin · trạng thái thao tác']
];

async function dumpNode(node, depth, out) {
  const parts = ['- ' + node.type + ' "' + node.name + '" id=' + node.id];
  let extra = '';
  try {
    if (typeof node.x === 'number') parts.push(' [' + Math.round(node.x) + ',' + Math.round(node.y) + ' ' + Math.round(node.width) + 'x' + Math.round(node.height) + ']');
    if (node.type === 'TEXT') parts.push(' "' + norm(node.characters).slice(0, 90) + '"');
    const fills = node.fills;
    if (Array.isArray(fills)) {
      const solid = fills.filter(f => f.type === 'SOLID' && f.visible !== false);
      if (solid.length) parts.push(' fill=' + solid.map(f => '#' + toHex(f.color) + (f.opacity !== undefined && f.opacity < 1 ? '@' + Math.round(f.opacity * 100) + '%' : '')).join(','));
      if (fills.some(f => f.type === 'IMAGE')) parts.push(' fill=IMAGE');
    }
    if (node.type === 'INSTANCE') {
      try { const mc = await node.getMainComponentAsync(); if (mc) extra += ' main=' + mc.name; } catch (e) {}
      try {
        const cp = node.componentProperties || {};
        const items = Object.keys(cp).map(k => {
          const v = cp[k].value;
          return k.split('#')[0] + '=' + (v && typeof v === 'object' ? (v.name || '?') : v);
        });
        if (items.length) extra += ' props{' + items.join('; ') + '}';
      } catch (e) {}
    }
  } catch (e) {}
  out.push('  '.repeat(depth) + parts.join('') + (extra ? ' |' + extra : ''));
  try {
    if (Array.isArray(node.children)) {
      for (const k of node.children) await dumpNode(k, depth + 1, out);
    }
  } catch (e) {
    out.push('  '.repeat(depth + 1) + '(không đọc được children: ' + e.message + ')');
  }
}

async function inspect() {
  const out = [];
  await loadAllPages();
  for (const [id, label] of INSPECT_IDS) {
    out.push('');
    out.push('### ' + label + ' (' + id + ')');
    let node = null;
    try { node = await figma.getNodeByIdAsync(id); } catch (e) {}
    if (!node) { out.push('(KHÔNG TÌM THẤY NODE)'); continue; }
    await dumpNode(node, 0, out);
  }
  out.push('');
  out.push('=== THỐNG KÊ MÀU CHỮ (TEXT fill) — page 3.1, 3.2, 0 Design system ===');
  const census = new Map();
  for (const page of figma.root.children) {
    if (page.type !== 'PAGE') continue;
    if (!/^(3\.|0 )/.test(page.name)) continue;
    await page.loadAsync();
    for (const n of collectTexts(page)) {
      const raw = norm(n.characters);
      if (!raw) continue;
      let fills;
      try { fills = n.fills; } catch (e) { continue; }
      if (!Array.isArray(fills) || !fills.length) continue;
      const f = fills.find(x => x.type === 'SOLID');
      if (!f) continue;
      const hex = '#' + toHex(f.color);
      if (!census.has(hex)) census.set(hex, { n: 0, samples: [] });
      const c = census.get(hex);
      c.n++;
      if (c.samples.length < 4 && !c.samples.includes(raw.slice(0, 40))) c.samples.push(raw.slice(0, 40));
    }
  }
  const sorted = Array.from(census.entries()).sort((a, b) => b[1].n - a[1].n);
  for (const [hex, c] of sorted) out.push(hex + ' ×' + c.n + ' — vd: ' + c.samples.join(' | '));
  return out.join('\n');
}

const RENAME_MAP = [
  ['20:166', 'Bảng điều khiển quản trị · Desktop · Mặc định'],
  ['22:481', 'Quản lý người dùng · Desktop · Mặc định'],
  ['22:579', 'Cấu hình thiết bị · Desktop · Mặc định'],
  ['22:1629', 'Trạng thái thao tác quản trị · Desktop · Bộ mẫu'],
  ['22:249', 'Bảng điều khiển giảng viên · Desktop · Mặc định'],
  ['22:382', 'Phân tích lớp · Desktop · Mặc định'],
  ['22:1788', 'Trạng thái dữ liệu giảng viên · Desktop · Bộ mẫu'],
  ['22:677', 'Thông báo · Desktop · Mặc định'],
  ['22:690', '403 · Desktop · Mặc định'],
  ['22:703', '404 · Desktop · Mặc định'],
  ['22:1848', 'Trạng thái thông báo · Desktop · Bộ mẫu'],
  ['333:1427', 'Chương trình học · Desktop · Mặc định'],
  ['333:1622', 'Báo cáo · Desktop · Mặc định'],
  ['333:1817', 'Cài đặt hệ thống · Desktop · Mặc định'],
  ['343:1767', 'Trạng thái dữ liệu chương trình học · Desktop · Bộ mẫu'],
  ['343:1827', 'Trạng thái dữ liệu báo cáo · Desktop · Bộ mẫu'],
  ['343:1887', 'Trạng thái dữ liệu cài đặt · Desktop · Bộ mẫu'],
  ['355:1781', 'Bảng điều khiển quản trị · Desktop · Đang tải'],
  ['355:2141', 'Bảng điều khiển quản trị · Desktop · Rỗng'],
  ['355:2501', 'Bảng điều khiển quản trị · Desktop · Lỗi'],
  ['355:2863', 'Quản lý người dùng · Desktop · Đang tải'],
  ['355:3148', 'Quản lý người dùng · Desktop · Rỗng'],
  ['355:3433', 'Quản lý người dùng · Desktop · Lỗi'],
  ['355:3720', 'Cấu hình thiết bị · Desktop · Đang tải'],
  ['355:3943', 'Cấu hình thiết bị · Desktop · Rỗng'],
  ['355:4166', 'Cấu hình thiết bị · Desktop · Lỗi'],
  ['355:4391', 'Phân tích lớp · Desktop · Đang tải'],
  ['355:4691', 'Phân tích lớp · Desktop · Rỗng'],
  ['355:4991', 'Phân tích lớp · Desktop · Lỗi'],
  ['20:606', 'Bảng điều khiển giảng viên · Mobile · Mặc định'],
  ['20:663', 'Bảng điều khiển quản trị · Mobile · Mặc định'],
  ['20:1418', 'Bảng điều khiển giảng viên · Mobile · Mở thanh bên'],
  ['343:2166', 'Chương trình học · Mobile · Mặc định'],
  ['343:2595', 'Cài đặt hệ thống · Mobile · Mặc định'],
  ['343:2383', 'Báo cáo · Mobile · Mặc định'],
  ['352:940', '403 · Mobile · Mặc định'],
  ['352:965', '404 · Mobile · Mặc định'],
  ['356:1502', 'Quản lý người dùng · Mobile · Mặc định'],
  ['356:1810', 'Cấu hình thiết bị · Mobile · Mặc định'],
  ['356:1998', 'Phân tích lớp · Mobile · Mặc định'],
  ['356:2268', 'Thông báo · Mobile · Mặc định'],
  ['20:1680', 'Bộ trạng thái · Mobile · 01 Đang tải'],
  ['20:1685', 'Bộ trạng thái · Mobile · 02 Chưa có dữ liệu'],
  ['20:1690', 'Bộ trạng thái · Mobile · 03 Lỗi kết nối'],
  ['20:1695', 'Bộ trạng thái · Mobile · 04 Vô hiệu hóa'],
  ['20:1700', 'Bộ trạng thái · Mobile · 05 Đang chờ'],
  ['20:1705', 'Bộ trạng thái · Mobile · 06 Bị từ chối'],
  ['20:1710', 'Bộ trạng thái · Mobile · 07 Hoàn thành'],
  ['353:947', 'Chương trình học · Mobile · Đang tải'],
  ['353:1013', 'Chương trình học · Mobile · Rỗng'],
  ['353:1079', 'Chương trình học · Mobile · Lỗi'],
  ['353:1147', 'Báo cáo · Mobile · Đang tải'],
  ['353:1213', 'Báo cáo · Mobile · Rỗng'],
  ['353:1279', 'Báo cáo · Mobile · Lỗi'],
  ['353:1347', 'Cài đặt hệ thống · Mobile · Đang tải'],
  ['353:1393', 'Cài đặt hệ thống · Mobile · Rỗng'],
  ['353:1439', 'Cài đặt hệ thống · Mobile · Lỗi']
];

async function renameFrames() {
  const changed = [], same = [], missing = [], errors = [];
  for (const [id, name] of RENAME_MAP) {
    let n = null;
    try { n = await figma.getNodeByIdAsync(id); } catch (e) {}
    if (!n) { missing.push('[' + id + '] → "' + name + '"'); continue; }
    try {
      const old = n.name;
      if (old === name) { same.push('[' + id + '] "' + name + '"'); continue; }
      n.name = name;
      changed.push('[' + id + '] "' + old + '" → "' + name + '"');
    } catch (e) {
      errors.push('[' + id + '] lỗi: ' + e.message);
    }
  }
  const out = [];
  out.push('ĐÃ ĐỔI TÊN: ' + changed.length + ' | ĐÃ ĐÚNG SẴN: ' + same.length + ' | KHÔNG TÌM THẤY: ' + missing.length + ' | LỖI: ' + errors.length);
  if (changed.length) out.push('', '--- Đã đổi ---', changed.join('\n'));
  if (missing.length) out.push('', '--- Không tìm thấy node ---', missing.join('\n'));
  if (errors.length) out.push('', '--- Lỗi ---', errors.join('\n'));
  if (!changed.length && !same.length && !missing.length) out.push('', 'Không có gì để đổi.');
  return out.join('\n');
}

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

function toPlain(v) {
  try { return JSON.parse(JSON.stringify(v === undefined ? null : v)); } catch (e) { return String(v); }
}

async function runExec(msg) {
  try {
    const fn = new AsyncFunction('figma', msg.code);
    const result = await fn(figma);
    figma.ui.postMessage({ type: 'exec-result', id: msg.id, result: toPlain(result) });
  } catch (e) {
    figma.ui.postMessage({ type: 'exec-result', id: msg.id, error: String((e && e.stack) || e) });
  }
}

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'exec') return runExec(msg);
  try {
    if (msg.type === 'scan') {
      figma.ui.postMessage({ type: 'report', title: 'Báo cáo quét', text: await scan() });
    } else if (msg.type === 'fix-colors') {
      figma.ui.postMessage({ type: 'report', title: 'Kết quả sửa màu tương phản', text: await fixColors() });
    } else if (msg.type === 'inspect') {
      figma.ui.postMessage({ type: 'report', title: 'Cấu trúc chi tiết', text: await inspect() });
    } else if (msg.type === 'rename-frames') {
      figma.ui.postMessage({ type: 'report', title: 'Đổi tên frame (SV3-01)', text: await renameFrames() });
    }
  } catch (e) {
    figma.ui.postMessage({ type: 'report', title: 'Lỗi', text: String((e && e.stack) || e) });
  }
};
