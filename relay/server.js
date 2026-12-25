'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const REGION = process.env.CLOUD_REGION || 'europe-west2';
const VERSION = '5.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');
const DOWNLOAD_FILE_RE = /^[A-Za-z0-9._-]+\.(apk|zip)$/;

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = 250;
const HEARTBEAT_MS = 25000;
const ROOM_IDLE_TTL_MS = 10 * 60 * 1000;
const VALID_MAPS = new Set(['desert_town', 'harbor_warehouse', 'pool_cqb']);
const VALID_MODES = new Set([0, 1]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
};

const rooms = new Map(); // code -> Room
let nextPeerId = 1;
let totalMatchesStarted = 0;
let lastServerTs = 0;

function nextServerTs() {
  const now = Date.now();
  if (now > lastServerTs) lastServerTs = now;
  return lastServerTs;
}

function sanitizeName(name, fallback = 'OPERATÖR') {
  const s = String(name || '').trim().replace(/[^\p{L}\p{N}_\- ]/gu, '').slice(0, 16);
  return s.length > 0 ? s : fallback;
}

function generateRoomCode() {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch (_) {
      // ignore closed socket race
    }
  }
}

function broadcastRoom(room, payload, excludePeerId = -1) {
  const msg = JSON.stringify(payload);
  for (const [pid, member] of room.players) {
    if (pid === excludePeerId) continue;
    if (member.ws && member.ws.readyState === WebSocket.OPEN) {
      try {
        member.ws.send(msg);
      } catch (_) {}
    }
  }
}

function serializeRoom(room) {
  const players = [];
  for (const [pid, m] of room.players) {
    players.push({
      id: pid,
      name: m.name,
      team: m.team,
      ready: m.ready,
      is_host: pid === room.hostId,
      ping: m.ping,
    });
  }
  return {
    code: room.code,
    host_id: room.hostId,
    map: room.map,
    mode: room.mode,
    fill_bots: room.fillBots,
    max_players: room.maxPlayers,
    in_match: room.inMatch,
    seed: room.seed,
    players,
  };
}

function broadcastRoomUpdate(room) {
  broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
}

function countOnlinePlayers() {
  let total = 0;
  for (const r of rooms.values()) total += r.players.size;
  return total;
}

function removePlayerFromRoom(ws) {
  const code = ws._roomCode;
  const pid = ws._peerId;
  if (!code || !rooms.has(code)) return;
  const room = rooms.get(code);
  room.players.delete(pid);
  ws._roomCode = null;

  if (room.players.size === 0) {
    rooms.delete(code);
    return;
  }
  room.lastActiveAt = Date.now();
  if (room.hostId === pid) {
    room.hostId = room.players.keys().next().value;
    const newHost = room.players.get(room.hostId);
    if (newHost) newHost.ready = true;
  }
  broadcastRoom(room, { type: 'peer_left', id: pid });
  broadcastRoomUpdate(room);
}

