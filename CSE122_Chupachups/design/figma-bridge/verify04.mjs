// SV3-04 verification: bindings, remaining old colours, arrows, contrast.
import { exec } from './lib.mjs';

const part1 = await exec(`
  const hex = c => [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  const out = [];
  const all = await figma.variables.getLocalVariablesAsync();
  for (const v of all) {
    if (v.name !== 'status/success-strong' && v.name !== 'status/warning-strong' && v.name !== 'status/success' && v.name !== 'status/warning' && v.name !== 'color/success-strong' && v.name !== 'color/warning-strong' && v.name !== 'color/success' && v.name !== 'color/warning') continue;
    const val = v.valuesByMode[Object.keys(v.valuesByMode)[0]];
    out.push(v.name + ' ' + v.id + ' -> ' + (val && val.id ? 'alias ' + val.id : '#' + hex(val)));
  }
  return out;
`);
console.log(part1.join('\n'));

const part2 = await exec(`
  const hex = c => [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  const out = [];
  for (const pid of ['8:1252', '8:1253', '0:1']) {
    const page = await figma.getNodeByIdAsync(pid);
    await page.loadAsync();
    const hits = { old: 0, strong: 0, arrow: 0, arrowRaw: 0, arrowHex: {} };
    const samples = [];
    for (const n of page.findAll(n => n.type === 'TEXT')) {
      let fs; try { fs = n.fills; } catch (e) { continue; }
      if (!Array.isArray(fs)) continue;
      for (const f of fs) {
        if (f.type !== 'SOLID') continue;
        const h = hex(f.color);
        if (h === '15803d' || h === 'b45309') { hits.old++; if (samples.length < 6) samples.push(h + ' "' + String(n.characters).slice(0, 20) + '" ' + n.name); }
        if (h === '166534' || h === '92400e') hits.strong++;
        const raw = String(n.characters).trim();
        if (raw === '\u2039' || raw === '\u203a') { hits.arrow++; hits.arrowHex[h] = (hits.arrowHex[h] || 0) + 1; }
      }
    }
    out.push(page.name + ': old=' + hits.old + ' strong=' + hits.strong + ' arrows=' + hits.arrow + ' ' + JSON.stringify(hits.arrowHex));
    for (const s of samples) out.push('   OLD ' + s);
  }
  return out;
`);
console.log(part2.join('\n'));

const lum = (r, g, b) => { const f = v => { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const cr = (a, b) => { const l1 = lum(...a), l2 = lum(...b); return ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); };
console.log('contrast vs white: #166534=' + cr([0x16, 0x65, 0x34], [255, 255, 255]) + ' #92400e=' + cr([0x92, 0x40, 0x0e], [255, 255, 255]) + ' | old #15803d=' + cr([0x15, 0x80, 0x3d], [255, 255, 255]) + ' #b45309=' + cr([0xb4, 0x53, 0x09], [255, 255, 255]) + ' | #475569=' + cr([0x47, 0x55, 0x69], [255, 255, 255]));
