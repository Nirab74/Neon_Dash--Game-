import {
  Coins,
  Info,
  Maximize2,
  Minimize2,
  Play,
  Settings,
  ShoppingBag,
  Target,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  GAME_TAGLINE,
  GAME_TITLE,
  OFFICIAL_CREDIT,
  getCharacterById,
} from '../data/catalog';
import type { SaveData, ScreenId } from '../types/game';
import { NeonSignature } from './NeonSignature';

interface MainMenuProps {
  save: SaveData;
  claimableMissionsCount: number;
  canFullscreen: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onPlay: () => void;
  onNavigate: (screen: ScreenId) => void;
  onToggleMute: () => void;
}

export function MainMenu({
  save,
  claimableMissionsCount,
  canFullscreen,
  isFullscreen,
  onToggleFullscreen,
  onPlay,
  onNavigate,
  onToggleMute,
}: MainMenuProps) {
  const activeChar = getCharacterById(save.selectedCharacter);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pt-safe pb-safe px-safe sm:p-6 pointer-events-none">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-4 pointer-events-auto">
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-[#0e152b]/90 border border-white/10 flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono font-bold text-sm text-amber-300 tabular-nums">
              {save.coins.toLocaleString()}
            </span>
          </div>
          <div className="hidden sm:flex px-3.5 py-2 rounded-xl bg-[#0e152b]/90 border border-white/10 items-center gap-2">
            <Trophy className="w-4 h-4 text-cyan-400" />
            <span className="text-xs text-slate-400">Best</span>
            <span className="font-mono font-bold text-sm text-white tabular-nums">
              {save.bestScore.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canFullscreen && (
            <button
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="w-11 h-11 rounded-xl bg-[#0e152b]/90 border border-white/10 hover:border-cyan-400/50 flex items-center justify-center text-slate-200 hover:text-cyan-300 transition-colors"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
          )}
          <button
            onClick={onToggleMute}
            aria-label={save.settings.muted ? 'Unmute audio' : 'Mute audio'}
            className="w-11 h-11 rounded-xl bg-[#0e152b]/90 border border-white/10 hover:border-cyan-400/50 flex items-center justify-center text-slate-200 hover:text-cyan-300 transition-colors"
          >
            {save.settings.muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            onClick={() => onNavigate('settings')}
            aria-label="Settings"
            className="w-11 h-11 rounded-xl bg-[#0e152b]/90 border border-white/10 hover:border-cyan-400/50 flex items-center justify-center text-slate-200 hover:text-cyan-300 transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Center Hero Title (keeps lower center open so runner is visible) */}
      <div className="flex flex-col items-center text-center mt-1 sm:mt-0 px-2 animate-nd-in pointer-events-none">
        <NeonSignature size="sm" className="mb-1.5 sm:mb-2" />
        <h1 className="font-display font-extrabold text-4xl min-[400px]:text-5xl sm:text-7xl tracking-[0.1em] text-white title-glow leading-none">
          {GAME_TITLE}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-amber-300 font-medium tracking-wide">
          {GAME_TAGLINE}
          <span className="hidden sm:inline mx-2 text-slate-500">·</span>
          <span className="block sm:inline text-slate-200 mt-0.5 sm:mt-0">{OFFICIAL_CREDIT}</span>
        </p>
        <p className="mt-1 sm:mt-1.5 text-xs text-cyan-200/80">
          Active Runner: <span className="font-semibold text-white">{activeChar.name}</span>
          {activeChar.isCreatorEdition && (
            <span className="text-amber-300"> · Creator Edition</span>
          )}
        </p>
      </div>

      {/* Bottom Action Dock */}
      <div className="flex flex-col items-center gap-2.5 sm:gap-3 pointer-events-auto pb-1 sm:pb-3">
        <button
          onClick={onPlay}
          className="inline-flex items-center justify-center gap-3 min-h-[52px] px-11 sm:px-12 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-cyan-400 via-cyan-300 to-amber-300 hover:brightness-110 text-slate-950 font-display font-extrabold text-lg sm:text-xl tracking-wider shadow-[0_0_32px_rgba(34,211,238,0.45)] transition-transform duration-150 active:scale-95 whitespace-nowrap"
        >
          <Play className="w-6 h-6 fill-slate-950" />
          Play
        </button>

        <nav
          aria-label="Game menu"
          className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 max-w-3xl"
        >
          <MenuActionButton icon={User} label="Characters" onClick={() => onNavigate('characters')} />
          <MenuActionButton icon={ShoppingBag} label="Shop" onClick={() => onNavigate('shop')} />
          <MenuActionButton
            icon={Target}
            label="Missions"
            badge={claimableMissionsCount > 0 ? claimableMissionsCount : undefined}
            onClick={() => onNavigate('missions')}
          />
          <MenuActionButton icon={Settings} label="Settings" onClick={() => onNavigate('settings')} />
          <MenuActionButton icon={Info} label="About the Developer" onClick={() => onNavigate('about')} />
        </nav>

        <p className="text-[11px] sm:text-xs text-slate-300/80 text-center">
          {OFFICIAL_CREDIT}
        </p>
      </div>
    </div>
  );
}

interface MenuActionButtonProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badge?: number;
  onClick: () => void;
}

function MenuActionButton({ icon: Icon, label, badge, onClick }: MenuActionButtonProps) {
  return (
    <button
      onClick={onClick}
      className="relative inline-flex items-center gap-2 min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#0e152b]/92 border border-white/12 hover:border-cyan-400/60 hover:bg-[#172140] text-slate-100 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
    >
      <Icon className="w-4 h-4 text-cyan-300" />
      <span>{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="ml-0.5 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-mono text-[10px] font-bold leading-none tabular-nums">
          {badge}
        </span>
      )}
    </button>
  );
}
