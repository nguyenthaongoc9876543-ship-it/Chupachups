// SV3-05: build "Quản lý người dùng · Tablet 768" (clone of 22:481) in section Admin.
import { exec } from './lib.mjs';
const r = await exec(`
  const sec = await figma.getNodeByIdAsync('20:165');
  const NAME = 'Quản lý người dùng · Tablet · Mặc định';
  const old = sec.children.find(c => c.name === NAME);
  if (old) old.remove();
  const src = await figma.getNodeByIdAsync('22:481');
  const F = src.clone();
  F.name = NAME;
  sec.appendChild(F);
  F.x = 2384; F.y = 1840;
  F.resize(768, F.height);
  const out = ['clone ' + F.id + ' ' + Math.round(F.width) + 'x' + Math.round(F.height)]; const errs = [];
  const T = (label, fn) => { try { const v = fn(); if (v !== undefined) out.push(label + ': ' + v); } catch (e) { errs.push(label + ': ' + e.message); } };
  const TA = async (label, fn) => { try { const v = await fn(); if (v !== undefined) out.push(label + ': ' + v); } catch (e) { errs.push(label + ': ' + e.message); } };
  const R = n => Math.round(n.width) + 'x' + Math.round(n.height);

  const shell = F.children.find(c => c.name === 'desktop-shell');
  const mc = shell.children.find(c => c.name === 'main-content');
  const hdr = shell.children.find(c => c.name === 'admin-header');
  const sidebar = F.children.find(c => c.name === 'admin-sidebar');

  // 1. sidebar -> tablet variant, nav-users active
  await TA('sidebar swap', async () => {
    const comp = await figma.getNodeByIdAsync('78:2283');
    await sidebar.swapComponent(comp);
    const dash = sidebar.findOne(x => x.type === 'INSTANCE' && x.name === 'nav-dashboard');
    const users = sidebar.findOne(x => x.type === 'INSTANCE' && x.name === 'nav-users');
    await dash.swapComponent(await figma.getNodeByIdAsync('78:2175'));
    await users.swapComponent(await figma.getNodeByIdAsync('78:2178'));
    const m = await sidebar.getMainComponentAsync();
    const md = await dash.getMainComponentAsync();
    const mu = await users.getMainComponentAsync();
    return (m ? m.name : 'null') + ' ' + R(sidebar) + ' | nav-dashboard=' + (md ? md.name : '?') + ' nav-users=' + (mu ? mu.name : '?');
  });

  // 2. header: hide search + user name
  T('header hides', () => {
    hdr.findOne(x => x.name === 'header-search').visible = false;
    hdr.findOne(x => x.name === 'header-user-name').visible = false;
    return 'search+user hidden; left=' + R(hdr.findOne(x => x.name === 'header-left')) + ' actions=' + R(hdr.findOne(x => x.name === 'header-actions'));
  });

  // 3. account-overview -> wrap 2x2
  const ov = mc.children.find(c => c.name === 'account-overview');
  T('overview wrap', () => {
    ov.layoutWrap = 'WRAP'; ov.counterAxisSpacing = 16; ov.itemSpacing = 16;
    for (const c of ov.children) { c.layoutSizingHorizontal = 'FIXED'; c.resize(222, c.height); c.layoutSizingVertical = 'HUG'; }
    ov.layoutSizingVertical = 'HUG';
    return ov.layoutWrap + ' ' + R(ov) + ' ' + ov.children.map(c => R(c)).join(',');
  });

  // 4. filters -> 2 lines
  const card = mc.children.find(c => c.name === 'account-management-card');
  const filters = card.children.find(c => c.name === 'account-filters');
  T('filters', () => {
    const input = filters.children.find(c => c.name === 'input');
    const selects = filters.children.filter(c => c.name === 'select');
    const btn = filters.children.find(c => c.name === 'action-button');
    const row2 = figma.createFrame();
    row2.name = 'filter-row-2'; row2.fills = []; row2.clipsContent = false;
    row2.layoutMode = 'HORIZONTAL'; row2.itemSpacing = 12; row2.counterAxisAlignItems = 'MAX';
    row2.primaryAxisSizingMode = 'FIXED'; row2.counterAxisSizingMode = 'AUTO';
    filters.layoutMode = 'VERTICAL'; filters.itemSpacing = 12; filters.counterAxisAlignItems = 'MIN';
    filters.appendChild(row2);
    filters.layoutSizingHorizontal = 'FILL';
    input.layoutSizingHorizontal = 'FILL'; input.layoutSizingVertical = 'HUG';
    row2.appendChild(selects[0]); row2.appendChild(selects[1]); row2.appendChild(btn);
    row2.layoutSizingHorizontal = 'FILL';
    selects[0].layoutSizingHorizontal = 'FILL';
    selects[1].layoutSizingHorizontal = 'FILL';
    filters.layoutSizingVertical = 'HUG';
    return R(filters) + ' row2=' + R(row2) + ' kids=' + row2.children.map(c => c.name + ' ' + R(c)).join(',');
  });

  // 5. table -> 3-line rows
  const tbl = card.children.find(c => c.name === 'accounts-table');
  T('table header', () => {
    const h = tbl.children.find(c => c.name === 'table-header');
    const cols = h.children.filter(c => c.name === 'column-heading');
    const labels = cols.map(c => (c.findOne(x => x.type === 'TEXT') || { characters: '' }).characters);
    cols[1].remove(); cols[4].remove();
    const act = h.children.find(c => c.name === 'account-actions');
    if (act) act.remove();
    const rest = h.children.filter(c => c.name === 'column-heading');
    h.itemSpacing = 8;
    rest[0].layoutSizingHorizontal = 'FILL';
    rest[1].layoutGrow = 0; rest[1].layoutSizingHorizontal = 'FIXED'; rest[1].resize(82, rest[1].height);
    rest[2].layoutGrow = 0; rest[2].layoutSizingHorizontal = 'FIXED'; rest[2].resize(81, rest[2].height);
    return R(h) + ' labels=[' + labels.join('|') + '] cols=' + rest.map(c => Math.round(c.width)).join(',');
  });
  T('table rows', () => {
    const rows = tbl.children.filter(c => c.name === 'table-row');
    const mkLine = (name, gap, justify) => {
      const f = figma.createFrame();
      f.name = name; f.fills = []; f.clipsContent = false;
      f.layoutMode = 'HORIZONTAL'; f.itemSpacing = gap; f.counterAxisAlignItems = justify === 'MAX' ? 'CENTER' : 'CENTER';
      f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'AUTO';
      if (justify) f.primaryAxisAlignItems = justify;
      return f;
    };
    const info = [];
    for (const row of rows) {
      const acct = row.children.find(c => c.name === 'account-cell');
      const email = row.children.find(c => c.name === 'email-cell');
      const role = row.children.find(c => c.name === 'role-cell');
      const status = row.children.find(c => c.name === 'status-cell');
      const last = row.children.find(c => c.name === 'last-login-cell');
      const acts = row.children.find(c => c.name === 'account-actions');
      last.remove();
      row.layoutMode = 'VERTICAL'; row.itemSpacing = 4;
      row.paddingTop = 10; row.paddingBottom = 10; row.paddingLeft = 16; row.paddingRight = 16;
      row.counterAxisSizingMode = 'FIXED'; row.primaryAxisSizingMode = 'AUTO'; row.counterAxisAlignItems = 'MIN';
      row.layoutSizingHorizontal = 'FILL';
      const l1 = mkLine('row-line-1', 8);
      row.appendChild(l1); l1.layoutSizingHorizontal = 'FILL';
      l1.appendChild(acct); l1.appendChild(role); l1.appendChild(status);
      acct.layoutSizingHorizontal = 'FILL';
      role.layoutGrow = 0; role.layoutSizingHorizontal = 'FIXED'; role.resize(82, role.height);
      status.layoutGrow = 0; status.layoutSizingHorizontal = 'FIXED'; status.resize(81, status.height);
      const l2 = mkLine('row-line-2', 0);
      row.appendChild(l2); l2.layoutSizingHorizontal = 'FILL';
      l2.appendChild(email);
      email.paddingLeft = 38; email.layoutSizingHorizontal = 'FILL';
      const l3 = mkLine('row-line-3', 0, 'MAX');
      row.appendChild(l3); l3.layoutSizingHorizontal = 'FILL';
      l3.appendChild(acts);
      acts.layoutGrow = 0; acts.layoutSizingHorizontal = 'HUG'; acts.layoutSizingVertical = 'HUG';
      row.layoutSizingVertical = 'HUG';
      info.push(R(row) + ' l1=' + R(l1) + ' l2=' + R(l2) + ' l3=' + R(l3) + ' acts=' + R(acts));
    }
    return info.join(' | ');
  });

  // 6. role-help-card -> role summary vertical
  const help = mc.children.find(c => c.name === 'role-help-card');
  T('role summary', () => {
    const rs = help.children.find(c => c.name === 'role-summary');
    rs.layoutMode = 'VERTICAL'; rs.itemSpacing = 12; rs.counterAxisAlignItems = 'MIN';
    rs.layoutSizingHorizontal = 'FILL';
    for (const d of rs.children) { d.layoutSizingHorizontal = 'FILL'; d.layoutSizingVertical = 'HUG'; }
    rs.layoutSizingVertical = 'HUG';
    return R(rs) + ' cards=' + rs.children.map(d => R(d) + ' cap=' + R(d.findOne(x => x.name === 'role-capability'))).join(' | ');
  });

  out.push('FRAME ' + R(F) + ' main=' + R(mc));
  if (errs.length) out.push('ERRORS: ' + errs.join(' ;; '));
  return out;
`);
console.log(r.join('\n'));
