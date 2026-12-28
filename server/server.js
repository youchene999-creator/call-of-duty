// خادم الشبكة المحلية: يقدّم ملفات اللعبة ويدير المباريات (هو صاحب القرار في الصحة والقتل والنتيجة)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Room } from './room.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css' };
const rooms = new Map();
let nextRoom = 1, nextId = 1;

const addresses = () => Object.values(os.networkInterfaces()).flat()
  .filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `http://${i.address}:${PORT}`);

const server = http.createServer(async (req, res) => {
  try {
    let url = decodeURIComponent(req.url.split('?')[0]);
    if (url === '/') url = '/index.html';
    if (url === '/info') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ addresses: addresses() }));
    }
    if (url === '/players') {
      const q = (new URL(req.url, 'http://x').searchParams.get('q') || '').toLowerCase();
      const list = [...wss.clients].filter(w => w.room && w.nick?.toLowerCase().includes(q)).slice(0, 20).map(w => ({ name: w.nick, room: w.room.id }));
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify(list));
    }
    const base = path.join(root, url.startsWith('/shared/') ? '' : 'public');
    const file = path.join(base, url);
    if (!file.startsWith(path.join(root, 'public') + path.sep) && !file.startsWith(path.join(root, 'shared') + path.sep)) throw 0;
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('404');
  }
});

const roomList = () => [...rooms.values()].map(r => r.summary());
const wss = new WebSocketServer({ server, maxPayload: 4096 });
const broadcastRooms = () => {
  const msg = JSON.stringify({ t: 'rooms', rooms: roomList() });
  for (const ws of wss.clients) if (!ws.room && ws.readyState === 1) ws.send(msg);
};

function leave(ws) {
  const room = ws.room;
  if (!room) return;
  ws.room = null;
  room.remove(ws.pid);
  if (!room.humans()) { room.close(); rooms.delete(room.id); }
  broadcastRooms();
}

wss.on('connection', ws => {
  ws.pid = nextId++;
  ws.send(JSON.stringify({ t: 'rooms', rooms: roomList() }));
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    try {
      const nick = m.t === 'loadout' ? m.name : m.profile?.name;
      if (typeof nick === 'string') ws.nick = nick.slice(0, 16);
      if (m.t === 'host' && !ws.room) {
        const room = new Room(nextRoom++, m.options || {});
        rooms.set(room.id, room);
        room.add(ws, m.profile || {});
        broadcastRooms();
      } else if (m.t === 'join' && !ws.room) {
        const room = rooms.get(m.room);
        if (!room || room.humans() >= room.max) return ws.send(JSON.stringify({ t: 'error', text: 'هاد الغرفة ما راهيش متوفرة' }));
        room.add(ws, m.profile || {});
        broadcastRooms();
      } else if (m.t === 'leave') { leave(ws); broadcastRooms(); }
      else ws.room?.handle(ws.pid, m);
    } catch (e) { console.error(e); }
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => {});
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\nالخادم يعمل. افتح أحد العناوين من أي جهاز على نفس الـ Wi-Fi:');
  console.log(`  http://localhost:${PORT}  (هذا الجهاز)`);
  for (const a of addresses()) console.log('  ' + a);
});
