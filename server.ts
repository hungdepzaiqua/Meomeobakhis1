import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type MatchMode = '1v1' | '1v4';
type RoleType = 'survivor' | 'hunter';
type MapId = 'red_church' | 'arms_factory' | 'moonlit_park' | 'sacred_hospital';

function isHunterCharacter(id: unknown): boolean {
  return id === 'geisha' || id === 'ripper' || id === 'wu_chang';
}

interface RoomMember {
  clientId: string;
  playerSlot: number; // 0 = hunter, 1..4 = survivor
  name: string;
  role: RoleType;
  characterId: string;
  ws: WebSocket;
}

interface OnlineRoom {
  code: string;
  hostClientId: string;
  mode: MatchMode;
  mapId: MapId;
  started: boolean;
  members: RoomMember[];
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
    mode: room.mode,
    mapId: room.mapId,
    started: room.started,
    members: room.members.map((m) => ({
      clientId: m.clientId,
      playerSlot: m.playerSlot,
      name: m.name,
      role: m.role,
      characterId: m.characterId,
    })),
  };
}

function assignFreeSlot(room: OnlineRoom, preferredRole: RoleType): { slot: number; role: RoleType } | null {
  const maxSurvivors = room.mode === '1v1' ? 1 : 4;
  const usedSlots = new Set(room.members.map((m) => m.playerSlot));

  if (preferredRole === 'hunter' && !usedSlots.has(0)) {
    return { slot: 0, role: 'hunter' };
  }
  for (let s = 1; s <= maxSurvivors; s++) {
    if (!usedSlots.has(s)) {
      return { slot: s, role: 'survivor' };
    }
  }
  if (!usedSlots.has(0)) {
    return { slot: 0, role: 'hunter' };
  }
  return null;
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
        const playerName = String(msg.playerName || 'Trang Chủ').slice(0, 18);
        const mode: MatchMode = msg.mode === '1v4' ? '1v4' : '1v1';
        const rawMap = String(msg.mapId || 'red_church');
        const mapId: MapId =
          rawMap === 'arms_factory' || rawMap === 'moonlit_park' || rawMap === 'sacred_hospital'
            ? rawMap
            : 'red_church';
        const role: RoleType = msg.role === 'hunter' ? 'hunter' : 'survivor';
        const characterId =
          role === 'hunter'
            ? isHunterCharacter(msg.characterId)
              ? String(msg.characterId)
              : 'geisha'
            : msg.characterId && !isHunterCharacter(msg.characterId)
              ? String(msg.characterId)
              : 'perfumer';
        const playerSlot = role === 'hunter' ? 0 : 1;

        const code = generateRoomCode();
        const room: OnlineRoom = {
          code,
          hostClientId: clientId,
          mode,
          mapId,
          started: false,
          members: [
            {
              clientId,
              playerSlot,
              name: playerName,
              role,
              characterId,
              ws,
            },
          ],
          createdAt: Date.now(),
        };
        rooms.set(code, room);
        currentRoomCode = code;
        currentClientId = clientId;

        sendJson(ws, {
          type: 'room:joined',
          clientId,
          playerSlot,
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
        const maxPlayers = room.mode === '1v1' ? 2 : 5;
        if (room.members.length >= maxPlayers) {
          sendJson(ws, {
            type: 'room:error',
            message: `Phòng ${room.mode.toUpperCase()} đã đủ ${maxPlayers} người chơi!`,
          });
          return;
        }

        const preferredRole: RoleType = msg.role === 'hunter' ? 'hunter' : 'survivor';
        const assigned = assignFreeSlot(room, preferredRole);
        if (!assigned) {
          sendJson(ws, { type: 'room:error', message: 'Không còn vị trí trống trong phòng!' });
          return;
        }

        const clientId = String(msg.clientId || `c_${Math.random().toString(36).slice(2, 9)}`);
        const playerName = String(msg.playerName || `Khách ${room.members.length + 1}`).slice(0, 18);
        const characterId =
          assigned.role === 'hunter'
            ? isHunterCharacter(msg.characterId)
              ? String(msg.characterId)
              : 'geisha'
            : msg.characterId && !isHunterCharacter(msg.characterId)
              ? String(msg.characterId)
              : 'doctor';

        room.members.push({
          clientId,
          playerSlot: assigned.slot,
          name: playerName,
          role: assigned.role,
          characterId,
          ws,
        });
        currentRoomCode = code;
        currentClientId = clientId;

        sendJson(ws, {
          type: 'room:joined',
          clientId,
          playerSlot: assigned.slot,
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

      if (type === 'room:mode' && room.hostClientId === currentClientId) {
        room.mode = msg.mode === '1v4' ? '1v4' : '1v1';
        broadcastRoom(room, {
          type: 'room:update',
          room: serializeRoomInfo(room),
        });
      } else if (type === 'room:map' && room.hostClientId === currentClientId) {
        const rawMap = String(msg.mapId || 'red_church');
        room.mapId =
          rawMap === 'arms_factory' || rawMap === 'moonlit_park' || rawMap === 'sacred_hospital'
            ? rawMap
            : 'red_church';
        broadcastRoom(room, {
          type: 'room:update',
          room: serializeRoomInfo(room),
        });
      } else if (type === 'room:swap_role') {
        const member = room.members.find((m) => m.clientId === currentClientId);
        if (!member) return;
        const targetRole: RoleType =
          msg.targetRole === 'hunter' || msg.targetRole === 'survivor'
            ? msg.targetRole
            : member.role === 'hunter'
              ? 'survivor'
              : 'hunter';

        if (targetRole === 'hunter' && member.role !== 'hunter') {
          const prevHunter = room.members.find(
            (m) => m.clientId !== currentClientId && m.role === 'hunter',
          );
          const prevMemberSlot = member.playerSlot >= 1 ? member.playerSlot : 1;
          if (prevHunter) {
            prevHunter.role = 'survivor';
            prevHunter.playerSlot = prevMemberSlot;
            prevHunter.characterId = 'perfumer';
          }
          member.role = 'hunter';
          member.playerSlot = 0;
          member.characterId = isHunterCharacter(msg.characterId) ? String(msg.characterId) : 'geisha';
        } else if (targetRole === 'survivor' && member.role !== 'survivor') {
          const maxSur = room.mode === '1v1' ? 1 : 4;
          const otherSlots = new Set(
            room.members.filter((m) => m.clientId !== currentClientId).map((m) => m.playerSlot),
          );
          let freeSlot = -1;
          for (let s = 1; s <= maxSur; s++) {
            if (!otherSlots.has(s)) {
              freeSlot = s;
              break;
            }
          }
          const wantedSurChar =
            msg.characterId && !isHunterCharacter(msg.characterId) ? String(msg.characterId) : 'perfumer';
          if (freeSlot !== -1) {
            member.role = 'survivor';
            member.playerSlot = freeSlot;
            member.characterId = wantedSurChar;
          } else {
            // Swap with an existing survivor (e.g. in 1v1 or full lobby)
            const otherSur = room.members.find(
              (m) => m.clientId !== currentClientId && m.role === 'survivor',
            );
            if (otherSur) {
              const targetSlot = otherSur.playerSlot;
              otherSur.role = 'hunter';
              otherSur.playerSlot = 0;
              otherSur.characterId = 'geisha';
              member.role = 'survivor';
              member.playerSlot = targetSlot;
              member.characterId = wantedSurChar;
            }
          }
        }
        broadcastRoom(room, {
          type: 'room:update',
          room: serializeRoomInfo(room),
        });
      } else if (type === 'room:select') {
        const member = room.members.find((m) => m.clientId === currentClientId);
        if (!member) return;
        const desiredRole: RoleType = msg.role === 'hunter' ? 'hunter' : 'survivor';
        if (desiredRole !== member.role) {
          const otherSlots = new Set(
            room.members.filter((m) => m.clientId !== currentClientId).map((m) => m.playerSlot),
          );
          if (desiredRole === 'hunter') {
            if (otherSlots.has(0)) {
              const prevHunter = room.members.find(
                (m) => m.clientId !== currentClientId && m.role === 'hunter',
              );
              const myOldSlot = member.playerSlot >= 1 ? member.playerSlot : 1;
              if (prevHunter) {
                prevHunter.role = 'survivor';
                prevHunter.playerSlot = myOldSlot;
                prevHunter.characterId = 'perfumer';
              }
            }
            member.role = 'hunter';
            member.playerSlot = 0;
            member.characterId = isHunterCharacter(msg.characterId) ? String(msg.characterId) : 'geisha';
          } else {
            const maxSur = room.mode === '1v1' ? 1 : 4;
            let free = -1;
            for (let s = 1; s <= maxSur; s++) {
              if (!otherSlots.has(s)) {
                free = s;
                break;
              }
            }
            const wantedSurChar =
              msg.characterId && !isHunterCharacter(msg.characterId) ? String(msg.characterId) : 'perfumer';
            if (free === -1) {
              const otherSur = room.members.find(
                (m) => m.clientId !== currentClientId && m.role === 'survivor',
              );
              if (otherSur) {
                const targetSlot = otherSur.playerSlot;
                otherSur.role = 'hunter';
                otherSur.playerSlot = 0;
                otherSur.characterId = 'geisha';
                member.role = 'survivor';
                member.playerSlot = targetSlot;
                member.characterId = wantedSurChar;
              } else {
                sendJson(ws, { type: 'room:error', message: 'Đã đủ vị trí Người Sinh Tồn!' });
                return;
              }
            } else {
              member.role = 'survivor';
              member.playerSlot = free;
              member.characterId = wantedSurChar;
            }
          }
        } else if (msg.characterId) {
          member.characterId =
            member.role === 'hunter'
              ? isHunterCharacter(msg.characterId)
                ? String(msg.characterId)
                : 'geisha'
              : !isHunterCharacter(msg.characterId)
                ? String(msg.characterId)
                : 'perfumer';
        }
        if (msg.playerName) {
          member.name = String(msg.playerName).slice(0, 18);
        }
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
        broadcastRoom(
          room,
          {
            type: 'world:snapshot',
            snapshot: msg.snapshot,
          },
          currentClientId,
        );
      } else if (type === 'player:input') {
        const host = room.members.find((m) => m.clientId === room.hostClientId);
        if (host) {
          sendJson(host.ws, {
            type: 'player:input',
            playerSlot: msg.playerSlot,
            input: msg.input,
          });
        }
      } else if (type === 'player:action') {
        const host = room.members.find((m) => m.clientId === room.hostClientId);
        if (host) {
          sendJson(host.ws, {
            type: 'player:action',
            playerSlot: msg.playerSlot,
            action: msg.action,
          });
        }
      } else if (type === 'player:emote') {
        broadcastRoom(room, {
          type: 'player:emote',
          playerSlot: msg.playerSlot,
          text: String(msg.text || '').slice(0, 30),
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
    console.log(`Identity V Manor Server running at http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
