import { useState } from 'react';
import { ArrowLeft, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { OFFICIAL_CREDIT } from '../data/catalog';
import type { GameSettings, GraphicsQuality } from '../types/game';

interface SettingsScreenProps {
  settings: GameSettings;
  onBack: () => void;
  onUpdate: (next: Partial<GameSettings>) => void;
  onResetProgress: () => void;
}

const QUALITY_OPTIONS: Array<{ id: GraphicsQuality; title: string; note: string }> = [
  { id: 'low', title: 'Battery Saver', note: 'Fastest performance & cooler battery on phones' },
  { id: 'medium', title: 'Balanced', note: 'Crisp visuals tuned for most phones & laptops' },
  { id: 'high', title: 'High Quality', note: 'Full shadows, denser skyline & maximum DPR' },
];

export function SettingsScreen({
  settings,
  onBack,
  onUpdate,
  onResetProgress,
}: SettingsScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0b0f22]/96 animate-nd-in">
      <header className="flex items-center gap-3 pt-safe pb-3 px-safe sm:px-6 border-b border-white/10">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#131933] border border-white/10 hover:border-cyan-400/50 text-sm font-medium text-slate-200"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu
        </button>
        <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
          Settings
        </h2>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden neon-scroll">
        <div className="max-w-2xl mx-auto p-4 sm:p-6 pb-safe-lg flex flex-col gap-6">
          {/* Graphics Quality */}
          <section className="p-5 rounded-2xl bg-[#111730] border border-white/10">
            <h3 className="font-display font-bold text-base text-white mb-1">
              Graphics Quality
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Tune visual detail and shadows for smooth framerates on your device.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {QUALITY_OPTIONS.map((opt) => {
                const active = settings.graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => onUpdate({ graphicsQuality: opt.id })}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-cyan-400/18 border-cyan-400 text-white'
                        : 'bg-[#0b0f22] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <p className="font-display font-bold text-sm">{opt.title}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{opt.note}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Audio Controls */}
          <section className="p-5 rounded-2xl bg-[#111730] border border-white/10 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-white">Audio</h3>
                <p className="text-xs text-slate-400">Procedural synth soundtrack and effects</p>
              </div>
              <button
                onClick={() => onUpdate({ muted: !settings.muted })}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                  settings.muted
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                    : 'bg-cyan-400/18 border-cyan-400/50 text-cyan-200'
                }`}
              >
                {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {settings.muted ? 'Muted' : 'Sound On'}
              </button>
            </div>

            <SliderRow
              label="Master Volume"
              value={settings.masterVolume}
              onChange={(v) => onUpdate({ masterVolume: v, muted: false })}
            />
            <SliderRow
              label="Music Volume"
              value={settings.musicVolume}
              onChange={(v) => onUpdate({ musicVolume: v })}
            />
            <SliderRow
              label="Sound Effects"
              value={settings.sfxVolume}
              onChange={(v) => onUpdate({ sfxVolume: v })}
            />
          </section>

          {/* Gameplay & Mobile Controls */}
          <section className="p-5 rounded-2xl bg-[#111730] border border-white/10 flex flex-col gap-3">
            <h3 className="font-display font-bold text-base text-white mb-1">Gameplay &amp; Controls</h3>
            <ToggleRow
              label="On-Screen Touch Controls"
              description="Show optional Left, Right, Jump, and Slide buttons during runs. Swipe controls always stay active."
              checked={settings.showMobileControls}
              onChange={(v) => onUpdate({ showMobileControls: v })}
            />
            <ToggleRow
              label="Show Control Hints"
              description="Displays a subtle swipe/key guide at the start of a run."
              checked={settings.showTouchHint}
              onChange={(v) => onUpdate({ showTouchHint: v })}
            />
            <ToggleRow
              label="Camera Shake"
              description="Subtle impact feedback during crashes and boosts."
              checked={settings.cameraShake}
              onChange={(v) => onUpdate({ cameraShake: v })}
            />
            <ToggleRow
              label="Auto-Pause on Window Blur"
              description="Automatically pauses your run if you switch apps or tabs."
              checked={settings.autoPause}
              onChange={(v) => onUpdate({ autoPause: v })}
            />
          </section>

          {/* Reset Save */}
          <section className="p-5 rounded-2xl bg-[#111730] border border-rose-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-base text-white">Reset Saved Progress</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Clears coins, best score, unlocked characters, upgrades, and missions from this browser.
              </p>
            </div>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 text-rose-200 text-xs font-bold whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Data
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </section>

          {/* Subtle Developer Footer */}
          <footer className="text-center py-2 text-xs text-slate-400">
            {OFFICIAL_CREDIT}
          </footer>
        </div>
      </div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs text-slate-300">
        <span>{label}</span>
        <span className="font-mono tabular-nums text-cyan-300">{Math.round(value * 100)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-cyan-400 cursor-pointer"
      />
    </label>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div>
        <p className="text-sm font-medium text-slate-100">{label}</p>
        <p className="text-xs text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-13 h-8 rounded-full p-1 transition-colors shrink-0 ${
          checked ? 'bg-cyan-400' : 'bg-slate-700'
        }`}
      >
        <span
          className={`block w-6 h-6 rounded-full bg-slate-950 transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
