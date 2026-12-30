import { Play } from 'lucide-react';
import { GAME_TAGLINE, GAME_TITLE, OFFICIAL_CREDIT } from '../data/catalog';
import { NeonSignature } from './NeonSignature';

interface SplashScreenProps {
  onContinue: () => void;
}

export function SplashScreen({ onContinue }: SplashScreenProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-between gap-4 pt-safe pb-safe-lg px-safe sm:px-6 sm:py-14 overflow-y-auto neon-scroll bg-gradient-to-b from-[#0b0f22]/75 via-[#0b0f22]/55 to-[#0b0f22]/90">
      <div className="text-center animate-nd-in">
        <p className="font-display text-xs sm:text-sm font-semibold tracking-[0.26em] text-cyan-300/90 uppercase">
          3D Endless Runner
        </p>
      </div>

      <div className="flex flex-col items-center text-center max-w-2xl w-full px-1 animate-nd-in">
        <h1 className="font-display font-extrabold text-4xl min-[400px]:text-5xl sm:text-7xl md:text-8xl tracking-[0.12em] text-white title-glow leading-none">
          {GAME_TITLE}
        </h1>

        <p className="mt-3 sm:mt-4 text-sm sm:text-lg font-medium text-cyan-200">
          {OFFICIAL_CREDIT}
        </p>

        <div className="mt-4 sm:mt-5 max-w-full">
          <NeonSignature size="md" />
        </div>

        <p className="mt-3 sm:mt-4 text-sm sm:text-base text-amber-300/95 font-medium tracking-wide">
          {GAME_TAGLINE}
        </p>

        <button
          onClick={onContinue}
          className="mt-7 sm:mt-9 inline-flex items-center justify-center gap-2.5 min-h-[52px] px-9 py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-slate-950 font-display font-bold text-base sm:text-lg tracking-wider shadow-[0_0_28px_rgba(34,211,238,0.45)] transition-transform duration-150 active:scale-95 whitespace-nowrap"
        >
          <Play className="w-5 h-5 fill-slate-950" />
          Enter Game
        </button>
      </div>

      <div className="text-center text-xs sm:text-sm text-slate-300/85">
        <span className="hidden sm:inline">Desktop: A/D or Arrows · Space to Jump · S to Slide</span>
        <span className="hidden sm:inline mx-2 text-slate-500">·</span>
        <span>Mobile: Swipe to Move, Jump &amp; Slide</span>
      </div>
    </div>
  );
}
