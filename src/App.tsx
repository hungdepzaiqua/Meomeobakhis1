import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DaySummaryShopModal } from './components/DaySummaryShopModal';
import { GameHud } from './components/GameHud';
import { SmartphoneModal } from './components/SmartphoneModal';
import { OnlineRoomInfo, TitleScreen } from './components/TitleScreen';
import { PHONE_SUPPLY_CATALOG } from './game/cafeData';
import {
  buyDecoration,
  buySupplyPack,
  buyUpgrade,
  createInitialCafeState,
  getDifficultyConfig,
  getWeatherForDay,
} from './game/cafeLogic';
import { renderCafeWorld } from './game/cafeRenderer';
import type {
  CafePersistentState,
  DaySummaryData,
  DecorationId,
  GamePhase,
  IngredientId,
  PlayMode,
  UpgradeId,
} from './game/cafeTypes';
import {
  CafeWorldSimulation,
  HudSnapshot,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './game/cafeWorld';
import { soundFx } from './game/soundFx';

const STORAGE_KEY = 'cafe_sua_coop_save_v1';

function loadSavedState(): CafePersistentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CafePersistentState;
    if (!parsed || typeof parsed.day !== 'number' || !parsed.stock) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveState(state: CafePersistentState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const initialSaved = useRef(loadSavedState()).current;
  const [persistent, setPersistent] = useState<CafePersistentState>(
    () => initialSaved ?? createInitialCafeState('Cà Phê Sữa Phố Nhỏ'),
  );
  const [shopNameInput, setShopNameInput] = useState<string>(
    initialSaved?.shopName ?? 'Cà Phê Sữa Phố Nhỏ',
  );
  const [playerCount, setPlayerCount] = useState<number>(2);
  const [playMode, setPlayMode] = useState<PlayMode>('local');
  const [phase, setPhase] = useState<GamePhase>('title');
  const [phoneOpen, setPhoneOpen] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(true);
  const [daySummary, setDaySummary] = useState<DaySummaryData | null>(null);
  const [flashSaleId, setFlashSaleId] = useState<Exclude<IngredientId, 'ice'>>('milk');

  // Online Co-op State
  const [myClientId] = useState<string>(() => `cli_${Math.random().toString(36).slice(2, 9)}`);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomInfo | null>(null);
  const [myOnlineSlot, setMyOnlineSlot] = useState<number>(1);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [playerNameInput, setPlayerNameInput] = useState<string>('Barista Chủ Quán');
  const wsRef = useRef<WebSocket | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    money: persistent.money,
    day: persistent.day,
    reputation: persistent.reputation,
    servedCount: 0,
    totalCustomers: getDifficultyConfig(playerCount, persistent.day).totalCustomers,
    combo: 0,
    feverActive: false,
    viralTimer: 0,
    weather: getWeatherForDay(persistent.day),
    stock: { ...persistent.stock },
    lowStockKeys: [],
    activeEventText: null,
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<CafeWorldSimulation | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  const phoneOpenRef = useRef<boolean>(phoneOpen);
  const onlineRoomRef = useRef<OnlineRoomInfo | null>(onlineRoom);
  const myOnlineSlotRef = useRef<number>(myOnlineSlot);

  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
    if (phase === 'playing' && !muted && bgmEnabled) {
      soundFx.unlock();
      soundFx.startBgm();
    } else {
      soundFx.stopBgm();
    }
  }, [phase, muted, bgmEnabled]);

  useEffect(() => {
    const unlockOnce = () => {
      soundFx.unlock();
      if (phaseRef.current === 'playing' && !soundFx.isMuted() && soundFx.isBgmEnabled()) {
        soundFx.startBgm();
      }
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      soundFx.stopBgm();
    };
  }, []);

  useEffect(() => {
    phoneOpenRef.current = phoneOpen;
  }, [phoneOpen]);

  useEffect(() => {
    onlineRoomRef.current = onlineRoom;
  }, [onlineRoom]);

  useEffect(() => {
    myOnlineSlotRef.current = myOnlineSlot;
  }, [myOnlineSlot]);

  const buildSimulation = useCallback(
    (stateToUse: CafePersistentState, pCount: number) => {
      const sim = new CafeWorldSimulation(stateToUse, pCount, {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onStockChange: (nextStock, nextMoney) => {
          setPersistent((prev) => {
            const updated = { ...prev, stock: nextStock, money: nextMoney };
            saveState(updated);
            return updated;
          });
        },
        onOpenPhone: () => setPhoneOpen(true),
        onDayComplete: (summary, updatedPersistent) => {
          setDaySummary(summary);
          setPersistent(updatedPersistent);
          saveState(updatedPersistent);
          setPhoneOpen(false);
          setPhase('day_summary');
        },
        onGameOver: (summary, updatedPersistent) => {
          setDaySummary(summary);
          setPersistent(updatedPersistent);
          saveState(updatedPersistent);
          setPhoneOpen(false);
          setPhase('gameover');
        },
      });
      simRef.current = sim;
      const salePool = PHONE_SUPPLY_CATALOG;
      setFlashSaleId(salePool[(stateToUse.day - 1) % salePool.length].id);
      return sim;
    },
    [],
  );

  // Initialize title preview simulation & handle ?autostart=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldAutostart = params.get('autostart') === '1';

    const initialSim = buildSimulation(persistent, playerCount);
    simRef.current = initialSim;

    if (shouldAutostart) {
      setPhase('playing');
    }

    // Expose safe test hook for end-of-day verification if needed
    (window as unknown as Record<string, unknown>).__cafeFinishDay = () => {
      simRef.current?.forceFinishDayForTest();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update shop name live on title screen signboard
  const handleShopNameChange = (nextName: string) => {
    setShopNameInput(nextName);
    const clean = nextName.trim() || 'Cà Phê Sữa Phố Nhỏ';
    setPersistent((prev) => {
      const updated = { ...prev, shopName: clean };
      if (simRef.current) {
        simRef.current.persistent.shopName = clean;
      }
      return updated;
    });
    if (onlineRoom && onlineRoom.hostClientId === myClientId && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:shop_name', shopName: clean }));
    }
  };

  // Start local or online day
  const startDay = useCallback(
    (stateOverride: CafePersistentState, countOverride: number) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const nextState = {
        ...stateOverride,
        shopName: shopNameInput.trim() || stateOverride.shopName || 'Cà Phê Sữa Phố Nhỏ',
      };
      setPersistent(nextState);
      saveState(nextState);
      soundFx.unlock();
      setDaySummary(null);
      setPhoneOpen(false);
      buildSimulation(nextState, countOverride);
      setPhase('playing');
    },
    [buildSimulation, shopNameInput],
  );

  const handleStartFromTitle = useCallback(
    (useSaved: boolean) => {
      const base = useSaved
        ? persistent
        : createInitialCafeState(shopNameInput);
      startDay(base, playerCount);
    },
    [persistent, playerCount, shopNameInput, startDay],
  );

  const handleResetSave = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = createInitialCafeState(shopNameInput);
    setPersistent(fresh);
    buildSimulation(fresh, playerCount);
  };

  // Main 60 FPS Canvas Simulation + Render Loop (mounted once!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let needsModalRedraw = true;
    let lastModalSignature = '';

    const isHeadless = Boolean(
      navigator.webdriver || /HeadlessChrome/i.test(navigator.userAgent),
    );

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = isHeadless ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      needsModalRedraw = true;
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let syncTimer = 0;

    const scheduleNext = (renderCostMs: number, didRender: boolean) => {
      if (disposed) return;
      if (!didRender) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) loop(performance.now());
        }, 120);
      } else if (isHeadless) {
        const delay = phaseRef.current === 'title' ? 90 : 48;
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(loop);
        }, delay);
      } else if (renderCostMs > 8) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(loop);
        }, 16);
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    const loop = (now: number) => {
      if (disposed) return;
      const frameStart = performance.now();
      const rawDt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;

      const sim = simRef.current;
      let didRender = false;
      if (sim) {
        const curPhase = phaseRef.current;
        const isModalCovering = phoneOpenRef.current || curPhase === 'paused' || curPhase === 'day_summary' || curPhase === 'gameover';
        const modalSig = `${curPhase}|${phoneOpenRef.current}|${sim.persistent.shopName}|${sim.persistent.decorations.length}|${sim.players.length}`;

        if (modalSig !== lastModalSignature) {
          lastModalSignature = modalSig;
          needsModalRedraw = true;
        }

        if (curPhase === 'playing' && !phoneOpenRef.current) {
          const room = onlineRoomRef.current;
          const isOnlineGuest = Boolean(room && room.hostClientId !== myClientId);
          if (!isOnlineGuest) {
            sim.step(rawDt);
          } else {
            sim.time += Math.min(rawDt, 0.05);
          }

          if (room && room.hostClientId === myClientId && wsRef.current?.readyState === WebSocket.OPEN) {
            syncTimer += rawDt;
            if (syncTimer >= 0.066) {
              syncTimer = 0;
              wsRef.current.send(
                JSON.stringify({
                  type: 'world:snapshot',
                  snapshot: {
                    players: sim.players,
                    customers: sim.customers,
                    brewStations: sim.brewStations,
                    passSlots: sim.passSlots,
                    tables: sim.tables,
                    persistent: sim.persistent,
                    combo: sim.combo,
                    viralTimer: sim.viralTimer,
                    scooter: sim.scooter,
                  },
                }),
              );
            }
          }
          renderCafeWorld(ctx, sim, canvas.width, canvas.height);
          didRender = true;
        } else if (curPhase === 'title') {
          sim.time += Math.min(rawDt, 0.05);
          renderCafeWorld(ctx, sim, canvas.width, canvas.height);
          didRender = true;
        } else if (isModalCovering && needsModalRedraw) {
          renderCafeWorld(ctx, sim, canvas.width, canvas.height);
          needsModalRedraw = false;
          didRender = true;
        }
      }

      const elapsed = didRender ? performance.now() - frameStart : 0;
      scheduleNext(elapsed, didRender);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      ro.disconnect();
    };
  }, [myClientId]);

  // Unified Keyboard & Focus-Loss Handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (phaseRef.current === 'title') {
        if (!isTyping && (e.code === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          handleStartFromTitle(persistent.day > 1);
        }
        return;
      }

      if (e.code === 'Tab' && phaseRef.current === 'playing') {
        e.preventDefault();
        setPhoneOpen((prev) => !prev);
        simRef.current?.clearInputs();
        return;
      }

      if (e.code === 'KeyM' && !isTyping) {
        setMuted((prev) => {
          const next = !prev;
          soundFx.setMuted(next);
          return next;
        });
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phoneOpenRef.current) {
          setPhoneOpen(false);
          return;
        }
        if (phaseRef.current === 'playing') {
          simRef.current?.clearInputs();
          setPhase('paused');
          return;
        }
        if (phaseRef.current === 'paused') {
          setPhase('playing');
          return;
        }
      }

      if (phaseRef.current === 'playing' && !phoneOpenRef.current) {
        const room = onlineRoomRef.current;
        if (room && room.hostClientId !== myClientId && wsRef.current?.readyState === WebSocket.OPEN) {
          // Guest sends directional/action key events to host
          const dx =
            (e.code === 'KeyD' || e.code === 'ArrowRight' ? 1 : 0) -
            (e.code === 'KeyA' || e.code === 'ArrowLeft' ? 1 : 0);
          const dy =
            (e.code === 'KeyS' || e.code === 'ArrowDown' ? 1 : 0) -
            (e.code === 'KeyW' || e.code === 'ArrowUp' ? 1 : 0);
          wsRef.current.send(
            JSON.stringify({
              type: 'player:input',
              playerSlot: myOnlineSlotRef.current,
              input: {
                dx,
                dy,
                interact: e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter',
                dash: e.code === 'ShiftLeft',
              },
            }),
          );
        } else {
          simRef.current?.onKeyDown(e.code);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current?.onKeyUp(e.code);
    };

    const onWindowBlur = () => {
      simRef.current?.clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [handleStartFromTitle, myClientId, persistent.day]);

  // Canvas Click -> screenToWorld conversion
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'playing' || phoneOpenRef.current) return;
    const canvas = canvasRef.current;
    const sim = simRef.current;
    if (!canvas || !sim) return;

    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / WORLD_WIDTH, rect.height / WORLD_HEIGHT);
    const offsetX = (rect.width - WORLD_WIDTH * scale) / 2;
    const offsetY = (rect.height - WORLD_HEIGHT * scale) / 2;

    const worldX = (e.clientX - rect.left - offsetX) / scale;
    const worldY = (e.clientY - rect.top - offsetY) / scale;
    sim.handleCanvasClick(worldX, worldY);
  };

  // Smartphone order handler
  const handleOrderIngredient = (
    ingredientId: Exclude<IngredientId, 'ice'>,
    discountPct: number,
  ) => {
    const currentSim = simRef.current;
    const baseState = currentSim ? currentSim.persistent : persistent;
    const res = buySupplyPack(baseState, ingredientId, discountPct);
    if (!res.ok) return;

    const packSize = res.state.stock[ingredientId] - baseState.stock[ingredientId];
    if (currentSim && phase === 'playing') {
      currentSim.addStockFromPhone(ingredientId, packSize, res.cost);
    } else {
      soundFx.phoneOrder();
    }
    setPersistent(res.state);
    saveState(res.state);
  };

  const handleBuyDecoration = (decoId: DecorationId) => {
    const res = buyDecoration(persistent, decoId);
    if (!res.ok) return;
    soundFx.coin();
    setPersistent(res.state);
    saveState(res.state);
    if (simRef.current) {
      simRef.current.persistent = structuredClone(res.state);
    }
  };

  const handleBuyUpgrade = (upgradeId: UpgradeId) => {
    const res = buyUpgrade(persistent, upgradeId);
    if (!res.ok) return;
    soundFx.coin();
    setPersistent(res.state);
    saveState(res.state);
    if (simRef.current) {
      simRef.current.persistent = structuredClone(res.state);
    }
  };

  const handleNextDay = () => {
    const nextState: CafePersistentState = {
      ...persistent,
      day: persistent.day + 1,
      reputation: Math.min(100, persistent.reputation + 15),
    };
    const count = onlineRoom ? onlineRoom.members.length : playerCount;
    startDay(nextState, count);
  };

  const handleRetryDay = () => {
    const retryState: CafePersistentState = {
      ...persistent,
      reputation: 100,
    };
    const count = onlineRoom ? onlineRoom.members.length : playerCount;
    startDay(retryState, count);
  };

  // WebSocket Online Co-op Handlers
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
      ws.onerror = () => reject(new Error('Không thể kết nối máy chủ Co-op.'));
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
          const type = String(msg.type || '');
          if (type === 'room:joined') {
            setOnlineError(null);
            setMyOnlineSlot(Number(msg.playerSlot || 1));
            const room = msg.room as OnlineRoomInfo;
            setOnlineRoom(room);
            setShopNameInput(room.shopName);
          } else if (type === 'room:update') {
            const room = msg.room as OnlineRoomInfo;
            setOnlineRoom(room);
            setShopNameInput(room.shopName);
          } else if (type === 'room:error') {
            setOnlineError(String(msg.message || 'Lỗi phòng chơi.'));
          } else if (type === 'room:started') {
            const room = msg.room as OnlineRoomInfo;
            setOnlineRoom(room);
            const fresh = createInitialCafeState(room.shopName);
            startDay(fresh, room.members.length);
          } else if (type === 'world:snapshot' && simRef.current) {
            const snap = msg.snapshot as Record<string, unknown>;
            const sim = simRef.current;
            sim.players = snap.players as typeof sim.players;
            sim.customers = snap.customers as typeof sim.customers;
            sim.brewStations = snap.brewStations as typeof sim.brewStations;
            sim.passSlots = snap.passSlots as typeof sim.passSlots;
            sim.tables = snap.tables as typeof sim.tables;
            sim.persistent = snap.persistent as typeof sim.persistent;
            sim.combo = Number(snap.combo || 0);
            sim.viralTimer = Number(snap.viralTimer || 0);
            sim.scooter = snap.scooter as typeof sim.scooter;
          } else if (type === 'player:input' && simRef.current) {
            const slot = Number(msg.playerSlot || 1);
            const input = msg.input as { dx: number; dy: number; interact: boolean; dash: boolean };
            simRef.current.setRemotePlayerInput(slot, input);
          } else if (type === 'player:emote' && simRef.current) {
            simRef.current.triggerEmote(Number(msg.playerSlot || 1), String(msg.text || ''));
          }
        } catch {
          // Ignore malformed ws packets
        }
      };
    });
  }, [startDay]);

  const handleCreateOnlineRoom = async () => {
    try {
      const ws = await ensureSocket();
      ws.send(
        JSON.stringify({
          type: 'room:create',
          clientId: myClientId,
          playerName: playerNameInput.trim() || 'Chủ Quán',
          shopName: shopNameInput.trim() || 'Cà Phê Sữa Phố Nhỏ',
        }),
      );
    } catch (err) {
      setOnlineError(err instanceof Error ? err.message : 'Lỗi kết nối.');
    }
  };

  const handleJoinOnlineRoom = async () => {
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length < 4) {
      setOnlineError('Nhập đủ 4 ký tự mã phòng.');
      return;
    }
    try {
      const ws = await ensureSocket();
      ws.send(
        JSON.stringify({
          type: 'room:join',
          clientId: myClientId,
          playerName: playerNameInput.trim() || 'Đồng Đội',
          code,
        }),
      );
    } catch (err) {
      setOnlineError(err instanceof Error ? err.message : 'Lỗi kết nối.');
    }
  };

  const handleStartOnlineRoom = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:start' }));
    }
  };

  const handleLeaveOnlineRoom = () => {
    wsRef.current?.close();
    wsRef.current = null;
    setOnlineRoom(null);
    setOnlineError(null);
  };

  const handleSendEmote = (text: string) => {
    const slot = onlineRoom ? myOnlineSlot : 1;
    simRef.current?.triggerEmote(slot, text);
    if (onlineRoom && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'player:emote', playerSlot: slot, text }));
    }
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1F1510]">
      {/* Isolated 2D Canvas Viewport */}
      <div className="absolute inset-0 w-full h-full">
        <canvas
          ref={canvasRef}
          data-testid="cafe-canvas"
          onClick={handleCanvasClick}
          className="block w-full h-full cursor-pointer"
        />
      </div>

      {/* Title Screen */}
      {phase === 'title' && (
        <TitleScreen
          shopName={shopNameInput}
          onChangeShopName={handleShopNameChange}
          playerCount={playerCount}
          onChangePlayerCount={(cnt) => {
            setPlayerCount(cnt);
            if (simRef.current) {
              buildSimulation(persistent, cnt);
            }
          }}
          playMode={playMode}
          onChangePlayMode={setPlayMode}
          savedDay={persistent.day}
          savedMoney={persistent.money}
          onStartGame={handleStartFromTitle}
          onResetSave={handleResetSave}
          onlineRoom={onlineRoom}
          onlineError={onlineError}
          myClientId={myClientId}
          joinCodeInput={joinCodeInput}
          onJoinCodeInput={setJoinCodeInput}
          playerNameInput={playerNameInput}
          onPlayerNameInput={setPlayerNameInput}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onStartOnlineRoom={handleStartOnlineRoom}
          onLeaveOnlineRoom={handleLeaveOnlineRoom}
        />
      )}

      {/* Active Playing HUD */}
      {phase === 'playing' && (
        <GameHud
          shopName={persistent.shopName}
          hud={hud}
          upgrades={persistent.upgrades}
          muted={muted}
          bgmEnabled={bgmEnabled}
          onOpenPhone={() => setPhoneOpen(true)}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            soundFx.setMuted(next);
            if (!next && bgmEnabled) {
              soundFx.unlock();
              soundFx.startBgm();
            }
          }}
          onToggleBgm={() => {
            const next = !bgmEnabled;
            setBgmEnabled(next);
            soundFx.setBgmEnabled(next);
            if (next && !muted) {
              soundFx.unlock();
              soundFx.startBgm();
            }
          }}
          onPause={() => setPhase('paused')}
          onSendEmote={handleSendEmote}
        />
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-label="Tạm dừng trò chơi"
        >
          <div className="w-full max-w-[380px] bg-[#FBF6EE] text-[#2D1E17] border-2 border-[#8B5A2B] rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <h2
              className="text-2xl font-bold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Tạm Nghỉ Pha Cà Phê
            </h2>
            <p className="text-sm text-[#6D4C3D]">
              {persistent.shopName} · Ngày {hud.day} · {hud.servedCount}/{hud.totalCustomers} thượng đế
            </p>
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-sm transition-colors"
              >
                Tiếp Tục Phục Vụ
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhase('playing');
                  setPhoneOpen(true);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm transition-colors"
              >
                Mở Điện Thoại Nhập Hàng
              </button>
              <button
                type="button"
                onClick={() => setPhase('title')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#EFE3D0] hover:bg-[#E2D4C0] text-[#3B2316] font-bold text-sm transition-colors"
              >
                Về Màn Hình Chính
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End-of-Day Menu Summary & Upgrade Shop */}
      {(phase === 'day_summary' || phase === 'gameover') && daySummary && (
        <DaySummaryShopModal
          isGameOver={phase === 'gameover'}
          summary={daySummary}
          persistent={persistent}
          onBuyDecoration={handleBuyDecoration}
          onBuyUpgrade={handleBuyUpgrade}
          onOpenPhone={() => setPhoneOpen(true)}
          onNextDay={handleNextDay}
          onRetryDay={handleRetryDay}
        />
      )}

      {/* Interactive Smartphone Supply & Recipe Modal */}
      <SmartphoneModal
        isOpen={phoneOpen}
        onClose={() => setPhoneOpen(false)}
        money={persistent.money}
        day={persistent.day}
        stock={persistent.stock}
        upgrades={persistent.upgrades}
        flashSaleId={flashSaleId}
        onOrderIngredient={handleOrderIngredient}
      />
    </main>
  );
}
