import { useState } from 'react';
import { ArrowLeft, Check, Coins, Target, Trophy } from 'lucide-react';
import { MISSIONS, OFFICIAL_CREDIT } from '../data/catalog';
import type { MissionDef, SaveData } from '../types/game';

interface MissionsScreenProps {
  save: SaveData;
  onBack: () => void;
  onClaimReward: (mission: MissionDef) => void;
}

export function getMissionProgress(mission: MissionDef, save: SaveData): number {
  switch (mission.metric) {
    case 'runCoins':
      return save.stats.maxRunCoins;
    case 'runDistance':
      return save.stats.maxRunDistance;
    case 'totalCoins':
      return save.stats.totalCoins;
    case 'totalDistance':
      return save.stats.totalDistance;
    case 'totalJumps':
      return save.stats.totalJumps;
    case 'totalSlides':
      return save.stats.totalSlides;
    case 'totalPowerUps':
      return save.stats.totalPowerUps;
    case 'totalRare':
      return save.stats.totalRare;
    case 'totalSignatures':
      return save.stats.totalSignatures;
    case 'totalRuns':
      return save.stats.totalRuns;
    case 'bestScore':
      return save.bestScore;
    default:
      return 0;
  }
}

export function MissionsScreen({ save, onBack, onClaimReward }: MissionsScreenProps) {
  const [filter, setFilter] = useState<'all' | 'mission' | 'achievement'>('all');

  const filtered = MISSIONS.filter((m) => filter === 'all' || m.category === filter);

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
            Missions &amp; Achievements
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
        <div className="max-w-4xl mx-auto p-4 sm:p-6 pb-safe-lg flex flex-col gap-5">
          {/* Lifetime Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Runs', value: save.stats.totalRuns },
              { label: 'Distance', value: `${save.stats.totalDistance.toLocaleString()}m` },
              { label: 'Rare Prisms', value: save.stats.totalRare },
              { label: "Nirab's Signatures", value: save.stats.totalSignatures },
            ].map((s) => (
              <div key={s.label} className="p-3.5 rounded-xl bg-[#111730] border border-white/10">
                <p className="text-[11px] text-slate-400">{s.label}</p>
                <p className="font-mono font-bold text-lg text-white tabular-nums mt-0.5">{s.value}</p>
              </div>
            ))}
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111730] border border-white/10 w-fit max-w-full overflow-x-auto neon-scroll">
            {[
              { id: 'all', label: 'All' },
              { id: 'mission', label: 'Missions' },
              { id: 'achievement', label: 'Achievements' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id as typeof filter)}
                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors shrink-0 ${
                  filter === f.id ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {filtered.map((m) => {
              const progress = getMissionProgress(m, save);
              const clamped = Math.min(progress, m.target);
              const pct = Math.min(100, (clamped / Math.max(1, m.target)) * 100);
              const done = progress >= m.target;
              const claimed = save.claimedMissions.includes(m.id);
              const Icon = m.category === 'achievement' ? Trophy : Target;

              return (
                <div
                  key={m.id}
                  className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    claimed
                      ? 'bg-[#0e1428] border-emerald-500/25 opacity-80'
                      : done
                      ? 'bg-[#172145] border-amber-400/50'
                      : 'bg-[#111730] border-white/10'
                  }`}
                >
                  <div className="flex items-start gap-3.5 flex-1">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        m.category === 'achievement'
                          ? 'bg-amber-400/18 text-amber-300'
                          : 'bg-cyan-400/18 text-cyan-300'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-bold text-base text-white truncate">
                          {m.title}
                        </h3>
                        <span className="text-[11px] text-slate-400 capitalize">
                          · {m.category}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{m.description}</p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden max-w-xs">
                          <div
                            className={`h-full rounded-full ${
                              claimed ? 'bg-emerald-400' : done ? 'bg-amber-400' : 'bg-cyan-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                          {clamped.toLocaleString()} / {m.target.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {claimed ? (
                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-bold">
                        <Check className="w-4 h-4" />
                        Claimed
                      </span>
                    ) : done ? (
                      <button
                        onClick={() => onClaimReward(m)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs sm:text-sm whitespace-nowrap"
                      >
                        <Coins className="w-4 h-4" />
                        Claim +{m.reward}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 text-amber-300 font-mono text-xs font-semibold tabular-nums">
                        <Coins className="w-3.5 h-3.5" />
                        +{m.reward}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-slate-500 text-center pt-2">{OFFICIAL_CREDIT}</p>
        </div>
      </div>
    </div>
  );
}
