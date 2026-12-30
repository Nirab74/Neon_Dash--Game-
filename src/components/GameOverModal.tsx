import { Coins, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { OFFICIAL_CREDIT } from '../data/catalog';
import type { RunSummary } from '../types/game';
import { NeonSignature } from './NeonSignature';

interface GameOverModalProps {
  summary: RunSummary;
  totalCoins: number;
  bestScore: number;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function GameOverModal({
  summary,
  totalCoins,
  bestScore,
  onRestart,
  onMainMenu,
}: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center pt-safe pb-safe px-safe bg-[#070a18]/85 animate-nd-in">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto neon-scroll p-5 sm:p-7 rounded-2xl bg-[#121833] border border-white/15 shadow-2xl text-center">
        {summary.isNewBest && (
          <p className="inline-flex items-center gap-1.5 text-xs font-display font-bold tracking-widest text-amber-300 uppercase mb-1">
            <Trophy className="w-4 h-4" />
            New Best Score!
          </p>
        )}
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-wide">
          Run Complete
        </h2>

        {/* Primary Score */}
        <div className="mt-5 py-4 px-5 rounded-xl bg-[#0b0f22] border border-white/10">
          <p className="text-xs text-slate-400">Final Score</p>
          <p className="font-mono font-extrabold text-4xl sm:text-5xl text-cyan-300 tabular-nums mt-1">
            {summary.score.toLocaleString()}
          </p>
          <p className="text-xs text-slate-400 mt-2 font-mono tabular-nums">
            {summary.isNewBest
              ? `Beat previous best: ${summary.previousBest.toLocaleString()}`
              : `Best Score: ${bestScore.toLocaleString()}`}
          </p>
        </div>

        {/* Stat Breakdown */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-xl bg-[#0b0f22] border border-white/10">
            <p className="text-[11px] text-slate-400">Distance</p>
            <p className="font-mono font-bold text-base text-white tabular-nums mt-0.5">
              {summary.distance.toLocaleString()}m
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#0b0f22] border border-white/10">
            <p className="text-[11px] text-slate-400">Coins Run</p>
            <p className="font-mono font-bold text-base text-amber-300 tabular-nums mt-0.5 inline-flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" />
              {summary.coins.toLocaleString()}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#0b0f22] border border-white/10">
            <p className="text-[11px] text-slate-400">Total Bank</p>
            <p className="font-mono font-bold text-base text-emerald-300 tabular-nums mt-0.5">
              {totalCoins.toLocaleString()}
            </p>
          </div>
        </div>

        {(summary.rareCount > 0 || summary.signatureCount > 0) && (
          <div className="mt-3 text-xs text-amber-300 inline-flex items-center justify-center gap-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {summary.signatureCount > 0 && `${summary.signatureCount} Nirab's Signature`}
              {summary.signatureCount > 0 && summary.rareCount > 0 && ' · '}
              {summary.rareCount > 0 && `${summary.rareCount} Rare Prism`}
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            onClick={onRestart}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-gradient-to-r from-cyan-400 to-cyan-500 hover:brightness-110 text-slate-950 font-display font-bold text-base"
          >
            <RotateCcw className="w-5 h-5" />
            Restart
          </button>
          <button
            onClick={onMainMenu}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#1c254a] hover:bg-[#243060] text-white font-display font-semibold text-sm border border-white/10"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>

        <p className="mt-5 text-xs text-slate-300/90 font-medium">
          {OFFICIAL_CREDIT}
        </p>
      </div>
    </div>
  );
}
