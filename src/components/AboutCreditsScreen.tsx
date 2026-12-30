import { ArrowLeft, Crown, Keyboard, Smartphone, Sparkles } from 'lucide-react';
import { GAME_TAGLINE, GAME_TITLE, OFFICIAL_CREDIT } from '../data/catalog';
import { NeonSignature } from './NeonSignature';

interface AboutCreditsScreenProps {
  onBack: () => void;
}

export function AboutCreditsScreen({ onBack }: AboutCreditsScreenProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0b0f22]/96 animate-nd-in">
      <header className="flex items-center gap-3 pt-safe pb-3 px-safe sm:px-6 border-b border-white/10">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#131933] border border-white/10 hover:border-cyan-400/50 text-sm font-medium text-slate-200 shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu
        </button>
        <h2 className="font-display font-bold text-lg sm:text-2xl text-white truncate">
          About the Developer &amp; Credits
        </h2>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden neon-scroll">
        <div className="max-w-3xl mx-auto p-4 sm:p-6 pb-safe-lg flex flex-col gap-6">
          {/* Official Attribution Hero */}
          <section className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-[#121a3a] to-[#1d1738] border border-cyan-400/30 text-center flex flex-col items-center">
            <p className="font-display font-extrabold text-3xl sm:text-4xl tracking-[0.12em] text-white title-glow">
              {GAME_TITLE}
            </p>
            <p className="text-sm text-amber-300 font-medium mt-1">{GAME_TAGLINE}</p>

            <div className="my-6">
              <NeonSignature size="lg" />
            </div>

            <p className="text-base sm:text-lg font-semibold text-cyan-200">
              {OFFICIAL_CREDIT}
            </p>
            <p className="mt-3 text-sm text-slate-300 max-w-xl leading-relaxed">
              NEON DASH is an original browser-based 3D endless runner designed and engineered from the ground up with procedural 3D characters, dynamic twilight railway environments, and real-time synthesized music.
            </p>
          </section>

          {/* Creator Features */}
          <section className="p-5 sm:p-6 rounded-2xl bg-[#111730] border border-white/10 flex flex-col gap-4">
            <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400" />
              Creator Edition Secrets
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-[#0b0f22] border border-white/10">
                <p className="font-semibold text-sky-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Nirab&apos;s Signature
                </p>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Watch the tracks for the rare spinning metallic silver &amp; electric-blue emblem worth +100 coins and +500 score.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#0b0f22] border border-white/10">
                <p className="font-semibold text-slate-200">Secret Graffiti Wall</p>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Dash through the neon-lit urban railway tunnels to spot the full NIRAB DEBNATH street-art mural.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#0b0f22] border border-white/10">
                <p className="font-semibold text-white">Creator Edition Outfit</p>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Unlock the tailored obsidian, metallic silver, and electric-blue outfit with coins or free after gathering 5 Nirab&apos;s Signatures.
                </p>
              </div>
            </div>
          </section>

          {/* Controls Reference */}
          <section className="p-5 sm:p-6 rounded-2xl bg-[#111730] border border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 mb-3">
                <Keyboard className="w-4 h-4 text-cyan-300" />
                Desktop Controls
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                <li className="flex justify-between"><span>Move Left</span><span className="font-mono text-cyan-300">A / ←</span></li>
                <li className="flex justify-between"><span>Move Right</span><span className="font-mono text-cyan-300">D / →</span></li>
                <li className="flex justify-between"><span>Jump</span><span className="font-mono text-cyan-300">W / ↑ / Space</span></li>
                <li className="flex justify-between"><span>Slide / Fast-Fall</span><span className="font-mono text-cyan-300">S / ↓</span></li>
                <li className="flex justify-between"><span>Pause / Resume</span><span className="font-mono text-cyan-300">Escape</span></li>
              </ul>
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 mb-3">
                <Smartphone className="w-4 h-4 text-amber-300" />
                Mobile Controls
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                <li className="flex justify-between gap-2"><span>Change Lanes</span><span className="text-amber-300 text-right">Swipe Left / Right</span></li>
                <li className="flex justify-between gap-2"><span>Jump</span><span className="text-amber-300 text-right">Swipe Up</span></li>
                <li className="flex justify-between gap-2"><span>Slide / Fast-Fall</span><span className="text-amber-300 text-right">Swipe Down</span></li>
                <li className="flex justify-between gap-2"><span>On-Screen Buttons</span><span className="text-cyan-300 text-right">Optional in Settings</span></li>
              </ul>
            </div>
          </section>

          {/* Official Credits Block */}
          <section className="p-5 rounded-2xl bg-[#111730] border border-white/10 text-center space-y-1.5 text-sm">
            <p className="text-slate-400">Official Credit</p>
            <p className="font-display font-bold text-lg text-white">{OFFICIAL_CREDIT}</p>
            <p className="text-xs text-slate-400 pt-1">
              Original Game Design, 3D Procedural Graphics, UI/UX &amp; Procedural Audio
            </p>
            <p className="text-xs text-slate-500 pt-2">
              Built with React, TypeScript, Tailwind CSS, Three.js &amp; Web Audio API · Progress saved locally via localStorage.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
