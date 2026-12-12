import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AI_RIVALS,
  ALL_CHEAT_CARD_IDS,
  BUST_LIMIT,
  CHEAT_CARD_CATALOG,
  CHEAT_MASTERY_TIERS,
  DICE_TIERS,
  POINTS_TIERS,
  UPGRADE_COSTS,
  applyInMatchUpgrade,
  createMatchPlayer,
  createMatchState,
  executeBotTurnStep,
  getCheatMastery,
  getCurrentTurnPlayer,
  getDiceTier,
  getStartingPointsForLevel,
  playCheatCard,
  sanitizeStateForPlayer,
  startNextRound,
  stopPlayerTurn,
  submitPlayerRoll,
  type AvatarId,
  type CheatCardId,
  type CheatCardInstance,
  type MatchState,
  type PersistentProfile,
  type PlayerUpgrades,
  type SanitizedMatchView,
} from '../game/diceDuelRules';
import { AVATAR_OPTIONS } from '../game/animeAssets';
import { animeAudio } from '../game/animeAudio';
import { loadProfile, saveProfile } from '../game/profileStore';
import { AnimeArenaCanvas } from './AnimeArenaCanvas';
import { Character2DAvatar } from './Character2DAvatar';
import { CheatCardArtwork, DiceFaceSvg } from './CheatCardGlyph';
import {
  BookOpen,
  Coins,
  Copy,
  Crown,
  Dices,
  Flame,
  Hand,
  LogOut,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

type ScreenMode = 'title' | 'lobby' | 'playing' | 'paused' | 'gameover';

interface LobbySeatView {
  playerId: string;
  name: string;
  avatarId: AvatarId;
  upgrades: PlayerUpgrades;
  isBot: boolean;
  seatIndex: number;
}

export const AnimeDiceGame: React.FC = () => {
  const [profile, setProfile] = useState<PersistentProfile>(() => loadProfile());
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [muted, setMuted] = useState(false);

  // Panels
  const [showForge, setShowForge] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [soloPlayerCount, setSoloPlayerCount] = useState<2 | 3 | 4>(3);

  // Match states (local vs bots OR online WebSocket)
  const [matchMode, setMatchMode] = useState<'solo' | 'online'>('solo');
  const localMatchRef = useRef<MatchState | null>(null);
  const [matchView, setMatchView] = useState<SanitizedMatchView | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Post-roll random cheat card reveal spotlight
  const [drawnSpotlight, setDrawnSpotlight] = useState<CheatCardInstance | null>(null);
  const lastSeenRollTickRef = useRef(0);

  // Pending target picker for opponent-targeted cheat cards
  const [pendingCardToTarget, setPendingCardToTarget] = useState<CheatCardInstance | null>(null);

  // Online WebSocket Lobby state
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [myOnlineId, setMyOnlineId] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [hostId, setHostId] = useState<string | null>(null);
  const [lobbySeats, setLobbySeats] = useState<LobbySeatView[]>([]);
  const [rematchVoted, setRematchVoted] = useState(false);
  const [opponentWantsRematch, setOpponentWantsRematch] = useState(false);

  // Persist profile changes
  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  // Sync document.body.dataset.state for Game Shell compliance
  useEffect(() => {
    const mapped =
      screen === 'lobby'
        ? 'title'
        : screen === 'playing'
          ? 'playing'
          : screen === 'paused'
            ? 'paused'
            : screen === 'gameover'
              ? 'gameover'
              : 'title';
    document.body.dataset.state = mapped;
  }, [screen]);

  const showToast = useCallback((msg: string) => {
    setStatusNotice(msg);
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const t = setTimeout(() => setStatusNotice(null), 3200);
    return () => clearTimeout(t);
  }, [statusNotice]);

  // Sync audio mute
  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      animeAudio.setMuted(next);
      return next;
    });
  }, []);

  // Detect new roll events -> play audio + show gorgeous drawn card reveal
  useEffect(() => {
    if (!matchView?.lastRollEvent) return;
    const ev = matchView.lastRollEvent;
    if (ev.tick === lastSeenRollTickRef.current) return;
    lastSeenRollTickRef.current = ev.tick;

    animeAudio.playDiceThrow();
    setTimeout(() => {
      animeAudio.playClashImpact(ev.bustedEliminated || ev.curseX15Triggered);
    }, 560);

    if (ev.playerId === matchView.self.id && ev.drawnCard) {
      setDrawnSpotlight(ev.drawnCard);
      setTimeout(() => animeAudio.playCardDraw(), 340);
    }
  }, [matchView]);

  // Detect finished match -> award coins & switch to gameover state
  const awardedFinishRef = useRef<string | null>(null);
  useEffect(() => {
    if (!matchView) return;
    if (matchView.phase === 'finished') {
      const key = `${matchView.roomCode}_${matchView.round}_${matchView.winnerId}`;
      if (awardedFinishRef.current !== key) {
        awardedFinishRef.current = key;
        const won = matchView.winnerId === matchView.self.id;
        animeAudio.playVictory(won);
        setProfile((prev) => ({
          ...prev,
          coins: prev.coins + (won ? 85 : 30),
          wins: prev.wins + (won ? 1 : 0),
          losses: prev.losses + (won ? 0 : 1),
        }));
      }
      setScreen('gameover');
    } else if (screen === 'gameover') {
      setScreen('playing');
    }
  }, [matchView, screen]);

  // Helper to sync solo view
  const syncSoloView = useCallback((state: MatchState) => {
    localMatchRef.current = state;
    setMatchView(sanitizeStateForPlayer(state, 'local_player'));
  }, []);

  // Start Solo Match (1 human + 1..3 Anime AI Rivals = 2..4 players)
  const startSoloMatch = useCallback(
    (playerCount: 2 | 3 | 4 = soloPlayerCount) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const human = createMatchPlayer(
        'local_player',
        profile.playerName,
        profile.avatarId,
        0,
        profile.upgrades,
        false
      );
      const botsNeeded = playerCount - 1;
      const bots = AI_RIVALS.slice(0, botsNeeded).map((b, idx) =>
        createMatchPlayer(b.id, b.name, b.avatarId, idx + 1, b.upgrades, true)
      );
      const state = createMatchState(`SOLO-${playerCount}P`, [human, ...bots]);
      setMatchMode('solo');
      setShowForge(false);
      setShowCodex(false);
      setDrawnSpotlight(null);
      setPendingCardToTarget(null);
      awardedFinishRef.current = null;
      lastSeenRollTickRef.current = 0;
      syncSoloView(state);
      setScreen('playing');
    },
    [profile.avatarId, profile.playerName, profile.upgrades, soloPlayerCount, syncSoloView]
  );

  // Solo AI Bot Turn Runner
  useEffect(() => {
    if (matchMode !== 'solo' || screen !== 'playing' || !matchView) return;
    if (matchView.phase !== 'active') return;
    const currentId = matchView.currentTurnPlayerId;
    const currentP = matchView.allPlayersOrdered.find((p) => p.id === currentId);
    if (!currentP || !currentP.isBot) return;

    const botDef = AI_RIVALS.find((b) => b.id === currentId);
    const timer = setTimeout(() => {
      const state = localMatchRef.current;
      if (!state || state.phase !== 'active') return;
      const active = getCurrentTurnPlayer(state);
      if (!active || !active.isBot) return;
      executeBotTurnStep(state, active.id, botDef?.aggression ?? 0.72);
      syncSoloView(state);
    }, 1600);

    return () => clearTimeout(timer);
  }, [matchMode, matchView, screen, syncSoloView]);

  // Support ?autostart=1 and keyboard shortcuts (Enter/Space on title, M to mute, Esc/P to pause)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && screen === 'title') {
      startSoloMatch(3);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (screen === 'title' && !showForge && !showCodex && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startSoloMatch(soloPlayerCount);
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (screen === 'playing') setScreen('paused');
        else if (screen === 'paused') setScreen('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showForge, showCodex, soloPlayerCount, startSoloMatch, toggleMute]);

  // WebSocket Connection Management for Multiplayer Friend Rooms
  const ensureSocket = useCallback((): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        resolve(wsRef.current);
        return;
      }
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = socket;

      socket.onopen = () => {
        setWsConnected(true);
        resolve(socket);
      };
      socket.onerror = () => {
        setWsConnected(false);
        reject(new Error('Không kết nối được máy chủ phòng chơi.'));
      };
      socket.onclose = () => {
        setWsConnected(false);
      };
      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data));
          if (msg.type === 'ws:connected') {
            setMyOnlineId(msg.playerId);
          } else if (msg.type === 'room:created' || msg.type === 'room:joined') {
            setRoomCode(msg.roomCode);
            setMyOnlineId(msg.playerId);
          } else if (msg.type === 'room:lobby') {
            setRoomCode(msg.roomCode);
            setHostId(msg.hostId);
            setLobbySeats(msg.seats || []);
            setScreen('lobby');
          } else if (msg.type === 'match:state') {
            setMatchMode('online');
            setHostId(msg.hostId ?? null);
            setMatchView(msg.view);
            setRematchVoted(false);
            setOpponentWantsRematch(false);
            if (msg.view.phase !== 'finished') {
              setScreen('playing');
            }
          } else if (msg.type === 'game:opponent_wants_rematch') {
            setOpponentWantsRematch(true);
          } else if (msg.type === 'room:closed') {
            showToast(msg.reason || 'Phòng đã đóng.');
            setLobbySeats([]);
            setRoomCode('');
            setMatchView(null);
            setScreen('title');
          } else if (msg.type === 'ws:error') {
            showToast(msg.message || 'Có lỗi xảy ra.');
          }
        } catch {
          // ignore malformed messages
        }
      };
    });
  }, [showToast]);

  const sendWs = useCallback(
    async (payload: unknown) => {
      try {
        const sock = await ensureSocket();
        sock.send(JSON.stringify(payload));
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Lỗi kết nối phòng chơi.');
      }
    },
    [ensureSocket, showToast]
  );

  // Room Lobby Actions
  const handleCreateRoom = () => {
    sendWs({
      type: 'room:create',
      playerName: profile.playerName,
      avatarId: profile.avatarId,
      upgrades: profile.upgrades,
    });
  };

  const handleJoinRoom = () => {
    const clean = joinCodeInput.trim().toUpperCase();
    if (clean.length < 4) {
      showToast('Hãy nhập mã phòng hợp lệ!');
      return;
    }
    sendWs({
      type: 'room:join',
      roomCode: clean,
      playerName: profile.playerName,
      avatarId: profile.avatarId,
      upgrades: profile.upgrades,
    });
  };

  // Gameplay Actions (work identically in Solo & Online modes)
  const isMyTurn = Boolean(
    matchView &&
      matchView.phase === 'active' &&
      matchView.currentTurnPlayerId === matchView.self.id
  );

  const handleRoll = () => {
    if (!matchView || !isMyTurn) return;
    setPendingCardToTarget(null);
    if (matchMode === 'solo' && localMatchRef.current) {
      const res = submitPlayerRoll(localMatchRef.current, 'local_player');
      if (!res.ok) {
        showToast(res.error || 'Không thể tung lúc này.');
        return;
      }
      syncSoloView(localMatchRef.current);
    } else {
      sendWs({ type: 'game:roll' });
    }
  };

  const handleStop = () => {
    if (!matchView || !isMyTurn) return;
    setPendingCardToTarget(null);
    if (matchMode === 'solo' && localMatchRef.current) {
      const res = stopPlayerTurn(localMatchRef.current, 'local_player');
      if (!res.ok) {
        showToast(res.error || 'Không thể dừng lúc này.');
        return;
      }
      syncSoloView(localMatchRef.current);
    } else {
      sendWs({ type: 'game:stop' });
    }
  };

  const executePlayCard = (card: CheatCardInstance, targetId?: string) => {
    if (!matchView || !isMyTurn) return;
    animeAudio.playCheatActivate();
    setPendingCardToTarget(null);

    if (matchMode === 'solo' && localMatchRef.current) {
      const res = playCheatCard(
        localMatchRef.current,
        'local_player',
        card.instanceId,
        targetId
      );
      if (!res.ok) {
        showToast(res.error || 'Không thể dùng thẻ này.');
        return;
      }
      syncSoloView(localMatchRef.current);
    } else {
      sendWs({
        type: 'game:play_card',
        cardInstanceId: card.instanceId,
        targetPlayerId: targetId,
      });
    }
  };

  const aliveOpponents = useMemo(() => {
    if (!matchView) return [];
    return matchView.opponents.filter(
      (o) => o.status !== 'knocked_out' && o.status !== 'eliminated'
    );
  }, [matchView]);

  const handleCardClick = (card: CheatCardInstance) => {
    if (!isMyTurn) {
      showToast('Hãy đợi đến lượt của bạn để kích hoạt thẻ!');
      return;
    }
    const def = CHEAT_CARD_CATALOG[card.cardId];
    if (def.targetMode === 'self') {
      executePlayCard(card);
      return;
    }
    if (aliveOpponents.length === 0) {
      showToast('Không còn đối thủ nào trong hiệp để nhắm tới!');
      return;
    }
    if (aliveOpponents.length === 1) {
      executePlayCard(card, aliveOpponents[0].id);
      return;
    }
    // Toggle target picker for 3-4 player matches
    setPendingCardToTarget((prev) =>
      prev?.instanceId === card.instanceId ? null : card
    );
  };

  const handleInMatchUpgrade = (type: 'boost_dice' | 'fortify_points') => {
    if (!matchView) return;
    if (matchMode === 'solo' && localMatchRef.current) {
      const res = applyInMatchUpgrade(localMatchRef.current, 'local_player', type);
      if (!res.ok) {
        showToast(res.error || 'Không đủ Linh Hồn.');
        return;
      }
      animeAudio.playCheatActivate();
      syncSoloView(localMatchRef.current);
    } else {
      sendWs({ type: 'game:inmatch_upgrade', upgradeType: type });
    }
  };

  const handleNextRound = () => {
    if (matchMode === 'solo' && localMatchRef.current) {
      startNextRound(localMatchRef.current);
      syncSoloView(localMatchRef.current);
    } else {
      sendWs({ type: 'game:next_round' });
    }
  };

  const handlePlayAgain = () => {
    if (matchMode === 'solo') {
      startSoloMatch(soloPlayerCount);
    } else {
      setRematchVoted(true);
      sendWs({ type: 'game:rematch' });
    }
  };

  const handleExitToTitle = () => {
    if (matchMode === 'online' || roomCode) {
      sendWs({ type: 'room:leave' });
    }
    localMatchRef.current = null;
    setMatchView(null);
    setLobbySeats([]);
    setRoomCode('');
    setDrawnSpotlight(null);
    setPendingCardToTarget(null);
    setScreen('title');
  };

  // Permanent Forge Upgrades
  const purchaseUpgrade = (kind: 'points' | 'dice' | 'cheat') => {
    const curLvl =
      kind === 'points'
        ? profile.upgrades.pointsLevel
        : kind === 'dice'
          ? profile.upgrades.diceLevel
          : profile.upgrades.cheatLevel;
    if (curLvl >= 5) return;
    const cost = UPGRADE_COSTS[kind][curLvl];
    if (profile.coins < cost) {
      showToast(`Cần ${cost} Xu để nâng cấp!`);
      return;
    }
    animeAudio.playCheatActivate();
    setProfile((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      upgrades: {
        ...prev.upgrades,
        pointsLevel: kind === 'points' ? curLvl + 1 : prev.upgrades.pointsLevel,
        diceLevel: kind === 'dice' ? curLvl + 1 : prev.upgrades.diceLevel,
        cheatLevel: kind === 'cheat' ? curLvl + 1 : prev.upgrades.cheatLevel,
      },
    }));
  };

  const copyRoomCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    showToast(`Đã sao chép mã phòng ${roomCode}!`);
  };

  const diceTierInfo = getDiceTier(profile.upgrades.diceLevel);
  const cheatMasteryInfo = getCheatMastery(profile.upgrades.cheatLevel);
  const startHpValue = getStartingPointsForLevel(profile.upgrades.pointsLevel);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#090b12] text-[#f4ede2] select-none">
      {/* =================================================================== */}
      {/* SCREEN 1: TITLE SCREEN                                              */}
      {/* =================================================================== */}
      {screen === 'title' && (
        <div className="relative w-full h-full flex items-center justify-between px-6 sm:px-12 lg:px-16 bg-gradient-to-br from-[#2B201B] via-[#1C1720] to-[#131520] overflow-hidden">
          {/* Subtle 2D tabletop ambient circle glow */}
          <div className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-emerald-900/20 blur-3xl" />

          {/* Left Column: Title Emblem + Controls */}
          <div className="relative z-10 max-w-xl py-8 flex flex-col gap-6">
            {/* Bespoke SVG Title Emblem */}
            <div className="flex flex-col gap-2">
              <svg
                viewBox="0 0 560 96"
                className="w-full max-w-[500px] h-auto"
                aria-label="Ảo Ảnh Xúc Xắc"
              >
                <defs>
                  <linearGradient id="titleGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="55%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#F43F5E" />
                  </linearGradient>
                </defs>
                <g transform="translate(8, 14)">
                  <rect
                    x="2"
                    y="2"
                    width="54"
                    height="54"
                    rx="12"
                    fill="#141827"
                    stroke="url(#titleGold)"
                    strokeWidth="2.8"
                  />
                  <circle cx="17" cy="17" r="4" fill="#FDE68A" />
                  <circle cx="41" cy="17" r="4" fill="#F43F5E" />
                  <circle cx="29" cy="29" r="4.5" fill="#F43F5E" />
                  <circle cx="17" cy="41" r="4" fill="#FDE68A" />
                  <circle cx="41" cy="41" r="4" fill="#FDE68A" />
                </g>
                <text
                  x="78"
                  y="44"
                  fill="url(#titleGold)"
                  fontFamily="Cormorant Garamond, Georgia, serif"
                  fontWeight="700"
                  fontSize="37"
                  letterSpacing="0.5"
                >
                  ẢO ẢNH XÚC XẮC
                </text>
                <text
                  x="80"
                  y="70"
                  fill="#CBD5E1"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="600"
                  fontSize="12.5"
                  letterSpacing="0.7"
                >
                  ĐẤU TRÍ 1–4 NGƯỜI · BẢNG ĐIỂM ẨN TRÊN ĐẦU · NGƯỠNG 20
                </text>
              </svg>
            </div>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-md">
              Chỉ đối thủ mới thấy điểm trên đầu, mặt số bạn vừa tung và lúc bạn đang{' '}
              <span className="text-rose-300 font-bold">nguy cấp (&gt;20)</span>! Dừng đúng lúc hoặc tung thẻ gian lận trước khi quá muộn!
            </p>

            {/* Solo 2-3-4 player quick selector */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <span>Số người đấu với máy:</span>
                <div className="flex items-center gap-1 p-1 bg-[#121625] border border-amber-500/25 rounded-lg">
                  {([2, 3, 4] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setSoloPlayerCount(cnt)}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        soloPlayerCount === cnt
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {cnt} Người
                    </button>
                  ))}
                </div>
              </div>

              {/* Focused <= 3 primary menu actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => startSoloMatch(soloPlayerCount)}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-amber-500/25 transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Bắt Đầu Ngay ({soloPlayerCount} Người)
                </button>

                <button
                  type="button"
                  onClick={() => setScreen('lobby')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#161b2e] hover:bg-[#1f2640] border border-amber-400/35 text-amber-100 font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Users className="w-4 h-4 text-amber-400" />
                  Chơi Với Bạn Bè (1–4)
                </button>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForge(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#121625] hover:bg-[#1b2238] border border-slate-700 text-slate-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Flame className="w-4 h-4 text-rose-400" />
                  Nâng Cấp ({startHpValue} HP · Xúc Xắc Cấp {profile.upgrades.diceLevel})
                </button>

                <button
                  type="button"
                  onClick={() => setShowCodex(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#121625] hover:bg-[#1b2238] border border-slate-700 text-slate-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-sky-400" />
                  Bộ 12 Thẻ Gian Lận
                </button>
              </div>
            </div>

            {/* Clean inline profile summary (Zero-Pill unboxed metadata) */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums pt-2">
              <span className="text-amber-300 font-semibold">{profile.playerName}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.coins} Xu</span>
              <span aria-hidden="true">·</span>
              <span>
                Thắng {profile.wins} / Thua {profile.losses}
              </span>
              <span aria-hidden="true">·</span>
              <span>Enter Bắt đầu · M Tắt tiếng</span>
            </div>
          </div>

          {/* Right Column: Live 2D Face-to-Face Tabletop Showcase */}
          <div className="hidden lg:flex relative z-10 flex-1 items-center justify-center pl-8">
            <div className="relative w-[440px] h-[360px] rounded-[40px] border-4 border-[#181424] bg-[#7C4A2B] p-4 shadow-2xl flex items-center justify-center">
              <div className="w-full h-full rounded-[28px] border-[3px] border-[#181424] bg-[#145843] relative flex items-center justify-center">
                {/* 4 2D players looking inward at each other around the 2D table */}
                <div className="absolute -left-7 top-1/2 -translate-y-1/2 flex flex-col items-center">
                  <div className="px-2 py-0.5 mb-1 rounded-md bg-[#1f1418] border border-amber-400 text-[10px] font-mono font-extrabold text-amber-300">
                    ??? / 20
                  </div>
                  <div className="rounded-2xl border-2 border-[#181424] overflow-hidden shadow-lg">
                    <Character2DAvatar avatarId="hero" lookX={0.9} lookY={0} mood="idle" size={84} />
                  </div>
                </div>

                <div className="absolute -top-8 left-1/4 -translate-x-1/2 flex flex-col items-center">
                  <div className="px-2 py-0.5 mb-1 rounded-md bg-[#0f1624] border border-purple-400 text-[10px] font-mono font-extrabold text-white">
                    14 / 20
                  </div>
                  <div className="rounded-2xl border-2 border-[#181424] overflow-hidden shadow-lg">
                    <Character2DAvatar avatarId="rival" lookX={0.45} lookY={0.85} mood="smug" size={80} />
                  </div>
                </div>

                <div className="absolute -top-8 right-1/4 translate-x-1/2 flex flex-col items-center">
                  <div className="px-2 py-0.5 mb-1 rounded-md bg-[#0f1624] border border-purple-400 text-[10px] font-mono font-extrabold text-white">
                    18 / 20
                  </div>
                  <div className="rounded-2xl border-2 border-[#181424] overflow-hidden shadow-lg">
                    <Character2DAvatar avatarId="kitsune" lookX={-0.45} lookY={0.85} mood="nervous" size={80} />
                  </div>
                </div>

                <div className="absolute -right-7 top-1/2 -translate-y-1/2 flex flex-col items-center">
                  <div className="px-2 py-0.5 mb-1 rounded-md bg-[#0f1624] border border-purple-400 text-[10px] font-mono font-extrabold text-white">
                    11 / 20
                  </div>
                  <div className="rounded-2xl border-2 border-[#181424] overflow-hidden shadow-lg">
                    <Character2DAvatar avatarId="miko" lookX={-0.9} lookY={0} mood="idle" size={84} />
                  </div>
                </div>

                {/* Center 2D Die */}
                <div className="flex flex-col items-center gap-2">
                  <div className="p-3 rounded-2xl bg-black/20 border border-amber-300/35">
                    <DiceFaceSvg value={6} size={56} highlight />
                  </div>
                  <span className="text-[11px] font-bold text-amber-200/90">
                    2–3–4 Người Nhìn Mặt Nhau!
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Top-right mute button */}
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="absolute top-5 right-5 z-20 p-2.5 rounded-lg bg-[#131726]/90 border border-slate-700 text-slate-200 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* SCREEN 2: MULTIPLAYER FRIEND ROOM LOBBY (1-4 PLAYERS)               */}
      {/* =================================================================== */}
      {screen === 'lobby' && (
        <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-8 overflow-y-auto custom-scroll bg-gradient-to-br from-[#2B201B] via-[#1C1720] to-[#131520]">
          <div className="relative z-10 w-full max-w-4xl anime-panel rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-amber-200 font-display">
                  Phòng Chơi Cùng Bạn Bè (1–4 Người)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Chỉ cần từ 2 hoặc 3 người vào phòng là có thể bấm Bắt Đầu ngay — không cần chờ đủ 4!
                </p>
              </div>
              <button
                type="button"
                onClick={handleExitToTitle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Quay Lại
              </button>
            </div>

            {!roomCode ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Create room */}
                <div className="anime-card-surface rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">Tạo Phòng Mới</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Nhận mã phòng 6 ký tự gửi cho bạn bè. Có thể thêm AI nếu thiếu người, hoặc bấm Bắt đầu ngay khi đủ 2–3 người.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateRoom}
                    className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Tạo Phòng 1–4 Người
                  </button>
                </div>

                {/* Join room */}
                <div className="anime-card-surface rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">Vào Phòng Bạn Bè</h3>
                    <label
                      htmlFor="room-code-input"
                      className="block text-xs text-slate-400 mt-1"
                    >
                      Nhập mã phòng gồm 6 chữ/số từ bạn của bạn:
                    </label>
                    <input
                      id="room-code-input"
                      type="text"
                      maxLength={8}
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder="VD: X7K9P2"
                      className="mt-3 w-full px-3.5 py-2.5 rounded-lg bg-[#0c0f1a] border border-slate-700 text-white font-mono text-base tracking-widest uppercase focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleJoinRoom}
                    className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm cursor-pointer"
                  >
                    Tham Gia Phòng
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {/* Room code header */}
                <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0d111d] border border-amber-500/30 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">Mã Phòng:</span>
                    <span className="text-2xl font-mono font-extrabold tracking-widest text-amber-300">
                      {roomCode}
                    </span>
                    <button
                      type="button"
                      onClick={copyRoomCode}
                      aria-label="Sao chép mã phòng"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Chép Mã
                    </button>
                  </div>
                  <div className="text-xs text-slate-300 tabular-nums">
                    Đã vào: <span className="font-bold text-amber-300">{lobbySeats.length} / 4</span> người{' '}
                    <span aria-hidden="true">·</span>{' '}
                    {wsConnected ? 'Kết nối trực tuyến' : 'Đang kết nối lại...'}
                  </div>
                </div>

                {/* 4 Seat Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {[0, 1, 2, 3].map((slotIdx) => {
                    const seat = lobbySeats[slotIdx];
                    if (!seat) {
                      return (
                        <div
                          key={slotIdx}
                          className="rounded-xl border border-dashed border-slate-700 bg-[#0d101b]/70 p-4 flex flex-col items-center justify-center gap-2 min-h-[190px]"
                        >
                          <span className="text-xs text-slate-500">Ghế {slotIdx + 1} · Trống</span>
                          {myOnlineId === hostId && (
                            <button
                              type="button"
                              onClick={() => sendWs({ type: 'room:add_bot' })}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-200 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              Thêm Bot Anime
                            </button>
                          )}
                        </div>
                      );
                    }
                    return (
                      <div
                        key={seat.playerId}
                        className="relative rounded-xl border border-amber-500/40 bg-[#131829] overflow-hidden flex flex-col"
                      >
                        <div className="w-full h-32 bg-[#141929] flex items-center justify-center overflow-hidden">
                          <Character2DAvatar
                            avatarId={seat.avatarId}
                            lookX={slotIdx % 2 === 0 ? 0.65 : -0.65}
                            lookY={0.15}
                            size={112}
                          />
                        </div>
                        <div className="p-2.5 flex flex-col gap-0.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-white truncate">
                              {seat.name}
                            </span>
                            {seat.playerId === hostId && (
                              <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {seat.isBot ? 'AI Anime' : 'Bạn Bè'} · {getStartingPointsForLevel(seat.upgrades.pointsLevel)} HP
                          </span>
                        </div>
                        {myOnlineId === hostId && seat.playerId !== hostId && (
                          <button
                            type="button"
                            onClick={() =>
                              sendWs({ type: 'room:remove_seat', targetPlayerId: seat.playerId })
                            }
                            aria-label={`Xóa ${seat.name}`}
                            className="absolute top-2 right-2 p-1.5 rounded-md bg-slate-950/85 hover:bg-rose-600 text-slate-200 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Start Game Button (Explicitly works for 1, 2, 3, or 4 players!) */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                  <p className="text-xs text-slate-400">
                    {myOnlineId === hostId
                      ? lobbySeats.length >= 2
                        ? `Đang có ${lobbySeats.length} người — có thể bấm Bắt Đầu Trận Đấu ngay!`
                        : 'Đợi bạn bè nhập mã phòng hoặc bấm Bắt Đầu để ghép thêm 1 Bot.'
                      : 'Đang chờ chủ phòng bấm Bắt Đầu Trận Đấu...'}
                  </p>
                  {myOnlineId === hostId && (
                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'room:start' })}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Bắt Đầu Trận Đấu ({Math.max(2, lobbySeats.length)} Người)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SCREEN 3: ACTIVE PLAYING VIEWPORT (CANVAS + PERIMETER HUD)          */}
      {/* =================================================================== */}
      {(screen === 'playing' || screen === 'paused' || screen === 'gameover') && matchView && (
        <div className="relative w-full h-full overflow-hidden">
          <AnimeArenaCanvas view={matchView} />

          {/* Top Perimeter HUD Bar (pointer-events-none wrapper) */}
          <div className="fixed inset-x-0 top-0 z-20 pointer-events-none px-3 sm:px-5 pt-2.5 flex items-center justify-between gap-3">
            <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#0e1220]/95 border border-amber-500/30 shadow-lg">
              <span className="text-xs sm:text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                Hiệp {matchView.round}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span
                className={`text-xs sm:text-sm font-bold whitespace-nowrap ${
                  isMyTurn ? 'text-emerald-300' : 'text-slate-300'
                }`}
              >
                {matchView.phase === 'round_showdown'
                  ? 'Tổng Kết Hiệp!'
                  : isMyTurn
                    ? matchView.self.status === 'over20_rescue'
                      ? 'LƯỢT CỨU NGUY (>20)!'
                      : 'Lượt Của Bạn!'
                    : `Lượt: ${
                        matchView.allPlayersOrdered.find(
                          (p) => p.id === matchView.currentTurnPlayerId
                        )?.name ?? '...'
                      }`}
              </span>
              <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
              <span className="hidden sm:inline text-xs text-slate-300 tabular-nums whitespace-nowrap">
                Sinh Lực: <strong className="text-emerald-300">{matchView.self.points}/{matchView.self.maxPoints}</strong>
              </span>
              <span className="hidden md:inline text-slate-600" aria-hidden="true">·</span>
              <span className="hidden md:inline text-xs text-sky-300 tabular-nums whitespace-nowrap">
                Linh Hồn: <strong>{matchView.self.soulEnergy}</strong>
              </span>
            </div>

            {/* Top-right compact utility icons */}
            <div className="pointer-events-auto flex items-center gap-2">
              {matchView.roomCode && matchMode === 'online' && (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0e1220]/95 border border-slate-700 text-xs font-mono text-amber-200">
                  Phòng {matchView.roomCode}
                </div>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowCodex(true);
                }}
                aria-label="Xem bộ 12 thẻ gian lận"
                className="p-2 rounded-lg bg-[#0e1220]/95 border border-slate-700 hover:border-amber-400/50 text-slate-200 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleMute();
                }}
                aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="p-2 rounded-lg bg-[#0e1220]/95 border border-slate-700 hover:border-amber-400/50 text-slate-200 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setScreen((s) => (s === 'paused' ? 'playing' : 'paused'));
                }}
                aria-label="Tạm dừng"
                className="p-2 rounded-lg bg-[#0e1220]/95 border border-slate-700 hover:border-amber-400/50 text-slate-200 cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Latest Combat Log Ticker (Top-left below bar, quiet unboxed lines) */}
          <div className="fixed left-3 sm:left-5 top-14 z-10 pointer-events-none max-w-xs sm:max-w-md flex flex-col gap-0.5">
            {matchView.logs.slice(-2).map((line, i) => (
              <p
                key={i}
                className="text-[11px] sm:text-xs text-slate-200/90 anime-text-stroke truncate"
              >
                {line}
              </p>
            ))}
          </div>

          {/* Bottom Unified Perimeter Dock: Floating Reveal/Target Picker + Roll/Stop Actions + Cheat Card Hand */}
          {screen === 'playing' && matchView.phase === 'active' && (
            <div className="fixed inset-x-0 bottom-0 z-20 pointer-events-none px-3 sm:px-5 pb-3 flex flex-col items-stretch gap-2.5">
              {/* Post-Roll Gorgeous Anime Cheat Card Drawn Spotlight */}
              {drawnSpotlight && !pendingCardToTarget && (
                <div className="pointer-events-auto self-center w-[min(92vw,420px)] anime-panel rounded-2xl p-2.5 border-2 border-amber-400/75 animate-card-reveal flex items-center gap-3">
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-amber-400/40 shrink-0">
                    <CheatCardArtwork
                      cardId={drawnSpotlight.cardId}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-300">
                        <Sparkles className="w-3 h-3" />
                        NHẬN THẺ NGẪU NHIÊN!
                      </span>
                      <button
                        type="button"
                        onClick={() => setDrawnSpotlight(null)}
                        aria-label="Đóng thông báo thẻ mới"
                        className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-sm font-extrabold text-white truncate">
                      {CHEAT_CARD_CATALOG[drawnSpotlight.cardId].name}
                    </div>
                    <p className="text-xs text-amber-200 font-semibold truncate">
                      {CHEAT_CARD_CATALOG[drawnSpotlight.cardId].shortTag}
                    </p>
                    <p className="text-[11px] text-slate-300 italic truncate">
                      "{CHEAT_CARD_CATALOG[drawnSpotlight.cardId].trollQuote}"
                    </p>
                  </div>
                </div>
              )}

              {/* Opponent Target Picker Popup when playing a multi-opponent troll card */}
              {pendingCardToTarget && isMyTurn && (
                <div className="pointer-events-auto self-center anime-panel rounded-2xl p-3.5 border border-rose-400/60 flex flex-col gap-2.5 max-w-xl w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-rose-200">
                      Chọn mục tiêu cho{' '}
                      <strong className="text-amber-300">
                        {CHEAT_CARD_CATALOG[pendingCardToTarget.cardId].name}
                      </strong>
                      :
                    </span>
                    <button
                      type="button"
                      onClick={() => setPendingCardToTarget(null)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {aliveOpponents.map((opp) => (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => executePlayCard(pendingCardToTarget, opp.id)}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-[#161c2e] hover:bg-rose-950/70 border border-slate-700 hover:border-rose-400 transition-colors text-left cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-700">
                          <Character2DAvatar
                            avatarId={opp.avatarId}
                            lookX={-0.6}
                            lookY={0.2}
                            mood="nervous"
                            size={40}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{opp.name}</div>
                          <div className="text-[11px] text-amber-300 tabular-nums">
                            Đầu: {opp.visibleTableScore ?? '?'} / {BUST_LIMIT}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3">
                {/* Left Control Cluster: Roll, Stop, Rescue, In-Match Soul Upgrades */}
                <div className="pointer-events-auto anime-panel rounded-2xl p-3 flex flex-col gap-2 lg:min-w-[310px]">
                {matchView.self.status === 'over20_rescue' ? (
                  <div className="text-xs font-bold text-orange-300 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                    VƯỢT 20! Dùng thẻ cứu nguy hoặc tung thêm 1 lần!
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                    <span>
                      Xúc xắc Cấp {matchView.self.upgrades.diceLevel} ·{' '}
                      {matchView.self.isTableScoreHidden
                        ? 'Điểm đầu: ??? / 20'
                        : `Điểm đầu: ${matchView.self.visibleTableScore} / 20`}
                    </span>
                    <span className="text-sky-300 font-semibold">
                      {matchView.self.soulEnergy} Linh Hồn
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!isMyTurn}
                    onClick={handleRoll}
                    className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-sm transition-transform active:scale-95 whitespace-nowrap cursor-pointer ${
                      isMyTurn
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Dices className="w-4 h-4" />
                    {matchView.self.status === 'over20_rescue'
                      ? 'Tung Thêm 1 Lần'
                      : 'Tung Xúc Xắc'}
                  </button>

                  <button
                    type="button"
                    disabled={!isMyTurn}
                    onClick={handleStop}
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer ${
                      isMyTurn
                        ? matchView.self.status === 'over20_rescue'
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Hand className="w-4 h-4" />
                    {matchView.self.status === 'over20_rescue'
                      ? 'Kết Thúc Cứu Nguy'
                      : 'Dừng Lại'}
                  </button>
                </div>

                {/* Quick In-Match Soul Upgrades (costs 2 Soul Energy) */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={matchView.self.soulEnergy < 2}
                    onClick={() => handleInMatchUpgrade('fortify_points')}
                    className={`flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                      matchView.self.soulEnergy >= 2
                        ? 'bg-[#172033] hover:bg-[#1f2b44] border-emerald-500/40 text-emerald-200'
                        : 'bg-[#0f131f] border-slate-800 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    +3 Sinh Lực (2 LH)
                  </button>
                  <button
                    type="button"
                    disabled={matchView.self.soulEnergy < 2}
                    onClick={() => handleInMatchUpgrade('boost_dice')}
                    className={`flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                      matchView.self.soulEnergy >= 2
                        ? 'bg-[#172033] hover:bg-[#1f2b44] border-amber-500/40 text-amber-200'
                        : 'bg-[#0f131f] border-slate-800 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    Luyện Xúc Xắc (2 LH)
                  </button>
                </div>
              </div>

              {/* Right Hand Dock: Gorgeous Anime Cheat Cards */}
              <div className="pointer-events-auto anime-panel rounded-2xl p-2.5 flex-1 max-w-3xl overflow-x-auto custom-scroll">
                <div className="flex items-center justify-between px-1 pb-1.5 text-[11px] text-slate-300">
                  <span className="font-bold text-amber-200">
                    Thẻ Gian Lận Trên Tay ({matchView.self.hand.length}/
                    {getCheatMastery(matchView.self.upgrades.cheatLevel).maxHand})
                  </span>
                  <span className="text-slate-400">
                    {isMyTurn ? 'Bấm thẻ để kích hoạt' : 'Chờ lượt để dùng thẻ'}
                  </span>
                </div>

                {matchView.self.hand.length === 0 ? (
                  <div className="h-24 flex items-center justify-center text-xs text-slate-500">
                    Tung xúc xắc để nhận thêm thẻ gian lận ngẫu nhiên!
                  </div>
                ) : (
                  <div className="flex items-stretch gap-2.5">
                    {matchView.self.hand.map((card) => {
                      const def = CHEAT_CARD_CATALOG[card.cardId];
                      const isRescueHighlight =
                        matchView.self.status === 'over20_rescue' &&
                        (card.cardId === 'cool_down' || card.cardId === 'soul_swap');
                      return (
                        <button
                          key={card.instanceId}
                          type="button"
                          onClick={() => handleCardClick(card)}
                          className={`group relative w-32 sm:w-36 shrink-0 rounded-xl overflow-hidden border text-left transition-transform hover:-translate-y-1 cursor-pointer ${
                            isRescueHighlight
                              ? 'border-orange-400 ring-2 ring-orange-400/60'
                              : pendingCardToTarget?.instanceId === card.instanceId
                                ? 'border-rose-400 ring-2 ring-rose-400/60'
                                : 'border-amber-500/35 hover:border-amber-300'
                          } bg-[#121625]`}
                        >
                          <div className="relative w-full h-16 sm:h-20 overflow-hidden">
                            <CheatCardArtwork
                              cardId={card.cardId}
                              className="w-full h-full transition-transform duration-200 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#121625] via-transparent to-black/20" />
                            <span
                              className="absolute top-1.5 right-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/75 text-amber-200"
                              style={{ borderColor: def.accentColor }}
                            >
                              {def.targetMode === 'opponent' ? 'Hại Bạn' : 'Bản Thân'}
                            </span>
                          </div>
                          <div className="p-2 flex flex-col gap-0.5">
                            <div className="text-xs font-extrabold text-white truncate">
                              {def.name}
                            </div>
                            <div className="text-[10px] text-amber-200/90 leading-tight line-clamp-2">
                              {def.shortTag}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              </div>
            </div>
          )}

          {/* Round Showdown Overlay */}
          {screen === 'playing' &&
            matchView.phase === 'round_showdown' &&
            matchView.lastRoundSummary && (
              <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55">
                <div className="anime-panel rounded-2xl p-6 max-w-lg w-full flex flex-col gap-4">
                  <div className="flex items-center gap-2 text-amber-300">
                    <Swords className="w-5 h-5" />
                    <h3 className="text-xl font-bold font-display">
                      Mở Điểm Hiệp {matchView.lastRoundSummary.round}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-200">
                    {matchView.lastRoundSummary.summaryText}
                  </p>

                  <div className="flex flex-col gap-2">
                    {matchView.lastRoundSummary.playerResults.map((r) => {
                      const isWinner = matchView.lastRoundSummary?.winnerIds.includes(
                        r.playerId
                      );
                      return (
                        <div
                          key={r.playerId}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                            isWinner
                              ? 'bg-emerald-950/45 border-emerald-500/50'
                              : r.status === 'eliminated' || r.status === 'knocked_out'
                                ? 'bg-rose-950/40 border-rose-500/40'
                                : 'bg-[#121625] border-slate-800'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-bold text-white">{r.name}</div>
                            <div className="text-xs text-slate-400 tabular-nums">
                              Điểm đầu: <strong className="text-amber-300">{r.finalTableScore}</strong> / 20
                              {r.finalTableScore > BUST_LIMIT ? ' · BỊ LOẠI (>20)' : ''}
                            </div>
                          </div>
                          <div className="text-right tabular-nums">
                            <div
                              className={`text-xs font-bold ${
                                r.hpLost > 0 ? 'text-rose-400' : 'text-emerald-300'
                              }`}
                            >
                              {r.hpLost > 0 ? `-${r.hpLost} Sinh Lực` : 'Toàn Thắng'}
                            </div>
                            <div className="text-xs text-slate-300">Còn {r.remainingHp} HP</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                  >
                    Sang Hiệp {matchView.round + 1}
                  </button>
                </div>
              </div>
            )}

          {/* Pause Modal */}
          {screen === 'paused' && (
            <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
              <div className="anime-panel rounded-2xl p-6 max-w-sm w-full flex flex-col gap-4 text-center">
                <h3 className="text-2xl font-bold text-amber-200 font-display">Tạm Dừng</h3>
                <p className="text-xs text-slate-400">
                  Hiệp {matchView.round} · Sinh Lực {matchView.self.points}/{matchView.self.maxPoints}
                </p>
                <div className="flex flex-col gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setScreen('playing')}
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                  >
                    Tiếp Tục Đấu
                  </button>
                  {matchMode === 'solo' && (
                    <button
                      type="button"
                      onClick={() => startSoloMatch(soloPlayerCount)}
                      className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm cursor-pointer"
                    >
                      Chơi Lại Từ Đầu
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExitToTitle}
                    className="w-full py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/30 text-rose-200 font-bold text-sm cursor-pointer"
                  >
                    Về Màn Hình Chính
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Victory / Game Over Modal */}
          {screen === 'gameover' && (
            <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
              <div className="anime-panel rounded-2xl p-6 max-w-md w-full flex flex-col gap-4">
                <div className="text-center">
                  <Crown
                    className={`w-10 h-10 mx-auto mb-2 ${
                      matchView.winnerId === matchView.self.id
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  />
                  <h3 className="text-2xl font-bold font-display text-white">
                    {matchView.winnerId === matchView.self.id
                      ? 'Chiến Thắng Tuyệt Đối!'
                      : matchView.winnerId
                        ? `${
                            matchView.allPlayersOrdered.find(
                              (p) => p.id === matchView.winnerId
                            )?.name ?? 'Đối Thủ'
                          } Chiến Thắng!`
                        : 'Hòa Chung Cuộc!'}
                  </h3>
                  <p className="text-xs text-amber-300 mt-1 tabular-nums">
                    Nhận +{matchView.winnerId === matchView.self.id ? 85 : 30} Xu Nâng Cấp
                  </p>
                </div>

                {matchView.lastRoundSummary && (
                  <div className="flex flex-col gap-1.5 bg-[#0d111d] rounded-xl p-3 border border-slate-800">
                    {matchView.lastRoundSummary.playerResults.map((r) => (
                      <div
                        key={r.playerId}
                        className="flex items-center justify-between text-xs tabular-nums"
                      >
                        <span className="font-semibold text-slate-200">{r.name}</span>
                        <span className="text-slate-400">
                          Điểm đầu: {r.finalTableScore} · HP: {r.remainingHp}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    data-start="true"
                    disabled={rematchVoted}
                    onClick={handlePlayAgain}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {rematchVoted
                      ? 'Đang chờ bạn bè...'
                      : opponentWantsRematch
                        ? 'Chấp Nhận Đấu Lại'
                        : 'Chơi Lại'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExitToTitle}
                    className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm cursor-pointer"
                  >
                    Về Trang Chính
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: UPGRADE FORGE (25+ HP, 1-6 DICE, CHEAT MASTERY, PROFILE)     */}
      {/* =================================================================== */}
      {showForge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="anime-panel rounded-2xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto custom-scroll flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-2xl font-bold text-amber-200 font-display">
                  Lò Nâng Cấp Đấu Sĩ & Xúc Xắc
                </h2>
                <p className="text-xs text-slate-400">
                  Nâng cấp Sinh Lực gốc (từ 25 lên 40), Xúc Xắc 1–6 và tỷ lệ thẻ Cực Hiếm.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-300 tabular-nums">
                  <Coins className="w-4 h-4" />
                  {profile.coins} Xu
                </span>
                <button
                  type="button"
                  onClick={() => setShowForge(false)}
                  aria-label="Đóng Lò Nâng Cấp"
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Name & 4 Anime Characters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#0d111d] p-4 rounded-xl border border-slate-800">
              <div>
                <label
                  htmlFor="player-name-input"
                  className="block text-xs font-semibold text-slate-300 mb-1.5"
                >
                  Tên Nhân Vật Của Bạn
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={18}
                  value={profile.playerName}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      playerName: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#14192b] border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Chọn Nhân Vật 2D (4 Tạo Hình)
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() =>
                        setProfile((prev) => ({ ...prev, avatarId: av.id }))
                      }
                      aria-label={av.name}
                      className={`rounded-lg overflow-hidden border flex items-center justify-center bg-[#141929] transition-all cursor-pointer ${
                        profile.avatarId === av.id
                          ? 'border-amber-400 ring-2 ring-amber-400/50'
                          : 'border-slate-700 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <Character2DAvatar
                        avatarId={av.id}
                        lookX={0.2}
                        lookY={0.05}
                        mood={profile.avatarId === av.id ? 'smug' : 'idle'}
                        size={52}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 3 Upgrade Tracks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Track 1: 25+ Starting Points */}
              <div className="anime-card-surface rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-emerald-300 font-bold">
                    <span>Bảng Điểm Sinh Lực</span>
                    <span className="tabular-nums">Cấp {profile.upgrades.pointsLevel}/5</span>
                  </div>
                  <div className="text-2xl font-extrabold text-white mt-1 tabular-nums">
                    {startHpValue} Điểm
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Các mốc: {POINTS_TIERS.join(' → ')} điểm.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={profile.upgrades.pointsLevel >= 5}
                  onClick={() => purchaseUpgrade('points')}
                  className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold cursor-pointer"
                >
                  {profile.upgrades.pointsLevel >= 5
                    ? 'Đã Tối Đa'
                    : `Nâng Cấp (${UPGRADE_COSTS.points[profile.upgrades.pointsLevel]} Xu)`}
                </button>
              </div>

              {/* Track 2: 1-6 Dice */}
              <div className="anime-card-surface rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-amber-300 font-bold">
                    <span>{diceTierInfo.name}</span>
                    <span className="tabular-nums">Cấp {profile.upgrades.diceLevel}/5</span>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {diceTierInfo.faces.map((f, idx) => (
                      <DiceFaceSvg key={idx} value={f} size={24} highlight={f === 6} />
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mt-2">{diceTierInfo.description}</p>
                </div>
                <button
                  type="button"
                  disabled={profile.upgrades.diceLevel >= 5}
                  onClick={() => purchaseUpgrade('dice')}
                  className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {profile.upgrades.diceLevel >= 5
                    ? 'Đã Tối Đa'
                    : `Nâng Cấp (${UPGRADE_COSTS.dice[profile.upgrades.diceLevel]} Xu)`}
                </button>
              </div>

              {/* Track 3: Cheat Card Mastery */}
              <div className="anime-card-surface rounded-xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-purple-300 font-bold">
                    <span>{cheatMasteryInfo.name}</span>
                    <span className="tabular-nums">Cấp {profile.upgrades.cheatLevel}/5</span>
                  </div>
                  <div className="text-lg font-extrabold text-white mt-1 tabular-nums">
                    Tối đa {cheatMasteryInfo.maxHand} thẻ
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{cheatMasteryInfo.description}</p>
                </div>
                <button
                  type="button"
                  disabled={profile.upgrades.cheatLevel >= 5}
                  onClick={() => purchaseUpgrade('cheat')}
                  className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold cursor-pointer"
                >
                  {profile.upgrades.cheatLevel >= 5
                    ? 'Đã Tối Đa'
                    : `Nâng Cấp (${UPGRADE_COSTS.cheat[profile.upgrades.cheatLevel]} Xu)`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: 12 CHEAT CARDS GALLERY WITH ANIME ARTWORK                    */}
      {/* =================================================================== */}
      {showCodex && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="anime-panel rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto custom-scroll flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-2xl font-bold text-amber-200 font-display">
                  Thư Viện 12 Thẻ Gian Lận & Hại Bạn Bè
                </h2>
                <p className="text-xs text-slate-400">
                  Mỗi lần tung xúc xắc xong bạn sẽ nhận ngẫu nhiên 1 thẻ từ bộ bài này!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCodex(false)}
                aria-label="Đóng Thư Viện Thẻ"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {ALL_CHEAT_CARD_IDS.map((cid) => {
                const def = CHEAT_CARD_CATALOG[cid];
                return (
                  <div
                    key={cid}
                    className="anime-card-surface rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="relative h-32 overflow-hidden">
                      <CheatCardArtwork cardId={cid} className="w-full h-full" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0d101a] via-transparent to-transparent" />
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-bold text-amber-200">
                        {def.rarity === 'epic'
                          ? 'Cực Hiếm'
                          : def.rarity === 'rare'
                            ? 'Hiếm'
                            : 'Phổ Thông'}
                      </span>
                    </div>
                    <div className="p-3 flex flex-col gap-1">
                      <div className="text-sm font-extrabold text-white">{def.name}</div>
                      <div className="text-[11px] font-bold text-amber-300">{def.shortTag}</div>
                      <p className="text-xs text-slate-300 leading-snug mt-0.5">
                        {def.description}
                      </p>
                      <p className="text-[11px] text-rose-300/90 italic mt-1">
                        "{def.trollQuote}"
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking status toast */}
      {statusNotice && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#161b2c] border border-amber-400/60 text-xs sm:text-sm font-bold text-amber-100 shadow-xl"
        >
          {statusNotice}
        </div>
      )}
    </div>
  );
};