function handleMessage(ws, raw) {
  let msg;
  try {
    msg = JSON.parse(raw.toString());
  } catch (_) {
    return sendJson(ws, { type: 'error', code: 'BAD_JSON', message: 'Geçersiz JSON mesajı.' });
  }
  const type = String(msg.type || '');

  if (type === 'ping') {
    const ts = Number(msg.ts || 0);
    if (ws._roomCode && rooms.has(ws._roomCode)) {
      const m = rooms.get(ws._roomCode).players.get(ws._peerId);
      if (m && typeof msg.last_ping === 'number') {
        m.ping = Math.max(0, Math.min(999, Math.round(msg.last_ping)));
      }
    }
    return sendJson(ws, { type: 'pong', ts, srv: Date.now() });
  }

  if (type === 'create_room') {
    removePlayerFromRoom(ws);
    if (rooms.size >= MAX_ROOMS) {
      return sendJson(ws, { type: 'error', code: 'SERVER_FULL', message: 'Sunucu şu an dolu, lütfen tekrar deneyin.' });
    }
    const code = generateRoomCode();
    const mapId = VALID_MAPS.has(msg.map) ? msg.map : 'desert_town';
    const modeId = VALID_MODES.has(Number(msg.mode)) ? Number(msg.mode) : 0;
    const fillBots = Boolean(msg.fill_bots);
    const maxPlayers = Math.max(2, Math.min(10, Number(msg.max_players || 10)));
    const team = Number(msg.team) === 1 ? 1 : 0;
    const name = sanitizeName(msg.name, `OYUNCU-${ws._peerId}`);

    const room = {
      code,
      hostId: ws._peerId,
      map: mapId,
      mode: modeId,
      fillBots,
      maxPlayers,
      inMatch: false,
      seed: Math.floor(Math.random() * 1000000),
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      players: new Map(),
    };
    room.players.set(ws._peerId, { ws, name, team, ready: true, ping: 0 });
    rooms.set(code, room);
    ws._roomCode = code;

    return sendJson(ws, {
      type: 'room_joined',
      code,
      peer_id: ws._peerId,
      is_host: true,
      room: serializeRoom(room),
    });
  }

  if (type === 'join_room') {
    const code = String(msg.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!rooms.has(code)) {
      return sendJson(ws, { type: 'error', code: 'ROOM_NOT_FOUND', message: `"${code}" kodlu oda bulunamadı.` });
    }
    const room = rooms.get(code);
    if (room.players.size >= room.maxPlayers) {
      return sendJson(ws, { type: 'error', code: 'ROOM_FULL', message: 'Oda dolu.' });
    }
    if (ws._roomCode && ws._roomCode !== code) {
      removePlayerFromRoom(ws);
    }

    // Balance team automatically if not specified
    let ctCount = 0;
    let tCount = 0;
    for (const m of room.players.values()) {
      if (m.team === 0) ctCount++;
      else tCount++;
    }
    let team = ctCount <= tCount ? 0 : 1;
    if (msg.team === 0 || msg.team === 1) {
      if ((msg.team === 0 && ctCount < 5) || (msg.team === 1 && tCount < 5)) {
        team = msg.team;
      }
    }
    const name = sanitizeName(msg.name, `OYUNCU-${ws._peerId}`);
    room.players.set(ws._peerId, { ws, name, team, ready: true, ping: 0 });
    room.lastActiveAt = Date.now();
    ws._roomCode = code;

    sendJson(ws, {
      type: 'room_joined',
      code,
      peer_id: ws._peerId,
      is_host: room.hostId === ws._peerId,
      room: serializeRoom(room),
    });
    broadcastRoomUpdate(room);

    // Late join if match already started
    if (room.inMatch) {
      sendJson(ws, {
        type: 'match_start',
        map: room.map,
        mode: room.mode,
        fill_bots: room.fillBots,
        seed: room.seed,
        players: serializeRoom(room).players,
      });
    }
    return;
  }

  if (type === 'leave_room') {
    removePlayerFromRoom(ws);
    return sendJson(ws, { type: 'room_left' });
  }

  const room = ws._roomCode ? rooms.get(ws._roomCode) : null;
  if (!room) {
    return sendJson(ws, { type: 'error', code: 'NOT_IN_ROOM', message: 'Önce bir odaya katılın.' });
  }
  const member = room.players.get(ws._peerId);
  if (!member) return;
  room.lastActiveAt = Date.now();

  if (type === 'set_team') {
    const t = Number(msg.team) === 1 ? 1 : 0;
    member.team = t;
    return broadcastRoomUpdate(room);
  }

  if (type === 'set_ready') {
    member.ready = Boolean(msg.ready);
    return broadcastRoomUpdate(room);
  }

  if (type === 'update_room') {
    if (room.hostId !== ws._peerId) return;
    if (VALID_MAPS.has(msg.map)) room.map = msg.map;
    if (VALID_MODES.has(Number(msg.mode))) room.mode = Number(msg.mode);
    if (typeof msg.fill_bots === 'boolean') room.fillBots = msg.fill_bots;
    return broadcastRoomUpdate(room);
  }

  if (type === 'start_match') {
    if (room.hostId !== ws._peerId) {
      return sendJson(ws, { type: 'error', code: 'NOT_HOST', message: 'Maçı sadece oda kurucusu başlatabilir.' });
    }
    room.inMatch = true;
    room.seed = Math.floor(Math.random() * 1000000);
    totalMatchesStarted++;
    const payload = {
      type: 'match_start',
      map: room.map,
      mode: room.mode,
      fill_bots: room.fillBots,
      seed: room.seed,
      players: serializeRoom(room).players,
    };
    return broadcastRoom(room, payload);
  }

  if (type === 'end_match') {
    if (room.hostId !== ws._peerId) return;
    room.inMatch = false;
    return broadcastRoomUpdate(room);
  }

  if (type === 'state') {
    // Low-latency volatile state relay (20 Hz)
    const out = {
      type: 'peer_state',
      id: ws._peerId,
      p: Array.isArray(msg.p) ? msg.p.slice(0, 3) : [0, 0, 0],
      y: Number(msg.y || 0),
      pt: Number(msg.pt || 0),
      v: Array.isArray(msg.v) ? msg.v.slice(0, 3) : [0, 0, 0],
      c: Boolean(msg.c),
      w: String(msg.w || 'weapon_pistol').slice(0, 32),
      a: String(msg.a || 'Idle').slice(0, 20),
      hp: Math.max(0, Math.min(100, Number(msg.hp ?? 100))),
      al: msg.al !== false,
      f: Boolean(msg.f),
      t: Number(msg.t || Date.now()),
      st: nextServerTs(),
    };
    return broadcastRoom(room, out, ws._peerId);
  }

  if (type === 'event') {
    const kind = String(msg.kind || '').slice(0, 24);
    const isBotSync = kind === 'bot_sync' || kind === 'bot_states';
    const rawData = msg.data && typeof msg.data === 'object' ? msg.data : {};
    const st = isBotSync ? nextServerTs() : 0;
    const out = {
      type: 'peer_event',
      id: ws._peerId,
      kind,
      data: isBotSync ? { ...rawData, st } : rawData,
    };
    if (isBotSync) {
      out.st = st;
    }
    if (typeof msg.to === 'number' && room.players.has(msg.to)) {
      return sendJson(room.players.get(msg.to).ws, out);
    }
    return broadcastRoom(room, out, msg.include_self ? -1 : ws._peerId);
  }
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
}

