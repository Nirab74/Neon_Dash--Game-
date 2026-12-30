import type { SaveData, GraphicsQuality } from '../types/game';

const STORAGE_KEY = 'neon_dash_nirab_save_v1';

function detectDefaultQuality(): GraphicsQuality {
  try {
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const isMobile = isMobileUA || isIPadOS;
    const memory = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
    const cores = navigator.hardwareConcurrency || 0;
    if (isMobile) {
      if ((memory && memory >= 6) || (cores >= 8 && !memory)) return 'medium';
      return 'low';
    }
    if (memory && memory <= 4) return 'low';
    if (cores > 0 && cores <= 2) return 'low';
    if (memory && memory <= 8) return 'medium';
    return 'medium';
  } catch {
    return 'medium';
  }
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    coins: 100, // Friendly starter balance
    bestScore: 0,
    selectedCharacter: 'kai',
    unlockedCharacters: ['kai'],
    selectedTrail: 'cyan',
    unlockedTrails: ['cyan'],
    powerUpLevels: {
      magnet: 1,
      jetpack: 1,
      shield: 1,
      multiplier: 1,
      boost: 1,
    },
    headstartCharges: 1,
    shieldCharges: 1,
    claimedMissions: [],
    settings: {
      graphicsQuality: detectDefaultQuality(),
      masterVolume: 0.75,
      musicVolume: 0.48,
      sfxVolume: 0.85,
      muted: false,
      cameraShake: true,
      autoPause: true,
      showTouchHint: true,
      showMobileControls: false,
    },
    stats: {
      totalRuns: 0,
      totalCoins: 0,
      totalDistance: 0,
      totalJumps: 0,
      totalSlides: 0,
      totalPowerUps: 0,
      totalRare: 0,
      totalSignatures: 0,
      maxRunCoins: 0,
      maxRunDistance: 0,
    },
  };
}

export function loadSaveData(): SaveData {
  const defaults = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...defaults,
      ...parsed,
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : defaults.coins,
      bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      unlockedCharacters: Array.isArray(parsed.unlockedCharacters) && parsed.unlockedCharacters.length > 0
        ? Array.from(new Set(['kai', ...parsed.unlockedCharacters]))
        : ['kai'],
      unlockedTrails: Array.isArray(parsed.unlockedTrails) && parsed.unlockedTrails.length > 0
        ? Array.from(new Set(['cyan', ...parsed.unlockedTrails]))
        : ['cyan'],
      powerUpLevels: {
        ...defaults.powerUpLevels,
        ...(parsed.powerUpLevels ?? {}),
      },
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      stats: {
        ...defaults.stats,
        ...(parsed.stats ?? {}),
      },
    };
  } catch {
    return defaults;
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota/storage errors in private browsing
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSave();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return fresh;
}
