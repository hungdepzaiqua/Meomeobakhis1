import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface RoomMember {
  clientId: string;
  playerSlot: number; // 1..4
  name: string;
  ws: WebSocket;
}

interface OnlineRoom {
  code: string;
  hostClientId: string;
  shopName: string;
  started: boolean;
  members: RoomMember[];
  sharedStateJson: string | null;
  createdAt: number;
}

const rooms = new Map<string, OnlineRoom>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: OnlineRoom, payload: Record<string, unknown>, excludeClientId?: string) {
  const msg = JSON.stringify(payload);
  for (const m of room.members) {
    if (excludeClientId && m.clientId === excludeClientId) continue;
    if (m.ws.readyState === WebSocket.OPEN) {
      m.ws.send(msg);
    }
  }
}

function serializeRoomInfo(room: OnlineRoom) {
  return {
    code: room.code,
    hostClientId: room.hostClientId,
    shopName: room.shopName,
    started: room.started,
    members: room.members.map((m) => ({
      clientId: m.clientId,
      playerSlot: m.playerSlot,
      name: m.name,
    })),
  };
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let currentRoomCode: string | null = null;
    let currentClientId: string | null = null;

    const cleanupMembership = () => {
      if (!currentRoomCode || !currentClientId) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;
      room.members = room.members.filter((m) => m.clientId !== currentClientId);
      if (room.members.length === 0) {
        rooms.delete(currentRoomCode);
      } else {
        if (room.hostClientId === currentClientId) {
          room.hostClientId = room.members[0].clientId;
        }
        // Reassign slots cleanly if still in lobby
        if (!room.started) {
          room.members.forEach((m, idx) => {
            m.playerSlot = idx + 1;
          });
        }
        broadcastRoom(room, {
          type: 'room:update',
          room: serializeRoomInfo(room),
        });
      }
      currentRoomCode = null;
    };

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'room:create') {
        cleanupMembership();
        const clientId = String(msg.clientId || `c_${Math.random().toString(36).slice(2, 9)}`);
        const playerName = String(msg.playerName || 'Chủ Quán').slice(0, 20);
        const shopName = String(msg.shopName || 'Cà Phê Sữa Phố Nhỏ').slice(0, 32);
        const code = generateRoomCode();
        const room: OnlineRoom = {
          code,
          hostClientId: clientId,
          shopName,
          started: false,
          members: [{ clientId, playerSlot: 1, name: playerName, ws }],
          sharedStateJson: null,
          createdAt: Date.now(),
        };
        rooms.set(code, room);
        currentRoomCode = code;
        currentClientId = clientId;
        sendJson(ws, {
          type: 'room:joined',
          clientId,
          playerSlot: 1,
          room: serializeRoomInfo(room),
        });
        return;
      }

      if (type === 'room:join') {
        cleanupMembership();
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `Không tìm thấy phòng "${code}".` });
          return;
        }
        if (room.members.length >= 4) {
          sendJson(ws, { type: 'room:error', message: 'Phòng đã đủ 4 người chơi!' });
          return;
        }
        const clientId = String(msg.clientId || `c_${Math.random().toString(36).slice(2, 9)}`);
        const playerName = String(msg.playerName || `Barista ${room.members.length + 1}`).slice(0, 20);
        const usedSlots = new Set(room.members.map((m) => m.playerSlot));
        let nextSlot = 1;
        while (usedSlots.has(nextSlot) && nextSlot <= 4) nextSlot++;
        room.members.push({ clientId, playerSlot: nextSlot, name: playerName, ws });
        currentRoomCode = code;
        currentClientId = clientId;

        sendJson(ws, {
          type: 'room:joined',
          clientId,
          playerSlot: nextSlot,
          room: serializeRoomInfo(room),
        });
        broadcastRoom(room, {
          type: 'room:update',
          room: serializeRoomInfo(room),
        });
        return;
      }

      if (!currentRoomCode || !currentClientId) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;

      if (type === 'room:shop_name' && room.hostClientId === currentClientId) {
        room.shopName = String(msg.shopName || 'Cà Phê Sữa Phố Nhỏ').slice(0, 32);
        broadcastRoom(room, {
          type: 'room:update',
          room: serializeRoomInfo(room),
        });
      } else if (type === 'room:start' && room.hostClientId === currentClientId) {
        room.started = true;
        broadcastRoom(room, {
          type: 'room:started',
          room: serializeRoomInfo(room),
        });
      } else if (type === 'world:snapshot' && room.hostClientId === currentClientId) {
        // Authoritative host state snapshot synced to guests
        broadcastRoom(
          room,
          {
            type: 'world:snapshot',
            snapshot: msg.snapshot,
          },
          currentClientId,
        );
      } else if (type === 'player:input') {
        // Guest sends movement/interact/dash/phone action to authoritative host
        const host = room.members.find((m) => m.clientId === room.hostClientId);
        if (host) {
          sendJson(host.ws, {
            type: 'player:input',
            playerSlot: msg.playerSlot,
            input: msg.input,
          });
        }
      } else if (type === 'player:emote') {
        broadcastRoom(room, {
          type: 'player:emote',
          playerSlot: msg.playerSlot,
          text: String(msg.text || '').slice(0, 24),
        });
      }
    });

    ws.on('close', cleanupMembership);
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Cafe Co-op Server running at http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
