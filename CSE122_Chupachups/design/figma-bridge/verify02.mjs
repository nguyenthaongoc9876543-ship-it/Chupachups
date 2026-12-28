import { exec } from './lib.mjs';
const r = await exec(`
  const out = [];
  for (const id of ['471:8781','471:8897','471:9013','471:9131','471:9149','471:9167']) {
    const f = await figma.getNodeByIdAsync(id);
    out.push('== ' + f.name + ' [' + Math.round(f.x) + ',' + Math.round(f.y) + ' ' + Math.round(f.width) + 'x' + Math.round(f.height) + '] parent=' + f.parent.name);
    const texts = f.findAll(n => n.type === 'TEXT' && ['header-title','heading-title','heading-description','state-title','state-description','button-label','avatar-initials','header-breadcrumb','footer-meta'].includes(n.name));
    out.push('   ' + texts.map(t => t.name + '=' + t.characters).join(' | '));
    const navs = f.findAll(n => n.type === 'INSTANCE' && /^nav-(dashboard|analytics)$/.test(n.name));
    for (const nv of navs) { const fl = nv.fills && nv.fills[0]; out.push('   ' + nv.name + ' fill=' + (fl && fl.color ? [fl.color.r,fl.color.g,fl.color.b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('') : 'none')); }
    const hdr = f.findOne(n => n.type === 'INSTANCE' && /header/.test(n.name));
    if (hdr) out.push('   header props=' + JSON.stringify(Object.fromEntries(Object.entries(hdr.componentProperties).map(([k,v])=>[k,v.value]))));
  }
  const sec = await figma.getNodeByIdAsync('355:1780'); const msec = await figma.getNodeByIdAsync('353:946');
  out.push('sections: ' + sec.width + 'x' + sec.height + ' / ' + msec.width + 'x' + msec.height);
  return out;
`);
console.log(r.join('\n'));
