import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const __dir = path.dirname(fileURLToPath(import.meta.url));

export const CHANNEL = process.env.FX_CHANNEL || 'netwiz-sv3';

export async function call(command, params = {}) {
  const r = await fetch('http://127.0.0.1:3056/cmd', { method: 'POST', body: JSON.stringify({ channel: CHANNEL, command, params, timeoutMs: 120000 }) });
  const j = await r.json();
  if (!j.ok) throw new Error(command + ' ' + JSON.stringify(params).slice(0, 120) + ' → ' + j.error);
  return j.result;
}

// Run arbitrary async code inside the Figma plugin sandbox: (async (figma) => { ... })
export async function exec(code) {
  const wrapped = `try { const __r = await (async () => {\n${code}\n})(); return { __ok: true, v: __r }; } catch (e) { return { __ok: false, err: String(e && e.message || e) + ' | ' + String(e && e.stack || '') }; }`;
  const r = await call('exec', { code: wrapped });
  if (!r || !r.__ok) throw new Error('exec: ' + (r && r.err));
  return r.v;
}

export async function info(id) { return call('get_node_info', { nodeId: id }); }

export function walk(node, fn, depth = 0) {
  fn(node, depth);
  for (const c of node.children || []) walk(c, fn, depth + 1);
}

export function find(node, pred) {
  let hit = null;
  walk(node, (n) => { if (!hit && pred(n)) hit = n; });
  return hit;
}
export function findAll(node, pred) {
  const acc = [];
  walk(node, (n) => { if (pred(n)) acc.push(n); });
  return acc;
}
export const byName = (name) => (n) => n.name === name;

export async function setText(id, text) { return call('set_text_content', { nodeId: id, text }); }

export async function shot(id, file, scale = 0.5) {
  const r = await call('export_node_as_image', { nodeId: id, scale });
  const out = path.join(__dir, 'shots', file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(r.imageData, 'base64'));
  return out;
}

export function tree(node) {
  const root = node.absoluteBoundingBox || {};
  const out = [];
  walk(node, (n, d) => {
    const b = n.absoluteBoundingBox || {};
    out.push(`${'  '.repeat(d)}${n.type} "${n.name}" ${n.id} [${Math.round(b.x - root.x)},${Math.round(b.y - root.y)} ${Math.round(b.width)}x${Math.round(b.height)}]${n.characters ? ' "' + n.characters.slice(0, 60) + '"' : ''}`);
  });
  return out.join('\n');
}
