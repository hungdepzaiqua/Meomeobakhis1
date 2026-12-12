import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Trophy, Skull } from 'lucide-react';
import { loadSlicedGameAssets, type SlicedGameAssets } from '../game/assetSlicer';
import { soundEngine } from '../game/soundEngine';
import {
  checkWinCondition,
  createMatchPlayers,
  resolveHunterShot,
  resolveNightPhase,
  ROLE_DEFINITIONS,
  tallyDayVotes,
} from '../game/werewolfEngine';
import type {
  ChatMessage,
  GamePhase,
  MatchStats,
  NightActionChoices,
  Player,
  RoleId,
  ScreenState,
  Team,
} from '../game/werewolfTypes';
import { CardGalleryModal } from './CardGalleryModal';
import { DebatePanel } from './DebatePanel';
import { RoleCardView } from './RoleCardView';
import { TableBoard } from './TableBoard';
import { TitleMenu } from './TitleMenu';

function uid(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const WerewolfGame: React.FC = () => {
  const [assets, setAssets] = useState<SlicedGameAssets | null>(null);
  const [screen, setScreen] = useState<ScreenState>('title');
  const [showGallery, setShowGallery] = useState(false);
  const [muted, setMuted] = useState(false);

  // Title menu setup
  const [playerName, setPlayerName] = useState('An');
  const [playerPortraitIndex, setPlayerPortraitIndex] = useState(0);
  const [playerCount, setPlayerCount] = useState<8 | 10>(8);

  // Active match state
  const [players, setPlayers] = useState<Player[]>([]);
  const [day, setDay] = useState(1);
  const [phase, setPhase] = useState<GamePhase>('NIGHT');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cardFaceDown, setCardFaceDown] = useState(false);

  // Role states & memory
  const [lastGuardedId, setLastGuardedId] = useState<string | null>(null);
  const [guardHistory, setGuardHistory] = useState<Array<{ day: number; targetId: string | null }>>([]);
  const [witchSaveAvailable, setWitchSaveAvailable] = useState(true);
  const [witchPoisonAvailable, setWitchPoisonAvailable] = useState(true);
  const [witchEvents, setWitchEvents] = useState<string[]>([]);
  const [seerChecks, setSeerChecks] = useState<Array<{ targetId: string; isWerewolf: boolean }>>([]);

  // Turn interactive selections
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [witchSaveSelected, setWitchSaveSelected] = useState(false);
  const [cachedNightAiChoices, setCachedNightAiChoices] = useState<NightActionChoices | null>(null);
  const [activeSpeakerId, setActiveSpeakerId] = useState<string | null>(null);
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>({});
  const [humanHasVoted, setHumanHasVoted] = useState(false);
  const [pendingHunterId, setPendingHunterId] = useState<string | null>(null);
  const [afterHunterNextPhase, setAfterHunterNextPhase] = useState<'MORNING_REPORT' | 'NIGHT'>('NIGHT');

  // Outcome & stats snapshot
  const [winner, setWinner] = useState<Team | null>(null);
  const [matchStats, setMatchStats] = useState<MatchStats | null>(null);
  const [votesCastCount, setVotesCastCount] = useState(0);

  // Async & Retry
  const [aiBusy, setAiBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastRetryActionRef = useRef<(() => Promise<void>) | null>(null);
  const autostartDoneRef = useRef(false);

  // Sync body[data-state]
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Load and slice all 6 generated game images once
  useEffect(() => {
    void loadSlicedGameAssets().then(setAssets).catch((err) => {
      console.error('Asset slice error:', err);
    });
  }, []);

  const humanPlayer = useMemo(
    () => players.find((p) => p.isHuman) ?? players[0],
    [players],
  );

  const pushMessages = useCallback((items: Omit<ChatMessage, 'id'>[]) => {
    setMessages((prev) => [
      ...prev,
      ...items.map((m) => ({ ...m, id: uid() })),
    ]);
  }, []);

  const finalizeGameOver = useCallback(
    (winTeam: Team, finalPlayers: Player[], finalDay: number, votesCast: number) => {
      const totalWolves = finalPlayers.filter((p) => p.role === 'WEREWOLF').length;
      const wolvesEliminated = finalPlayers.filter(
        (p) => p.role === 'WEREWOLF' && !p.alive,
      ).length;
      const humanAlive = finalPlayers.find((p) => p.isHuman)?.alive ?? false;

      setWinner(winTeam);
      setMatchStats({
        daysSurvived: finalDay,
        wolvesEliminated,
        totalWolves,
        votesCast,
        humanSurvived: humanAlive,
      });
      setPhase('GAME_OVER');
      setScreen('gameover');
      soundEngine.playVictory();
    },
    [],
  );

  // Pre-fetch AI night choices when entering Night (especially useful so Witch knows who was bitten!)
  const fetchNightAi = useCallback(
    async (
      currentPlayers: Player[],
      currentDay: number,
      currentMsgs: ChatMessage[],
      lastGuard: string | null,
      wSave: boolean,
      wPoison: boolean,
      checks: Array<{ targetId: string; isWerewolf: boolean }>,
      humanWolfPick?: string | null,
    ): Promise<NightActionChoices> => {
      const resp = await fetch('/api/werewolf/night-actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day: currentDay,
          players: currentPlayers,
          messages: currentMsgs,
          lastGuardedId: lastGuard,
          witchSaveAvailable: wSave,
          witchPoisonAvailable: wPoison,
          seerKnownChecks: checks,
          humanNightBiteTargetId: humanWolfPick ?? null,
        }),
      });
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new Error(body.error || 'Không thể kết nối AI ban đêm.');
      }
      return (await resp.json()) as NightActionChoices;
    },
    [],
  );

  const beginNight = useCallback(
    async (
      currentPlayers: Player[],
      nextDay: number,
      currentMsgs: ChatMessage[],
      lastGuard: string | null,
      wSave: boolean,
      wPoison: boolean,
      checks: Array<{ targetId: string; isWerewolf: boolean }>,
    ) => {
      setPhase('NIGHT');
      setDay(nextDay);
      setSelectedTargetId(null);
      setWitchSaveSelected(false);
      setVoteCounts({});
      setHumanHasVoted(false);
      setErrorMsg(null);
      soundEngine.playNightGong();

      const human = currentPlayers.find((p) => p.isHuman);
      // If human is Witch and alive, pre-fetch wolves' bite target so Witch sees who was attacked!
      if (human?.alive && human.role === 'WITCH') {
        const task = async () => {
          setAiBusy(true);
          try {
            const aiChoices = await fetchNightAi(
              currentPlayers,
              nextDay,
              currentMsgs,
              lastGuard,
              wSave,
              wPoison,
              checks,
            );
            setCachedNightAiChoices(aiChoices);
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Lỗi AI ban đêm.');
          } finally {
            setAiBusy(false);
          }
        };
        lastRetryActionRef.current = task;
        void task();
      } else {
        setCachedNightAiChoices(null);
      }
    },
    [fetchNightAi],
  );

  const startNewGame = useCallback(() => {
    const initialPlayers = createMatchPlayers({
      playerName,
      playerPortraitIndex,
      playerCount,
    });
    const human = initialPlayers[0];
    const roleDef = ROLE_DEFINITIONS[human.role];

    const openingMessages: ChatMessage[] = [
      {
        id: uid(),
        day: 1,
        phase: 'NIGHT',
        senderId: 'SYSTEM',
        senderName: 'Quản Trò',
        text: `Màn đêm đầu tiên phủ xuống ngôi làng. Có ${playerCount} người chơi quanh đống lửa. Lá bài của bạn là ${roleDef.nameVi}.`,
        kind: 'system',
      },
    ];

    if (human.role === 'WEREWOLF') {
      const packNames = initialPlayers
        .filter((p) => p.role === 'WEREWOLF' && !p.isHuman)
        .map((p) => p.name)
        .join(', ');
      openingMessages.push({
        id: uid(),
        day: 1,
        phase: 'NIGHT',
        senderId: 'SYSTEM',
        senderName: 'Quản Trò',
        text: `Đồng bọn Ma Sói của bạn là: ${packNames}. Hãy phối hợp săn mồi vào ban đêm và ngụy trang khéo léo vào ban ngày!`,
        kind: 'secret',
      });
    }

    setPlayers(initialPlayers);
    setMessages(openingMessages);
    setCardFaceDown(false);
    setLastGuardedId(null);
    setGuardHistory([]);
    setWitchSaveAvailable(true);
    setWitchPoisonAvailable(true);
    setWitchEvents([]);
    setSeerChecks([]);
    setWinner(null);
    setMatchStats(null);
    setVotesCastCount(0);
    setPendingHunterId(null);
    setShowGallery(false);
    setScreen('playing');
    document.body.dataset.state = 'playing';

    void beginNight(initialPlayers, 1, openingMessages, null, true, true, []);
  }, [playerName, playerPortraitIndex, playerCount, beginNight]);

  // Support ?autostart=1
  useEffect(() => {
    if (autostartDoneRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autostartDoneRef.current = true;
      startNewGame();
    }
  }, [startNewGame]);

  // Global keyboard shortcuts (Title Enter/Space, Pause P/Escape, Mute M, Gallery C)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if (isInput) return;

      if (screen === 'title' && !showGallery && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewGame();
        return;
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (showGallery) {
          setShowGallery(false);
          return;
        }
        if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
      } else if (e.key === 'm' || e.key === 'M') {
        const nextMuted = soundEngine.toggleMute();
        setMuted(nextMuted);
      } else if ((e.key === 'c' || e.key === 'C') && screen !== 'gameover') {
        setShowGallery((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showGallery, startNewGame]);

  // Trigger AI Hunter Shot if an AI Hunter died
  const handleAiHunterShot = useCallback(
    async (
      hunter: Player,
      currentPlayers: Player[],
      currentDay: number,
      currentMsgs: ChatMessage[],
      nextPhaseAfter: 'MORNING_REPORT' | 'NIGHT',
      currentVotesCount: number,
    ) => {
      const task = async () => {
        setAiBusy(true);
        setErrorMsg(null);
        try {
          const resp = await fetch('/api/werewolf/hunter-shot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              day: currentDay,
              hunter,
              players: currentPlayers,
              messages: currentMsgs,
            }),
          });
          if (!resp.ok) {
            const body = await resp.json().catch(() => ({}));
            throw new Error(body.error || 'Lỗi AI Thợ Săn.');
          }
          const data = (await resp.json()) as { targetId: string; lastWords: string };
          const shotRes = resolveHunterShot({
            players: currentPlayers,
            day: currentDay,
            targetId: data.targetId,
          });
          soundEngine.playEliminateSting();
          setPlayers(shotRes.updatedPlayers);

          const shotMsgs: Omit<ChatMessage, 'id'>[] = [
            {
              day: currentDay,
              phase: 'HUNTER_SHOT',
              senderId: hunter.id,
              senderName: hunter.name,
              portraitIndex: hunter.portraitIndex,
              text: data.lastWords,
              kind: 'speech',
            },
            {
              day: currentDay,
              phase: 'HUNTER_SHOT',
              senderId: 'SYSTEM',
              senderName: 'Quản Trò',
              text: `Thợ Săn ${hunter.name} đã nổ súng kéo theo ${shotRes.eliminatedPlayer?.name ?? 'một người chơi'}!`,
              kind: 'system',
            },
          ];
          pushMessages(shotMsgs);

          if (shotRes.winner) {
            finalizeGameOver(shotRes.winner, shotRes.updatedPlayers, currentDay, currentVotesCount);
            return;
          }

          if (nextPhaseAfter === 'MORNING_REPORT') {
            setPhase('MORNING_REPORT');
          } else {
            await beginNight(
              shotRes.updatedPlayers,
              currentDay + 1,
              currentMsgs,
              lastGuardedId,
              witchSaveAvailable,
              witchPoisonAvailable,
              seerChecks,
            );
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Lỗi AI Thợ Săn.');
        } finally {
          setAiBusy(false);
        }
      };

      lastRetryActionRef.current = task;
      await task();
    },
    [
      pushMessages,
      finalizeGameOver,
      beginNight,
      lastGuardedId,
      witchSaveAvailable,
      witchPoisonAvailable,
      seerChecks,
    ],
  );

  // Resolve Night Action (Human + AI)
  const handleConfirmNightAction = async () => {
    if (!humanPlayer) return;
    const task = async () => {
      setAiBusy(true);
      setErrorMsg(null);
      try {
        const humanWolfPick =
          humanPlayer.alive && humanPlayer.role === 'WEREWOLF' ? selectedTargetId : null;

        const aiChoices =
          cachedNightAiChoices ??
          (await fetchNightAi(
            players,
            day,
            messages,
            lastGuardedId,
            witchSaveAvailable,
            witchPoisonAvailable,
            seerChecks,
            humanWolfPick,
          ));

        const mergedChoices: NightActionChoices = {
          wolfTargetId: humanWolfPick || aiChoices.wolfTargetId,
          wolfReason: aiChoices.wolfReason,
          seerTargetId:
            humanPlayer.alive && humanPlayer.role === 'SEER'
              ? selectedTargetId
              : aiChoices.seerTargetId,
          guardTargetId:
            humanPlayer.alive && humanPlayer.role === 'GUARD'
              ? selectedTargetId
              : aiChoices.guardTargetId,
          witchSave:
            humanPlayer.alive && humanPlayer.role === 'WITCH'
              ? witchSaveSelected
              : aiChoices.witchSave,
          witchPoisonTargetId:
            humanPlayer.alive && humanPlayer.role === 'WITCH'
              ? selectedTargetId
              : aiChoices.witchPoisonTargetId,
        };

        const resolved = resolveNightPhase({
          players,
          day,
          choices: mergedChoices,
          lastGuardedId,
          witchSaveAvailable,
          witchPoisonAvailable,
        });

        // Update Guard / Witch / Seer persistent states
        const nextGuard = mergedChoices.guardTargetId;
        setLastGuardedId(nextGuard);
        setGuardHistory((prev) => [...prev, { day, targetId: nextGuard }]);

        const nextWitchSave = witchSaveAvailable && !resolved.witchSaveConsumed;
        const nextWitchPoison = witchPoisonAvailable && !resolved.witchPoisonConsumed;
        setWitchSaveAvailable(nextWitchSave);
        setWitchPoisonAvailable(nextWitchPoison);

        if (resolved.witchSaveConsumed && resolved.outcome.bittenPlayerId) {
          const bittenName =
            players.find((p) => p.id === resolved.outcome.bittenPlayerId)?.name ?? '';
          setWitchEvents((prev) => [...prev, `Đêm ${day}: Đã cứu ${bittenName}`]);
        }
        if (resolved.witchPoisonConsumed && resolved.outcome.poisonedPlayerId) {
          const poisonedName =
            players.find((p) => p.id === resolved.outcome.poisonedPlayerId)?.name ?? '';
          setWitchEvents((prev) => [...prev, `Đêm ${day}: Đã đầu độc ${poisonedName}`]);
        }

        let nextSeerChecks = seerChecks;
        if (resolved.outcome.seerInspection) {
          nextSeerChecks = [...seerChecks, resolved.outcome.seerInspection];
          setSeerChecks(nextSeerChecks);
        }

        setPlayers(resolved.updatedPlayers);
        setSelectedTargetId(null);
        setWitchSaveSelected(false);

        const newMsgs: Omit<ChatMessage, 'id'>[] = [];
        // Secret feedback for human Seer / Wolf
        if (humanPlayer.role === 'SEER' && resolved.outcome.seerInspection) {
          const inspected = players.find(
            (p) => p.id === resolved.outcome.seerInspection?.targetId,
          );
          if (inspected) {
            newMsgs.push({
              day,
              phase: 'NIGHT',
              senderId: 'SYSTEM',
              senderName: 'Quản Trò',
              text: `Kết quả Tiên Tri đêm ${day}: ${inspected.name} là ${
                resolved.outcome.seerInspection.isWerewolf ? 'MA SÓI!' : 'PHE DÂN LÀNG.'
              }`,
              kind: 'secret',
            });
          }
        }

        if (humanPlayer.role === 'WEREWOLF' && aiChoices.wolfReason) {
          newMsgs.push({
            day,
            phase: 'NIGHT',
            senderId: 'SYSTEM',
            senderName: 'Bầy Sói',
            text: `Kế hoạch đêm ${day}: ${aiChoices.wolfReason}`,
            kind: 'secret',
          });
        }

        // Morning announcement
        if (resolved.outcome.deaths.length === 0) {
          soundEngine.playDawnChime();
          newMsgs.push({
            day,
            phase: 'MORNING_REPORT',
            senderId: 'SYSTEM',
            senderName: 'Quản Trò',
            text: `Bình minh ngày ${day}: Một đêm yên bình! Không có ai bị hại đêm qua.`,
            kind: 'system',
          });
        } else {
          soundEngine.playEliminateSting();
          const deadNames = resolved.outcome.deaths
            .map((d) => {
              const victim = resolved.updatedPlayers.find((p) => p.id === d.playerId);
              return victim ? `${victim.name} (${ROLE_DEFINITIONS[victim.role].nameVi})` : '';
            })
            .filter(Boolean)
            .join(', ');

          newMsgs.push({
            day,
            phase: 'MORNING_REPORT',
            senderId: 'SYSTEM',
            senderName: 'Quản Trò',
            text: `Bình minh ngày ${day}: Dân làng bàng hoàng phát hiện ${deadNames} đã gục ngã trong đêm!`,
            kind: 'system',
          });
        }

        pushMessages(newMsgs);

        if (resolved.outcome.winner) {
          finalizeGameOver(resolved.outcome.winner, resolved.updatedPlayers, day, votesCastCount);
          return;
        }

        // Check Hunter trigger
        if (resolved.outcome.hunterTriggeredId) {
          const hunter = resolved.updatedPlayers.find(
            (p) => p.id === resolved.outcome.hunterTriggeredId,
          );
          if (hunter?.isHuman) {
            setPendingHunterId(hunter.id);
            setAfterHunterNextPhase('MORNING_REPORT');
            setPhase('HUNTER_SHOT');
            return;
          } else if (hunter) {
            await handleAiHunterShot(
              hunter,
              resolved.updatedPlayers,
              day,
              [...messages, ...newMsgs.map((m) => ({ ...m, id: uid() }))],
              'MORNING_REPORT',
              votesCastCount,
            );
            return;
          }
        }

        setPhase('MORNING_REPORT');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Lỗi xử lý ban đêm.');
      } finally {
        setAiBusy(false);
      }
    };

    lastRetryActionRef.current = task;
    await task();
  };

  // Run a round of AI discussion speeches sequentially into chat
  const triggerAiDiscussion = useCallback(
    async (
      speakerIds: string[],
      currentPlayers: Player[],
      currentMsgs: ChatMessage[],
      humanJustSpoke?: string,
    ) => {
      if (speakerIds.length === 0) return;
      const task = async () => {
        setAiBusy(true);
        setErrorMsg(null);
        try {
          const resp = await fetch('/api/werewolf/discuss', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              day,
              players: currentPlayers,
              messages: currentMsgs,
              speakerIds,
              seerKnownChecks: seerChecks,
              guardHistory,
              witchEvents,
              humanJustSpoke,
            }),
          });
          if (!resp.ok) {
            const body = await resp.json().catch(() => ({}));
            throw new Error(body.error || 'AI không thể phản hồi lúc này.');
          }
          const data = (await resp.json()) as {
            speeches: Array<{
              playerId: string;
              message: string;
              suspectTargetId: string | null;
              claimedRole: RoleId | null;
            }>;
          };

          // Apply role claims onto players state
          let updatedPlayers = currentPlayers;
          for (const sp of data.speeches) {
            if (sp.claimedRole) {
              updatedPlayers = updatedPlayers.map((p) =>
                p.id === sp.playerId ? { ...p, claimedRole: sp.claimedRole } : p,
              );
            }
          }
          setPlayers(updatedPlayers);

          // Drip messages naturally with brief 280ms pacing
          for (const sp of data.speeches) {
            const speaker = updatedPlayers.find((p) => p.id === sp.playerId);
            if (!speaker || !sp.message) continue;
            setActiveSpeakerId(speaker.id);
            soundEngine.playChatPop();
            pushMessages([
              {
                day,
                phase: 'DAY_DISCUSS',
                senderId: speaker.id,
                senderName: speaker.name,
                portraitIndex: speaker.portraitIndex,
                text: sp.message,
                kind: 'speech',
                targetId: sp.suspectTargetId,
              },
            ]);
            await new Promise((r) => setTimeout(r, 260));
          }
          setActiveSpeakerId(null);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Lỗi AI thảo luận.');
        } finally {
          setAiBusy(false);
        }
      };

      lastRetryActionRef.current = task;
      await task();
    },
    [day, seerChecks, guardHistory, witchEvents, pushMessages],
  );

  // Move from Morning Report -> Day Discussion + initial 3 AI speeches
  const handleProceedMorning = async () => {
    setPhase('DAY_DISCUSS');
    const aliveAis = players.filter((p) => p.alive && !p.isHuman);
    const firstSpeakers = aliveAis.slice(0, Math.min(3, aliveAis.length)).map((p) => p.id);
    await triggerAiDiscussion(firstSpeakers, players, messages);
  };

  // Human speaks in Day Discussion -> 2 reactive AIs respond
  const handleHumanSpeech = async (text: string, claimedRole?: RoleId | null) => {
    let nextPlayers = players;
    if (claimedRole && humanPlayer) {
      nextPlayers = players.map((p) =>
        p.isHuman ? { ...p, claimedRole } : p,
      );
      setPlayers(nextPlayers);
    }

    const humanMsg: ChatMessage = {
      id: uid(),
      day,
      phase: 'DAY_DISCUSS',
      senderId: humanPlayer.id,
      senderName: humanPlayer.name,
      portraitIndex: humanPlayer.portraitIndex,
      text,
      kind: 'speech',
    };
    const nextMsgs = [...messages, humanMsg];
    setMessages(nextMsgs);
    soundEngine.playChatPop();

    const aliveAis = nextPlayers.filter((p) => p.alive && !p.isHuman);
    // Pick 2 AIs to react directly (prefer anyone mentioned by name + another varied speaker)
    const mentioned = aliveAis.filter((ai) =>
      text.toLowerCase().includes(ai.name.toLowerCase()),
    );
    const others = aliveAis.filter((ai) => !mentioned.includes(ai));
    const picked = [
      ...mentioned.slice(0, 2),
      ...others.sort(() => Math.random() - 0.5),
    ]
      .slice(0, Math.min(2, aliveAis.length))
      .map((p) => p.id);

    await triggerAiDiscussion(picked, nextPlayers, nextMsgs, text);
  };

  // Ask 3 more AIs to weigh in
  const handleAskAiMore = async () => {
    const aliveAis = players.filter((p) => p.alive && !p.isHuman);
    const shuffled = [...aliveAis].sort(() => Math.random() - 0.5);
    await triggerAiDiscussion(
      shuffled.slice(0, Math.min(3, shuffled.length)).map((p) => p.id),
      players,
      messages,
    );
  };

  // Enter Vote Phase
  const handleGoToVote = () => {
    setPhase('DAY_VOTE');
    setSelectedTargetId(null);
    setVoteCounts({});
    setHumanHasVoted(false);

    const aliveHuman = players.find((p) => p.isHuman)?.alive ?? false;
    pushMessages([
      {
        day,
        phase: 'DAY_VOTE',
        senderId: 'SYSTEM',
        senderName: 'Quản Trò',
        text: `Đã hết giờ thảo luận ngày ${day}. Mời cả làng bỏ phiếu treo cổ!`,
        kind: 'system',
      },
    ]);

    // If human is already dead, automatically run AI vote resolution
    if (!aliveHuman) {
      void resolveFullVote('SKIP');
    }
  };

  // Resolve Human + AI votes
  const resolveFullVote = async (humanChoice: string) => {
    const task = async () => {
      setAiBusy(true);
      setErrorMsg(null);
      setHumanHasVoted(true);
      try {
        const resp = await fetch('/api/werewolf/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            day,
            players,
            messages,
            seerKnownChecks: seerChecks,
          }),
        });
        if (!resp.ok) {
          const body = await resp.json().catch(() => ({}));
          throw new Error(body.error || 'Lỗi AI bỏ phiếu.');
        }
        const data = (await resp.json()) as {
          votes: Array<{ playerId: string; targetId: string; reason: string }>;
        };

        const allVotes: Record<string, string> = {};
        if (humanPlayer.alive) {
          allVotes[humanPlayer.id] = humanChoice;
        }
        for (const v of data.votes) {
          allVotes[v.playerId] = v.targetId;
        }

        const nextVotesCast = votesCastCount + (humanPlayer.alive ? 1 : 0);
        setVotesCastCount(nextVotesCast);

        const outcome = tallyDayVotes({
          players,
          day,
          votes: allVotes,
        });

        setVoteCounts(outcome.result.tally);

        const voteLogs: Omit<ChatMessage, 'id'>[] = [];
        if (humanPlayer.alive) {
          const tName =
            humanChoice === 'SKIP'
              ? 'bỏ phiếu trắng'
              : `bỏ phiếu treo cổ ${players.find((p) => p.id === humanChoice)?.name ?? ''}`;
          voteLogs.push({
            day,
            phase: 'DAY_VOTE',
            senderId: humanPlayer.id,
            senderName: humanPlayer.name,
            text: tName,
            kind: 'vote',
          });
        }

        for (const v of data.votes) {
          const voter = players.find((p) => p.id === v.playerId);
          if (!voter) continue;
          const targetName =
            v.targetId === 'SKIP'
              ? 'bỏ phiếu trắng'
              : `bỏ phiếu cho ${players.find((p) => p.id === v.targetId)?.name ?? ''}`;
          voteLogs.push({
            day,
            phase: 'DAY_VOTE',
            senderId: voter.id,
            senderName: voter.name,
            text: `${targetName}${v.reason ? ` (${v.reason})` : ''}`,
            kind: 'vote',
          });
        }

        setPlayers(outcome.updatedPlayers);

        if (outcome.result.eliminatedId) {
          soundEngine.playEliminateSting();
          const dead = outcome.updatedPlayers.find(
            (p) => p.id === outcome.result.eliminatedId,
          );
          voteLogs.push({
            day,
            phase: 'DAY_VOTE',
            senderId: 'SYSTEM',
            senderName: 'Quản Trò',
            text: `Kết quả bỏ phiếu: ${dead?.name ?? ''} nhận nhiều phiếu nhất và bị treo cổ! Thân phận thật là ${
              dead ? ROLE_DEFINITIONS[dead.role].nameVi : ''
            }.`,
            kind: 'system',
          });
        } else {
          soundEngine.playDawnChime();
          voteLogs.push({
            day,
            phase: 'DAY_VOTE',
            senderId: 'SYSTEM',
            senderName: 'Quản Trò',
            text: outcome.result.isTie
              ? 'Phiếu bầu hòa nhau — hôm nay không ai bị treo cổ.'
              : 'Số phiếu trắng chiếm ưu thế — hôm nay không ai bị treo cổ.',
            kind: 'system',
          });
        }

        pushMessages(voteLogs);

        if (outcome.result.winner) {
          finalizeGameOver(outcome.result.winner, outcome.updatedPlayers, day, nextVotesCast);
          return;
        }

        const nextMsgsSnapshot = [
          ...messages,
          ...voteLogs.map((m) => ({ ...m, id: uid() })),
        ];

        if (outcome.result.hunterTriggeredId) {
          const hunter = outcome.updatedPlayers.find(
            (p) => p.id === outcome.result.hunterTriggeredId,
          );
          if (hunter?.isHuman) {
            setPendingHunterId(hunter.id);
            setAfterHunterNextPhase('NIGHT');
            setSelectedTargetId(null);
            setPhase('HUNTER_SHOT');
            return;
          } else if (hunter) {
            await handleAiHunterShot(
              hunter,
              outcome.updatedPlayers,
              day,
              nextMsgsSnapshot,
              'NIGHT',
              nextVotesCast,
            );
            return;
          }
        }

        // Brief beat before night falls so user sees vote counts
        await new Promise((r) => setTimeout(r, 750));
        await beginNight(
          outcome.updatedPlayers,
          day + 1,
          nextMsgsSnapshot,
          lastGuardedId,
          witchSaveAvailable,
          witchPoisonAvailable,
          seerChecks,
        );
      } catch (err) {
        setHumanHasVoted(false);
        setErrorMsg(err instanceof Error ? err.message : 'Lỗi bỏ phiếu.');
      } finally {
        setAiBusy(false);
      }
    };

    lastRetryActionRef.current = task;
    await task();
  };

  // Human Hunter Shot
  const handleConfirmHunterShot = async () => {
    if (!selectedTargetId || !pendingHunterId) return;
    const shot = resolveHunterShot({
      players,
      day,
      targetId: selectedTargetId,
    });
    soundEngine.playEliminateSting();
    setPlayers(shot.updatedPlayers);
    setPendingHunterId(null);
    setSelectedTargetId(null);

    const shotMsg: Omit<ChatMessage, 'id'> = {
      day,
      phase: 'HUNTER_SHOT',
      senderId: 'SYSTEM',
      senderName: 'Quản Trò',
      text: `Bạn (Thợ Săn) đã nổ súng kéo theo ${shot.eliminatedPlayer?.name ?? ''}!`,
      kind: 'system',
    };
    pushMessages([shotMsg]);

    if (shot.winner) {
      finalizeGameOver(shot.winner, shot.updatedPlayers, day, votesCastCount);
      return;
    }

    if (afterHunterNextPhase === 'MORNING_REPORT') {
      setPhase('MORNING_REPORT');
    } else {
      await beginNight(
        shot.updatedPlayers,
        day + 1,
        [...messages, { ...shotMsg, id: uid() }],
        lastGuardedId,
        witchSaveAvailable,
        witchPoisonAvailable,
        seerChecks,
      );
    }
  };

  // Compute targeting eligibility & prompts for TableBoard
  const { canSelectTarget, isTargetEligible, actionTitle, actionSubtitle } = useMemo(() => {
    if (!humanPlayer) {
      return {
        canSelectTarget: false,
        isTargetEligible: () => false,
        actionTitle: '',
        actionSubtitle: '',
      };
    }

    if (phase === 'NIGHT') {
      if (!humanPlayer.alive) {
        return {
          canSelectTarget: false,
          isTargetEligible: () => false,
          actionTitle: `Đêm Thứ ${day}`,
          actionSubtitle: 'Bạn đã rời cuộc chơi. Nhấn Ngủ qua đêm để xem diễn biến tiếp.',
        };
      }
      if (humanPlayer.role === 'WEREWOLF') {
        return {
          canSelectTarget: true,
          isTargetEligible: (p: Player) => p.alive && p.role !== 'WEREWOLF',
          actionTitle: `Đêm Thứ ${day} · Săn Mồi`,
          actionSubtitle: 'Chọn 1 dân làng trên bàn để Ma Sói cắn đêm nay.',
        };
      }
      if (humanPlayer.role === 'SEER') {
        return {
          canSelectTarget: true,
          isTargetEligible: (p: Player) => p.alive && !p.isHuman,
          actionTitle: `Đêm Thứ ${day} · Tiên Tri`,
          actionSubtitle: 'Chọn 1 người chơi để soi bản chất thật (Sói hoặc Phe Dân).',
        };
      }
      if (humanPlayer.role === 'GUARD') {
        return {
          canSelectTarget: true,
          isTargetEligible: (p: Player) => p.alive && p.id !== lastGuardedId,
          actionTitle: `Đêm Thứ ${day} · Bảo Vệ`,
          actionSubtitle: lastGuardedId
            ? `Chọn 1 người để bảo vệ (trừ ${players.find((x) => x.id === lastGuardedId)?.name ?? 'đêm trước'}).`
            : 'Chọn 1 người để che chở khỏi Ma Sói đêm nay.',
        };
      }
      if (humanPlayer.role === 'WITCH') {
        return {
          canSelectTarget: witchPoisonAvailable,
          isTargetEligible: (p: Player) => p.alive && !p.isHuman,
          actionTitle: `Đêm Thứ ${day} · Phù Thủy`,
          actionSubtitle: witchPoisonAvailable
            ? 'Bạn có thể dùng Thuốc Cứu ở dưới hoặc chọn 1 người để dùng Thuốc Độc.'
            : 'Quyết định dùng Thuốc Cứu hoặc bỏ qua đêm nay.',
        };
      }
      return {
        canSelectTarget: false,
        isTargetEligible: () => false,
        actionTitle: `Đêm Thứ ${day}`,
        actionSubtitle: 'Màn đêm tĩnh lặng. Nhấn Ngủ qua đêm để đón bình minh.',
      };
    }

    if (phase === 'MORNING_REPORT') {
      return {
        canSelectTarget: false,
        isTargetEligible: () => false,
        actionTitle: `Bình Minh Ngày ${day}`,
        actionSubtitle: 'Xem thông báo đêm qua ở bảng bên phải rồi bước vào thảo luận.',
      };
    }

    if (phase === 'DAY_DISCUSS') {
      return {
        canSelectTarget: false,
        isTargetEligible: () => false,
        actionTitle: `Thảo Luận Ngày ${day}`,
        actionSubtitle: 'Lắng nghe các người chơi AI phân tích, đặt câu hỏi hoặc khai vai!',
      };
    }

    if (phase === 'DAY_VOTE') {
      return {
        canSelectTarget: humanPlayer.alive && !humanHasVoted && !aiBusy,
        isTargetEligible: (p: Player) => p.alive && !p.isHuman,
        actionTitle: `Bỏ Phiếu Ngày ${day}`,
        actionSubtitle: humanPlayer.alive
          ? 'Nhấn trực tiếp vào người bạn muốn treo cổ, hoặc bỏ phiếu trắng.'
          : 'Các người chơi còn sống đang bỏ phiếu...',
      };
    }

    if (phase === 'HUNTER_SHOT') {
      return {
        canSelectTarget: humanPlayer.role === 'HUNTER' && !aiBusy,
        isTargetEligible: (p: Player) => p.alive && !p.isHuman,
        actionTitle: 'Phát Bắn Thợ Săn',
        actionSubtitle: 'Chọn 1 người trên bàn để kéo xuống cùng bạn!',
      };
    }

    return {
      canSelectTarget: false,
      isTargetEligible: () => false,
      actionTitle: 'Kết Thúc',
      actionSubtitle: '',
    };
  }, [
    humanPlayer,
    phase,
    day,
    lastGuardedId,
    players,
    witchPoisonAvailable,
    humanHasVoted,
    aiBusy,
  ]);

  const handleSelectTarget = (targetId: string) => {
    if (phase === 'DAY_VOTE') {
      setSelectedTargetId(targetId);
      void resolveFullVote(targetId);
      return;
    }
    setSelectedTargetId((prev) => (prev === targetId ? null : targetId));
  };

  const witchBittenPlayer = useMemo(() => {
    const id = cachedNightAiChoices?.wolfTargetId;
    if (!id) return null;
    return players.find((p) => p.id === id) ?? null;
  }, [cachedNightAiChoices, players]);

  if (screen === 'title') {
    return (
      <>
        <TitleMenu
          assets={assets}
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          playerPortraitIndex={playerPortraitIndex}
          onSelectPortrait={setPlayerPortraitIndex}
          playerCount={playerCount}
          onSelectPlayerCount={setPlayerCount}
          onStartGame={startNewGame}
          onOpenGallery={() => setShowGallery(true)}
        />
        {showGallery && (
          <CardGalleryModal assets={assets} onClose={() => setShowGallery(false)} />
        )}
      </>
    );
  }

  return (
    <main className="relative flex h-full w-full flex-col overflow-hidden bg-[#0b0e14] md:flex-row">
      {humanPlayer && (
        <>
          <div className="min-h-0 flex-1">
            <TableBoard
              assets={assets}
              players={players}
              humanPlayer={humanPlayer}
              day={day}
              phase={phase}
              paused={screen === 'paused'}
              muted={muted}
              cardFaceDown={cardFaceDown}
              onToggleCardFlip={() => {
                soundEngine.playCardFlip();
                setCardFaceDown((v) => !v);
              }}
              onToggleMute={() => setMuted(soundEngine.toggleMute())}
              onOpenGallery={() => setShowGallery(true)}
              onOpenPause={() => setScreen('paused')}
              canSelectTarget={canSelectTarget}
              isTargetEligible={isTargetEligible}
              selectedTargetId={selectedTargetId}
              onSelectTarget={handleSelectTarget}
              activeSpeakerId={activeSpeakerId}
              voteCounts={voteCounts}
              seerChecks={seerChecks}
              actionTitle={actionTitle}
              actionSubtitle={actionSubtitle}
              aiBusy={aiBusy}
              witchBittenPlayer={witchBittenPlayer}
              witchSaveAvailable={witchSaveAvailable}
              witchPoisonAvailable={witchPoisonAvailable}
              witchSaveSelected={witchSaveSelected}
              onToggleWitchSave={() => setWitchSaveSelected((v) => !v)}
              onConfirmNightAction={() => void handleConfirmNightAction()}
              onSkipVote={() => void resolveFullVote('SKIP')}
              onProceedMorning={() => void handleProceedMorning()}
              onConfirmHunterShot={() => void handleConfirmHunterShot()}
              humanHasVoted={humanHasVoted}
            />
          </div>

          <div className="h-[44%] min-h-[260px] md:h-full">
            <DebatePanel
              assets={assets}
              players={players}
              humanPlayer={humanPlayer}
              phase={phase}
              messages={messages}
              aiBusy={aiBusy}
              errorMsg={errorMsg}
              onRetryAi={() => {
                if (lastRetryActionRef.current) {
                  void lastRetryActionRef.current();
                }
              }}
              onSendSpeech={(text, claim) => void handleHumanSpeech(text, claim)}
              onAskAiMore={() => void handleAskAiMore()}
              onGoToVote={handleGoToVote}
            />
          </div>
        </>
      )}

      {/* Card Gallery Modal */}
      {showGallery && (
        <CardGalleryModal assets={assets} onClose={() => setShowGallery(false)} />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tạm dừng trò chơi"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="gothic-panel w-full max-w-sm rounded-2xl p-6 text-center">
            <h2 className="font-display text-3xl font-bold text-[#f4ede0]">
              Tạm Dừng
            </h2>
            <p className="mt-1.5 text-sm text-[#a6b0c4]">
              Ngày {day} · Còn {players.filter((p) => p.alive).length}/{players.length} người sống
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setScreen('playing')}
                className="w-full rounded-xl bg-[#c93138] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#dc3c43]"
              >
                Tiếp tục ván chơi
              </button>
              <button
                type="button"
                onClick={startNewGame}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-[#f4ede0] transition-colors hover:bg-white/10"
              >
                Chơi lại từ đầu
              </button>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="w-full rounded-xl border border-white/10 bg-transparent px-4 py-2.5 text-sm font-medium text-[#a6b0c4] transition-colors hover:bg-white/5 hover:text-white"
              >
                Về Màn Hình Chính
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over & Full Role Reveal Modal */}
      {screen === 'gameover' && winner && matchStats && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kết quả ván Ma Sói"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <div className="gothic-panel custom-scroll max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-6">
            <div className="flex flex-col items-center text-center">
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${
                  winner === 'VILLAGERS'
                    ? 'border-[#d8a657]/50 bg-[#d8a657]/15 text-[#d8a657]'
                    : 'border-[#c93138]/50 bg-[#c93138]/15 text-[#ec5960]'
                }`}
              >
                {winner === 'VILLAGERS' ? (
                  <Trophy className="h-7 w-7" />
                ) : (
                  <Skull className="h-7 w-7" />
                )}
              </div>

              <h2 className="mt-3 font-display text-4xl font-bold text-[#f4ede0]">
                {winner === 'VILLAGERS' ? 'Dân Làng Chiến Thắng!' : 'Ma Sói Thống Trị Ngôi Làng!'}
              </h2>
              <p className="mt-1 text-sm text-[#b2bccf]">
                {humanPlayer && humanPlayer.team === winner
                  ? `Chúc mừng ${humanPlayer.name}, phe của bạn đã giành thắng lợi!`
                  : `Phe của bạn đã thất bại sau ${matchStats.daysSurvived} ngày đấu trí.`}
              </p>

              {/* 3 Mastery Stat Tiles */}
              <div className="mt-5 grid w-full max-w-lg grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/10 bg-[#0b0e14] p-3">
                  <p className="text-xs text-[#98a3b8]">Số ngày diễn ra</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#f4ede0] tabular-nums">
                    {matchStats.daysSurvived}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0b0e14] p-3">
                  <p className="text-xs text-[#98a3b8]">Sói bị loại</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#ec5960] tabular-nums">
                    {matchStats.wolvesEliminated}/{matchStats.totalWolves}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0b0e14] p-3">
                  <p className="text-xs text-[#98a3b8]">Phiếu bạn đã bỏ</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#d8a657] tabular-nums">
                    {matchStats.votesCast}
                  </p>
                </div>
              </div>
            </div>

            {/* Full Role Reveal Grid */}
            <div className="mt-6 border-t border-white/10 pt-5">
              <h3 className="text-sm font-semibold text-[#d8a657]">
                Lộ Diện Toàn Bộ Lá Bài Trong Bàn
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col items-center rounded-xl border border-white/10 bg-[#0b0e14]/90 p-2.5 text-center"
                  >
                    <div className="flex items-center gap-2">
                      {assets?.portraits[p.portraitIndex] && (
                        <img
                          src={assets.portraits[p.portraitIndex]}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-lg object-cover"
                        />
                      )}
                      <div className="text-left">
                        <p className="text-xs font-bold text-[#f4ede0]">
                          {p.name}
                          {p.isHuman ? ' (Bạn)' : ''}
                        </p>
                        <p className="text-[10px] text-[#98a3b8]">
                          {p.alive ? 'Sống sót' : 'Đã loại'}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <RoleCardView
                        role={p.role}
                        artUrl={assets?.roleArt[p.role]}
                        cardBackUrl={assets?.cardBack}
                        compact
                        showDescription={false}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={startNewGame}
                className="flex items-center gap-2 rounded-xl bg-[#c93138] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#dc3c43]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Chơi Ván Mới</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-[#f4ede0] transition-colors hover:bg-white/10"
              >
                Về Menu Chính
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
