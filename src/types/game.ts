export type ScreenId =
  | 'splash'
  | 'menu'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'characters'
  | 'shop'
  | 'missions'
  | 'settings'
  | 'about';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type PowerUpType =
  | 'magnet'
  | 'jetpack'
  | 'shield'
  | 'multiplier'
  | 'boost';

export type TrailId = 'cyan' | 'amber' | 'rose' | 'emerald' | 'gold';

export type HairStyle =
  | 'spiky'
  | 'ponytail'
  | 'cap'
  | 'bob'
  | 'swept'
  | 'twintails'
  | 'crown';

export type AccessoryStyle =
  | 'headphones'
  | 'visor'
  | 'bandana'
  | 'shades'
  | 'pack'
  | 'goggles'
  | 'cape';

export interface CharacterConfig {
  id: string;
  name: string;
  role: string;
  bio: string;
  price: number;
  isCreatorEdition?: boolean;
  unlockSignatures?: number;
  skinColor: string;
  hairColor: string;
  hairHighlight: string;
  jacketColor: string;
  jacketAccent: string;
  pantsColor: string;
  shoeColor: string;
  shoeSoleColor: string;
  emissiveColor: string;
  hairStyle: HairStyle;
  accessory: AccessoryStyle;
  stats: {
    agility: string;
    style: string;
    vibe: string;
  };
}

export interface TrailConfig {
  id: TrailId;
  name: string;
  color: string;
  secondaryColor: string;
  price: number;
  description: string;
}

export interface PowerUpUpgradeInfo {
  type: PowerUpType;
  name: string;
  description: string;
  color: string;
  baseDuration: number;
  perLevelBonus: number;
  maxLevel: number;
  baseCost: number;
}

export type MissionMetric =
  | 'runCoins'
  | 'runDistance'
  | 'totalCoins'
  | 'totalDistance'
  | 'totalJumps'
  | 'totalSlides'
  | 'totalPowerUps'
  | 'totalRare'
  | 'totalSignatures'
  | 'totalRuns'
  | 'bestScore';

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  reward: number;
  category: 'mission' | 'achievement';
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  cameraShake: boolean;
  autoPause: boolean;
  showTouchHint: boolean;
  showMobileControls: boolean;
}

export interface LifetimeStats {
  totalRuns: number;
  totalCoins: number;
  totalDistance: number;
  totalJumps: number;
  totalSlides: number;
  totalPowerUps: number;
  totalRare: number;
  totalSignatures: number;
  maxRunCoins: number;
  maxRunDistance: number;
}

export interface SaveData {
  version: number;
  coins: number;
  bestScore: number;
  selectedCharacter: string;
  unlockedCharacters: string[];
  selectedTrail: TrailId;
  unlockedTrails: TrailId[];
  powerUpLevels: Record<PowerUpType, number>;
  headstartCharges: number;
  shieldCharges: number;
  claimedMissions: string[];
  settings: GameSettings;
  stats: LifetimeStats;
}

export interface ActivePowerUpHUD {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface RunSummary {
  score: number;
  distance: number;
  coins: number;
  rareCount: number;
  signatureCount: number;
  jumps: number;
  slides: number;
  powerUpsCollected: number;
  isNewBest: boolean;
  previousBest: number;
  durationSec: number;
}

export interface ToastEvent {
  id: number;
  title: string;
  subtitle: string;
  accent: 'cyan' | 'amber' | 'rose' | 'emerald' | 'gold';
}

export interface HudSnapshot {
  score: number;
  bestScore: number;
  coins: number;
  distance: number;
  speed: number;
  multiplier: number;
  rareCount: number;
  signatureCount: number;
  activePowerUps: ActivePowerUpHUD[];
  hasShield: boolean;
  headstartAvailable: boolean;
  shieldChargeAvailable: boolean;
  comboStreak: number;
}
