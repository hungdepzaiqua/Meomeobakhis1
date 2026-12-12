import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Cloud,
  Coffee,
  Download,
  Home,
  ImagePlus,
  Lock,
  MapPin,
  MessageCircle,
  RotateCcw,
  Spade,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from '../firebase';
import { cafeAudio } from '../game/audioEngine';
import { CafeSceneRenderer, hitTestTableTarget } from '../game/canvasRenderer';
import {
  clearCloudProgress,
  ensureUserProfile,
  loadCloudData,
  restoreGameStateFromCloud,
  saveCloudProgress,
  saveUnlockedMemory,
  type CloudMemoryRecord,
  type CloudSaveRecord,
} from '../game/cloudSync';
import { exportStandaloneHtmlFile } from '../game/singleFileExporter';
import { loadCharacterSpriteLibrary } from '../game/spriteSlicer';
import {
  CHARACTER_PROFILES,
  MOOD_LABELS_VI,
  advanceTurn,
  applyDialogueChoice,
  applyVietnameseCardMatchResult,
  createInitialGameState,
  getPhoneReplyOptions,
  getStoryTurns,
  resolveCardChallenge,
  resolveCityActivity,
  resolveCoffeeInvite,
  resolvePhoneTextReply,
  resolveWorkShift,
} from '../game/storyEngine';
import type {
  CharacterId,
  DialogueChoice,
  GameState,
  PhoneReplyOption,
  SceneLocation,
  SlicedSpriteLibrary,
} from '../game/types';
import { CardMinigameModal } from './CardMinigameModal';
import { CloudMemoriesModal } from './CloudMemoriesModal';
import { CustomSpriteModal } from './CustomSpriteModal';
import { PhoneChatModal } from './PhoneChatModal';

function parseUrlParams(): { autostart: boolean; character: CharacterId } {
  if (typeof window === 'undefined') return { autostart: false, character: 'mai' };
  const params = new URLSearchParams(window.location.search);
  const charParam = params.get('char');
  return {
    autostart: params.get('autostart') === '1',
    character: charParam === 'minh' ? 'minh' : 'mai',
  };
}

