import { useCallback, useEffect, useRef, useState } from 'react';
import { MatchHud } from './components/MatchHud';
import { MatchResultModal } from './components/MatchResultModal';
import { TitleScreen } from './components/TitleScreen';
import { idvAudio } from './game/idvAudio';
import { renderIdvWorld } from './game/idvRenderer';
import type {
  CharacterId,
  GamePhase,
  MatchMode,
  MatchResultSummary,
  OnlineLobbyRoom,
  PlayFormat,
  RoleType,
  TalentId,
} from './game/idvTypes';
import {
  type HudSnapshot,
  IdvWorldSimulation,
  type NetWorldSnapshot,
  type PlayerActionType,
} from './game/idvWorld';

function computeHudSignature(h: HudSnapshot): string {
  const sSig = h.survivors
    .map((s) => `${s.id}:${s.health}:${s.state}:${s.chairCount}`)
    .join('|');
  return [
    h.mode,
    Math.floor(h.elapsedSec * 2),
    h.ciphersDone,
    h.localHealth,
    h.localState,
    h.localSkillCharges,
    Math.round(h.localSkillCooldown * 5),
    h.localPerfumeActive ? 1 : 0,
    h.localHealingSelf ? Math.round(h.localSelfHealProgress * 20) : -1,
    h.localStareActive ? 1 : 0,
    Math.round(h.hunterRecoveryTimer * 5),
    Math.round(h.hunterStunTimer * 5),
    h.hunterForm,
    h.beingStaredAt ? 1 : 0,
    h.promptText ?? '',
    sSig,
  ].join('#');
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<IdvWorldSimulation | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const canvasDragRef = useRef<{ pointerId: number; startX: number; startY: number } | null>(null);
  const phaseRef = useRef<GamePhase>('title');
  const wsRef = useRef<WebSocket | null>(null);
  const onlineRoomRef = useRef<OnlineLobbyRoom | null>(null);
  const localClientIdRef = useRef<string>(`c_${Math.random().toString(36).slice(2, 9)}`);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [mode, setMode] = useState<MatchMode>('1v1');
  const [playFormat, setPlayFormat] = useState<PlayFormat>('solo_vs_ai');
  const [role, setRole] = useState<RoleType>('survivor');
  const [characterId, setCharacterId] = useState<CharacterId>('perfumer');
  const [talentId, setTalentId] = useState<TalentId>('broken_windows');
  const [playerName, setPlayerName] = useState<string>('Vera Nair');

  const [muted, setMuted] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [result, setResult] = useState<MatchResultSummary | null>(null);

  const [onlineRoom, setOnlineRoom] = useState<OnlineLobbyRoom | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [lobbyError, setLobbyError] = useState<string | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    onlineRoomRef.current = onlineRoom;
  }, [onlineRoom]);

  // Keep talent & character aligned when switching Role
  const handleRoleChange = useCallback((nextRole: RoleType) => {
    setRole(nextRole);
    if (nextRole === 'hunter') {
      setCharacterId('geisha');
      setTalentId('detention');
      setPlayerName((prev) => (prev === 'Vera Nair' ? 'Michiko · Geisha' : prev));
    } else {
      setCharacterId((prev) => (prev === 'geisha' ? 'perfumer' : prev));
      setTalentId('broken_windows');
      setPlayerName((prev) => (prev === 'Michiko · Geisha' ? 'Vera Nair' : prev));
    }
    if (wsRef.current?.readyState === WebSocket.OPEN && onlineRoomRef.current) {
      wsRef.current.send(
        JSON.stringify({
          type: 'room:select',
          role: nextRole,
          characterId: nextRole === 'hunter' ? 'geisha' : 'perfumer',
        }),
      );
    }
  }, []);

  const handleCharacterChange = useCallback((nextChar: CharacterId) => {
    setCharacterId(nextChar);
    if (wsRef.current?.readyState === WebSocket.OPEN && onlineRoomRef.current) {
      wsRef.current.send(
        JSON.stringify({
          type: 'room:select',
          role,
          characterId: nextChar,
        }),
      );
    }
  }, [role]);

  const handleModeChange = useCallback((nextMode: MatchMode) => {
    setMode(nextMode);
    if (wsRef.current?.readyState === WebSocket.OPEN && onlineRoomRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'room:mode', mode: nextMode }));
    }
  }, []);

  const startLocalWorld = useCallback(
    (params: {
      matchMode: MatchMode;
      localSlot: number;
      localRole: RoleType;
      localChar: CharacterId;
      localTalent: TalentId;
      localName: string;
      onlineSlots?: Array<{
        playerSlot: number;
        name: string;
        role: RoleType;
        characterId: CharacterId;
      }>;
      isHost: boolean;
    }) => {
      idvAudio.unlock();
      idvAudio.startChaseEngine();

      const sim = new IdvWorldSimulation(
        {
          mode: params.matchMode,
          localSlot: params.localSlot,
          localRole: params.localRole,
          localCharacter: params.localChar,
          localTalent: params.localTalent,
          localName: params.localName,
          onlineSlots: params.onlineSlots,
        },
        params.isHost,
      );

      worldRef.current = sim;
      setResult(null);
      setHud(sim.getHudSnapshot());
      setPhase('playing');
    },
    [],
  );

  // Build ambient background chase world for the Title screen
  const initAmbientTitleWorld = useCallback(() => {
    const ambient = new IdvWorldSimulation(
      {
        mode: '1v1',
        localSlot: 1,
        localRole: 'survivor',
        localCharacter: 'perfumer',
        localTalent: 'broken_windows',
        localName: 'Hương Sư',
      },
      true,
    );
    // Let bots run ambient chase loop on Title
    const sur = ambient.actors.find((a) => a.role === 'survivor');
    if (sur) sur.isBot = true;
    worldRef.current = ambient;
  }, []);

  useEffect(() => {
    initAmbientTitleWorld();

    // Support ?autostart=1 for instant 1v1 chase playtest
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startLocalWorld({
        matchMode: '1v1',
        localSlot: 1,
        localRole: 'survivor',
        localChar: 'perfumer',
        localTalent: 'broken_windows',
        localName: 'Vera Nair',
        isHost: true,
      });
    }

    return () => {
      idvAudio.stopChaseEngine();
      wsRef.current?.close();
    };
  }, [initAmbientTitleWorld, startLocalWorld]);

  // WebSocket setup helper for Online Friends mode
  const ensureSocket = useCallback((): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        resolve(wsRef.current);
        return;
      }
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => resolve(ws);
      ws.onerror = () => reject(new Error('Không kết nối được máy chủ phòng.'));
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as Record<string, unknown>;
          const type = String(msg.type || '');

          if (type === 'room:error') {
            setLobbyError(String(msg.message || 'Lỗi phòng'));
          } else if (type === 'room:joined' || type === 'room:update') {
            setLobbyError(null);
            const room = msg.room as OnlineLobbyRoom;
            setOnlineRoom(room);
            setMode(room.mode);
          } else if (type === 'room:started') {
            const room = msg.room as OnlineLobbyRoom;
            setOnlineRoom(room);
            const me = room.members.find((m) => m.clientId === localClientIdRef.current);
            const isHost = room.hostClientId === localClientIdRef.current;
            startLocalWorld({
              matchMode: room.mode,
              localSlot: me ? me.playerSlot : 1,
              localRole: me ? me.role : 'survivor',
              localChar: me ? me.characterId : 'perfumer',
              localTalent: me?.role === 'hunter' ? 'detention' : 'broken_windows',
              localName: me ? me.name : 'Người Chơi',
              onlineSlots: room.members.map((m) => ({
                playerSlot: m.playerSlot,
                name: m.name,
                role: m.role,
                characterId: m.characterId,
              })),
              isHost,
            });
          } else if (type === 'world:snapshot') {
            const sim = worldRef.current;
            if (sim && !sim.isAuthoritativeHost) {
              sim.applyNetSnapshot(msg.snapshot as NetWorldSnapshot);
            }
          } else if (type === 'player:input') {
            const sim = worldRef.current;
            if (sim && sim.isAuthoritativeHost) {
              const slot = Number(msg.playerSlot);
              const inp = msg.input as { moveX: number; moveY: number };
              sim.setSlotInput(slot, inp);
            }
          } else if (type === 'player:action') {
            const sim = worldRef.current;
            if (sim && sim.isAuthoritativeHost) {
              sim.handleSlotAction(Number(msg.playerSlot), msg.action as PlayerActionType);
            }
          } else if (type === 'player:emote') {
            const sim = worldRef.current;
            if (sim) {
              sim.triggerQuickChat(Number(msg.playerSlot), String(msg.text || ''));
            }
          }
        } catch {
          // ignore malformed frames
        }
      };
    });
  }, [startLocalWorld]);

  const handleCreateRoom = useCallback(async () => {
    try {
      setLobbyError(null);
      const ws = await ensureSocket();
      ws.send(
        JSON.stringify({
          type: 'room:create',
          clientId: localClientIdRef.current,
          playerName,
          mode,
          role,
          characterId,
        }),
      );
    } catch {
      setLobbyError('Không thể kết nối phòng online.');
    }
  }, [characterId, ensureSocket, mode, playerName, role]);

  const handleJoinRoom = useCallback(async () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      setLobbyError('Vui lòng nhập đủ 4 ký tự mã phòng.');
      return;
    }
    try {
      setLobbyError(null);
      const ws = await ensureSocket();
      ws.send(
        JSON.stringify({
          type: 'room:join',
          code,
          clientId: localClientIdRef.current,
          playerName,
          role,
          characterId,
        }),
      );
    } catch {
      setLobbyError('Không thể tham gia phòng.');
    }
  }, [characterId, ensureSocket, joinCode, playerName, role]);

  const handleStartMatch = useCallback(() => {
    if (playFormat === 'online' && onlineRoom && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:start' }));
      return;
    }
    const localSlot = role === 'hunter' ? 0 : 1;
    startLocalWorld({
      matchMode: mode,
      localSlot,
      localRole: role,
      localChar: characterId,
      localTalent: talentId,
      localName: playerName,
      isHost: true,
    });
  }, [characterId, mode, onlineRoom, playFormat, playerName, role, startLocalWorld, talentId]);

  const dispatchAction = useCallback((action: PlayerActionType) => {
    const sim = worldRef.current;
    if (!sim || phaseRef.current !== 'playing') return;
    if (sim.isAuthoritativeHost) {
      sim.handleSlotAction(sim.localSlot, action);
    } else if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'player:action',
          playerSlot: sim.localSlot,
          action,
        }),
      );
    }
  }, []);

  const handleSendQuickChat = useCallback((text: string) => {
    const sim = worldRef.current;
    if (!sim) return;
    sim.triggerQuickChat(sim.localSlot, text);
    if (wsRef.current?.readyState === WebSocket.OPEN && onlineRoomRef.current) {
      wsRef.current.send(
        JSON.stringify({
          type: 'player:emote',
          playerSlot: sim.localSlot,
          text,
        }),
      );
    }
  }, []);

  // Keyboard & Window Blur Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phaseRef.current === 'playing') setPhase('paused');
        else if (phaseRef.current === 'paused') setPhase('playing');
        return;
      }

      if (phaseRef.current !== 'playing' || e.repeat) return;

      if (e.code === 'KeyE' || e.code === 'Space') dispatchAction('interact');
      else if (e.code === 'KeyF') dispatchAction('skill');
      else if (e.code === 'KeyR') dispatchAction('secondary');
      else if (e.code === 'KeyQ') dispatchAction('stare');
      else if (e.code === 'KeyJ' || e.code === 'Enter') dispatchAction('attack');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      joystickVecRef.current = { x: 0, y: 0 };
      canvasDragRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [dispatchAction]);

  // Main Canvas Resize, Simulation Loop & Headless Safeguards
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const isHeadless = Boolean(
      navigator.webdriver || /HeadlessChrome/i.test(navigator.userAgent),
    );
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const handleResize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      const dpr = isHeadless ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let lastHudSig = '';
    let lastHudSync = 0;
    let lastNetSync = 0;
    let lastNetInputSync = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const curPhase = phaseRef.current;
      const sim = worldRef.current;

      if (curPhase === 'paused' || curPhase === 'gameover') {
        // Freeze frame pacing cleanly when covered by modal
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 120);
        return;
      }

      if (sim) {
        if (curPhase === 'playing') {
          const keys = keysRef.current;
          const joy = joystickVecRef.current;
          let mx = joy.x;
          let my = joy.y;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
          if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
          mx = Math.max(-1, Math.min(1, mx));
          my = Math.max(-1, Math.min(1, my));

          sim.setSlotInput(sim.localSlot, { moveX: mx, moveY: my });

          if (!sim.isAuthoritativeHost && wsRef.current?.readyState === WebSocket.OPEN && now - lastNetInputSync > 45) {
            lastNetInputSync = now;
            wsRef.current.send(
              JSON.stringify({
                type: 'player:input',
                playerSlot: sim.localSlot,
                input: { moveX: mx, moveY: my },
              }),
            );
          }

          sim.step(dt, viewW, viewH);

          // Host syncs snapshot to guests
          if (sim.isAuthoritativeHost && onlineRoomRef.current && wsRef.current?.readyState === WebSocket.OPEN && now - lastNetSync > 55) {
            lastNetSync = now;
            wsRef.current.send(
              JSON.stringify({
                type: 'world:snapshot',
                snapshot: sim.exportNetSnapshot(),
              }),
            );
          }

          // Throttled HUD snapshot update
          if (now - lastHudSync > 95) {
            lastHudSync = now;
            const snap = sim.getHudSnapshot();
            const sig = computeHudSignature(snap);
            if (sig !== lastHudSig) {
              lastHudSig = sig;
              setHud(snap);
            }
          }

          if (sim.finished && sim.result) {
            setResult(sim.result);
            setPhase('gameover');
          }
        } else if (curPhase === 'title') {
          sim.step(dt, viewW, viewH);
        }

        renderIdvWorld(ctx, sim, viewW, viewH, now);
      }

      if (isHeadless) {
        const delay = curPhase === 'title' ? 90 : 48;
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, delay);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    idvAudio.setMuted(next);
  }, [muted]);

  const handleToggleBgm = useCallback(() => {
    const next = !bgmEnabled;
    setBgmEnabled(next);
    idvAudio.setBgmEnabled(next);
  }, [bgmEnabled]);

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      idvAudio.unlock();
      if (phase !== 'playing') return;

      // Left side of screen or any touch drag starts floating virtual joystick
      const isLeftZone = e.clientX < window.innerWidth * 0.55;
      if (e.pointerType !== 'mouse' || isLeftZone) {
        if (isLeftZone) {
          e.currentTarget.setPointerCapture(e.pointerId);
          canvasDragRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
          };
          joystickVecRef.current = { x: 0, y: 0 };
          return;
        }
      }

      if (e.pointerType === 'mouse' && e.button === 0) {
        const sim = worldRef.current;
        const local = sim?.getLocalActor();
        if (local?.role === 'hunter') {
          dispatchAction('attack');
        }
      }
    },
    [dispatchAction, phase],
  );

  const handleCanvasPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = canvasDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) {
      joystickVecRef.current = { x: 0, y: 0 };
      return;
    }
    const maxDist = 48;
    const norm = Math.min(1, dist / maxDist);
    joystickVecRef.current = {
      x: (dx / dist) * norm,
      y: (dy / dist) * norm,
    };
  }, []);

  const handleCanvasPointerEnd = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = canvasDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    canvasDragRef.current = null;
    joystickVecRef.current = { x: 0, y: 0 };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0b0b12] select-none touch-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerEnd}
        onPointerCancel={handleCanvasPointerEnd}
        className="block w-full h-full cursor-crosshair touch-none"
      />

      {phase === 'title' && (
        <TitleScreen
          mode={mode}
          onChangeMode={handleModeChange}
          playFormat={playFormat}
          onChangePlayFormat={setPlayFormat}
          role={role}
          onChangeRole={handleRoleChange}
          characterId={characterId}
          onChangeCharacter={handleCharacterChange}
          talentId={talentId}
          onChangeTalent={setTalentId}
          playerName={playerName}
          onChangePlayerName={setPlayerName}
          muted={muted}
          onToggleMute={handleToggleMute}
          onlineRoom={onlineRoom}
          localClientId={localClientIdRef.current}
          joinCode={joinCode}
          onChangeJoinCode={setJoinCode}
          lobbyError={lobbyError}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onStartMatch={handleStartMatch}
        />
      )}

      {(phase === 'playing' || phase === 'paused') && hud && (
        <MatchHud
          hud={hud}
          muted={muted}
          bgmEnabled={bgmEnabled}
          onToggleMute={handleToggleMute}
          onToggleBgm={handleToggleBgm}
          onTogglePause={() => setPhase((p) => (p === 'paused' ? 'playing' : 'paused'))}
          onTriggerAction={dispatchAction}
          onSendQuickChat={handleSendQuickChat}
          onJoystickMove={(vx, vy) => {
            joystickVecRef.current = { x: vx, y: vy };
          }}
        />
      )}

      {phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#07070d]/82 p-4">
          <div className="w-full max-w-sm bg-[#141322] border border-amber-600/45 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-amber-300">Tạm Dừng Trận Đấu</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              WASD di chuyển · [E/Space] Đẩy Pallet / Nhảy Cửa Sổ · [F] Kỹ năng · [Q] Nhìn Mặt / [R] Bướm · [Click] Chém
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm cursor-pointer"
              >
                Tiếp Tục Chơi
              </button>
              <button
                type="button"
                onClick={() => {
                  idvAudio.stopChaseEngine();
                  initAmbientTitleWorld();
                  setPhase('title');
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm cursor-pointer"
              >
                Thoát Về Sảnh Trang Viên
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'gameover' && result && (
        <MatchResultModal
          result={result}
          localRole={hud?.localRole ?? role}
          onPlayAgain={handleStartMatch}
          onReturnTitle={() => {
            idvAudio.stopChaseEngine();
            initAmbientTitleWorld();
            setPhase('title');
          }}
        />
      )}
    </main>
  );
}
