import type { AvatarId, PersistentProfile } from './diceDuelRules';

const STORAGE_KEY = 'ao_anh_xuc_xac_profile_v1';

const DEFAULT_PROFILE: PersistentProfile = {
  playerName: 'Kaito',
  avatarId: 'hero',
  coins: 140, // Starter coins so player can immediately explore upgrades or save up
  wins: 0,
  losses: 0,
  upgrades: {
    pointsLevel: 1,
    diceLevel: 1,
    cheatLevel: 1,
  },
};

export function loadProfile(): PersistentProfile {
  if (typeof window === 'undefined') return { ...DEFAULT_PROFILE, upgrades: { ...DEFAULT_PROFILE.upgrades } };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE, upgrades: { ...DEFAULT_PROFILE.upgrades } };
    const parsed = JSON.parse(raw) as Partial<PersistentProfile>;
    const clamp = (v: unknown) => Math.max(1, Math.min(5, typeof v === 'number' ? Math.floor(v) : 1));
    const avatar: AvatarId =
      parsed.avatarId === 'hero' ||
      parsed.avatarId === 'rival' ||
      parsed.avatarId === 'kitsune' ||
      parsed.avatarId === 'miko'
        ? parsed.avatarId
        : 'hero';

    return {
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName.trim().slice(0, 18) : DEFAULT_PROFILE.playerName,
      avatarId: avatar,
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : DEFAULT_PROFILE.coins,
      wins: typeof parsed.wins === 'number' ? Math.max(0, Math.floor(parsed.wins)) : 0,
      losses: typeof parsed.losses === 'number' ? Math.max(0, Math.floor(parsed.losses)) : 0,
      upgrades: {
        pointsLevel: clamp(parsed.upgrades?.pointsLevel),
        diceLevel: clamp(parsed.upgrades?.diceLevel),
        cheatLevel: clamp(parsed.upgrades?.cheatLevel),
      },
    };
  } catch {
    return { ...DEFAULT_PROFILE, upgrades: { ...DEFAULT_PROFILE.upgrades } };
  }
}

export function saveProfile(profile: PersistentProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}
