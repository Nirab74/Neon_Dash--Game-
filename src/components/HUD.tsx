import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Magnet,
  Pause,
  Rocket,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type { HudSnapshot, PowerUpType, ToastEvent } from '../types/game';

interface HUDProps {
  hud: HudSnapshot;
  showTouchHint: boolean;
  showMobileControls: boolean;
  toast: ToastEvent | null;
  onPause: () => void;
  onUseHeadstart: () => void;
  onUseShield: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onSlide: () => void;
}

const POWERUP_META: Record<
  PowerUpType,
  { label: string; colorClass: string; barClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  magnet: { label: 'Magnet', colorClass: 'text-rose-300', barClass: 'bg-rose-400', icon: Magnet },
  jetpack: { label: 'Jetpack', colorClass: 'text-amber-300', barClass: 'bg-amber-400', icon: Rocket },
  shield: { label: 'Shield', colorClass: 'text-cyan-300', barClass: 'bg-cyan-400', icon: Shield },
  multiplier: { label: '2x Score', colorClass: 'text-violet-300', barClass: 'bg-violet-400', icon: Sparkles },
  boost: { label: 'Boost', colorClass: 'text-emerald-300', barClass: 'bg-emerald-400', icon: Zap },
};

export function HUD({
  hud,
  showTouchHint,
  showMobileControls,
  toast,
  onPause,
  onUseHeadstart,
  onUseShield,
  onMoveLeft,
  onMoveRight,
  onJump,
  onSlide,
}: HUDProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between pt-safe pb-safe px-safe sm:p-5">
      {/* Top Stats Strip */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Score, Best & Distance */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline gap-2.5 px-3.5 py-2 rounded-xl bg-[#0e152b]/88 border border-white/10">
            <span className="font-mono font-bold text-2xl sm:text-3xl text-white tabular-nums leading-none">
              {hud.score.toLocaleString()}
            </span>
            {hud.multiplier > 1 && (
              <span className="font-display font-bold text-xs text-violet-300">
                {hud.multiplier}x
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300 px-1.5">
            <span className="inline-flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-mono tabular-nums">{hud.bestScore.toLocaleString()}</span>
            </span>
            <span className="text-slate-500">·</span>
            <span className="font-mono tabular-nums">{hud.distance.toLocaleString()}m</span>
            {hud.signatureCount > 0 && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-amber-300 font-semibold font-mono tabular-nums">
                  {hud.signatureCount} Sig
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right: Coins & Pause */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="px-3.5 py-2 rounded-xl bg-[#0e152b]/88 border border-white/10 flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono font-bold text-base sm:text-lg text-amber-300 tabular-nums leading-none">
              {hud.coins.toLocaleString()}
            </span>
          </div>
          <button
            onClick={onPause}
            aria-label="Pause game"
            className="w-11 h-11 rounded-xl bg-[#0e152b]/90 border border-white/12 hover:border-cyan-400/60 flex items-center justify-center text-white hover:text-cyan-300 transition-colors"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mid-run Toast Notification (Collectibles / Power-ups) */}
      {toast && (
        <div
          key={toast.id}
          className="fixed top-20 sm:top-24 left-1/2 animate-nd-toast pointer-events-none z-30"
        >
          <div
            className={`px-4 py-2 rounded-xl bg-[#0e152b]/95 border text-center whitespace-nowrap ${
              toast.accent === 'gold'
                ? 'border-amber-400/70 shadow-[0_0_24px_rgba(245,158,11,0.35)]'
                : toast.accent === 'rose'
                ? 'border-rose-400/60'
                : toast.accent === 'emerald'
                ? 'border-emerald-400/60'
                : 'border-cyan-400/60'
            }`}
          >
            <p
              className={`font-display font-bold text-sm sm:text-base ${
                toast.accent === 'gold' ? 'text-amber-300' : 'text-white'
              }`}
            >
              {toast.title}
            </p>
            <p className="text-[11px] text-slate-300">{toast.subtitle}</p>
          </div>
        </div>
      )}

      {/* Bottom Area: Active Power-ups, Boosters & Optional On-Screen Mobile Controls */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-end justify-between gap-2 sm:gap-3">
          {/* Active Power-Up Timers */}
          <div className="flex flex-col gap-1.5 min-w-[120px]">
            {hud.activePowerUps.map((p) => {
              const meta = POWERUP_META[p.type];
              const Icon = meta.icon;
              const pct = Math.max(0, Math.min(100, (p.remaining / Math.max(0.1, p.duration)) * 100));
              return (
                <div
                  key={p.type}
                  className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0e152b]/90 border border-white/10 w-36 sm:w-44"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${meta.colorClass}`}>
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                      {p.remaining.toFixed(1)}s
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${meta.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop & Mobile Subtle Hints */}
          {showTouchHint && hud.distance < 80 && (
            <>
              <div className="hidden md:block text-[11px] text-slate-300/75 px-3 py-1.5 rounded-lg bg-[#0e152b]/70">
                A/D Lanes · W/Space Jump · S Slide · Esc Pause
              </div>
              {!showMobileControls && (
                <div className="md:hidden text-[11px] text-slate-200/80 px-2.5 py-1 rounded-lg bg-[#0e152b]/72 text-center">
                  Swipe to move, jump &amp; slide
                </div>
              )}
            </>
          )}

          {/* Quick Consumable Activators */}
          <div className="flex flex-col gap-2 pointer-events-auto">
            {hud.headstartAvailable && (
              <button
                onClick={onUseHeadstart}
                onTouchStart={(e) => e.stopPropagation()}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs tracking-wide shadow-lg transition-transform active:scale-95 whitespace-nowrap"
              >
                <Rocket className="w-4 h-4 shrink-0" />
                Headstart
              </button>
            )}
            {hud.shieldChargeAvailable && (
              <button
                onClick={onUseShield}
                onTouchStart={(e) => e.stopPropagation()}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display font-bold text-xs tracking-wide shadow-lg transition-transform active:scale-95 whitespace-nowrap"
              >
                <Shield className="w-4 h-4 shrink-0" />
                Use Shield
              </button>
            )}
          </div>
        </div>

        {/* Optional On-Screen Mobile Control Buttons */}
        {showMobileControls && (
          <div
            className="flex items-end justify-between gap-4 pt-1 pointer-events-none"
            aria-label="Touch gameplay controls"
          >
            <div className="flex items-center gap-2.5 pointer-events-auto">
              <TouchControlButton label="Move left lane" onTrigger={onMoveLeft}>
                <ChevronLeft className="w-7 h-7" />
              </TouchControlButton>
              <TouchControlButton label="Move right lane" onTrigger={onMoveRight}>
                <ChevronRight className="w-7 h-7" />
              </TouchControlButton>
            </div>
            <div className="flex items-center gap-2.5 pointer-events-auto">
              <TouchControlButton label="Slide" onTrigger={onSlide} accent="amber">
                <ChevronDown className="w-7 h-7" />
              </TouchControlButton>
              <TouchControlButton label="Jump" onTrigger={onJump} accent="cyan">
                <ChevronUp className="w-7 h-7" />
              </TouchControlButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TouchControlButton({
  label,
  onTrigger,
  accent = 'neutral',
  children,
}: {
  label: string;
  onTrigger: () => void;
  accent?: 'neutral' | 'cyan' | 'amber';
  children: React.ReactNode;
}) {
  const accentClasses =
    accent === 'cyan'
      ? 'border-cyan-400/50 text-cyan-200 active:bg-cyan-400/35'
      : accent === 'amber'
      ? 'border-amber-400/45 text-amber-200 active:bg-amber-400/30'
      : 'border-white/22 text-slate-100 active:bg-white/20';

  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onTrigger();
      }}
      onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => e.preventDefault()}
      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#0e152b]/72 border-2 flex items-center justify-center shadow-lg transition-transform active:scale-92 select-none touch-none ${accentClasses}`}
    >
      {children}
    </button>
  );
}
