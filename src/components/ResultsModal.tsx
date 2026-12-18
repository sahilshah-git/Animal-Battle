/**
 * Illustrated Victory & Defeat Results Modal
 * Displays celebrating or regrouping 3D-shaded animal characters, coin rewards, and match stats.
 */

import React from 'react';
import { Faction, MatchStats } from '../game/types';
import { AnimalPortrait } from './AnimalArtwork';
import { Trophy, Coins, Sparkles, RefreshCw, Menu, X } from 'lucide-react';

interface ResultsModalProps {
  stats: MatchStats | null;
  playerFaction?: Faction;
  opponentFaction?: Faction;
  onPlayAgain: () => void;
  onOpenCollection: () => void;
  onMainMenu: () => void;
}

export const ResultsModal: React.FC<ResultsModalProps> = ({
  stats,
  playerFaction = 'SHEEP',
  opponentFaction = playerFaction === 'SHEEP' ? 'COW' : 'SHEEP',
  onPlayAgain,
  onOpenCollection,
  onMainMenu,
}) => {
  if (!stats) return null;

  const isWon = stats.winner === 'PLAYER';
  const heroId =
    playerFaction === 'SHEEP'
      ? isWon
        ? 'sheep_golden'
        : 'sheep_normal'
      : isWon
      ? 'cow_thunder_bull'
      : 'cow_normal';
  const sidekickId =
    playerFaction === 'SHEEP' ? 'sheep_alpha' : 'cow_alpha_bull';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 px-3 py-4 backdrop-blur-md animate-in fade-in duration-200" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))', paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
      <div
        style={{ maxHeight: 'calc(100dvh - max(2rem, env(safe-area-inset-top) + env(safe-area-inset-bottom)))' }}
        className={`relative w-full max-w-sm overflow-y-auto overscroll-contain rounded-3xl p-4 sm:p-6 text-white shadow-2xl flex flex-col items-center border-2 ${
          isWon
            ? 'bg-gradient-to-b from-emerald-950 via-slate-900 to-slate-950 border-amber-400/90 shadow-[0_0_50px_rgba(245,158,11,0.35)]'
            : 'bg-gradient-to-b from-rose-950 via-slate-900 to-slate-950 border-rose-500/70'
        }`}
      >
        <button
          onClick={onMainMenu}
          className="absolute right-3 top-3 rounded-xl p-2 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer z-20"
          aria-label="Close results dialog"
        >
          <X className="w-5 h-5" />
        </button>
        {/* Illustrated Character Showcase Header */}
        <div className="my-1 flex flex-col items-center">
          <div className="relative flex items-end justify-center -space-x-3 mb-2">
            <div className={isWon ? 'animate-bounce' : 'opacity-80'}>
              <AnimalPortrait animalId={sidekickId} size={64} />
            </div>
            <div className={isWon ? 'scale-110 z-10' : 'z-10 grayscale-[30%]'}>
              <AnimalPortrait animalId={heroId} size={92} />
            </div>
            {isWon && (
              <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg border-2 border-yellow-100 z-20 -ml-2 mb-1">
                <Trophy className="w-4 h-4" />
              </div>
            )}
          </div>

          <h2
            className={`text-4xl font-game font-extrabold tracking-wide drop-shadow-md ${
              isWon ? 'text-amber-300' : 'text-rose-400'
            }`}
          >
            {isWon ? 'VICTORY!' : 'DEFEAT!'}
          </h2>

          <p className="text-xs text-slate-300 mt-1 text-center">
            {isWon
              ? 'Enemy territory reduced to 0%! Your herd claims the pasture!'
              : 'Your territory line fell. Upgrade your animals and push back!'}
          </p>
          <p className="mt-2 text-[11px] font-bold text-slate-200">
            Winner: {isWon ? (playerFaction === 'SHEEP' ? 'Sheep' : 'Cow') : (opponentFaction === 'SHEEP' ? 'Sheep' : 'Cow')} side
            <span className="mx-1 text-slate-500">·</span>
            Opponent: {opponentFaction === 'SHEEP' ? 'Sheep' : 'Cow'}
          </p>
        </div>

        <div className="my-2 grid w-full grid-cols-2 gap-2 text-center">
          <div className="rounded-xl border border-sky-800/70 bg-slate-950/80 p-2">
            <span className="text-[9px] font-bold uppercase text-slate-400">Your Territory</span>
            <div className="font-num text-sm font-extrabold text-sky-300">{Math.max(0, stats.playerTerritoryLeft)}%</div>
          </div>
          <div className="rounded-xl border border-rose-800/70 bg-slate-950/80 p-2">
            <span className="text-[9px] font-bold uppercase text-slate-400">Opponent Territory</span>
            <div className="font-num text-sm font-extrabold text-rose-300">{Math.max(0, stats.enemyTerritoryLeft)}%</div>
          </div>
        </div>

        {/* Rewards Box */}
        <div className="w-full my-4 p-3.5 rounded-2xl bg-slate-950/85 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-400/30">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                Battle Reward
              </span>
              <div className="font-num text-xl font-extrabold text-amber-300">
                +{stats.coinsEarned} Coins
              </div>
            </div>
          </div>
          <span
            className={`text-xs px-2.5 py-1 rounded-xl font-game font-bold ${
              isWon
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
            }`}
          >
            {isWon ? 'STAGE CLEARED' : 'BONUS'}
          </span>
        </div>

        {/* Match Statistics */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 text-center">
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Time</span>
            <div className="font-num text-sm font-extrabold text-slate-100">
              {stats.durationSec}s
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Deployed</span>
            <div className="font-num text-sm font-extrabold text-sky-300">
              {stats.unitsDeployed}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Defeated</span>
            <div className="font-num text-sm font-extrabold text-rose-300">{stats.unitsDefeated}</div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Evolutions</span>
            <div className="font-num text-sm font-extrabold text-amber-300">
              {stats.evolutionsTriggered}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full space-y-2">
          <button
            onClick={onPlayAgain}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-game font-black text-base shadow-lg shadow-emerald-900/40 transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {isWon ? 'CONTINUE / NEXT STAGE' : 'RETRY BATTLE'}
          </button>

          <button
            onClick={onOpenCollection}
            className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-game font-bold text-xs tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer border border-slate-700"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            UPGRADE ANIMALS & EVOLUTION TREE
          </button>

          <button
            onClick={onMainMenu}
            className="w-full py-2 rounded-xl text-slate-400 hover:text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Menu className="w-3.5 h-3.5" />
            RETURN TO MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
};
