/**
 * Pause Modal
 */

import React from 'react';
import { Play, Volume2, VolumeX, Menu, RotateCcw, X } from 'lucide-react';

interface PauseModalProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onResume: () => void;
  onRestart?: () => void;
  restartUnavailableMessage?: string;
  onQuitToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  soundEnabled,
  onToggleSound,
  onResume,
  onRestart,
  restartUnavailableMessage,
  onQuitToMenu,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 bg-black/80 backdrop-blur-md animate-in fade-in duration-200" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className="relative max-h-full w-full max-w-xs overflow-y-auto overscroll-contain rounded-3xl bg-slate-900 border border-slate-700 p-5 sm:p-6 text-white shadow-2xl flex flex-col items-center">
        <button
          onClick={onResume}
          className="absolute right-3 top-3 rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          aria-label="Close pause dialog"
        >
          <X className="w-5 h-5" />
        </button>
        <h3 className="text-2xl font-game font-extrabold text-amber-400 mb-4 tracking-wide">
          GAME PAUSED
        </h3>

        <div className="w-full space-y-2.5">
          <button
            onClick={onResume}
            className="w-full min-h-11 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-game font-black text-sm tracking-wide shadow-lg shadow-emerald-950/40 transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            RESUME BATTLE
          </button>

          <button
            onClick={onToggleSound}
            className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-game font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
            {soundEnabled ? 'SOUND: ON' : 'SOUND: MUTED'}
          </button>

          {onRestart ? (
            <button
              onClick={onRestart}
              className="w-full min-h-11 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-game font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" />
              RESTART MATCH
            </button>
          ) : restartUnavailableMessage ? (
            <p className="rounded-xl bg-slate-950/70 px-3 py-2 text-center text-xs text-slate-400">{restartUnavailableMessage}</p>
          ) : null}

          <button
            onClick={onQuitToMenu}
            className="w-full py-2 rounded-xl text-slate-400 hover:text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Menu className="w-3.5 h-3.5" />
            QUIT TO MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
};
