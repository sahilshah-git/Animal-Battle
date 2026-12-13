import os from 'node:os';
import { randomInt } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';

const ROOM_PATH = '/__sheep_cow_lan_room';
const CODE_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

function makeCode(rooms) {
  let code;
  do {
    code = Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function lanUrls(port) {
  const urls = [];
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const item of interfaces ?? []) {
      if (item.family === 'IPv4' && !item.internal) urls.push(`http://${item.address}:${port}`);
    }
  }
  return [...new Set(urls)];
}

function attachLanRooms(httpServer, port) {
  const rooms = new Map();
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });

  const send = (socket, message) => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };

  httpServer.on('upgrade', (request, socket, head) => {
    let pathname = '';
    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    } catch {
      socket.destroy();
      return;
    }
    if (pathname !== ROOM_PATH) return;
    wss.handleUpgrade(request, socket, head, (client) => wss.emit('connection', client));
  });

  wss.on('connection', (client) => {
    client.on('message', (raw) => {
      let message;
      try {
        message = JSON.parse(raw.toString());
      } catch {
        send(client, { type: 'error', message: 'Invalid room message.' });
        return;
      }

      if (message.type === 'create-room' && !client.roomCode) {
        const code = makeCode(rooms);
        rooms.set(code, { host: client, guest: null });
        client.roomCode = code;
        client.roomRole = 'HOST';
        const actualPort = httpServer.address()?.port ?? port;
        send(client, { type: 'room-created', code, hostUrls: lanUrls(actualPort) });
        return;
      }

      if (message.type === 'join-room' && !client.roomCode) {
        const code = String(message.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
        const room = rooms.get(code);
        if (!room) {
          send(client, { type: 'error', message: 'Room not found. Check the code and host address.' });
        } else if (room.guest && room.guest.readyState === WebSocket.OPEN) {
          send(client, { type: 'error', message: 'That room already has two players.' });
        } else {
          room.guest = client;
          client.roomCode = code;
          client.roomRole = 'GUEST';
          send(client, { type: 'room-joined', code });
          send(room.host, { type: 'opponent-joined' });
        }
        return;
      }

      const room = client.roomCode ? rooms.get(client.roomCode) : undefined;
      if (!room) return;
      if (client.roomRole === 'HOST' && ['start-match', 'state', 'evolution', 'match-end'].includes(message.type)) {
        send(room.guest, message);
      } else if (client.roomRole === 'GUEST' && ['deploy', 'evolve'].includes(message.type)) {
        send(room.host, message);
      }
    });

    client.on('close', () => {
      const code = client.roomCode;
      const room = code ? rooms.get(code) : undefined;
      if (!room) return;
      if (client.roomRole === 'HOST') {
        send(room.guest, { type: 'host-left' });
        room.guest?.close();
        rooms.delete(code);
      } else if (client.roomRole === 'GUEST') {
        room.guest = null;
        send(room.host, { type: 'opponent-left' });
      }
    });
  });
}

export default function lanRoomPlugin() {
  return {
    name: 'sheep-vs-cow-lan-rooms',
    configureServer(server) {
      if (server.httpServer) attachLanRooms(server.httpServer, server.config.server.port ?? 3000);
    },
    configurePreviewServer(server) {
      attachLanRooms(server.httpServer, server.config.preview.port ?? 4173);
    },
  };
}
