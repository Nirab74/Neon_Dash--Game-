import { Home, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { OFFICIAL_CREDIT } from '../data/catalog';

interface PauseModalProps {
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onMainMenu: () => void;
}

export function PauseModal({
  muted,
  onResume,
  onRestart,
  onToggleMute,
  onMainMenu,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center pt-safe pb-safe px-safe bg-[#070a18]/80 animate-nd-in">
      <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto neon-scroll p-6 rounded-2xl bg-[#121833] border border-cyan-400/35 shadow-2xl text-center">
        <h2 className="font-display font-extrabold text-3xl text-white tracking-wide">
          Paused
        </h2>
        <p className="text-xs text-slate-400 mt-1">Take a breather — the rails can wait.</p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            onClick={onResume}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display font-bold text-base"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            Resume
          </button>
          <button
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#1c254a] hover:bg-[#243060] text-white font-display font-semibold text-sm border border-white/10"
          >
            <RotateCcw className="w-4 h-4 text-amber-300" />
            Restart Run
          </button>
          <button
            onClick={onToggleMute}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-[#0d1329] hover:bg-[#172140] text-slate-200 text-sm font-medium border border-white/10"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
            {muted ? 'Unmute Audio' : 'Mute Audio'}
          </button>
          <button
            onClick={onMainMenu}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl text-slate-300 hover:text-white text-sm font-medium"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>

        <p className="mt-5 text-[11px] text-slate-500">{OFFICIAL_CREDIT}</p>
      </div>
    </div>
  );
}
