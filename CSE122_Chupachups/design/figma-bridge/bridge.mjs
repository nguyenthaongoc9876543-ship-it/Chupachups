// NetWiz Figma bridge — WebSocket server (port 3055) + HTTP control API (port 3056).
// No dependencies: minimal RFC 6455 implementation.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WS_PORT = 3055;
const HTTP_PORT = 3056;
const LOG_FILE = path.join(__dirname, 'bridge.log');

const clients = new Map(); // ws -> { channel }
const channels = new Map(); // channel -> Set<ws>
const pending = new Map(); // id -> { resolve, timer, ws }
const log = [];

function record(kind, text) {
  const line = `[${new Date().toISOString()}] ${kind}: ${text}`;
  log.push(line);
  if (log.length > 400) log.shift();
  try { fs.appendFileSync(LOG_FILE, line + '\n'); } catch (e) {}
}

// ---------- WebSocket framing ----------
function encodeFrame(opcode, payloadBuf) {
  const len = payloadBuf.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  header[0] = 0x80 | opcode;
  return Buffer.concat([header, payloadBuf]);
}

function sendJSON(ws, obj) {
  if (ws.destroyed || !ws.writable) return;
  try { ws.write(encodeFrame(0x1, Buffer.from(JSON.stringify(obj), 'utf8'))); } catch (e) { record('send-error', e.message); }
}

function attachSocket(ws) {
  clients.set(ws, { channel: null });
  let buf = Buffer.alloc(0);
  let fragOpcode = 0;
  let fragParts = [];
  let closed = false;

  ws.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const b0 = buf[0], b1 = buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        off = 10;
      }
      const maskLen = masked ? 4 : 0;
      if (buf.length < off + maskLen + len) return;
      let payload = buf.subarray(off + maskLen, off + maskLen + len);
      if (masked) {
        const mask = buf.subarray(off, off + 4);
        const out = Buffer.alloc(len);
        for (let i = 0; i < len; i++) out[i] = payload[i] ^ mask[i & 3];
        payload = out;
      } else {
        payload = Buffer.from(payload);
      }
      buf = buf.subarray(off + maskLen + len);

      if (opcode === 0x8) { // close
        closed = true;
        try { ws.end(encodeFrame(0x8, Buffer.alloc(0))); } catch (e) {}
        return;
      } else if (opcode === 0x9) { // ping
        try { ws.write(encodeFrame(0xA, payload)); } catch (e) {}
        continue;
      } else if (opcode === 0xA) { // pong
        continue;
      } else if (opcode === 0x1 || opcode === 0x2) {
        if (fin) handleText(ws, payload.toString('utf8'));
        else { fragOpcode = opcode; fragParts = [payload]; }
      } else if (opcode === 0x0) {
        fragParts.push(payload);
        if (fin) {
          const full = Buffer.concat(fragParts);
          fragParts = [];
          if (fragOpcode === 0x1) handleText(ws, full.toString('utf8'));
        }
      }
    }
  });

  ws.on('close', () => {
    const info = clients.get(ws);
    if (info && info.channel) {
      const set = channels.get(info.channel);
      if (set) { set.delete(ws); if (!set.size) channels.delete(info.channel); }
    }
    clients.delete(ws);
    record('close', `channel=${info && info.channel} clients=${clients.size}`);
  });
  ws.on('error', (e) => record('ws-error', e.message));

  sendJSON(ws, { type: 'system', message: 'Please join a channel to start chatting' });
  record('open', `clients=${clients.size}`);
}

