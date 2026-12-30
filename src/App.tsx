import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHARACTERS,
  HEADSTART_PRICE,
  MISSIONS,
  OFFICIAL_CREDIT,
  POWER_UP_UPGRADES,
  SHIELD_CHARGE_PRICE,
  TRAILS,
  getUpgradeCost,
} from './data/catalog';
import type {
  CharacterConfig,
  GameSettings,
  HudSnapshot,
  MissionDef,
  PowerUpType,
  RunSummary,
  SaveData,
  ScreenId,
  ToastEvent,
  TrailId,
} from './types/game';
import { loadSaveData, persistSaveData, resetSaveData } from './utils/storage';
import { audioEngine } from './audio/AudioEngine';
import { GameEngine } from './three/GameEngine';
import { SplashScreen } from './components/SplashScreen';
import { MainMenu } from './components/MainMenu';
import { HUD } from './components/HUD';
import { CharacterSelect } from './components/CharacterSelect';
import { ShopScreen } from './components/ShopScreen';
import { MissionsScreen, getMissionProgress } from './components/MissionsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { AboutCreditsScreen } from './components/AboutCreditsScreen';
import { PauseModal } from './components/PauseModal';
import { GameOverModal } from './components/GameOverModal';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  bestScore: 0,
  coins: 0,
  distance: 0,
  speed: 20,
  multiplier: 1,
  rareCount: 0,
  signatureCount: 0,
  activePowerUps: [],
  hasShield: false,
  headstartAvailable: false,
  shieldChargeAvailable: false,
  comboStreak: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const screenRef = useRef<ScreenId>('splash');
  const toastTimerRef = useRef<number | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [toast, setToast] = useState<ToastEvent | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canFullscreen = useMemo(() => {
    if (typeof document === 'undefined') return false;
    const doc = document as Document & { webkitFullscreenEnabled?: boolean };
    return Boolean(document.fullscreenEnabled || doc.webkitFullscreenEnabled);
  }, []);

  useEffect(() => {
    if (!canFullscreen) return;
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, [canFullscreen]);

  const handleToggleFullscreen = useCallback(() => {
    audioEngine.unlock();
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
      } else {
        if (root.requestFullscreen) root.requestFullscreen().catch(() => {});
        else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      }
    } catch {
      // Fullscreen not allowed in current browser/iframe context
    }
  }, []);

  screenRef.current = screen;

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  const showToast = useCallback((evt: ToastEvent) => {
    setToast(evt);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  const handleGameOver = useCallback(
    (summary: RunSummary) => {
      setLastSummary(summary);
      setScreen('gameover');
      updateSave((prev) => {
        const nextTotalSig = prev.stats.totalSignatures + summary.signatureCount;
        const unlocked = new Set(prev.unlockedCharacters);
        if (nextTotalSig >= 5 && !unlocked.has('nirab-creator')) {
          unlocked.add('nirab-creator');
          showToast({
            id: Date.now(),
            title: 'Creator Edition Unlocked!',
            subtitle: '5 Nirab\'s Signatures collected',
            accent: 'gold',
          });
        }
        return {
          ...prev,
          coins: prev.coins + summary.coins,
          bestScore: Math.max(prev.bestScore, summary.score),
          unlockedCharacters: Array.from(unlocked),
          stats: {
            totalRuns: prev.stats.totalRuns + 1,
            totalCoins: prev.stats.totalCoins + summary.coins,
            totalDistance: prev.stats.totalDistance + summary.distance,
            totalJumps: prev.stats.totalJumps + summary.jumps,
            totalSlides: prev.stats.totalSlides + summary.slides,
            totalPowerUps: prev.stats.totalPowerUps + summary.powerUpsCollected,
            totalRare: prev.stats.totalRare + summary.rareCount,
            totalSignatures: nextTotalSig,
            maxRunCoins: Math.max(prev.stats.maxRunCoins, summary.coins),
            maxRunDistance: Math.max(prev.stats.maxRunDistance, summary.distance),
          },
        };
      });
    },
    [showToast, updateSave]
  );

  const togglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (screenRef.current === 'playing') {
      engine.setMode('paused');
      setScreen('paused');
      audioEngine.playClick();
    } else if (screenRef.current === 'paused') {
      engine.setMode('playing');
      setScreen('playing');
      audioEngine.playClick();
    }
  }, []);

  // Initialize Three.js GameEngine once inside dedicated mount div
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    audioEngine.applySettings(save.settings);

    try {
      const engine = new GameEngine(
        container,
        {
          characterId: save.selectedCharacter,
          trailId: save.selectedTrail,
          bestScore: save.bestScore,
          powerUpLevels: save.powerUpLevels,
          headstartCharges: save.headstartCharges,
          shieldCharges: save.shieldCharges,
          settings: save.settings,
        },
        {
          onHudUpdate: (snapshot) => setHud(snapshot),
          onGameOver: handleGameOver,
          onToast: showToast,
          onPauseRequest: togglePause,
          onContextLost: () => {
            setWebglError('Graphics context paused. Waiting to restore or refresh the tab to continue.');
          },
          onContextRestored: () => {
            setWebglError(null);
          },
        }
      );
      engineRef.current = engine;
      engine.setMode('menu');
    } catch {
      setWebglError('Unable to start 3D graphics. Please enable hardware acceleration or use a modern browser.');
    }

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      engineRef.current?.dispose();
      engineRef.current = null;
      audioEngine.stop();
    };
    // Mount once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep engine synced with live save updates (character, trail, quality, boosters, best score)
  useEffect(() => {
    audioEngine.applySettings(save.settings);
    engineRef.current?.updateConfig({
      characterId: save.selectedCharacter,
      trailId: save.selectedTrail,
      bestScore: save.bestScore,
      powerUpLevels: save.powerUpLevels,
      headstartCharges: save.headstartCharges,
      shieldCharges: save.shieldCharges,
      settings: save.settings,
    });
  }, [save]);

  const claimableMissionsCount = useMemo(() => {
    return MISSIONS.filter(
      (m) => !save.claimedMissions.includes(m.id) && getMissionProgress(m, save) >= m.target
    ).length;
  }, [save]);

  const handleEnterGame = () => {
    audioEngine.unlock();
    audioEngine.playClick();
    setScreen('menu');
  };

  const handleStartRun = () => {
    audioEngine.unlock();
    audioEngine.playClick();
    setLastSummary(null);
    setScreen('playing');
    engineRef.current?.startRun();
  };

  const handleNavigate = (target: ScreenId) => {
    audioEngine.unlock();
    audioEngine.playClick();
    if (target === 'menu') {
      engineRef.current?.setMode('menu');
    }
    setScreen(target);
  };

  const handleToggleMute = () => {
    audioEngine.unlock();
    updateSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, muted: !prev.settings.muted },
    }));
  };

  const handleSelectCharacter = (characterId: string) => {
    audioEngine.playClick();
    updateSave((prev) => ({ ...prev, selectedCharacter: characterId }));
  };

  const handlePurchaseCharacter = (character: CharacterConfig) => {
    if (save.unlockedCharacters.includes(character.id)) return;
    if (save.coins < character.price) {
      audioEngine.playError();
      return;
    }
    audioEngine.playPurchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - character.price,
      unlockedCharacters: [...prev.unlockedCharacters, character.id],
      selectedCharacter: character.id,
    }));
  };

  const handleUpgradePowerUp = (type: PowerUpType) => {
    const info = POWER_UP_UPGRADES.find((p) => p.type === type);
    if (!info) return;
    const level = save.powerUpLevels[type] ?? 1;
    if (level >= info.maxLevel) return;
    const cost = getUpgradeCost(type, level);
    if (save.coins < cost) {
      audioEngine.playError();
      return;
    }
    audioEngine.playPurchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      powerUpLevels: { ...prev.powerUpLevels, [type]: level + 1 },
    }));
  };

  const handleBuyHeadstart = () => {
    if (save.coins < HEADSTART_PRICE) {
      audioEngine.playError();
      return;
    }
    audioEngine.playPurchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - HEADSTART_PRICE,
      headstartCharges: prev.headstartCharges + 1,
    }));
  };

  const handleBuyShieldCharge = () => {
    if (save.coins < SHIELD_CHARGE_PRICE) {
      audioEngine.playError();
      return;
    }
    audioEngine.playPurchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - SHIELD_CHARGE_PRICE,
      shieldCharges: prev.shieldCharges + 1,
    }));
  };

  const handleBuyOrEquipTrail = (trailId: TrailId) => {
    const trail = TRAILS.find((t) => t.id === trailId);
    if (!trail) return;
    if (save.unlockedTrails.includes(trailId)) {
      audioEngine.playClick();
      updateSave((prev) => ({ ...prev, selectedTrail: trailId }));
      return;
    }
    if (save.coins < trail.price) {
      audioEngine.playError();
      return;
    }
    audioEngine.playPurchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - trail.price,
      unlockedTrails: [...prev.unlockedTrails, trailId],
      selectedTrail: trailId,
    }));
  };

  const handleUnlockCreatorEdition = () => {
    const creator = CHARACTERS.find((c) => c.isCreatorEdition);
    if (!creator) return;
    handlePurchaseCharacter(creator);
  };

  const handleClaimMission = (mission: MissionDef) => {
    if (save.claimedMissions.includes(mission.id)) return;
    audioEngine.playPurchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + mission.reward,
      claimedMissions: [...prev.claimedMissions, mission.id],
    }));
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    updateSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleResetProgress = () => {
    const fresh = resetSaveData();
    setSave(fresh);
    setLastSummary(null);
    audioEngine.playClick();
  };

  const handleUseHeadstart = () => {
    if (save.headstartCharges <= 0) return;
    if (engineRef.current?.activateHeadstart()) {
      audioEngine.playPowerUp();
      updateSave((prev) => ({
        ...prev,
        headstartCharges: Math.max(0, prev.headstartCharges - 1),
      }));
    }
  };

  const handleUseShield = () => {
    if (save.shieldCharges <= 0) return;
    if (engineRef.current?.activateShieldCharge()) {
      audioEngine.playPowerUp();
      updateSave((prev) => ({
        ...prev,
        shieldCharges: Math.max(0, prev.shieldCharges - 1),
      }));
    }
  };

  const handleMoveLeft = useCallback(() => {
    engineRef.current?.moveLane(-1);
  }, []);

  const handleMoveRight = useCallback(() => {
    engineRef.current?.moveLane(1);
  }, []);

  const handleTriggerJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);

  const handleTriggerSlide = useCallback(() => {
    engineRef.current?.triggerSlide();
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0f22]">
      {/* Isolated Full-Viewport WebGL Canvas */}
      <div
        ref={mountRef}
        className="fixed inset-0 z-0 game-canvas-touch"
        aria-label="NEON DASH 3D viewport"
      />

      {webglError && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center bg-[#0b0f22]">
          <h1 className="font-display font-extrabold text-3xl text-white">NEON DASH</h1>
          <p className="mt-3 text-sm text-rose-300 max-w-md">{webglError}</p>
          <p className="mt-4 text-xs text-slate-400">{OFFICIAL_CREDIT}</p>
        </div>
      )}

      {!webglError && screen === 'splash' && (
        <SplashScreen onContinue={handleEnterGame} />
      )}

      {!webglError && screen === 'menu' && (
        <MainMenu
          save={save}
          claimableMissionsCount={claimableMissionsCount}
          canFullscreen={canFullscreen}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onPlay={handleStartRun}
          onNavigate={handleNavigate}
          onToggleMute={handleToggleMute}
        />
      )}

      {!webglError && screen === 'playing' && (
        <HUD
          hud={hud}
          showTouchHint={save.settings.showTouchHint}
          showMobileControls={save.settings.showMobileControls}
          toast={toast}
          onPause={togglePause}
          onUseHeadstart={handleUseHeadstart}
          onUseShield={handleUseShield}
          onMoveLeft={handleMoveLeft}
          onMoveRight={handleMoveRight}
          onJump={handleTriggerJump}
          onSlide={handleTriggerSlide}
        />
      )}

      {!webglError && screen === 'paused' && (
        <PauseModal
          muted={save.settings.muted}
          onResume={togglePause}
          onRestart={handleStartRun}
          onToggleMute={handleToggleMute}
          onMainMenu={() => handleNavigate('menu')}
        />
      )}

      {!webglError && screen === 'gameover' && lastSummary && (
        <GameOverModal
          summary={lastSummary}
          totalCoins={save.coins}
          bestScore={save.bestScore}
          onRestart={handleStartRun}
          onMainMenu={() => handleNavigate('menu')}
        />
      )}

      {!webglError && screen === 'characters' && (
        <CharacterSelect
          save={save}
          onBack={() => handleNavigate('menu')}
          onSelect={handleSelectCharacter}
          onPurchase={handlePurchaseCharacter}
          onPlay={handleStartRun}
        />
      )}

      {!webglError && screen === 'shop' && (
        <ShopScreen
          save={save}
          onBack={() => handleNavigate('menu')}
          onUpgradePowerUp={handleUpgradePowerUp}
          onBuyHeadstart={handleBuyHeadstart}
          onBuyShieldCharge={handleBuyShieldCharge}
          onBuyOrEquipTrail={handleBuyOrEquipTrail}
          onUnlockCreatorEdition={handleUnlockCreatorEdition}
        />
      )}

      {!webglError && screen === 'missions' && (
        <MissionsScreen
          save={save}
          onBack={() => handleNavigate('menu')}
          onClaimReward={handleClaimMission}
        />
      )}

      {!webglError && screen === 'settings' && (
        <SettingsScreen
          settings={save.settings}
          onBack={() => handleNavigate('menu')}
          onUpdate={handleUpdateSettings}
          onResetProgress={handleResetProgress}
        />
      )}

      {!webglError && screen === 'about' && (
        <AboutCreditsScreen onBack={() => handleNavigate('menu')} />
      )}
    </div>
  );
}
