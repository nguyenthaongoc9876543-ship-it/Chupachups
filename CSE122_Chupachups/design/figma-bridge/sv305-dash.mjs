// SV3-05: transform "Bảng điều khiển quản trị · Tablet 768" (clone 477:9360).
import { exec } from './lib.mjs';
const r = await exec(`
  const sec = await figma.getNodeByIdAsync('20:165');
  const NAME = 'Bảng điều khiển quản trị · Tablet · Mặc định';
  const old = sec.children.find(c => c.name === NAME);
  if (old) old.remove();
  const src = await figma.getNodeByIdAsync('20:166');
  const F = src.clone();
  F.name = NAME;
  sec.appendChild(F);
  F.x = 1552; F.y = 1840;
  F.resize(768, F.height);
  const out = ['clone ' + F.id + ' ' + Math.round(F.width) + 'x' + Math.round(F.height)]; const errs = [];
  const T = (label, fn) => { try { const v = fn(); if (v !== undefined) out.push(label + ': ' + v); } catch (e) { errs.push(label + ': ' + e.message); } };
  const TA = async (label, fn) => { try { const v = await fn(); if (v !== undefined) out.push(label + ': ' + v); } catch (e) { errs.push(label + ': ' + e.message); } };
  const R = n => Math.round(n.width) + 'x' + Math.round(n.height);

  const shell = F.children.find(c => c.name === 'admin-shell');
  const mc = shell.children.find(c => c.name === 'main-content');
  const hdr = shell.children.find(c => c.name === 'admin-header');
  const sidebar = F.children.find(c => c.name === 'admin-sidebar');

  // 1. sidebar -> tablet variant (role=admin, device=tablet)
  await TA('sidebar swap', async () => {
    const comp = await figma.getNodeByIdAsync('78:2283');
    await sidebar.swapComponent(comp);
    const m = await sidebar.getMainComponentAsync();
    return (m ? m.name + ' (' + m.id + ')' : 'null') + ' ' + R(sidebar) + ' align=' + sidebar.layoutAlign;
  });

  // 2. header: hide search + user name
  T('header-search hide', () => { const n = hdr.findOne(x => x.name === 'header-search'); n.visible = false; return 'ok'; });
  T('header-user-name hide', () => { const n = hdr.findOne(x => x.name === 'header-user-name'); n.visible = false; return 'ok'; });
  T('header', () => R(hdr) + ' left=' + R(hdr.findOne(x => x.name === 'header-left')) + ' actions=' + R(hdr.findOne(x => x.name === 'header-actions')));

  // 3. stats-grid -> wrap 2x2
  const sg = mc.children.find(c => c.name === 'stats-grid');
  T('stats-grid wrap', () => { sg.layoutWrap = 'WRAP'; sg.counterAxisSpacing = 24; for (const c of sg.children) { c.layoutSizingHorizontal = 'FIXED'; c.resize(218, c.height); } return sg.layoutWrap + ' ' + R(sg) + ' cards=' + sg.children.map(c => R(c)).join(','); });

  // 4. accounts-card: subtitle wrap
  const ac = mc.children.find(c => c.name === 'accounts-card');
  T('accounts subtitle', () => { const s = ac.findOne(x => x.name === 'card-subtitle'); s.textAutoResize = 'HEIGHT'; s.layoutSizingHorizontal = 'FILL'; return s.textAutoResize + ' ' + R(s); });

  // 5. accounts-table -> 2-line rows
  const tbl = ac.children.find(c => c.name === 'accounts-table');
  T('table header', () => {
    const h = tbl.children.find(c => c.name === 'table-header');
    const cols = h.children.filter(c => c.name === 'column-heading');
    cols[1].remove(); // Email
    const rest = h.children.filter(c => c.name === 'column-heading'); // [Họ và tên, Vai trò, Trạng thái, Đăng nhập cuối]
    rest[3].remove(); // Đăng nhập cuối
    const cols3 = h.children.filter(c => c.name === 'column-heading');
    h.itemSpacing = 8;
    cols3[0].layoutSizingHorizontal = 'FILL';
    cols3[1].primaryAxisSizingMode = 'FIXED'; cols3[1].resize(82, cols3[1].height); cols3[1].counterAxisSizingMode = 'AUTO';
    cols3[2].primaryAxisSizingMode = 'FIXED'; cols3[2].resize(81, cols3[2].height); cols3[2].counterAxisSizingMode = 'AUTO';
    return R(h) + ' cols=' + h.children.map(c => c.name + ' ' + Math.round(c.width)).join(',');
  });
  T('table rows', () => {
    const rows = tbl.children.filter(c => c.name === 'table-row');
    const mkLine = (name, gap, justify) => {
      const f = figma.createFrame();
      f.name = name; f.fills = []; f.clipsContent = false;
      f.layoutMode = 'HORIZONTAL'; f.itemSpacing = gap; f.counterAxisAlignItems = 'CENTER';
      f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'AUTO';
      if (justify) f.primaryAxisAlignItems = justify;
      return f;
    };
    const info = [];
    for (const row of rows) {
      const [acct, email, role, status, last] = row.children;
      last.remove();
      row.layoutMode = 'VERTICAL';
      row.itemSpacing = 4;
      row.paddingTop = 10; row.paddingBottom = 10; row.paddingLeft = 16; row.paddingRight = 16;
      row.counterAxisSizingMode = 'FIXED';
      row.primaryAxisSizingMode = 'AUTO';
      row.counterAxisAlignItems = 'MIN';
      row.layoutSizingHorizontal = 'FILL';
      const l1 = mkLine('row-line-1', 8);
      row.appendChild(l1); l1.layoutSizingHorizontal = 'FILL';
      l1.appendChild(acct); l1.appendChild(role); l1.appendChild(status);
      acct.layoutSizingHorizontal = 'FILL';
      role.primaryAxisSizingMode = 'FIXED'; role.resize(82, role.height); role.counterAxisSizingMode = 'AUTO';
      status.primaryAxisSizingMode = 'FIXED'; status.resize(81, status.height); status.counterAxisSizingMode = 'AUTO';
      const l2 = mkLine('row-line-2', 0);
      row.appendChild(l2); l2.layoutSizingHorizontal = 'FILL';
      l2.appendChild(email);
      email.paddingLeft = 38; email.layoutSizingHorizontal = 'FILL';
      info.push(R(row) + ' l1=' + R(l1) + ' l2=' + R(l2));
    }
    return info.join(' | ');
  });

  // 6. analytics-grid -> vertical stack
  const ag = mc.children.find(c => c.name === 'analytics-grid');
  T('analytics-grid', () => {
    ag.layoutMode = 'VERTICAL';
    ag.counterAxisSizingMode = 'FIXED';
    ag.primaryAxisSizingMode = 'AUTO';
    ag.counterAxisAlignItems = 'MIN';
    ag.itemSpacing = 24;
    ag.layoutSizingHorizontal = 'FILL';
    const health = ag.children.find(c => c.name === 'system-health-card');
    const growth = ag.children.find(c => c.name === 'user-growth-card');
    health.layoutSizingHorizontal = 'FILL';
    growth.layoutSizingHorizontal = 'FILL';
    growth.layoutSizingVertical = 'FIXED'; growth.resize(460, 282);
    ag.layoutSizingVertical = 'HUG';
    return R(ag) + ' health=' + R(health) + ' growth=' + R(growth) + ' plot=' + R(growth.findOne(x => x.name === 'chart-plot')) + ' stage=' + R(growth.findOne(x => x.name === 'chart-bar-stage'));
  });

  // 7. simulation nodes -> 1 column
  const snc = mc.children.find(c => c.name === 'simulation-nodes-card');
  T('sim nodes', () => {
    const list = snc.findOne(x => x.name === 'simulation-node-list');
    list.layoutMode = 'VERTICAL';
    list.itemSpacing = 12;
    list.counterAxisSizingMode = 'FIXED';
    list.primaryAxisSizingMode = 'AUTO';
    list.counterAxisAlignItems = 'MIN';
    list.layoutSizingHorizontal = 'FILL';
    for (const n of list.children) { n.layoutSizingHorizontal = 'FILL'; n.layoutSizingVertical = 'HUG'; }
    return R(list) + ' nodes=' + list.children.map(n => R(n)).join(',');
  });

  // 8. activity timeline -> wrapping description
  const act = mc.children.find(c => c.name === 'activity-card');
  T('activity', () => {
    const items = act.findAll(x => x.name === 'timeline-item');
    const info = [];
    for (const it of items) {
      it.counterAxisSizingMode = 'AUTO'; it.minHeight = 38;
      const desc = it.children.find(c => c.name === 'activity-description');
      desc.textAutoResize = 'HEIGHT';
      desc.layoutSizingHorizontal = 'FILL';
      const rail = it.children.find(c => c.name === 'timeline-rail');
      rail.layoutSizingVertical = 'FILL';
      const conn = rail.children.find(c => c.name === 'timeline-connector');
      if (conn) conn.layoutSizingVertical = 'FILL';
      info.push(R(it) + ' desc=' + R(desc));
    }
    return info.join(' | ');
  });

  out.push('FRAME ' + R(F) + ' main=' + R(mc));
  if (errs.length) out.push('ERRORS: ' + errs.join(' ;; '));
  return out;
`);
console.log(r.join('\n'));
