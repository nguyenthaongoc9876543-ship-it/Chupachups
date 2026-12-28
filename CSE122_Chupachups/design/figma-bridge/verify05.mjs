// SV3-05 verify: overflow + structure checks for a tablet frame.
import { exec } from './lib.mjs';
const id = process.argv[2] || '477:10563';
const r = await exec(`
  const F = await figma.getNodeByIdAsync('${id}');
  const out = [];
  const R = n => Math.round(n.width) + 'x' + Math.round(n.height);
  out.push('FRAME ' + F.name + ' ' + R(F) + ' sz=' + F.primaryAxisSizingMode + '/' + F.counterAxisSizingMode);
  // 1. overflow scan
  const over = [];
  const walk = (n) => {
    for (const c of (n.children || [])) {
      if (c.visible === false) continue;
      if (c.layoutPositioning === 'ABSOLUTE') { walk(c); continue; }
      const eps = 0.6;
      const rOver = c.x + c.width - n.width;
      const bOver = c.y + c.height - n.height;
      if (rOver > eps || bOver > eps) {
        over.push('OVER ' + c.type + ' ' + c.name + ' in ' + n.type + ' ' + n.name + ': right+' + Math.round(rOver) + ' bottom+' + Math.round(bOver) + ' child=' + R(c) + ' parent=' + R(n) + (c.type === 'TEXT' ? ' "' + c.characters.slice(0, 28) + '"' : ''));
      }
      if (c.type === 'TEXT') {
        // natural width vs box for non-wrapping text
        if (c.textAutoResize === 'WIDTH_AND_HEIGHT' && n.layoutMode && n.layoutMode !== 'NONE') {
          const avail = n.width - (n.paddingLeft || 0) - (n.paddingRight || 0);
          // only flag if the text's own box exceeds the parent's content box
          if (c.x + c.width > n.width + eps) over.push('TEXTWIDE ' + c.name + ' "' + c.characters.slice(0, 28) + '" ' + Math.round(c.width) + ' in ' + n.name + ' ' + Math.round(n.width));
        }
      }
      walk(c);
    }
  };
  walk(F);
  out.push('--- overflow (' + over.length + ')');
  out.push(...over.slice(0, 40));
  // 2. key nodes
  const shell = F.children.find(c => c.name === 'admin-shell') || F.children.find(c => c.name === 'desktop-shell');
  const mc = shell.children.find(c => c.name === 'main-content');
  out.push('--- main children');
  for (const c of mc.children) out.push('  ' + c.name + ' ' + R(c) + ' @' + Math.round(c.x) + ',' + Math.round(c.y));
  const sb = F.children.find(c => c.name === 'admin-sidebar');
  const sm = await sb.getMainComponentAsync();
  out.push('sidebar main=' + (sm ? sm.name : 'null') + ' ' + R(sb));
  const hdr = shell.children.find(c => c.name === 'admin-header');
  out.push('header ' + R(hdr) + ' searchVis=' + hdr.findOne(x => x.name === 'header-search').visible + ' userNameVis=' + hdr.findOne(x => x.name === 'header-user-name').visible + ' left=' + R(hdr.findOne(x => x.name === 'header-left')) + ' actions=' + R(hdr.findOne(x => x.name === 'header-actions')));
  const sg = mc.findOne(x => x.name === 'stats-grid');
  if (sg) out.push('stats-grid ' + R(sg) + ' cards=' + sg.children.map(c => R(c) + ' hdr=' + R(c.findOne(x => x.name === 'stat-header')) + ' lbl=' + R(c.findOne(x => x.name === 'stat-label'))).join(' | '));
  const pag = mc.findOne(x => x.name === 'pagination');
  if (pag) out.push('pagination ' + R(pag) + ' range=' + R(pag.children[0]) + ' btns=' + R(pag.children[1]) + ' rangeH=' + pag.children[0].height);
  const tbl = mc.findOne(x => x.name === 'accounts-table');
  if (tbl) out.push('table ' + R(tbl) + ' header=' + R(tbl.children[0]) + ' row0=' + R(tbl.children[1]) + ' row0kids=' + tbl.children[1].children.map(c => c.name + ' ' + R(c)).join(','));
  const cols = mc.findOne(x => x.name === 'chart-plot');
  if (cols) out.push('chart-plot ' + R(cols) + ' cols=' + cols.children.filter(c => c.name === 'chart-column').map(c => R(c)).join(',') + ' guides=' + R(cols.children[0]));
  const ac = mc.findOne(x => x.name === 'accounts-card');
  if (ac) out.push('accounts-card ' + R(ac) + ' header=' + R(ac.children[0]) + ' heading=' + R(ac.children[0].children[0]) + ' sub=' + R(ac.children[0].children[0].children[1]));
  const ov = mc.findOne(x => x.name === 'account-overview');
  if (ov) out.push('account-overview ' + R(ov) + ' wrap=' + ov.layoutWrap + ' ' + ov.children.map(c => R(c)).join(','));
  const fl = mc.findOne(x => x.name === 'account-filters');
  if (fl) out.push('filters ' + R(fl) + ' kids=' + fl.children.map(c => c.name + ' ' + R(c)).join(','));
  const rs = mc.findOne(x => x.name === 'role-summary');
  if (rs) out.push('role-summary ' + R(rs) + ' ' + rs.children.map(c => R(c) + '/' + R(c.findOne(x => x.name === 'role-capability'))).join(','));
  return out;
`);
console.log(r.join('\n'));
