import { WebSocket, WebSocketServer } from 'ws';
import type { IncomingMessage } from 'http';
import {
  AI_RIVALS,
  AvatarId,
  CheatCardId,
  MatchPlayerState,
  MatchState,
  PlayerUpgrades,
  applyInMatchUpgrade,
  createMatchPlayer,
  createMatchState,
  executeBotTurnStep,
  getCurrentTurnPlayer,
  playCheatCard,
  sanitizeStateForPlayer,
  startNextRound,
  stopPlayerTurn,
  submitPlayerRoll,
} from '../game/diceDuelRules';

interface ClientMeta {
  socket: WebSocket;
  playerId: string;
  roomCode: string | null;
}

export interface RoomSeat {
  playerId: string;
  name: string;
  avatarId: AvatarId;
  upgrades: PlayerUpgrades;
  isBot: boolean;
  aggression: number;
  socket: WebSocket | null;
}

interface DiceRoom {
  roomCode: string;
  hostId: string;
  seats: RoomSeat[];
  match: MatchState | null;
  rematchVotes: Set<string>;
  botTimer: ReturnType<typeof setTimeout> | null;
  createdAt: number;
}

type ClientMessage =
  | {
      type: 'room:create';
      playerName: string;
      avatarId: AvatarId;
      upgrades: PlayerUpgrades;
    }
  | {
      type: 'room:join';
      roomCode: string;
      playerName: string;
      avatarId: AvatarId;
      upgrades: PlayerUpgrades;
    }
  | { type: 'room:add_bot' }
  | { type: 'room:remove_seat'; targetPlayerId: string }
  | { type: 'room:start' }
  | { type: 'game:play_card'; cardInstanceId: string; targetPlayerId?: string }
  | { type: 'game:inmatch_upgrade'; upgradeType: 'boost_dice' | 'fortify_points' }
  | { type: 'game:roll' }
  | { type: 'game:stop' }
  | { type: 'game:next_round' }
  | { type: 'game:rematch' }
  | { type: 'room:leave' };

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(existing: Map<string, DiceRoom>): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function clampUpgrades(u?: Partial<PlayerUpgrades>): PlayerUpgrades {
  const clamp = (n: unknown) => {
    const v = typeof n === 'number' ? Math.floor(n) : 1;
    return Math.max(1, Math.min(5, v));
  };
  return {
    pointsLevel: clamp(u?.pointsLevel),
    diceLevel: clamp(u?.diceLevel),
    cheatLevel: clamp(u?.cheatLevel),
  };
}

function cleanName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 18);
  return trimmed || fallback;
}

function cleanAvatar(raw: unknown): AvatarId {
  if (raw === 'hero' || raw === 'rival' || raw === 'kitsune' || raw === 'miko') return raw;
  return 'hero';
}