function handleText(ws, text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { record('bad-json', text.slice(0, 200)); return; }
  if (data.type === 'join') {
    const channel = String(data.channel || '').trim();
    if (!channel) return;
    clients.set(ws, { channel });
    if (!channels.has(channel)) channels.set(channel, new Set());
    channels.get(channel).add(ws);
    record('join', `channel=${channel} clients=${clients.size}`);
    sendJSON(ws, { type: 'system', message: 'Joined channel: ' + channel, channel });
    sendJSON(ws, { type: 'system', message: { id: data.id, result: 'Connected to channel: ' + channel }, channel });
    return;
  }
  if (data.type === 'message') {
    const channel = data.channel || (clients.get(ws) || {}).channel;
    const inner = data.message || {};
    if (inner.id && pending.has(inner.id)) {
      const p = pending.get(inner.id);
      pending.delete(inner.id);
      clearTimeout(p.timer);
      record('result', `id=${inner.id} ${inner.error ? 'ERROR: ' + inner.error : 'ok ' + JSON.stringify(inner.result).slice(0, 120)}`);
      p.resolve(inner);
      return;
    }
    // forward to other clients in the channel
    const set = channels.get(channel);
    if (set) for (const other of set) if (other !== ws) sendJSON(other, { type: 'broadcast', message: inner, sender: 'peer', channel });
    return;
  }
  if (data.type === 'progress_update') {
    const channel = data.channel || (clients.get(ws) || {}).channel;
    const set = channels.get(channel);
    if (set) for (const other of set) if (other !== ws) sendJSON(other, data);
  }
}

// ---------- WS server ----------
const wsServer = http.createServer((req, res) => { res.writeHead(426); res.end('WebSocket only'); });
wsServer.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + accept + '\r\n\r\n'
  );
  socket.setNoDelay(true);
  attachSocket(socket);
});
wsServer.on('error', (e) => { record('ws-server-error', e.message); console.error(e); });

function listenWS(host, cb) {
  wsServer.once('error', cb);
  wsServer.listen(WS_PORT, host, () => { wsServer.removeListener('error', cb); record('listen', `ws ${host}:${WS_PORT}`); cb(null); });
}
listenWS('::', (err) => {
  if (err) listenWS('0.0.0.0', (err2) => { if (err2) record('fatal', 'cannot bind ' + WS_PORT + ': ' + err2.message); });
});

// ---------- HTTP control ----------
function json(res, code, obj) {
  const body = JSON.stringify(obj, null, 1);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

function activeChannel() {
  // most recently joined channel
  for (let i = log.length - 1; i >= 0; i--) {
    const m = /join: channel=(\S+)/.exec(log[i]);
    if (m && channels.has(m[1])) return m[1];
  }
  const keys = Array.from(channels.keys());
  return keys.length ? keys[keys.length - 1] : null;
}

const httpServer = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (req.method === 'GET' && url.pathname === '/status') {
    return json(res, 200, {
      clients: clients.size,
      channels: Array.from(channels.keys()),
      active: activeChannel(),
      pending: Array.from(pending.keys())
    });
  }
  if (req.method === 'GET' && url.pathname === '/log') {
    const n = parseInt(url.searchParams.get('n') || '60', 10);
    return json(res, 200, { lines: log.slice(-n) });
  }
  if (req.method === 'POST' && url.pathname === '/cmd') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      let payload;
      try { payload = JSON.parse(body || '{}'); } catch (e) { return json(res, 400, { ok: false, error: 'bad json' }); }
      const channel = payload.channel || activeChannel();
      if (!channel || !channels.has(channel)) return json(res, 409, { ok: false, error: 'no plugin connected (click Connect in the plugin)' });
      const set = channels.get(channel);
      const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const timeoutMs = Math.min(payload.timeoutMs || 25000, 120000);
      const timer = setTimeout(() => {
        if (pending.has(id)) { pending.delete(id); json(res, 504, { ok: false, error: 'timeout waiting for plugin', id }); }
      }, timeoutMs);
      pending.set(id, {
        timer,
        resolve: (inner) => {
          if (inner.error) json(res, 200, { ok: false, error: inner.error, result: inner.result });
          else json(res, 200, { ok: true, result: inner.result });
        }
      });
      const msg = { type: 'broadcast', message: { id, command: payload.command, params: payload.params || {} }, sender: 'peer', channel };
      record('cmd', `${payload.command} id=${id} channel=${channel}`);
      for (const ws of set) sendJSON(ws, msg);
    });
    return;
  }
  json(res, 404, { ok: false, error: 'not found' });
});
httpServer.listen(HTTP_PORT, '127.0.0.1', () => {
  record('listen', `http 127.0.0.1:${HTTP_PORT}`);
  console.log('Bridge ready: ws://localhost:' + WS_PORT + '  |  control http://127.0.0.1:' + HTTP_PORT);
});
