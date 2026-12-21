import { exec } from './lib.mjs';
const r = await exec(`
  const out = [];
  const vars = await figma.variables.getLocalVariablesAsync('COLOR');
  const byName = (col, name) => vars.find(v => v.name === name && v.variableCollectionId === col);
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const prim = cols.find(c => c.name === 'NetWiz · Primitives');
  const sem = cols.find(c => c.name === 'NetWiz · Color');
  let pS = byName(prim.id, 'status/success-strong');
  if (!pS) {
    pS = figma.variables.createVariable('status/success-strong', prim, 'COLOR');
    pS.setValueForMode(prim.modes[0].modeId, { r: 0x16/255, g: 0x65/255, b: 0x34/255, a: 1 });
    out.push('tạo status/success-strong #166534');
  }
  let sS = byName(sem.id, 'color/success-strong');
  if (!sS) {
    sS = figma.variables.createVariable('color/success-strong', sem, 'COLOR');
    sS.setValueForMode(sem.modes[0].modeId, figma.variables.createVariableAlias(pS));
    out.push('tạo color/success-strong → status/success-strong');
  }
  const sW = vars.find(v => v.id === 'VariableID:366:2812');
  const MAP = { 'VariableID:121:487': sS, 'VariableID:121:488': sW };
  let changed = 0, failed = 0;
  const per = {};
  for (const pid of ['8:1252', '8:1253']) {
    const p = await figma.getNodeByIdAsync(pid); await p.loadAsync();
    for (const n of p.findAll(n => n.type === 'TEXT')) {
      let fills; try { fills = n.fills; } catch (e) { continue; }
      if (!Array.isArray(fills)) continue;
      let hit = false;
      const next = fills.map(f => {
        const a = f.boundVariables && f.boundVariables.color;
        if (f.type === 'SOLID' && a && MAP[a.id]) { hit = true; return figma.variables.setBoundVariableForPaint(f, 'color', MAP[a.id]); }
        return f;
      });
      if (!hit) continue;
      try { n.fills = next; changed++; per[p.name] = (per[p.name] || 0) + 1; } catch (e) { failed++; }
    }
  }
  out.push('đã đổi ' + changed + ' chữ, lỗi ' + failed + ' ' + JSON.stringify(per));
  return out;
`);
console.log(r.join('\n'));