function streamFile(req, res, filePath, opts) {
  const stream = fs.createReadStream(filePath, opts);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    if (!res.writableEnded) {
      res.end('Internal Server Error');
    }
  });
  req.on('close', () => {
    if (!stream.destroyed) stream.destroy();
  });
  stream.pipe(res);
}

function serveDownload(req, res, urlPath) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET, HEAD, OPTIONS' });
    return res.end('Method Not Allowed');
  }
  const rawName = urlPath.slice('/downloads/'.length);
  let filename;
  try {
    filename = decodeURIComponent(rawName);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }
  if (!DOWNLOAD_FILE_RE.test(filename)) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Invalid filename');
  }
  const resolved = path.resolve(DOWNLOADS_DIR, filename);
  if (!resolved.startsWith(DOWNLOADS_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }
  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const total = stat.size;
    const ext = path.extname(filename).toLowerCase();
    const contentType = ext === '.apk' ? 'application/vnd.android.package-archive' : 'application/zip';
    const baseHeaders = {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
    };

    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
      if (!match || (match[1] === '' && match[2] === '') || total === 0) {
        res.writeHead(416, {
          ...baseHeaders,
          'Content-Range': `bytes */${total}`,
        });
        return res.end();
      }
      let start;
      let end;
      if (match[1] === '') {
        const suffix = Number(match[2]);
        if (!Number.isSafeInteger(suffix) || suffix <= 0) {
          res.writeHead(416, {
            ...baseHeaders,
            'Content-Range': `bytes */${total}`,
          });
          return res.end();
        }
        start = Math.max(0, total - suffix);
        end = total - 1;
      } else {
        start = Number(match[1]);
        end = match[2] === '' ? total - 1 : Number(match[2]);
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= total || end < start) {
          res.writeHead(416, {
            ...baseHeaders,
            'Content-Range': `bytes */${total}`,
          });
          return res.end();
        }
        end = Math.min(end, total - 1);
      }
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Content-Length': chunkSize,
      });
      if (req.method === 'HEAD') return res.end();
      return streamFile(req, res, resolved, { start, end });
    }

    res.writeHead(200, {
      ...baseHeaders,
      'Content-Length': total,
    });
    if (req.method === 'HEAD') return res.end();
    return streamFile(req, res, resolved);
  });
}

