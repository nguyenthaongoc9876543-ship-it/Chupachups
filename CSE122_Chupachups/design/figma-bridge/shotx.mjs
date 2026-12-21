import fs from 'node:fs';
import { exec } from './lib.mjs';
const [id, file, scale = '0.5'] = process.argv.slice(2);
const b64 = await exec(`
  const n = await figma.getNodeByIdAsync('${id}');
  const bytes = await n.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: ${scale} } });
  return figma.base64Encode(bytes);
`);
fs.mkdirSync('shots', { recursive: true });
fs.writeFileSync('shots/' + file, Buffer.from(b64, 'base64'));
console.log('shots/' + file);
