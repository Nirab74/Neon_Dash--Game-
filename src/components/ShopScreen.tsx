import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Crown,
  Magnet,
  Rocket,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  CHARACTERS,
  HEADSTART_PRICE,
  OFFICIAL_CREDIT,
  POWER_UP_UPGRADES,
  SHIELD_CHARGE_PRICE,
  TRAILS,
  getPowerUpDuration,
  getUpgradeCost,
} from '../data/catalog';
import type { PowerUpType, SaveData, TrailId } from '../types/game';

interface ShopScreenProps {
  save: SaveData;
  onBack: () => void;
  onUpgradePowerUp: (type: PowerUpType) => void;
  onBuyHeadstart: () => void;
  onBuyShieldCharge: () => void;
  onBuyOrEquipTrail: (trailId: TrailId) => void;
  onUnlockCreatorEdition: () => void;
}

const POWER_ICONS: Record<PowerUpType, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  magnet: Magnet,
  jetpack: Rocket,
  shield: Shield,
  multiplier: Sparkles,
  boost: Zap,
};

export function ShopScreen({
  save,
  onBack,
  onUpgradePowerUp,
  onBuyHeadstart,
  onBuyShieldCharge,
  onBuyOrEquipTrail,
  onUnlockCreatorEdition,
}: ShopScreenProps) {
  const [tab, setTab] = useState<'upgrades' | 'boosters' | 'trails'>('upgrades');
  const creatorChar = CHARACTERS.find((c) => c.isCreatorEdition)!;
  const ownsCreator = save.unlockedCharacters.includes(creatorChar.id);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0b0f22]/96 animate-nd-in">
      <header className="flex items-center justify-between gap-3 pt-safe pb-3 px-safe sm:px-6 border-b border-white/10">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#131933] border border-white/10 hover:border-cyan-400/50 text-sm font-medium text-slate-200 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Menu
          </button>
          <h2 className="font-display font-bold text-lg sm:text-2xl text-white truncate">
            Shop &amp; Upgrades
          </h2>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-[#131933] border border-white/10 flex items-center gap-2">
          <Coins className="w-4 h-4 text-amber-400" />
          <span className="font-mono font-bold text-sm text-amber-300 tabular-nums">
            {save.coins.toLocaleString()}
          </span>
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden neon-scroll">
        <div className="max-w-5xl mx-auto p-4 sm:p-6 pb-safe-lg flex flex-col gap-5 sm:gap-6">
          {/* Interactive Tab Bar */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111730] border border-white/10 w-fit max-w-full overflow-x-auto neon-scroll">
            {[
              { id: 'upgrades', label: 'Power-Up Upgrades' },
              { id: 'boosters', label: 'Boosters & Outfit' },
              { id: 'trails', label: 'Footstep Trails' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  tab === t.id
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {POWER_UP_UPGRADES.map((up) => {
                const Icon = POWER_ICONS[up.type];
                const level = save.powerUpLevels[up.type] ?? 1;
                const maxed = level >= up.maxLevel;
                const cost = getUpgradeCost(up.type, level);
                const canAfford = save.coins >= cost;
                const currentDur = getPowerUpDuration(up.type, level);
                const nextDur = getPowerUpDuration(up.type, Math.min(up.maxLevel, level + 1));

                return (
                  <div
                    key={up.type}
                    className="p-5 rounded-2xl bg-[#111730] border border-white/10 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
                        style={{ backgroundColor: `${up.color}26` }}
                      >
                        <Icon className="w-5 h-5" style={{ color: up.color } as React.CSSProperties} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-lg text-white">
                            {up.name}
                          </h3>
                          <span className="font-mono text-xs text-slate-300 tabular-nums">
                            Lv {level}/{up.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                          {up.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex gap-1.5">
                        {Array.from({ length: up.maxLevel }).map((_, i) => (
                          <div
                            key={i}
                            className="h-2 flex-1 rounded-full"
                            style={{
                              backgroundColor: i < level ? up.color : 'rgba(51, 65, 85, 0.7)',
                            }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-mono tabular-nums">
                          Duration: <strong className="text-slate-100">{currentDur.toFixed(1)}s</strong>
                          {!maxed && ` → ${nextDur.toFixed(1)}s`}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onUpgradePowerUp(up.type)}
                      disabled={maxed || !canAfford}
                      className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                        maxed
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                          : canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {maxed ? (
                        <>
                          <Check className="w-4 h-4" />
                          Maxed Out
                        </>
                      ) : (
                        <>
                          <Coins className="w-4 h-4" />
                          Upgrade · {cost.toLocaleString()}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'boosters' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Headstart */}
              <div className="p-5 rounded-2xl bg-[#111730] border border-white/10 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center shrink-0">
                    <Rocket className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-lg text-white">Headstart Pack</h3>
                      <span className="font-mono text-xs text-cyan-300 tabular-nums">
                        Owned: {save.headstartCharges}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">
                      Activate at the start of any run to blast forward with Jetpack + Speed Boost simultaneously.
                    </p>
                  </div>
                </div>
                <button
                  onClick={onBuyHeadstart}
                  disabled={save.coins < HEADSTART_PRICE}
                  className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm inline-flex items-center justify-center gap-2 ${
                    save.coins >= HEADSTART_PRICE
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  Buy 1 Charge · {HEADSTART_PRICE}
                </button>
              </div>

              {/* Shield Charge */}
              <div className="p-5 rounded-2xl bg-[#111730] border border-white/10 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-cyan-300" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-lg text-white">Energy Shield Charge</h3>
                      <span className="font-mono text-xs text-cyan-300 tabular-nums">
                        Owned: {save.shieldCharges}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">
                      Deploy a protective barrier on demand during any run to survive one collision.
                    </p>
                  </div>
                </div>
                <button
                  onClick={onBuyShieldCharge}
                  disabled={save.coins < SHIELD_CHARGE_PRICE}
                  className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm inline-flex items-center justify-center gap-2 ${
                    save.coins >= SHIELD_CHARGE_PRICE
                      ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  Buy 1 Charge · {SHIELD_CHARGE_PRICE}
                </button>
              </div>

              {/* Special Creator Edition Outfit */}
              <div className="md:col-span-2 p-5 rounded-2xl bg-gradient-to-r from-[#111933] to-[#172242] border border-sky-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-sky-400/18 border border-sky-400/40 flex items-center justify-center shrink-0">
                    <Crown className="w-6 h-6 text-sky-300" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-slate-100">
                      Creator Edition Outfit
                    </h3>
                    <p className="text-sm text-slate-300 mt-0.5 max-w-xl">
                      Obsidian tech-coat with brushed metallic silver trim, split-tail neon cape, and electric-blue visor inspired by the developer signature identity. Unlock with coins or collect 5 Nirab&apos;s Signatures in gameplay to unlock it free!
                    </p>
                    <p className="text-xs text-sky-300 mt-1 font-mono tabular-nums">
                      Signatures collected: {save.stats.totalSignatures} / 5
                    </p>
                  </div>
                </div>
                <button
                  onClick={onUnlockCreatorEdition}
                  disabled={ownsCreator || save.coins < creatorChar.price}
                  className={`px-6 py-3 rounded-xl font-display font-bold text-sm whitespace-nowrap inline-flex items-center justify-center gap-2 shrink-0 ${
                    ownsCreator
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                      : save.coins >= creatorChar.price
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {ownsCreator ? (
                    <>
                      <Check className="w-4 h-4" />
                      Unlocked
                    </>
                  ) : (
                    <>
                      <Coins className="w-4 h-4" />
                      Unlock · {creatorChar.price.toLocaleString()}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {tab === 'trails' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {TRAILS.map((trail) => {
                const owned = save.unlockedTrails.includes(trail.id);
                const equipped = save.selectedTrail === trail.id;
                const canAfford = save.coins >= trail.price;
                return (
                  <div
                    key={trail.id}
                    className={`p-5 rounded-2xl bg-[#111730] border flex flex-col justify-between gap-4 ${
                      equipped ? 'border-cyan-400' : 'border-white/10'
                    }`}
                  >
                    <div>
                      <div
                        className="h-3 w-full rounded-full mb-4"
                        style={{
                          background: `linear-gradient(90deg, ${trail.color}, ${trail.secondaryColor})`,
                        }}
                      />
                      <h3 className="font-display font-bold text-lg text-white">
                        {trail.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">{trail.description}</p>
                    </div>
                    <button
                      onClick={() => onBuyOrEquipTrail(trail.id)}
                      disabled={!owned && !canAfford}
                      className={`w-full py-2.5 px-4 rounded-xl font-display font-bold text-sm inline-flex items-center justify-center gap-2 ${
                        equipped
                          ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/40 cursor-default'
                          : owned
                          ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                          : canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-4 h-4" />
                          Equipped
                        </>
                      ) : owned ? (
                        'Equip Trail'
                      ) : (
                        <>
                          <Coins className="w-4 h-4" />
                          Unlock · {trail.price.toLocaleString()}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-xs text-slate-500 text-center pt-2">{OFFICIAL_CREDIT}</p>
        </div>
      </div>
    </div>
  );
}
