/**
 * Evolution Cutscene Modal
 * Features real 3D-shaded AnimalPortrait artwork on a glowing magical rune pedestal,
 * stat increases, and unlocked ability banner.
 */

import React from 'react';
import { EvolutionSummary } from '../game/types';
import { AnimalPortrait } from './AnimalArtwork';
import { Sparkles, Shield, Swords, Heart, Zap, X } from 'lucide-react';

interface EvolutionModalProps {
  summary: EvolutionSummary | null;
  onClose: () => void;
}

export const EvolutionModal: React.FC<EvolutionModalProps> = ({ summary, onClose }) => {
  if (!summary) return null;

  const isThunderOrIce =
    summary.newDef.hasAura === 'thunder' || summary.newDef.hasAura === 'ice';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 bg-black/80 backdrop-blur-md animate-in fade-in duration-200" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className="relative max-h-full w-full max-w-sm overflow-y-auto overscroll-contain rounded-3xl bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950 p-4 sm:p-6 text-white border-2 border-amber-400/90 shadow-[0_0_60px_rgba(234,179,8,0.55)] flex flex-col items-center">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 rounded-xl p-2 text-amber-200/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          aria-label="Close evolution dialog"
        >
          <X className="w-5 h-5" />
        </button>
        {/* Top Header */}
        <div className="text-center mb-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 font-game font-bold text-xs uppercase tracking-wider mb-1 border border-amber-400/40">
            <Sparkles className="w-3.5 h-3.5" />
            Legendary Transformation
          </div>
          <h2 className="text-3xl font-game font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 drop-shadow-md">
            EVOLUTION!
          </h2>
          <p className="text-sm font-semibold text-amber-100 mt-0.5">
            {summary.oldName} <span className="text-amber-400">→</span> {summary.newName}
          </p>
        </div>

        {/* Hero Character Pedestal with Magical Rune Ring */}
        <div className="relative w-44 h-40 my-2 flex flex-col items-center justify-center">
          <div
            className={`absolute inset-2 rounded-full blur-xl opacity-65 ${
              isThunderOrIce ? 'bg-sky-500/40' : 'bg-amber-400/45'
            }`}
          />

          <div className="relative z-10">
            <AnimalPortrait animalId={summary.newDef.id} size={126} />
          </div>

          {/* Glowing Pedestal Disc */}
          <div className="w-36 h-7 -mt-4 rounded-full bg-gradient-to-r from-fuchsia-600/60 via-amber-300/80 to-fuchsia-600/60 border-2 border-amber-200 shadow-[0_0_25px_rgba(250,204,21,0.8)]" />
        </div>

        {/* Stat Increases Matrix */}
        <div className="w-full grid grid-cols-2 gap-2 my-3 p-3 rounded-2xl bg-slate-950/85 border border-slate-800">
          <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-900/90 rounded-xl">
            <Heart className="w-4 h-4 text-rose-500 shrink-0" />
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 uppercase">Health</span>
              <span className="font-num text-sm font-extrabold text-emerald-400">
                +{summary.hpDiff > 0 ? summary.hpDiff : summary.newDef.maxHp}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-900/90 rounded-xl">
            <Swords className="w-4 h-4 text-amber-500 shrink-0" />
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 uppercase">Attack</span>
              <span className="font-num text-sm font-extrabold text-amber-300">
                +{summary.atkDiff > 0 ? summary.atkDiff : summary.newDef.attack}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-900/90 rounded-xl">
            <Shield className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 uppercase">Defense</span>
              <span className="font-num text-sm font-extrabold text-sky-300">
                +{summary.defDiff > 0 ? summary.defDiff : summary.newDef.defense}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-900/90 rounded-xl">
            <Zap className="w-4 h-4 text-cyan-400 shrink-0" />
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 uppercase">Speed</span>
              <span className="font-num text-sm font-extrabold text-cyan-300">
                +{summary.spdDiff > 0 ? summary.spdDiff : summary.newDef.speed}
              </span>
            </div>
          </div>
        </div>

        {/* Unlocked Special Ability Box */}
        <div className="w-full p-3 mb-4 rounded-2xl bg-amber-950/50 border border-amber-400/50 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-400/20 text-amber-300 shrink-0 border border-amber-400/40">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-amber-300 font-game">
              Unlocked: {summary.abilityName}
            </div>
            <p className="text-[11px] text-slate-200 leading-tight mt-0.5">
              {summary.abilityDesc}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onClose}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-game font-black text-base tracking-wide shadow-lg shadow-amber-500/30 transition-transform active:scale-95 cursor-pointer"
        >
          UNLEASH IN BATTLE!
        </button>
      </div>
    </div>
  );
};
