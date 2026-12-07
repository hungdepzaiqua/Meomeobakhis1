import { useCallback, useEffect, useRef, useState } from 'react';
import { MatchHud } from './components/MatchHud';
import { MatchResultModal } from './components/MatchResultModal';
import { TitleScreen } from './components/TitleScreen';
import { idvAudio } from './game/idvAudio';
import { CHARACTER_PROFILES, HUNTER_LIST, SURVIVOR_LIST } from './game/idvData';
import { renderIdvWorld } from './game/idvRenderer';
import type {
  CharacterId,
  GamePhase,
  HunterId,
  MapId,
  MatchMode,
  MatchResultSummary,
  OnlineLobbyRoom,
  PlayFormat,
  RoleType,
  SurvivorId,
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
    h.mapId,
    Math.floor(h.elapsedSec * 2),
    h.ciphersDone,
    h.localHealth,
    h.localState,
    h.localSkillCharges,
    Math.round(h.localSkillCooldown * 5),
    Math.round(h.localSecondaryCooldown * 5),
    h.localPerfumeActive ? 1 : 0,
    h.localOwlActive ? 1 : 0,
    h.localHealingSelf ? Math.round(h.localSelfHealProgress * 20) : -1,
    h.localStareActive ? 1 : 0,
    h.hunterCharacter,
    Math.round(h.hunterRecoveryTimer * 5),
    Math.round(h.hunterStunTimer * 5),
    h.hunterForm,
    h.hunterStealthActive ? 1 : 0,
    h.wuChangForm,
    h.beingStaredAt ? 1 : 0,
    h.promptText ?? '',
    sSig,
  ].join('#');
}