export const GameShell: React.FC = () => {
  const initialParams = useMemo(() => parseUrlParams(), []);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>(
    initialParams.character,
  );
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialGameState(initialParams.autostart, initialParams.character),
  );
  const [muted, setMuted] = useState(false);
  const [spritesReady, setSpritesReady] = useState(false);
  const [spriteError, setSpriteError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [cardGameOpen, setCardGameOpen] = useState(false);
  const [cityFeedback, setCityFeedback] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [cloudSave, setCloudSave] = useState<CloudSaveRecord | null>(null);
  const [memories, setMemories] = useState<CloudMemoryRecord[]>([]);
  const [hoveredTarget, setHoveredTarget] = useState<'cards' | 'coffee' | null>(null);
  const [typedLen, setTypedLen] = useState(0);
  const [customOverrides, setCustomOverrides] = useState<
    Partial<Record<CharacterId, SlicedSpriteLibrary>>
  >({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CafeSceneRenderer | null>(null);
  const libraryRef = useRef<SlicedSpriteLibrary | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  const recordedEndingKeyRef = useRef<string | null>(null);

  useEffect(() => {
    gameStateRef.current = gameState;
    document.body.dataset.state = gameState.phase;
    document.body.dataset.character = gameState.characterId;
  }, [gameState]);

  // Auth readiness gate + initial cloud load
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
      setSyncError(null);

      if (!nextUser) {
        setProfileReady(false);
        setCloudSave(null);
        setMemories([]);
        return;
      }

      setSyncBusy(true);
      try {
        await ensureUserProfile(nextUser);
        if (!active) return;
        setProfileReady(true);
        const data = await loadCloudData(nextUser.uid);
        if (!active) return;
        setCloudSave(data.saveState);
        setMemories(data.memories);
      } catch (err) {
        if (!active) return;
        setSyncError(
          err instanceof Error && err.message.includes('Quota exceeded')
            ? 'Đã chạm giới hạn Firestore miễn phí trong ngày.'
            : 'Không đồng bộ được dữ liệu Cloud.',
        );
      } finally {
        if (active) setSyncBusy(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Debounced cloud progress save during active play (skip idle title/gameover)
  useEffect(() => {
    if (!authReady || !user || !profileReady) return;
    if (gameState.phase !== 'playing') return;
    const isFreshTurnZero =
      gameState.turnIndex === 0 &&
      gameState.day === 1 &&
      gameState.money === 50 &&
      gameState.workShiftsToday === 0 &&
      gameState.cityDatesToday === 0 &&
      !gameState.cityUnlockedToday &&
      gameState.textsToday === 0 &&
      gameState.affection === 50 &&
      gameState.playerScore === 0 &&
      gameState.partnerScore === 0 &&
      !gameState.cardsPlayedThisTurn &&
      !gameState.coffeeUsedThisTurn &&
      !gameState.awaitingNextTurn;
    if (isFreshTurnZero) return;

    const uid = user.uid;
    const snapshot = gameState;
    const timer = window.setTimeout(() => {
      void saveCloudProgress(uid, snapshot)
        .then((saved) => setCloudSave(saved))
        .catch(() => {
          // Structured error already logged via handleFirestoreError
        });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [
    authReady,
    user,
    profileReady,
    gameState.phase,
    gameState.characterId,
    gameState.day,
    gameState.money,
    gameState.workShiftsToday,
    gameState.cityDatesToday,
    gameState.cityUnlockedToday,
    gameState.textsToday,
    gameState.turnIndex,
    gameState.affection,
    gameState.playerScore,
    gameState.partnerScore,
    gameState.cardsPlayedThisTurn,
    gameState.coffeeUsedThisTurn,
    gameState.awaitingNextTurn,
  ]);

  // Persist unlocked ending memory on gameover & clear active save
  useEffect(() => {
    if (!authReady || !user || !profileReady) return;
    if (gameState.phase !== 'gameover' || !gameState.ending) {
      recordedEndingKeyRef.current = null;
      return;
    }

    const ending = gameState.ending;
    const key = `${gameState.characterId}_${ending.id}_${gameState.affection}_${gameState.playerScore}_${gameState.partnerScore}`;
    if (recordedEndingKeyRef.current === key) return;
    recordedEndingKeyRef.current = key;

    const uid = user.uid;
    void saveUnlockedMemory(uid, gameState, ending)
      .then((mem) => {
        setMemories((prev) => {
          const rest = prev.filter(
            (m) => !(m.characterId === mem.characterId && m.endingId === mem.endingId),
          );
          return [...rest, mem];
        });
      })
      .catch(() => {});

    if (cloudSave) {
      void clearCloudProgress(uid)
        .then(() => setCloudSave(null))
        .catch(() => {});
    }
  }, [authReady, user, profileReady, gameState, cloudSave]);

  // Mount Canvas Renderer once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new CafeSceneRenderer(canvas);
    rendererRef.current = renderer;
    renderer.start();

    return () => {
      renderer.stop();
      rendererRef.current = null;
    };
  }, []);

  // Load sprites whenever active character changes (unless overridden by custom upload)
  useEffect(() => {
    const override = customOverrides[selectedCharacter];
    if (override) {
      libraryRef.current = override;
      rendererRef.current?.setLibrary(override);
      setSpritesReady(true);
      setSpriteError(null);
      return;
    }

    let cancelled = false;
    setSpritesReady(false);
    setSpriteError(null);

    loadCharacterSpriteLibrary(selectedCharacter)
      .then((lib) => {
        if (cancelled) return;
        libraryRef.current = lib;
        rendererRef.current?.setLibrary(lib);
        setSpritesReady(true);
      })
      .catch((err) => {
        if (cancelled) return;
        setSpriteError(err instanceof Error ? err.message : 'Không tải được tài nguyên ảnh');
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCharacter, customOverrides]);

  // Sync interactive hover flags & active location to canvas renderer
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.setLocation(gameState.location);
    renderer.setInteractionFlags({
      interactive: gameState.phase === 'playing' && gameState.location === 'cafe',
      cardsAvailable: !gameState.cardsPlayedThisTurn,
      coffeeAvailable:
        !gameState.coffeeUsedThisTurn && gameState.coffeeUsed < gameState.maxCoffeeUses,
      hovered: hoveredTarget,
    });
  }, [
    gameState.phase,
    gameState.location,
    gameState.cardsPlayedThisTurn,
    gameState.coffeeUsedThisTurn,
    gameState.coffeeUsed,
    gameState.maxCoffeeUses,
    hoveredTarget,
  ]);

  // Typewriter text reveal + Web Audio character beep
  useEffect(() => {
    const fullText = gameState.speakerText;
    if (gameState.phase === 'title' || gameState.phase === 'gameover') {
      setTypedLen(fullText.length);
      rendererRef.current?.setSpeaking(false);
      return;
    }
    setTypedLen(0);
    rendererRef.current?.setSpeaking(true);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx++;
      setTypedLen(idx);
      if (idx % 2 === 1 && idx <= fullText.length) {
        const ch = fullText[idx - 1];
        if (ch && ch.trim().length > 0) {
          cafeAudio.playTypeBeep(gameStateRef.current.currentMood);
        }
      }
      if (idx >= fullText.length) {
        window.clearInterval(timer);
        rendererRef.current?.setSpeaking(false);
      }
    }, 22);
    return () => {
      window.clearInterval(timer);
      rendererRef.current?.setSpeaking(false);
    };
  }, [gameState.speakerText, gameState.phase]);

  const handleSelectCharacter = useCallback((charId: CharacterId) => {
    setSelectedCharacter(charId);
    setGameState((prev) =>
      createInitialGameState(prev.phase === 'playing', charId),
    );
    rendererRef.current?.playMood('normal');
  }, []);

  const handleStartGame = useCallback(() => {
    const fresh = createInitialGameState(true, selectedCharacter);
    setGameState(fresh);
    rendererRef.current?.playMood(fresh.currentMood);
    cafeAudio.startLofiMusic();
    cafeAudio.playHeartChime();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [selectedCharacter]);

  const handleRestart = useCallback(() => {
    const fresh = createInitialGameState(true, selectedCharacter);
    setCityFeedback(null);
    setPhoneOpen(false);
    setCardGameOpen(false);
    setGameState(fresh);
    rendererRef.current?.setLocation('cafe');
    rendererRef.current?.playMood(fresh.currentMood);
    cafeAudio.startLofiMusic();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [selectedCharacter]);

  const handleBackToTitle = useCallback(() => {
    const titleState = createInitialGameState(false, selectedCharacter);
    setCityFeedback(null);
    setPhoneOpen(false);
    setCardGameOpen(false);
    setGameState(titleState);
    rendererRef.current?.setLocation('cafe');
    rendererRef.current?.playMood('normal');
  }, [selectedCharacter]);

  const handleToggleMute = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
    const nextMuted = cafeAudio.toggleMute();
    setMuted(nextMuted);
    e?.currentTarget.blur();
  }, []);

  const handleSwitchLocation = useCallback((loc: SceneLocation) => {
    setCityFeedback(null);
    setGameState((prev) => {
      if (prev.phase !== 'playing') return prev;
      const partnerName = prev.characterId === 'minh' ? 'Minh' : 'Mai';
      const isMinh = prev.characterId === 'minh';

      if (loc === 'home' && prev.location !== 'home') {
        return {
          ...prev,
          location: 'home',
          playerLine: `Về tới phòng riêng rồi, mở điện thoại nhắn tin hẹn ${partnerName} thôi nào!`,
          speakerText: prev.cityUnlockedToday
            ? `Lịch Dạo Phố tối nay đã chốt rồi nè! Bạn có thể nhắn thêm cho ${partnerName} hoặc qua Quán Cờ / Dạo Phố nhé.`
            : `Bạn đang Ở Nhà — bấm mở Điện Thoại để nhắn tin rủ ${partnerName} đi dạo phố tối nay!`,
          lastEventBanner: 'Ở Nhà · Nhắn Tin',
        };
      }

      if (loc === 'city' && prev.location !== 'city') {
        if (!prev.cityUnlockedToday) {
          return {
            ...prev,
            location: 'city',
            playerLine: `Muốn rủ ${partnerName} ra phố dạo quá, nhưng hôm nay tụi mình chưa hẹn trước…`,
            speakerText: `Bạn cần về Ở Nhà nhắn tin hẹn hoặc đợi ${partnerName} rủ trong Quán Cờ mới ra Dạo Phố được nhé!`,
            lastEventBanner: 'Chưa Hẹn Dạo Phố',
          };
        }
        return {
          ...prev,
          location: 'city',
          playerLine: isMinh
            ? 'Đi dạo phố đêm chút cho thoáng nhé Minh?'
            : 'Ra phố đêm đi dạo ăn vặt chút nhé Mai?',
          speakerText: isMinh
            ? 'Được quá đi chứ! Ngoài phố đèn lồng tối nay đẹp lắm, cậu nắm tay tớ nha.'
            : 'Tuyệt vời! Nắm tay Mai đi dọc dãy hàng ăn vặt ngoài phố nhé!',
          lastEventBanner: 'Dạo Phố Đêm',
        };
      }

      if (loc === 'work' && prev.location !== 'work') {
        return {
          ...prev,
          location: 'work',
          playerLine: '06:00 sáng mở cửa quán pha cà phê, tranh thủ làm ca sáng kiếm thêm Xu!',
          speakerText: `Cố lên nha! ${partnerName} cổ vũ bạn từ xa, xong ca 06:00 sáng rồi mình gặp nhau tiếp.`,
          lastEventBanner: 'Ca Sáng 06:00',
        };
      }

      if (loc === 'cafe' && prev.location !== 'cafe') {
        const current = getStoryTurns(prev.characterId)[prev.turnIndex];
        return {
          ...prev,
          location: 'cafe',
          playerLine: prev.awaitingNextTurn ? prev.playerLine : current?.playerPromptLine ?? prev.playerLine,
          speakerText: prev.awaitingNextTurn ? prev.speakerText : current?.promptText ?? prev.speakerText,
          lastEventBanner: 'Quay lại Quán Cờ',
        };
      }
      return { ...prev, location: loc };
    });
  }, []);

  const handlePlayCards = useCallback(() => {
    const st = gameStateRef.current;
    if (st.phase !== 'playing' || st.cardsPlayedThisTurn) return;
    const { nextState, outcome } = resolveCardChallenge(st);
    setGameState(nextState);
    rendererRef.current?.playMood(nextState.currentMood, outcome.sequence);
    if (outcome.triggerShake) {
      rendererRef.current?.triggerShake(0.95);
      cafeAudio.playTableSlamSfx();
    } else {
      cafeAudio.playCardSfx();
    }
  }, []);

  const handleInviteCoffee = useCallback(() => {
    const st = gameStateRef.current;
    if (st.phase !== 'playing') return;
    const { nextState, accepted } = resolveCoffeeInvite(st);
    if (!accepted) return;
    setGameState(nextState);
    rendererRef.current?.playMood(nextState.currentMood, nextState.moodSequence);
    rendererRef.current?.spawnCoffeeBoostSteam();
    cafeAudio.playCoffeeSfx();
  }, []);

  const handleWorkShift = useCallback((shiftKind: 'espresso' | 'counter' | 'rush') => {
    const st = gameStateRef.current;
    if (st.phase !== 'playing') return;
    const { nextState, worked } = resolveWorkShift(st, shiftKind);
    if (!worked) return;
    setCityFeedback(null);
    setGameState(nextState);
    rendererRef.current?.triggerWorkActionAnim();
    cafeAudio.playHeartChime();
  }, []);

  const handleFinishVietnameseCards = useCallback(
    (playerWon: boolean, summaryLine: string) => {
      const st = gameStateRef.current;
      const next = applyVietnameseCardMatchResult(st, playerWon, summaryLine);
      setCardGameOpen(false);
      setGameState(next);
      rendererRef.current?.playMood(next.currentMood, next.moodSequence);
      if (playerWon) {
        rendererRef.current?.spawnCoinBurst();
        cafeAudio.playHeartChime();
      } else {
        cafeAudio.playCardSfx();
      }
    },
    [],
  );

  const handleCityActivity = useCallback((activity: 'stroll' | 'snack' | 'gift') => {
    const st = gameStateRef.current;
    if (st.phase !== 'playing') return;
    const res = resolveCityActivity(st, activity);
    if (!res.ok) {
      setCityFeedback(res.reason ?? 'Chưa thể thực hiện hoạt động này.');
      cafeAudio.playCardSfx();
      return;
    }
    setCityFeedback(null);
    setGameState(res.nextState);
    rendererRef.current?.playMood(res.nextState.currentMood);
    rendererRef.current?.spawnHeartBurst();
    cafeAudio.playHeartChime();
  }, []);

  const handleSendPhoneReply = useCallback((option: PhoneReplyOption) => {
    const st = gameStateRef.current;
    const { nextState, sent, reason } = resolvePhoneTextReply(st, option);
    if (!sent) {
      if (reason) setCityFeedback(reason);
      return;
    }
    setCityFeedback(null);
    setGameState(nextState);
    rendererRef.current?.playMood(nextState.currentMood);
    rendererRef.current?.spawnHeartBurst();
    cafeAudio.playHeartChime();
  }, []);

  const handleSelectChoice = useCallback((choice: DialogueChoice) => {
    const st = gameStateRef.current;
    if (st.phase !== 'playing' || st.awaitingNextTurn) return;
    const { nextState, triggerShake } = applyDialogueChoice(st, choice);
    setGameState(nextState);
    rendererRef.current?.playMood(nextState.currentMood);
    if (triggerShake) {
      rendererRef.current?.triggerShake(1.0);
      cafeAudio.playTableSlamSfx();
    } else if (choice.affectionDelta >= 8) {
      cafeAudio.playHeartChime();
    } else {
      cafeAudio.playCardSfx();
    }
  }, []);

  const handleAdvanceTurn = useCallback(() => {
    const st = gameStateRef.current;
    if (st.phase !== 'playing' || !st.awaitingNextTurn) return;
    setCityFeedback(null);
    const next = advanceTurn(st);
    setGameState(next);
    rendererRef.current?.setLocation(next.location);
    rendererRef.current?.playMood(next.currentMood);
    if (next.phase === 'gameover') {
      if (next.ending?.id === 'bad') {
        rendererRef.current?.triggerShake(1.0);
        cafeAudio.playTableSlamSfx();
      } else {
        cafeAudio.playHeartChime();
      }
    }
  }, []);

  const handleSkipTypewriter = useCallback(() => {
    if (typedLen < gameState.speakerText.length) {
      setTypedLen(gameState.speakerText.length);
      rendererRef.current?.setSpeaking(false);
    }
  }, [typedLen, gameState.speakerText.length]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (uploadOpen || cloudOpen || phoneOpen || cardGameOpen) {
        if (e.key === 'Escape') {
          setUploadOpen(false);
          setCloudOpen(false);
          setPhoneOpen(false);
          setCardGameOpen(false);
        }
        return;
      }
      const st = gameStateRef.current;
      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (st.phase !== 'title') handleRestart();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        if (st.phase === 'title') {
          e.preventDefault();
          handleStartGame();
          return;
        }
        if (st.phase === 'playing') {
          if (typedLen < st.speakerText.length) {
            e.preventDefault();
            setTypedLen(st.speakerText.length);
            rendererRef.current?.setSpeaking(false);
          } else if (st.awaitingNextTurn && st.location === 'cafe') {
            e.preventDefault();
            handleAdvanceTurn();
          }
          return;
        }
        if (st.phase === 'gameover') {
          e.preventDefault();
          handleRestart();
          return;
        }
      }
      if (st.phase === 'playing' && st.location === 'cafe' && !st.awaitingNextTurn) {
        const turns = getStoryTurns(st.characterId);
        const turn = turns[st.turnIndex];
        if (e.key === '1' && turn?.choices[0]) handleSelectChoice(turn.choices[0]);
        if (e.key === '2' && turn?.choices[1]) handleSelectChoice(turn.choices[1]);
        if (e.key === '3' && turn?.choices[2]) handleSelectChoice(turn.choices[2]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    uploadOpen,
    cloudOpen,
    phoneOpen,
    cardGameOpen,
    typedLen,
    handleToggleMute,
    handleRestart,
    handleStartGame,
    handleAdvanceTurn,
    handleSelectChoice,
  ]);

  const handleCanvasPointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState.phase !== 'playing' || gameState.location !== 'cafe') {
      if (hoveredTarget) setHoveredTarget(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const hit = hitTestTableTarget(nx, ny);
    if (hit !== hoveredTarget) setHoveredTarget(hit);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState.phase !== 'playing' || gameState.location !== 'cafe') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const hit = hitTestTableTarget(nx, ny);
    if (hit === 'cards') {
      handlePlayCards();
    } else if (hit === 'coffee') {
      handleInviteCoffee();
    }
  };

  const handleApplyCustomSprites = (lib: SlicedSpriteLibrary) => {
    setCustomOverrides((prev) => ({ ...prev, [selectedCharacter]: lib }));
    libraryRef.current = lib;
    rendererRef.current?.setLibrary(lib);
    rendererRef.current?.playMood(gameStateRef.current.currentMood);
  };

  const handleResetDefaultSprites = async () => {
    setCustomOverrides((prev) => {
      const next = { ...prev };
      delete next[selectedCharacter];
      return next;
    });
    const lib = await loadCharacterSpriteLibrary(selectedCharacter);
    libraryRef.current = lib;
    rendererRef.current?.setLibrary(lib);
    rendererRef.current?.playMood(gameStateRef.current.currentMood);
  };

  const handleExportHtml = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (libraryRef.current) {
      exportStandaloneHtmlFile(libraryRef.current);
    }
  };

  const handleGoogleSignIn = async () => {
    setSyncBusy(true);
    setSyncError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'Đăng nhập Google chưa thành công.',
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setSyncBusy(true);
    setSyncError(null);
    try {
      await signOutUser();
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Đăng xuất chưa thành công.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleResumeCloudSave = () => {
    if (!cloudSave) return;
    const restored = restoreGameStateFromCloud(cloudSave);
    setSelectedCharacter(restored.characterId);
    setGameState(restored);
    setCloudOpen(false);
    rendererRef.current?.playMood(restored.currentMood);
    cafeAudio.startLofiMusic();
  };

  const handleDeleteCloudSave = async () => {
    if (!user) return;
    setSyncBusy(true);
    setSyncError(null);
    try {
      await clearCloudProgress(user.uid);
      setCloudSave(null);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Không xóa được bản lưu.');
    } finally {
      setSyncBusy(false);
    }
  };

  const partnerProfile = CHARACTER_PROFILES[gameState.characterId];
  const currentTurns = getStoryTurns(gameState.characterId);
  const currentTurn = currentTurns[gameState.turnIndex];
  const visibleDialogue = useMemo(
    () => gameState.speakerText.slice(0, typedLen),
    [gameState.speakerText, typedLen],
  );
  const isTyping = typedLen < gameState.speakerText.length;

  const affectionColor =
    gameState.affection >= 70
      ? 'bg-gradient-to-r from-[#e05672] to-[#ff8ea4]'
      : gameState.affection >= 40
        ? 'bg-gradient-to-r from-[#d47a3e] to-[#f4b668]'
        : 'bg-gradient-to-r from-[#9e3333] to-[#d9534f]';

  return (
    <main className="relative flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_50%_35%,#2d190d_0%,#120b07_78%)] p-2 sm:p-3">
      {/* Centered 3:4 Portrait Game Cabinet */}
      <section
        aria-label={`Khung trò chơi Đêm Cà Phê Cùng ${partnerProfile.name}`}
        className="pixel-frame relative flex aspect-[3/4] w-[min(95vw,calc(95vh*0.75),540px)] flex-col overflow-hidden bg-[#1a0f09]"
      >
        {/* Top Compact Pixel-Retro HUD Bar */}
        <header className="flex h-11 shrink-0 items-center justify-between gap-1.5 border-b-2 border-[#754c29] bg-[#23140c] px-2 text-xs">
          <div className="flex min-w-0 items-center gap-1.5">
            <div className="flex items-center gap-1" aria-label={`Độ thân mật ${gameState.affection}%`}>
              <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path
                  d="M2 5h3v1h2v1h2V6h2V5h3v4h-1v2h-2v2H9v1H7v-1H5v-2H3V9H2z"
                  fill="#ff6b8b"
                  stroke="#3b121b"
                  strokeWidth="1"
                />
              </svg>
              <div className="h-3 w-11 overflow-hidden border border-[#8a5b34] bg-[#0f0805]">
                <div
                  className={`h-full transition-all duration-300 ${affectionColor}`}
                  style={{ width: `${gameState.affection}%` }}
                />
              </div>
              <span className="font-mono text-[11px] font-bold tabular-nums text-[#ffd79e]">
                {gameState.affection}%
              </span>
            </div>

            <div className="hidden items-center gap-1 text-[10.5px] text-[#d6b894] sm:flex">
              <span aria-hidden="true">·</span>
              <span className="tabular-nums whitespace-nowrap" data-testid="hud-day-money">
                N{gameState.day}/{gameState.maxDays} · {gameState.money}Xu
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums whitespace-nowrap">
                Cờ {gameState.playerScore}-{gameState.partnerScore}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              title="Bật / Tắt âm thanh (M)"
              className="pixel-btn flex items-center gap-1 px-1.5 py-1 text-[11px] text-[#f2dcc0]"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setCloudOpen(true)}
              aria-label="Lưu Cloud và Kỷ Niệm"
              title="Lưu Cloud & Bộ sưu tập Ending"
              className="pixel-btn flex items-center gap-1 px-1.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#f2dcc0]"
            >
              <Cloud className={`h-3.5 w-3.5 ${user ? 'text-[#ffd48e]' : ''}`} />
              {user && memories.length > 0 && (
                <span className="font-mono text-[10px] text-[#ffd48e]">{memories.length}</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              aria-label="Tải ảnh riêng"
              title="Tải ảnh riêng"
              className="pixel-btn flex items-center gap-1 px-1.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#f2dcc0]"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ảnh</span>
            </button>
            <button
              type="button"
              onClick={handleExportHtml}
              aria-label="Tải 1 file HTML độc lập"
              title="Xuất 1 file HTML độc lập"
              className="pixel-btn flex items-center gap-1 px-1.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#f2dcc0]"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">HTML</span>
            </button>
            <button
              type="button"
              onClick={gameState.phase === 'title' ? handleRestart : handleBackToTitle}
              aria-label={gameState.phase === 'title' ? 'Chơi lại' : 'Đổi nhân vật / Chơi lại'}
              title={gameState.phase === 'title' ? 'Chơi lại' : 'Về chọn nhân vật'}
              className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-[#f2dcc0]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{gameState.phase === 'title' ? 'Chơi lại' : 'Đổi tuyến'}</span>
            </button>
          </div>
        </header>

        {/* Main HTML5 Canvas Scene Stage */}
        <div className="relative flex-1 overflow-hidden bg-[#150c07]">
          <canvas
            ref={canvasRef}
            width={540}
            height={464}
            data-testid="cafe-scene-canvas"
            onMouseMove={handleCanvasPointerMove}
            onMouseLeave={() => setHoveredTarget(null)}
            onClick={handleCanvasClick}
            className={`block h-full w-full ${
              hoveredTarget && gameState.phase === 'playing' ? 'cursor-pointer' : 'cursor-default'
            }`}
          />

          {/* Compact mobile day/money/score line */}
          <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5 bg-[#140b06]/85 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#ecd2ae] sm:hidden">
            <span>N{gameState.day}/{gameState.maxDays}</span>
            <span>·</span>
            <span className="text-[#ffd48e]">{gameState.money} Xu</span>
            <span>·</span>
            <span>Cờ {gameState.playerScore}-{gameState.partnerScore}</span>
          </div>

          {/* Subtle event change tag */}
          {gameState.phase === 'playing' && gameState.lastEventBanner && (
            <div className="pointer-events-none absolute top-2 right-2 border border-[#b87b3f] bg-[#1b1009]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#ffd791]">
              {gameState.lastEventBanner}
            </div>
          )}

          {!spritesReady && !spriteError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#180e08] text-sm text-[#e8cfac]">
              Đang cắt khung hình Pixel Art…
            </div>
          )}
          {spriteError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#180e08] p-4 text-center text-sm text-red-300">
              {spriteError}
            </div>
          )}
        </div>

        {/* Multi-activity Navigation Bar during active play */}
        {gameState.phase === 'playing' && (
          <nav
            aria-label="Hoạt động trong ngày"
            className="flex h-7 shrink-0 items-center justify-between gap-1 border-t border-[#5a391e] bg-[#140b06] px-1 text-[9.5px] sm:px-2 sm:text-[10.5px]"
          >
            <div className="flex w-full items-center justify-between gap-0.5 sm:w-auto sm:justify-start sm:gap-1">
              <button
                type="button"
                onClick={() => handleSwitchLocation('home')}
                aria-pressed={gameState.location === 'home'}
                className={`flex items-center gap-0.5 px-1 py-0.5 font-semibold whitespace-nowrap sm:gap-1 sm:px-2 ${
                  gameState.location === 'home'
                    ? 'pixel-btn-primary'
                    : 'pixel-btn text-[#e5cba8]'
                }`}
              >
                <Home className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
                <span>Ở Nhà</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchLocation('work')}
                aria-pressed={gameState.location === 'work'}
                className={`flex items-center gap-0.5 px-1 py-0.5 font-semibold whitespace-nowrap sm:gap-1 sm:px-2 ${
                  gameState.location === 'work'
                    ? 'pixel-btn-primary'
                    : 'pixel-btn text-[#e5cba8]'
                }`}
              >
                <Briefcase className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
                <span>Làm 6:00</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchLocation('cafe')}
                aria-pressed={gameState.location === 'cafe'}
                className={`flex items-center gap-0.5 px-1 py-0.5 font-semibold whitespace-nowrap sm:gap-1 sm:px-2 ${
                  gameState.location === 'cafe'
                    ? 'pixel-btn-primary'
                    : 'pixel-btn text-[#e5cba8]'
                }`}
              >
                <Coffee className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
                <span>Quán Cờ</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchLocation('city')}
                aria-pressed={gameState.location === 'city'}
                title={
                  gameState.cityUnlockedToday
                    ? 'Đã hẹn dạo phố hôm nay'
                    : 'Cần nhắn tin ở nhà hoặc được rủ trong quán để mở khóa'
                }
                className={`flex items-center gap-0.5 px-1 py-0.5 font-semibold whitespace-nowrap sm:gap-1 sm:px-2 ${
                  gameState.location === 'city'
                    ? 'pixel-btn-primary'
                    : gameState.cityUnlockedToday
                      ? 'pixel-btn text-[#ffd896]'
                      : 'pixel-btn text-[#a88a68]'
                }`}
              >
                {gameState.cityUnlockedToday ? (
                  <MapPin className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
                ) : (
                  <Lock className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
                )}
                <span>Dạo Phố</span>
              </button>
              <button
                type="button"
                onClick={() => setPhoneOpen(true)}
                className="pixel-btn flex items-center gap-0.5 px-1 py-0.5 font-semibold whitespace-nowrap text-[#ffe3b8] sm:gap-1 sm:px-2"
              >
                <MessageCircle className="h-2.5 w-2.5 shrink-0 text-[#ffd48e] sm:h-3 sm:w-3" />
                <span>Tin ({Math.max(0, 2 - gameState.textsToday)})</span>
              </button>
            </div>

            <span className="hidden font-mono text-[10.5px] font-bold tabular-nums text-[#ffd48e] sm:inline">
              Lượt {Math.min(gameState.turnIndex + 1, gameState.totalTurns)}/{gameState.totalTurns}
            </span>
          </nav>
        )}

        {/* Bottom Pixel-Retro Dialogue & Interaction Box */}
        <div className="flex min-h-[214px] shrink-0 flex-col justify-between gap-1.5 border-t-2 border-[#8a5b34] bg-[#1a100a] px-3 py-2">
          {gameState.phase === 'title' && (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <svg
                viewBox="0 0 380 42"
                className="h-9 w-full max-w-[330px]"
                aria-label={`Đêm Cà Phê Cùng ${partnerProfile.name}`}
              >
                <rect x="2" y="2" width="376" height="38" fill="#28170d" stroke="#c88d4f" strokeWidth="2" />
                <text
                  x="190"
                  y="27"
                  textAnchor="middle"
                  fill="#ffd896"
                  fontFamily="Pixelify Sans, Chakra Petch, sans-serif"
                  fontSize="20"
                  fontWeight="700"
                >
                  ĐÊM CÀ PHÊ CÙNG {partnerProfile.name.toUpperCase()}
                </text>
              </svg>

              {/* Character / Route Selector */}
              <div
                className="flex items-center gap-1.5"
                role="group"
                aria-label="Chọn nhân vật hẹn hò"
              >
                <button
                  type="button"
                  onClick={() => handleSelectCharacter('mai')}
                  aria-pressed={selectedCharacter === 'mai'}
                  className={`px-3 py-1 text-xs font-bold whitespace-nowrap ${
                    selectedCharacter === 'mai'
                      ? 'pixel-btn-primary'
                      : 'pixel-btn text-[#e5cba8]'
                  }`}
                >
                  Mai · Romance
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCharacter('minh')}
                  aria-pressed={selectedCharacter === 'minh'}
                  className={`px-3 py-1 text-xs font-bold whitespace-nowrap ${
                    selectedCharacter === 'minh'
                      ? 'pixel-btn-primary'
                      : 'pixel-btn text-[#e5cba8]'
                  }`}
                >
                  Minh · Boy Love
                </button>
              </div>

              <p className="text-[11.5px] text-[#dec29e]">
                {partnerProfile.tagline}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-start="true"
                  onClick={handleStartGame}
                  className="pixel-btn-primary px-6 py-1.5 font-display text-sm font-bold tracking-wide"
                >
                  Bắt Đầu Hẹn Hò Cùng {partnerProfile.name}
                </button>
                {user && cloudSave && (
                  <button
                    type="button"
                    onClick={handleResumeCloudSave}
                    className="pixel-btn px-3 py-1.5 text-xs font-bold text-[#ffd896]"
                  >
                    Tiếp tục ({cloudSave.characterId === 'minh' ? 'Minh' : 'Mai'} · {cloudSave.affection}%)
                  </button>
                )}
              </div>
              <div className="text-[10.5px] text-[#b4926c]">
                Enter / Space Bắt đầu · Bấm quân bài hoặc ly cà phê trên bàn để đối thoại
              </div>
            </div>
          )}

          {gameState.phase === 'playing' && gameState.location === 'cafe' && (
            <>
              {/* Speaker row + direct table prop action buttons */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="font-display text-sm font-bold whitespace-nowrap text-[#ffd48e] sm:text-base">
                    {partnerProfile.name}
                  </span>
                  <span className="truncate text-[10.5px] text-[#c9a67d] sm:text-[11px]">
                    · {MOOD_LABELS_VI[gameState.currentMood]} · N{gameState.day}/{gameState.maxDays}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCardGameOpen(true)}
                    aria-label={`Đánh bài Tây 52 lá cùng ${partnerProfile.name}`}
                    className="pixel-btn-primary flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap sm:text-[11px]"
                  >
                    <Spade className="h-3 w-3 shrink-0" />
                    <span>Bài 52 lá</span>
                  </button>
                  <button
                    type="button"
                    disabled={gameState.cardsPlayedThisTurn}
                    onClick={handlePlayCards}
                    aria-label="Đánh một nước bài nhanh trên bàn"
                    className="pixel-btn hidden items-center gap-1 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-[#ffe0b2] disabled:opacity-45 sm:flex"
                  >
                    <span>Thử chiêu</span>
                  </button>
                  <button
                    type="button"
                    disabled={
                      gameState.coffeeUsedThisTurn ||
                      gameState.coffeeUsed >= gameState.maxCoffeeUses
                    }
                    onClick={handleInviteCoffee}
                    aria-label={`Mời ${partnerProfile.name} uống cà phê`}
                    className="pixel-btn flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-[#ffe0b2] disabled:opacity-45 sm:text-[11px]"
                  >
                    <Coffee className="h-3 w-3 shrink-0 text-[#f2b777]" />
                    <span>
                      Cà phê ({gameState.maxCoffeeUses - gameState.coffeeUsed})
                    </span>
                  </button>
                </div>
              </div>

              {/* Player's own spoken line synced whenever dialogue exchanges */}
              {gameState.playerLine && (
                <div
                  data-testid="player-dialogue-line"
                  className="bg-[#27170d] px-2 py-1 text-[11px] leading-snug text-[#f4be7d]"
                >
                  <span className="mr-1 font-bold text-[#ffd791]">Bạn:</span>
                  “{gameState.playerLine}”
                </div>
              )}

              {/* Partner's Typewriter Text */}
              <div
                onClick={handleSkipTypewriter}
                data-testid="partner-dialogue-line"
                className="min-h-[34px] cursor-pointer text-[12px] leading-snug text-[#f7ebd8] sm:text-[12.5px]"
              >
                {visibleDialogue}
                {isTyping && <span className="ml-0.5 inline-block animate-pulse text-[#ffd48e]">▌</span>}
              </div>

              {/* Choices or Continue button */}
              {gameState.awaitingNextTurn ? (
                <div className="flex items-center justify-end pt-0.5">
                  <button
                    type="button"
                    onClick={handleAdvanceTurn}
                    className="pixel-btn-primary w-full py-1.5 text-xs font-bold"
                  >
                    {gameState.turnIndex + 1 >= gameState.totalTurns
                      ? 'Xem kết quả 3 ngày hẹn hò →'
                      : 'Tiếp tục lượt tiếp theo →'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  {currentTurn?.choices.map((choice, idx) => (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => handleSelectChoice(choice)}
                      className="pixel-btn w-full px-2.5 py-1 text-left text-[11px] leading-tight whitespace-normal text-[#f7ebd8] sm:text-[11.5px]"
                    >
                      <span className="mr-1.5 font-mono font-bold text-[#f2b777]">
                        {idx + 1}.
                      </span>
                      {choice.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {gameState.phase === 'playing' && gameState.location === 'home' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="font-display text-sm font-bold whitespace-nowrap text-[#ffd48e] sm:text-base">
                    Ở Nhà · Điện Thoại
                  </span>
                  <span className="truncate text-[10.5px] text-[#c9a67d] sm:text-[11px]">
                    · Còn {Math.max(0, 2 - gameState.textsToday)} tin ·{' '}
                    {gameState.cityUnlockedToday ? 'Đã hẹn Dạo Phố' : 'Chưa hẹn Dạo Phố'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSwitchLocation('cafe')}
                  className="pixel-btn shrink-0 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-[#ffe0b2]"
                >
                  Tới Quán Cờ →
                </button>
              </div>

              {gameState.playerLine && (
                <div
                  data-testid="player-dialogue-line"
                  className="bg-[#27170d] px-2 py-1 text-[11px] leading-snug text-[#f4be7d]"
                >
                  <span className="mr-1 font-bold text-[#ffd791]">Bạn:</span>
                  “{gameState.playerLine}”
                </div>
              )}

              <div
                onClick={handleSkipTypewriter}
                data-testid="partner-dialogue-line"
                className="min-h-[30px] cursor-pointer text-[12px] leading-snug text-[#f7ebd8] sm:text-[12.5px]"
              >
                {visibleDialogue}
                {isTyping && <span className="ml-0.5 inline-block animate-pulse text-[#ffd48e]">▌</span>}
              </div>

              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => setPhoneOpen(true)}
                  className="pixel-btn-primary flex w-full items-center justify-between px-3 py-1.5 text-left text-xs font-bold"
                >
                  <span>
                    Mở Điện Thoại Nhắn Tin cho {partnerProfile.name} (còn{' '}
                    {Math.max(0, 2 - gameState.textsToday)} lượt)
                  </span>
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchLocation('work')}
                    className="pixel-btn px-2 py-1 text-left text-[11px] font-semibold text-[#f7ebd8]"
                  >
                    Đi làm ca sáng 06:00 →
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSwitchLocation(gameState.cityUnlockedToday ? 'city' : 'cafe')
                    }
                    className="pixel-btn px-2 py-1 text-left text-[11px] font-semibold text-[#ffe0b2]"
                  >
                    {gameState.cityUnlockedToday
                      ? 'Ra phố dạo ngay →'
                      : 'Tới Quán Cờ hẹn hò →'}
                  </button>
                </div>
              </div>
            </>
          )}

          {gameState.phase === 'playing' && gameState.location === 'city' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="font-display text-sm font-bold whitespace-nowrap text-[#ffd48e] sm:text-base">
                    Dạo Phố · {partnerProfile.name}
                  </span>
                  <span className="truncate text-[10.5px] text-[#c9a67d] sm:text-[11px]">
                    {gameState.cityUnlockedToday
                      ? `· Còn ${Math.max(0, 2 - gameState.cityDatesToday)} lượt · ${gameState.money} Xu`
                      : '· Đang khóa hôm nay'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSwitchLocation('cafe')}
                  className="pixel-btn shrink-0 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-[#ffe0b2]"
                >
                  Về Quán Cờ →
                </button>
              </div>

              {cityFeedback && (
                <div
                  role="status"
                  className="border border-[#a84a32] bg-[#36160f] px-2 py-0.5 text-[11px] font-medium text-[#ffb9a6]"
                >
                  {cityFeedback}
                </div>
              )}

              {gameState.playerLine && (
                <div
                  data-testid="player-dialogue-line"
                  className="bg-[#27170d] px-2 py-1 text-[11px] leading-snug text-[#f4be7d]"
                >
                  <span className="mr-1 font-bold text-[#ffd791]">Bạn:</span>
                  “{gameState.playerLine}”
                </div>
              )}

              <div
                onClick={handleSkipTypewriter}
                data-testid="partner-dialogue-line"
                className="min-h-[30px] cursor-pointer text-[12px] leading-snug text-[#f7ebd8] sm:text-[12.5px]"
              >
                {visibleDialogue}
                {isTyping && <span className="ml-0.5 inline-block animate-pulse text-[#ffd48e]">▌</span>}
              </div>

              {!gameState.cityUnlockedToday ? (
                <div className="flex flex-col gap-1.5 border border-[#8f552b] bg-[#28150b] p-2">
                  <div className="text-[11px] leading-snug text-[#ffdcb2]">
                    Chưa có hẹn đi dạo hôm nay! Hãy về <strong>Ở Nhà</strong> nhắn tin rủ {partnerProfile.name} đi dạo phố, hoặc chọn lời rủ khi đối thoại ở <strong>Quán Cờ</strong>.
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleSwitchLocation('home');
                        setPhoneOpen(true);
                      }}
                      className="pixel-btn-primary flex-1 py-1 text-xs font-bold"
                    >
                      Về Ở Nhà nhắn tin hẹn →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchLocation('cafe')}
                      className="pixel-btn px-3 py-1 text-xs font-semibold text-[#ffe0b2]"
                    >
                      Về Quán Cờ
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    disabled={gameState.cityDatesToday >= 2}
                    onClick={() => handleCityActivity('stroll')}
                    className="pixel-btn w-full px-2.5 py-1 text-left text-[11px] leading-tight text-[#f7ebd8] disabled:opacity-45 sm:text-[11.5px]"
                  >
                    <span className="mr-1.5 font-mono font-bold text-[#f2b777]">1.</span>
                    Nắm tay dạo phố dưới ánh đèn (Miễn phí · +5% Thân Mật)
                  </button>
                  <button
                    type="button"
                    disabled={gameState.cityDatesToday >= 2}
                    onClick={() => handleCityActivity('snack')}
                    className="pixel-btn w-full px-2.5 py-1 text-left text-[11px] leading-tight text-[#f7ebd8] disabled:opacity-45 sm:text-[11.5px]"
                  >
                    <span className="mr-1.5 font-mono font-bold text-[#f2b777]">2.</span>
                    Mua xiên nướng & trà nóng (25 Xu · +10% Thân Mật)
                  </button>
                  <button
                    type="button"
                    disabled={gameState.cityDatesToday >= 2}
                    onClick={() => handleCityActivity('gift')}
                    className="pixel-btn w-full px-2.5 py-1 text-left text-[11px] leading-tight text-[#f7ebd8] disabled:opacity-45 sm:text-[11.5px]"
                  >
                    <span className="mr-1.5 font-mono font-bold text-[#f2b777]">3.</span>
                    Tặng quà kỷ niệm tiệm góc phố (45 Xu · +15% Thân Mật)
                  </button>
                </div>
              )}
            </>
          )}

          {gameState.phase === 'playing' && gameState.location === 'work' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="font-display text-sm font-bold whitespace-nowrap text-[#ffd48e] sm:text-base">
                    Ca Sáng 06:00
                  </span>
                  <span className="truncate text-[10.5px] text-[#c9a67d] sm:text-[11px]">
                    · Còn {Math.max(0, 2 - gameState.workShiftsToday)} ca · {gameState.money} Xu
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSwitchLocation('cafe')}
                  className="pixel-btn shrink-0 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-[#ffe0b2]"
                >
                  Về Quán Cờ →
                </button>
              </div>

              {gameState.playerLine && (
                <div
                  data-testid="player-dialogue-line"
                  className="bg-[#27170d] px-2 py-1 text-[11px] leading-snug text-[#f4be7d]"
                >
                  <span className="mr-1 font-bold text-[#ffd791]">Bạn:</span>
                  “{gameState.playerLine}”
                </div>
              )}

              <div
                onClick={handleSkipTypewriter}
                data-testid="partner-dialogue-line"
                className="min-h-[30px] cursor-pointer text-[12px] leading-snug text-[#f7ebd8] sm:text-[12.5px]"
              >
                {visibleDialogue}
                {isTyping && <span className="ml-0.5 inline-block animate-pulse text-[#ffd48e]">▌</span>}
              </div>

              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={gameState.workShiftsToday >= 2}
                  onClick={() => handleWorkShift('espresso')}
                  className="pixel-btn w-full px-2.5 py-1 text-left text-[11px] leading-tight text-[#f7ebd8] disabled:opacity-45 sm:text-[11.5px]"
                >
                  <span className="mr-1.5 font-mono font-bold text-[#f2b777]">1.</span>
                  06:00 Pha Espresso bình minh (+35 Xu)
                </button>
                <button
                  type="button"
                  disabled={gameState.workShiftsToday >= 2}
                  onClick={() => handleWorkShift('counter')}
                  className="pixel-btn w-full px-2.5 py-1 text-left text-[11px] leading-tight text-[#f7ebd8] disabled:opacity-45 sm:text-[11.5px]"
                >
                  <span className="mr-1.5 font-mono font-bold text-[#f2b777]">2.</span>
                  06:30 Đánh sữa Latte Art & chốt đơn sáng (+50 Xu)
                </button>
                <button
                  type="button"
                  disabled={gameState.workShiftsToday >= 2}
                  onClick={() => handleWorkShift('rush')}
                  className="pixel-btn w-full px-2.5 py-1 text-left text-[11px] leading-tight text-[#f7ebd8] disabled:opacity-45 sm:text-[11.5px]"
                >
                  <span className="mr-1.5 font-mono font-bold text-[#f2b777]">3.</span>
                  07:00 Xếp bánh & thu ngân cao điểm sáng (+65 Xu)
                </button>
              </div>
            </>
          )}

          {gameState.phase === 'gameover' && gameState.ending && (
            <div className="flex h-full flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#ffd690]">
                    {gameState.ending.title}
                  </h2>
                  <p className="text-[11px] text-[#cfa97c]">{gameState.ending.subtitle}</p>
                </div>
                <div className="shrink-0 text-right font-mono text-[11px] tabular-nums text-[#f2d2a7]">
                  <div>Thân mật: {gameState.affection}%</div>
                  <div>
                    Cờ: Bạn {gameState.playerScore} - {gameState.partnerScore} {partnerProfile.name}
                  </div>
                </div>
              </div>

              <p className="text-[12px] leading-snug text-[#f7ebd8]">
                {visibleDialogue}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBackToTitle}
                  className="pixel-btn px-3 py-1.5 text-xs font-semibold text-[#f2dcc0]"
                >
                  Đổi nhân vật
                </button>
                <button
                  type="button"
                  data-start="true"
                  onClick={handleRestart}
                  className="pixel-btn-primary flex-1 py-1.5 font-display text-sm font-bold"
                >
                  Chơi Lại Buổi Hẹn Mới
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <CustomSpriteModal
        open={uploadOpen}
        characterId={selectedCharacter}
        onClose={() => setUploadOpen(false)}
        onApplyLibrary={handleApplyCustomSprites}
        onResetDefault={handleResetDefaultSprites}
      />

      <CloudMemoriesModal
        open={cloudOpen}
        user={user}
        authReady={authReady}
        syncBusy={syncBusy}
        syncError={syncError}
        cloudSave={cloudSave}
        memories={memories}
        onClose={() => setCloudOpen(false)}
        onSignIn={handleGoogleSignIn}
        onSignOut={handleGoogleSignOut}
        onResumeSave={handleResumeCloudSave}
        onDeleteSave={handleDeleteCloudSave}
      />

      <PhoneChatModal
        open={phoneOpen}
        characterId={gameState.characterId}
        day={gameState.day}
        textsToday={gameState.textsToday}
        canSend={gameState.location === 'home'}
        messages={gameState.phoneMessages}
        options={getPhoneReplyOptions(gameState)}
        onClose={() => setPhoneOpen(false)}
        onGoHome={() => {
          setPhoneOpen(false);
          handleSwitchLocation('home');
        }}
        onSendReply={handleSendPhoneReply}
      />

      <CardMinigameModal
        open={cardGameOpen}
        characterId={gameState.characterId}
        artUrls={libraryRef.current?.cardArtUrls ?? {}}
        onClose={() => setCardGameOpen(false)}
        onFinishMatch={handleFinishVietnameseCards}
      />
    </main>
  );
};