export function attachDiceWebSocketServer(wss: WebSocketServer) {
  const rooms = new Map<string, DiceRoom>();
  const clients = new Map<WebSocket, ClientMeta>();

  const send = (socket: WebSocket | null, payload: unknown) => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify(payload));
  };

  const broadcastLobby = (room: DiceRoom) => {
    const payload = {
      type: 'room:lobby',
      roomCode: room.roomCode,
      hostId: room.hostId,
      seats: room.seats.map((s, idx) => ({
        playerId: s.playerId,
        name: s.name,
        avatarId: s.avatarId,
        upgrades: s.upgrades,
        isBot: s.isBot,
        seatIndex: idx,
      })),
    };
    for (const s of room.seats) {
      if (s.socket) send(s.socket, payload);
    }
  };

  const broadcastMatchState = (
    room: DiceRoom,
    extra?: { cardEvent?: unknown; rollEvent?: unknown; lastCardId?: CheatCardId }
  ) => {
    if (!room.match) return;
    for (const s of room.seats) {
      if (!s.socket) continue;
      send(s.socket, {
        type: 'match:state',
        hostId: room.hostId,
        view: sanitizeStateForPlayer(room.match, s.playerId),
        ...extra,
      });
    }
  };

  const clearBotTimer = (room: DiceRoom) => {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
  };

  const scheduleBotTurn = (room: DiceRoom) => {
    clearBotTimer(room);
    if (!room.match || room.match.phase !== 'active') return;
    const current = getCurrentTurnPlayer(room.match);
    if (!current || !current.isBot) return;

    const seat = room.seats.find((s) => s.playerId === current.id);
    const aggression = seat?.aggression ?? 0.7;

    room.botTimer = setTimeout(() => {
      if (!room.match || room.match.phase !== 'active') return;
      const nowCurrent = getCurrentTurnPlayer(room.match);
      if (!nowCurrent || !nowCurrent.isBot) return;
      executeBotTurnStep(room.match, nowCurrent.id, aggression);
      broadcastMatchState(room);
      scheduleBotTurn(room);
    }, 1600);
  };

  const startMatchInRoom = (room: DiceRoom) => {
    clearBotTimer(room);
    const matchPlayers: MatchPlayerState[] = room.seats.map((s, idx) =>
      createMatchPlayer(s.playerId, s.name, s.avatarId, idx, s.upgrades, s.isBot)
    );
    room.match = createMatchState(room.roomCode, matchPlayers);
    room.rematchVotes.clear();
    broadcastMatchState(room);
    scheduleBotTurn(room);
  };

  const leaveRoom = (meta: ClientMeta) => {
    if (!meta.roomCode) return;
    const room = rooms.get(meta.roomCode);
    meta.roomCode = null;
    if (!room) return;

    room.seats = room.seats.filter((s) => s.playerId !== meta.playerId);
    const humanSeats = room.seats.filter((s) => !s.isBot);

    if (humanSeats.length === 0) {
      clearBotTimer(room);
      rooms.delete(room.roomCode);
      return;
    }

    if (room.hostId === meta.playerId) {
      room.hostId = humanSeats[0].playerId;
    }

    if (room.match && room.match.phase !== 'finished') {
      // If fewer than 2 players remain, return remaining humans to lobby
      if (room.seats.length < 2) {
        clearBotTimer(room);
        room.match = null;
        broadcastLobby(room);
      } else {
        // Convert departed human into bot so match can smoothly continue
        const pInMatch = room.match.players.find((p) => p.id === meta.playerId);
        if (pInMatch) pInMatch.isBot = true;
        broadcastMatchState(room);
        scheduleBotTurn(room);
      }
    } else {
      broadcastLobby(room);
    }
  };

  wss.on('connection', (socket: WebSocket, _req: IncomingMessage) => {
    const playerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const meta: ClientMeta = { socket, playerId, roomCode: null };
    clients.set(socket, meta);

    send(socket, { type: 'ws:connected', playerId });

    socket.on('message', (rawData) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(rawData)) as ClientMessage;
      } catch {
        send(socket, { type: 'ws:error', message: 'Dữ liệu không hợp lệ.' });
        return;
      }

      switch (msg.type) {
        case 'room:create': {
          leaveRoom(meta);
          const roomCode = generateRoomCode(rooms);
          const hostSeat: RoomSeat = {
            playerId: meta.playerId,
            name: cleanName(msg.playerName, 'Đấu Sĩ 1'),
            avatarId: cleanAvatar(msg.avatarId),
            upgrades: clampUpgrades(msg.upgrades),
            isBot: false,
            aggression: 0,
            socket,
          };
          const room: DiceRoom = {
            roomCode,
            hostId: meta.playerId,
            seats: [hostSeat],
            match: null,
            rematchVotes: new Set(),
            botTimer: null,
            createdAt: Date.now(),
          };
          rooms.set(roomCode, room);
          meta.roomCode = roomCode;
          send(socket, { type: 'room:created', roomCode, playerId: meta.playerId });
          broadcastLobby(room);
          break;
        }

        case 'room:join': {
          const code = typeof msg.roomCode === 'string' ? msg.roomCode.trim().toUpperCase() : '';
          const room = rooms.get(code);
          if (!room) {
            send(socket, { type: 'ws:error', message: `Không tìm thấy phòng "${code}".` });
            return;
          }
          if (room.match) {
            send(socket, { type: 'ws:error', message: 'Phòng này đang trong trận đấu.' });
            return;
          }
          if (room.seats.length >= 4) {
            send(socket, { type: 'ws:error', message: 'Phòng đã đủ tối đa 4 người chơi.' });
            return;
          }

          leaveRoom(meta);
          const guestSeat: RoomSeat = {
            playerId: meta.playerId,
            name: cleanName(msg.playerName, `Đấu Sĩ ${room.seats.length + 1}`),
            avatarId: cleanAvatar(msg.avatarId),
            upgrades: clampUpgrades(msg.upgrades),
            isBot: false,
            aggression: 0,
            socket,
          };
          room.seats.push(guestSeat);
          meta.roomCode = code;

          send(socket, { type: 'room:joined', roomCode: code, playerId: meta.playerId });
          broadcastLobby(room);
          break;
        }

        case 'room:add_bot': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.hostId !== meta.playerId || room.match) return;
          if (room.seats.length >= 4) {
            send(socket, { type: 'ws:error', message: 'Phòng đã đủ 4 người.' });
            return;
          }
          const usedIds = new Set(room.seats.map((s) => s.playerId));
          const botDef = AI_RIVALS.find((b) => !usedIds.has(b.id)) ?? AI_RIVALS[0];
          const uniqueBotId = usedIds.has(botDef.id)
            ? `${botDef.id}_${room.seats.length}`
            : botDef.id;
          room.seats.push({
            playerId: uniqueBotId,
            name: botDef.name,
            avatarId: botDef.avatarId,
            upgrades: { ...botDef.upgrades },
            isBot: true,
            aggression: botDef.aggression,
            socket: null,
          });
          broadcastLobby(room);
          break;
        }

        case 'room:remove_seat': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.hostId !== meta.playerId || room.match) return;
          if (msg.targetPlayerId === room.hostId) return;
          const removed = room.seats.find((s) => s.playerId === msg.targetPlayerId);
          room.seats = room.seats.filter((s) => s.playerId !== msg.targetPlayerId);
          if (removed?.socket) {
            const removedMeta = clients.get(removed.socket);
            if (removedMeta) removedMeta.roomCode = null;
            send(removed.socket, { type: 'room:closed', reason: 'Bạn đã được mời khỏi phòng.' });
          }
          broadcastLobby(room);
          break;
        }

        case 'room:start': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.hostId !== meta.playerId) return;
          // Supports 2, 3, or 4 players immediately (e.g. "nếu chỉ có 3 thì có thể bấm nút bắt đầu để vào game")
          // And if solo host clicks start with 1 player, auto-add 1 AI rival so 1-player start works seamlessly too!
          if (room.seats.length === 1) {
            const botDef = AI_RIVALS[0];
            room.seats.push({
              playerId: botDef.id,
              name: botDef.name,
              avatarId: botDef.avatarId,
              upgrades: { ...botDef.upgrades },
              isBot: true,
              aggression: botDef.aggression,
              socket: null,
            });
          }
          startMatchInRoom(room);
          break;
        }

        case 'game:play_card': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room?.match) return;
          const res = playCheatCard(
            room.match,
            meta.playerId,
            msg.cardInstanceId,
            msg.targetPlayerId
          );
          if (!res.ok) {
            send(socket, { type: 'ws:error', message: res.error || 'Không thể dùng thẻ.' });
            return;
          }
          broadcastMatchState(room, { cardEvent: res.event });
          break;
        }

        case 'game:inmatch_upgrade': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room?.match) return;
          const res = applyInMatchUpgrade(room.match, meta.playerId, msg.upgradeType);
          if (!res.ok) {
            send(socket, { type: 'ws:error', message: res.error || 'Không thể nâng cấp.' });
            return;
          }
          broadcastMatchState(room);
          break;
        }

        case 'game:roll': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room?.match) return;
          const res = submitPlayerRoll(room.match, meta.playerId);
          if (!res.ok) {
            send(socket, { type: 'ws:error', message: res.error || 'Không thể tung xúc xắc.' });
            return;
          }
          broadcastMatchState(room);
          scheduleBotTurn(room);
          break;
        }

        case 'game:stop': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room?.match) return;
          const res = stopPlayerTurn(room.match, meta.playerId);
          if (!res.ok) {
            send(socket, { type: 'ws:error', message: res.error || 'Không thể dừng lượt.' });
            return;
          }
          broadcastMatchState(room);
          scheduleBotTurn(room);
          break;
        }

        case 'game:next_round': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room?.match) return;
          const res = startNextRound(room.match);
          if (!res.ok) {
            send(socket, { type: 'ws:error', message: res.error || 'Chưa thể qua hiệp.' });
            return;
          }
          broadcastMatchState(room);
          scheduleBotTurn(room);
          break;
        }

        case 'game:rematch': {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          const humanCount = room.seats.filter((s) => !s.isBot).length;
          room.rematchVotes.add(meta.playerId);
          if (room.rematchVotes.size >= humanCount) {
            startMatchInRoom(room);
          } else {
            for (const s of room.seats) {
              if (s.socket && s.playerId !== meta.playerId) {
                send(s.socket, { type: 'game:opponent_wants_rematch' });
              }
            }
          }
          break;
        }

        case 'room:leave': {
          leaveRoom(meta);
          break;
        }
      }
    });

    socket.on('close', () => {
      leaveRoom(meta);
      clients.delete(socket);
    });
  });

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (now - room.createdAt > 1000 * 60 * 60 * 4) {
        clearBotTimer(room);
        rooms.delete(code);
      }
    }
  }, 60_000);
  cleanupTimer.unref?.();
}
