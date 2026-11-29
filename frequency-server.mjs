import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function freshCode(rooms) {
  let id = '';
  for (let i = 0; i < 4; i++) id += alphabet[Math.floor(Math.random() * alphabet.length)];
  return rooms.has(id) ? freshCode(rooms) : id;
}

function createGameServer() {
  const rooms = new Map();
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    let name = decodeURIComponent(url.pathname);
    if (name === '/') name = '/index.html';
    const file = path.resolve(root, '.' + name);
    if (file !== root && !file.startsWith(root + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache'});
      res.end(data);
    });
  });

  const wss = new WebSocketServer({server, path: '/frequency'});
  wss.on('connection', socket => {
    socket.on('message', raw => {
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch { return; }
      if (msg.t === 'host') {
        if (socket.room) return;
        const id = freshCode(rooms);
        rooms.set(id, {host: socket, guest: null});
        socket.room = id;
        socket.role = 'host';
        socket.send(JSON.stringify({t:'room', code:id}));
        return;
      }
      if (msg.t === 'join') {
        const id = String(msg.code || '').toUpperCase();
        const room = rooms.get(id);
        if (!room || room.guest || socket.role) {
          socket.send(JSON.stringify({t:'nope'}));
          return;
        }
        room.guest = socket;
        socket.room = id;
        socket.role = 'guest';
        room.host.send(JSON.stringify({t:'guest'}));
        socket.send(JSON.stringify({t:'joined', code:id}));
        return;
      }
      const room = rooms.get(socket.room);
      if (!room) return;
      const body = JSON.stringify(msg);
      if (msg.t === 'input' && socket.role === 'guest') room.host?.send(body);
      if (['shell', 'motion', 'phase'].includes(msg.t) && socket.role === 'host') room.guest?.send(body);
    });
    socket.on('close', () => {
      const room = rooms.get(socket.room);
      if (!room) return;
      if (socket.role === 'host') {
        room.guest?.send(JSON.stringify({t:'phase', mode:'dead', label:'LINK DROPPED', detail:'The host closed the frequency.'}));
        rooms.delete(socket.room);
      } else if (room.guest === socket) {
        room.guest = null;
        room.host?.send(JSON.stringify({t:'left'}));
      }
    });
  });
  return {server, rooms};
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
const game = createGameServer();
if (isMain) {
  const port = Number(process.env.PORT || 8741);
  game.server.listen(port, '0.0.0.0', () => {
    console.log(`Dead Frequency listening on ${port}`);
  });
}

export { createGameServer };