export default function App() {
  const mainRef = useRef<HTMLElement | null>(null);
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
  const [mapId, setMapId] = useState<MapId>('red_church');
  const [playFormat, setPlayFormat] = useState<PlayFormat>('solo_vs_ai');
  const [role, setRole] = useState<RoleType>('survivor');
  const [characterId, setCharacterId] = useState<CharacterId>('perfumer');
  const [talentId, setTalentId] = useState<TalentId>('broken_windows');
  const [playerName, setPlayerName] = useState<string>('Vera Nair');

  const [landscapeMode, setLandscapeMode] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [winSize, setWinSize] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 720 },
  );

  const isTouchCapable =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0 || winSize.w <= 768);
  const isRotatedPortrait = landscapeMode && winSize.h > winSize.w && isTouchCapable;
  const isRotatedPortraitRef = useRef<boolean>(isRotatedPortrait);
  const resizeCanvasRef = useRef<(() => void) | null>(null);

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

  useEffect(() => {
    isRotatedPortraitRef.current = isRotatedPortrait;
    resizeCanvasRef.current?.();
  }, [isRotatedPortrait]);

  useEffect(() => {
    const onFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
      setIsFullscreen(Boolean(fsEl));
      resizeCanvasRef.current?.();
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  // Keep talent & character aligned when switching Role
  const handleRoleChange = useCallback((nextRole: RoleType) => {
    setRole(nextRole);
    let resolvedChar: CharacterId = 'perfumer';
    if (nextRole === 'hunter') {
      resolvedChar = HUNTER_LIST.includes(characterId as HunterId) ? characterId : 'geisha';
      setCharacterId(resolvedChar);
      setTalentId('detention');
      setPlayerName((prev) => (prev === 'Vera Nair' ? CHARACTER_PROFILES[resolvedChar].name : prev));
    } else {
      resolvedChar = SURVIVOR_LIST.includes(characterId as SurvivorId) ? characterId : 'perfumer';
      setCharacterId(resolvedChar);
      setTalentId('broken_windows');
      setPlayerName((prev) =>
        ['Michiko · Geisha', 'Geisha', 'Đồ Tể', 'Vô Thường'].includes(prev) ? 'Vera Nair' : prev,
      );
    }
    if (wsRef.current?.readyState === WebSocket.OPEN && onlineRoomRef.current) {
      wsRef.current.send(
        JSON.stringify({
          type: 'room:select',
          role: nextRole,
          characterId: resolvedChar,
        }),
      );
    }
  }, [characterId]);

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

  const handleMapChange = useCallback((nextMap: MapId) => {
    setMapId(nextMap);
    if (wsRef.current?.readyState === WebSocket.OPEN && onlineRoomRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'room:map', mapId: nextMap }));
    } else if (phaseRef.current === 'title') {
      const ambient = new IdvWorldSimulation(
        {
          mode: '1v1',
          mapId: nextMap,
          localSlot: 1,
          localRole: 'survivor',
          localCharacter: 'perfumer',
          localTalent: 'broken_windows',
          localName: 'Hương Sư',
        },
        true,
      );
      const sur = ambient.actors.find((a) => a.role === 'survivor');
      if (sur) sur.isBot = true;
      worldRef.current = ambient;
    }
  }, []);

  const handleSwapRoleInRoom = useCallback(
    (targetRole?: RoleType) => {
      if (wsRef.current?.readyState === WebSocket.OPEN && onlineRoomRef.current) {
        const nextRole = targetRole ?? (role === 'hunter' ? 'survivor' : 'hunter');
        const nextChar: CharacterId =
          nextRole === 'hunter'
            ? HUNTER_LIST.includes(characterId as HunterId)
              ? characterId
              : 'geisha'
            : SURVIVOR_LIST.includes(characterId as SurvivorId)
              ? characterId
              : 'perfumer';
        wsRef.current.send(
          JSON.stringify({
            type: 'room:swap_role',
            targetRole: nextRole,
            characterId: nextChar,
          }),
        );
      }
    },
    [characterId, role],
  );

  const startLocalWorld = useCallback(
    (params: {
      matchMode: MatchMode;
      mapId: MapId;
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
          mapId: params.mapId,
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
  const initAmbientTitleWorld = useCallback((selectedMap: MapId = 'red_church') => {
    const ambient = new IdvWorldSimulation(
      {
        mode: '1v1',
        mapId: selectedMap,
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

    // Support ?autostart=1 & optional ?map=moonlit_park&role=hunter&char=ripper for instant playtest
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const mParam = params.get('map');
      const mId: MapId =
        mParam === 'arms_factory' ||
        mParam === 'moonlit_park' ||
        mParam === 'sacred_hospital'
          ? mParam
          : 'red_church';
      setMapId(mId);
      const cParam = params.get('char');
      const isHunterByChar = cParam ? HUNTER_LIST.includes(cParam as HunterId) : false;
      const isHunterAuto = params.get('role') === 'hunter' || isHunterByChar;
      const autoChar: CharacterId = isHunterAuto
        ? HUNTER_LIST.includes(cParam as HunterId)
          ? (cParam as HunterId)
          : 'geisha'
        : SURVIVOR_LIST.includes(cParam as SurvivorId)
          ? (cParam as SurvivorId)
          : 'perfumer';
      setRole(isHunterAuto ? 'hunter' : 'survivor');
      setCharacterId(autoChar);
      startLocalWorld({
        matchMode: '1v1',
        mapId: mId,
        localSlot: isHunterAuto ? 0 : 1,
        localRole: isHunterAuto ? 'hunter' : 'survivor',
        localChar: autoChar,
        localTalent: isHunterAuto ? 'detention' : 'broken_windows',
        localName: CHARACTER_PROFILES[autoChar].name,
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
            if (room.mapId) setMapId(room.mapId);
            const me = room.members.find((m) => m.clientId === localClientIdRef.current);
            if (me) {
              setRole(me.role);
              setCharacterId(me.characterId);
              setTalentId(me.role === 'hunter' ? 'detention' : 'broken_windows');
            }
          } else if (type === 'room:started') {
            const room = msg.room as OnlineLobbyRoom;
            setOnlineRoom(room);
            const me = room.members.find((m) => m.clientId === localClientIdRef.current);
            const isHost = room.hostClientId === localClientIdRef.current;
            startLocalWorld({
              matchMode: room.mode,
              mapId: room.mapId ?? 'red_church',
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
          mapId,
          role,
          characterId,
        }),
      );
    } catch {
      setLobbyError('Không thể kết nối phòng online.');
    }
  }, [characterId, ensureSocket, mapId, mode, playerName, role]);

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

  const enterFullscreenIfSupported = useCallback(async (): Promise<boolean> => {
    const fsEl =
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
    if (fsEl) return true;
    const rootTarget = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const mainTarget = mainRef.current as (HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    }) | null;

    for (const target of [rootTarget, mainTarget]) {
      if (!target) continue;
      try {
        if (target.requestFullscreen) {
          await target.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
          return true;
        }
        if (target.webkitRequestFullscreen) {
          await target.webkitRequestFullscreen();
          return true;
        }
      } catch {
        // try next target or degrade gracefully
      }
    }
    return false;
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const fsEl =
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element | null }).webkitFullscreenElement;
    const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
    if (fsEl) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } catch {
        // ignore
      }
      return;
    }
    const ok = await enterFullscreenIfSupported();
    if (ok && isTouchCapable) {
      try {
        const ori = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
        ori?.lock?.('landscape')?.catch(() => {});
      } catch {
        // ignore
      }
    } else if (!ok) {
      window.scrollTo(0, 1);
    }
  }, [enterFullscreenIfSupported, isTouchCapable]);

  const handleStartMatch = useCallback(() => {
    if (isTouchCapable) {
      void enterFullscreenIfSupported().then((ok) => {
        if (ok) {
          try {
            const ori = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
            ori?.lock?.('landscape')?.catch(() => {});
          } catch {
            // ignore
          }
        }
      });
    } else {
      try {
        const ori = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
        ori?.lock?.('landscape')?.catch(() => {});
      } catch {
        // ignore
      }
    }
    if (playFormat === 'online' && onlineRoom && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:start' }));
      return;
    }
    const localSlot = role === 'hunter' ? 0 : 1;
    startLocalWorld({
      matchMode: mode,
      mapId,
      localSlot,
      localRole: role,
      localChar: characterId,
      localTalent: talentId,
      localName: playerName,
      isHost: true,
    });
  }, [
    characterId,
    enterFullscreenIfSupported,
    isTouchCapable,
    mapId,
    mode,
    onlineRoom,
    playFormat,
    playerName,
    role,
    startLocalWorld,
    talentId,
  ]);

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
    let viewW = isRotatedPortraitRef.current ? window.innerHeight : window.innerWidth;
    let viewH = isRotatedPortraitRef.current ? window.innerWidth : window.innerHeight;

    const handleResize = () => {
      const iw = window.innerWidth;
      const ih = window.innerHeight;
      setWinSize({ w: iw, h: ih });
      viewW = isRotatedPortraitRef.current ? ih : iw;
      viewH = isRotatedPortraitRef.current ? iw : ih;
      const touchDevice =
        'ontouchstart' in window || navigator.maxTouchPoints > 0 || iw <= 768;
      const dpr = isHeadless
        ? 1
        : Math.min(window.devicePixelRatio || 1, touchDevice ? 1.25 : 1.5);
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvasRef.current = handleResize;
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

          if (!sim.isAuthoritativeHost && wsRef.current?.readyState === WebSocket.OPEN && now - lastNetInputSync > 32) {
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
          if (sim.isAuthoritativeHost && onlineRoomRef.current && wsRef.current?.readyState === WebSocket.OPEN && now - lastNetSync > 38) {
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

  const toLocalPointerCoords = (clientX: number, clientY: number) => {
    if (!isRotatedPortraitRef.current) {
      return { lx: clientX, ly: clientY, lw: window.innerWidth };
    }
    return {
      lx: clientY,
      ly: window.innerWidth - clientX,
      lw: window.innerHeight,
    };
  };

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      idvAudio.unlock();
      if (phase !== 'playing') return;

      const { lx, ly, lw } = toLocalPointerCoords(e.clientX, e.clientY);
      const isLeftZone = lx < lw * 0.52;
      if (e.pointerType !== 'mouse' && isLeftZone) {
        e.currentTarget.setPointerCapture(e.pointerId);
        canvasDragRef.current = {
          pointerId: e.pointerId,
          startX: lx,
          startY: ly,
        };
        joystickVecRef.current = { x: 0, y: 0 };
        return;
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
    const { lx, ly } = toLocalPointerCoords(e.clientX, e.clientY);
    const dx = lx - drag.startX;
    const dy = ly - drag.startY;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      joystickVecRef.current = { x: 0, y: 0 };
      return;
    }
    const maxDist = 36;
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

  const toggleLandscapeMode = useCallback(() => {
    setLandscapeMode((v) => !v);
  }, []);

  return (
    <main
      ref={mainRef}
      style={
        isRotatedPortrait
          ? {
              position: 'fixed',
              top: 0,
              left: `${winSize.w}px`,
              width: `${winSize.h}px`,
              height: `${winSize.w}px`,
              transformOrigin: '0 0',
              transform: 'rotate(90deg)',
            }
          : undefined
      }
      className={`${isRotatedPortrait ? '' : 'relative w-screen h-[100dvh] '}overflow-hidden bg-[#0b0b12] select-none touch-none`}
    >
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
          mapId={mapId}
          onChangeMap={handleMapChange}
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
          landscapeMode={landscapeMode}
          onToggleLandscape={toggleLandscapeMode}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onlineRoom={onlineRoom}
          localClientId={localClientIdRef.current}
          joinCode={joinCode}
          onChangeJoinCode={setJoinCode}
          lobbyError={lobbyError}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onSwapRoleInRoom={handleSwapRoleInRoom}
          onStartMatch={handleStartMatch}
        />
      )}

      {(phase === 'playing' || phase === 'paused') && hud && (
        <MatchHud
          hud={hud}
          muted={muted}
          bgmEnabled={bgmEnabled}
          isRotatedPortrait={isRotatedPortrait}
          landscapeMode={landscapeMode}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onToggleLandscape={toggleLandscapeMode}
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
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#07070d]/82 p-4">
          <div className="w-full max-w-sm bg-[#141322] border border-amber-600/45 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-amber-300">Tạm Dừng Trận Đấu</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              WASD / Cần điều khiển di chuyển · [E/Space] Đẩy Pallet / Nhảy Cửa Sổ / Mở Rương · [F] Kỹ năng · [Q] Nhìn Mặt / [R] Bướm · [Click] Chém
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
                  initAmbientTitleWorld(mapId);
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
            initAmbientTitleWorld(mapId);
            setPhase('title');
          }}
        />
      )}
    </main>
  );
}
