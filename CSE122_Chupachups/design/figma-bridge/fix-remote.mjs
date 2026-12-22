// Đổi mọi instance trỏ component ngoài file (copy từ file Figma khác) về component cùng tên ở trang 0.
// Dùng: node fix-remote.mjs            -> chạy thử, chỉ báo cáo
//       node fix-remote.mjs --apply    -> lưu version sao lưu rồi đổi thật
//       thêm --page "1.2"              -> chỉ xử lý trang có tên bắt đầu bằng "1.2"
import fs from 'node:fs';
import path from 'node:path';
import { exec, __dir } from './lib.mjs';

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const pi = args.indexOf('--page');
const PAGE = pi >= 0 ? args[pi + 1] : '';

const pages = await exec(`
  await figma.loadAllPagesAsync();
  return figma.root.children.map(p => ({ id: p.id, name: p.name }));
`);
// Trang 0 do SV3 quản lý, trang "9 Lưu trữ" không bàn giao -> bỏ qua.
const targets = pages.filter(p => !/^0/.test(p.name) && !/^9 /.test(p.name) && p.name.startsWith(PAGE));

const lines = [];
const log = (s) => { lines.push(s); console.log(s); };
const stamp = new Date().toLocaleString('vi-VN', { hour12: false });
log(`fix-remote · ${APPLY ? 'ÁP DỤNG' : 'CHẠY THỬ'} · ${stamp}`);
log(`Trang: ${targets.map(p => p.name).join(' | ')}`);

if (!targets.length) { console.log('Không có trang nào khớp bộ lọc --page ' + PAGE); process.exit(1); }

const PLUGIN_CODE = (pageId, apply, needBackup) => `
  await figma.loadAllPagesAsync();
  const APPLY = ${apply};
  const NEED_BACKUP = ${needBackup};
  const norm = (s) => s.split(',').map(x => x.trim()).sort().join(', ');
  const keyOf = (mc) => mc.parent && mc.parent.type === 'COMPONENT_SET'
    ? mc.parent.name + ' | ' + norm(mc.name) : mc.name;
  const local = new Map();
  for (const c of figma.root.findAllWithCriteria({ types: ['COMPONENT'] })) {
    if (c.remote) continue;
    const k = keyOf(c);
    if (!local.has(k)) local.set(k, c);
  }
  const texts = (n) => n.findAllWithCriteria({ types: ['TEXT'] }).map(t => t.name + '=' + t.characters);
  const frameOf = (n) => { let f = n; while (f.parent && f.parent.type !== 'SECTION' && f.parent.type !== 'PAGE') f = f.parent; return f.name; };

  const page = await figma.getNodeByIdAsync('${pageId}');
  const out = { swapped: 0, missing: {}, mainDiff: {}, overrideLost: [], pending: 0, backup: null };
  const checkedMain = new Set();
  for (let pass = 0; pass < 5; pass++) {
    const remote = [];
    for (const i of page.findAllWithCriteria({ types: ['INSTANCE'] })) {
      const mc = await i.getMainComponentAsync();
      if (mc && mc.remote) remote.push([i, mc]);
    }
    const ids = new Set(remote.map(([i]) => i.id));
    const outer = remote.filter(([i]) => { let p = i.parent; while (p && p.type !== 'PAGE') { if (ids.has(p.id)) return false; p = p.parent; } return true; });
    out.pending = remote.length;
    if (!outer.length) break;
    if (APPLY && NEED_BACKUP && !out.backup && outer.some(([i, mc]) => local.has(keyOf(mc)))) {
      const v = await figma.saveVersionHistoryAsync('Trước fix-remote – ${stamp}', 'Sao lưu tự động trước khi đổi instance ngoài file về component trang 0');
      out.backup = v.id;
    }
    let changed = 0;
    for (const [i, mc] of outer) {
      const k = keyOf(mc);
      const target = local.get(k);
      if (!target) { out.missing[k] = (out.missing[k] || 0) + 1; continue; }
      if (!checkedMain.has(mc.id)) {
        checkedMain.add(mc.id);
        const a = texts(mc), b = texts(target);
        const diff = a.filter(x => !b.includes(x)).concat(b.filter(x => !a.includes(x)).map(x => '(chuẩn) ' + x));
        if (Math.round(mc.width) !== Math.round(target.width) || Math.round(mc.height) !== Math.round(target.height))
          diff.push('kích thước ' + Math.round(mc.width) + 'x' + Math.round(mc.height) + ' → ' + Math.round(target.width) + 'x' + Math.round(target.height));
        if (diff.length) out.mainDiff[k] = diff.slice(0, 8);
      }
      if (!APPLY) { out.swapped++; continue; }
      const before = texts(i);
      i.swapComponent(target);
      const after = texts(i);
      const lost = before.filter(x => !after.includes(x));
      if (lost.length) out.overrideLost.push(frameOf(i) + ' › ' + i.name + ' : ' + lost.slice(0, 4).join(' ; '));
      out.swapped++; changed++;
    }
    if (!APPLY || !changed) break;
  }
  if (APPLY) {
    let left = 0;
    for (const i of page.findAllWithCriteria({ types: ['INSTANCE'] })) { const mc = await i.getMainComponentAsync(); if (mc && mc.remote) left++; }
    out.pending = left;
  }
  return out;
`;

let total = 0, left = 0, backedUp = false;
for (const p of targets) {
  const r = await exec(PLUGIN_CODE(p.id, APPLY, !backedUp));
  if (r.backup) backedUp = true;
  total += r.swapped; left += APPLY ? r.pending : 0;
  if (!r.swapped && !Object.keys(r.missing).length) { log(`\n[${p.name}] sạch, không có instance ngoài file.`); continue; }
  log(`\n[${p.name}] ${APPLY ? 'đã đổi' : 'sẽ đổi'} ${r.swapped} instance${APPLY ? ` · còn lại ${r.pending}` : ''}`);
  if (r.backup) log(`  Đã lưu version sao lưu: ${r.backup}`);
  for (const [k, n] of Object.entries(r.missing)) log(`  ! Không có component cùng tên ở trang 0: "${k}" ×${n} (để nguyên, nhắn SV3 thêm component)`);
  for (const [k, d] of Object.entries(r.mainDiff)) log(`  ~ Component ngoài khác bản chuẩn "${k}": ${d.join(' ; ')}`);
  for (const s of r.overrideLost) log(`  - Mất chữ đã sửa: ${s}`);
}
log(`\nTổng: ${APPLY ? 'đã đổi' : 'sẽ đổi'} ${total} instance${APPLY ? ` · còn trỏ ngoài file: ${left}` : ''}`);
if (!APPLY && total) log('Chạy lại với --apply để đổi thật.');

const dir = path.join(__dir, 'reports');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `fix-remote-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}${APPLY ? '' : '-thu'}.txt`);
fs.writeFileSync(file, lines.join('\n') + '\n');
console.log(`\nBáo cáo: ${file}`);
