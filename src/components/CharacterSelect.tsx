import { useState } from 'react';
import { ArrowLeft, Check, Coins, Crown, Focus, Lock, Play, UserRound } from 'lucide-react';
import { CHARACTERS } from '../data/catalog';
import type { CharacterConfig, SaveData } from '../types/game';
import { CharacterPreview3D } from './CharacterPreview3D';
import { NeonSignature } from './NeonSignature';

interface CharacterSelectProps {
  save: SaveData;
  onBack: () => void;
  onSelect: (characterId: string) => void;
  onPurchase: (character: CharacterConfig) => void;
  onPlay: () => void;
}

export function CharacterSelect({
  save,
  onBack,
  onSelect,
  onPurchase,
  onPlay,
}: CharacterSelectProps) {
  const [focusedId, setFocusedId] = useState(save.selectedCharacter);
  const [pose, setPose] = useState<'idle' | 'run' | 'jump' | 'slide'>('idle');
  const [cameraView, setCameraView] = useState<'full' | 'portrait'>('full');

  const focused = CHARACTERS.find((c) => c.id === focusedId) ?? CHARACTERS[0];
  const isUnlocked = save.unlockedCharacters.includes(focused.id);
  const isSelected = save.selectedCharacter === focused.id;
  const canAfford = save.coins >= focused.price;
  const sigCount = save.stats.totalSignatures;
  const sigTarget = focused.unlockSignatures ?? 0;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080c1b]/97 animate-nd-in">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 pt-safe pb-3 px-safe sm:px-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#111830] border border-white/10 hover:border-sky-400/50 text-sm font-medium text-slate-200 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Menu
          </button>
          <div>
            <h2 className="font-display font-bold text-lg sm:text-2xl text-white leading-tight">
              Characters
            </h2>
          </div>
        </div>

        <div className="hidden md:flex items-center">
          <NeonSignature size="xs" />
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-[#111830] border border-white/10 flex items-center gap-2">
          <Coins className="w-4 h-4 text-amber-400" />
          <span className="font-mono font-bold text-sm text-amber-300 tabular-nums">
            {save.coins.toLocaleString()}
          </span>
        </div>
      </header>

      {/* Main Split Showcase */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden neon-scroll">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 pb-safe-lg grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          {/* Left: Large Studio 3D Showcase Stage */}
          <div className="lg:col-span-7 flex flex-col rounded-2xl bg-[#0d1428] border border-white/10 overflow-hidden shadow-2xl">
            {/* Stage Background Halo matched to character color */}
            <div
              className="relative flex flex-col"
              style={{
                background: `radial-gradient(circle at 50% 42%, ${focused.emissiveColor}26 0%, #0d1428 62%, #070b18 100%)`,
              }}
            >
              {/* Top Stage Bar: Name & Camera Toggle */}
              <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 z-10">
                <div>
                  <p className="text-xs font-medium text-sky-300">
                    {focused.role}
                    {focused.isCreatorEdition && (
                      <span className="text-slate-200"> · Signature Series</span>
                    )}
                  </p>
                  <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white flex items-center gap-2">
                    {focused.name}
                    {focused.isCreatorEdition && <Crown className="w-5 h-5 text-sky-300" />}
                  </h3>
                </div>

                {/* Full / Close-Up Camera Toggle */}
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070b18]/85 border border-white/10">
                  <button
                    onClick={() => setCameraView('full')}
                    className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      cameraView === 'full'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <UserRound className="w-3.5 h-3.5" />
                    Full Body
                  </button>
                  <button
                    onClick={() => {
                      setCameraView('portrait');
                      if (pose === 'slide') setPose('idle');
                    }}
                    className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      cameraView === 'portrait'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Focus className="w-3.5 h-3.5" />
                    Close-Up
                  </button>
                </div>
              </div>

              {/* 3D Viewport */}
              <div className="relative h-72 sm:h-96 lg:h-[420px] w-full">
                <CharacterPreview3D
                  character={focused}
                  pose={pose}
                  cameraView={cameraView}
                  className="w-full h-full"
                />

                {/* Animation Pose Controls pinned cleanly at bottom of viewport */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 p-1 rounded-xl bg-[#070b18]/88 border border-white/10 max-w-[95%]">
                  {(['idle', 'run', 'jump', 'slide'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => {
                        setPose(p);
                        if (p === 'slide') setCameraView('full');
                      }}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                        pose === p
                          ? 'bg-slate-200 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Character Details & Action Strip */}
            <div className="px-5 py-4 border-t border-white/10 bg-[#0d1428] flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  Agility: <strong className="text-slate-100">{focused.stats.agility}</strong>
                  <span className="mx-2 text-slate-600">·</span>
                  Style: <strong className="text-slate-100">{focused.stats.style}</strong>
                  <span className="mx-2 text-slate-600">·</span>
                  Vibe: <strong className="text-slate-100">{focused.stats.vibe}</strong>
                </span>
                <span className="text-[11px] text-slate-500">Drag 3D stage to rotate</span>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">{focused.bio}</p>

              {!isUnlocked && focused.isCreatorEdition && sigTarget > 0 && (
                <p className="text-xs text-sky-300">
                  Signature Progress:{' '}
                  <span className="font-mono font-bold tabular-nums">
                    {Math.min(sigCount, sigTarget)}/{sigTarget}
                  </span>{' '}
                  Nirab&apos;s Signatures collected (auto-unlocks free at {sigTarget})
                </p>
              )}

              <div className="pt-1 flex items-center gap-3">
                {isUnlocked ? (
                  isSelected ? (
                    <button
                      onClick={onPlay}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-300 to-slate-200 hover:brightness-110 text-slate-950 font-display font-extrabold text-sm tracking-wider transition-transform active:scale-[0.99]"
                    >
                      <Play className="w-4 h-4 fill-slate-950" />
                      Run with {focused.name}
                    </button>
                  ) : (
                    <button
                      onClick={() => onSelect(focused.id)}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-display font-bold text-sm tracking-wide transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      Select {focused.name}
                    </button>
                  )
                ) : (
                  <button
                    onClick={() => onPurchase(focused)}
                    disabled={!canAfford}
                    className={`flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-display font-bold text-sm tracking-wide transition-colors ${
                      canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    {canAfford
                      ? `Unlock for ${focused.price.toLocaleString()}`
                      : `Need ${(focused.price - save.coins).toLocaleString()} more coins`}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Character Roster List */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {CHARACTERS.map((char) => {
                const owned = save.unlockedCharacters.includes(char.id);
                const selected = save.selectedCharacter === char.id;
                const active = focused.id === char.id;
                return (
                  <button
                    key={char.id}
                    onClick={() => setFocusedId(char.id)}
                    className={`text-left px-4 py-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-[#15203f] border-sky-400 shadow-[0_0_22px_rgba(56,189,248,0.18)]'
                        : char.isCreatorEdition
                        ? 'bg-[#111932] border-sky-400/35 hover:border-sky-400/65'
                        : 'bg-[#0e1529] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-lg shrink-0 border border-white/20 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${char.jacketColor} 0%, ${char.jacketAccent} 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm sm:text-base text-white flex items-center gap-1.5 truncate">
                          <span className="truncate">{char.name}</span>
                          {char.isCreatorEdition && (
                            <Crown className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-400 truncate">
                          {char.role} · {char.stats.style}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2 text-xs">
                      {owned ? (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            selected ? 'text-sky-300' : 'text-emerald-400'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                          {selected ? 'Equipped' : 'Owned'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-300 tabular-nums">
                          <Lock className="w-3 h-3 text-slate-500" />
                          <Coins className="w-3.5 h-3.5" />
                          {char.price.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-center pt-1 md:hidden">
              <NeonSignature size="xs" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