function serveStatic(req, res, urlPath) {
  let cleanPath;
  try {
    cleanPath = decodeURIComponent(urlPath.split('?')[0]);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }
  if (cleanPath === '/') cleanPath = '/index.html';
  const resolved = path.resolve(PUBLIC_DIR, '.' + path.sep + cleanPath.replace(/^[/\\]+/, ''));
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      const fallback = path.join(PUBLIC_DIR, 'index.html');
      if (!path.extname(cleanPath) && fs.existsSync(fallback)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        if (req.method === 'HEAD') return res.end();
        return streamFile(req, res, fallback);
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const headers = { 'Content-Type': mime, 'Content-Length': stat.size };
    if (cleanPath === '/version.json') {
      headers['Cache-Control'] = 'no-cache, max-age=60';
      headers['Access-Control-Allow-Origin'] = '*';
    } else if (['.glb', '.png', '.jpg', '.jpeg', '.webp', '.woff2', '.ttf'].includes(ext)) {
      headers['Cache-Control'] = 'public, max-age=86400';
    } else {
      headers['Cache-Control'] = 'public, max-age=120';
    }
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    streamFile(req, res, resolved);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  if (urlPath.startsWith('/downloads/')) {
    return serveDownload(req, res, urlPath);
  }

  if (urlPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({
      ok: true,
      version: VERSION,
      uptime: Math.floor(process.uptime()),
      rooms: rooms.size,
      players: countOnlinePlayers(),
    }));
  }

  if (urlPath === '/api/stats') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    return res.end(JSON.stringify({
      ok: true,
      activeRooms: rooms.size,
      onlinePlayers: countOnlinePlayers(),
      totalMatchesStarted,
      version: VERSION,
      region: REGION,
    }));
  }

  if (urlPath === '/api/rooms') {
    const list = [];
    for (const r of rooms.values()) {
      list.push({
        map: r.map,
        mode: r.mode,
        players: r.players.size,
        maxPlayers: r.maxPlayers,
        inMatch: r.inMatch,
        fillBots: r.fillBots,
      });
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    return res.end(JSON.stringify({ ok: true, rooms: list }));
  }

  return serveStatic(req, res, req.url || '/');
});

const wss = new WebSocketServer({
  server,
  path: '/ws',
  maxPayload: 16 * 1024,
  perMessageDeflate: false,
});

wss.on('connection', (ws, req) => {
  if (req && req.socket && typeof req.socket.setNoDelay === 'function') {
    req.socket.setNoDelay(true);
  }
  ws._peerId = nextPeerId++;
  ws._roomCode = null;
  ws.isAlive = true;

  sendJson(ws, {
    type: 'welcome',
    peer_id: ws._peerId,
    version: VERSION,
    server_time: Date.now(),
  });

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (data) => {
    ws.isAlive = true;
    handleMessage(ws, data);
  });

  ws.on('close', () => removePlayerFromRoom(ws));
  ws.on('error', () => removePlayerFromRoom(ws));
});

const heartbeat = setInterval(() => {
  const now = Date.now();
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      removePlayerFromRoom(ws);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
  for (const [code, room] of rooms) {
    if (room.players.size === 0 || (now - room.lastActiveAt > ROOM_IDLE_TTL_MS && !room.inMatch)) {
      rooms.delete(code);
    }
  }
}, HEARTBEAT_MS);

wss.on('close', () => clearInterval(heartbeat));

server.listen(PORT, HOST, () => {
  console.log(`BREACHLINE Relay v${VERSION} listening on http://localhost:${PORT} (host=${HOST}, region=${REGION})`);
});
