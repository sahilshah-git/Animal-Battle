/**
 * Simplified, Responsive Battle HUD Component
 * Places top bar (opponent territory + optional P2 controls), middle battlefield,
 * and bottom bar (player territory + 3-animal queue + clear Evolve button) in a
 * non-overlapping flex layout that adapts cleanly to mobile and desktop screens.
 */

import React from 'react';
import { BattleSimulation } from '../game/simulation';
import { ANIMAL_CATALOG, Team } from '../game/types';
import { AnimalPortrait } from './AnimalArtwork';
import { Pause, Zap, Sparkles } from 'lucide-react';

interface BattleHUDProps {
  simulation: BattleSimulation;
  selectedLane: number;
  controlledTeam?: Team;
  onLaunchOpponent?: () => void;
  onTriggerOpponentEvolution?: () => void;
  onLaunchNext: () => void;
  onTriggerRareEvolution: () => void;
  onPause: () => void;
  children?: React.ReactNode;
}

export const BattleHUD: React.FC<BattleHUDProps> = ({
  simulation,
  selectedLane,
  controlledTeam = 'PLAYER',
  onLaunchOpponent,
  onTriggerOpponentEvolution,
  onLaunchNext,
  onTriggerRareEvolution,
  onPause,
  children,
}) => {
  const opponentTeam: Team = controlledTeam === 'PLAYER' ? 'ENEMY' : 'PLAYER';
  const ownTerritoryRaw = controlledTeam === 'PLAYER' ? simulation.playerTerritory : simulation.enemyTerritory;
  const opponentTerritoryRaw = opponentTeam === 'PLAYER' ? simulation.playerTerritory : simulation.enemyTerritory;
  const ownTerritory = Math.max(0, Math.min(100, ownTerritoryRaw));
  const opponentTerritory = Math.max(0, Math.min(100, opponentTerritoryRaw));
  const ownEnergy = Math.floor(controlledTeam === 'PLAYER' ? simulation.playerEnergy : simulation.enemyEnergy);
  const opponentEnergy = Math.floor(opponentTeam === 'PLAYER' ? simulation.playerEnergy : simulation.enemyEnergy);
  const maxEnergy = simulation.maxEnergy;

  const ownRareMeter = controlledTeam === 'PLAYER' ? simulation.playerRareMeter : simulation.enemyRareMeter;
  const opponentRareMeter = opponentTeam === 'PLAYER' ? simulation.playerRareMeter : simulation.enemyRareMeter;
  const rareRatio = Math.max(0, Math.min(1, ownRareMeter / simulation.rareMeterMax));
  const opponentRareRatio = Math.max(0, Math.min(1, opponentRareMeter / simulation.rareMeterMax));
  const isRareReady = rareRatio >= 1.0;
  const isOpponentRareReady = opponentRareRatio >= 1.0;
  const nextRareId = simulation.nextRareId[controlledTeam];
  const opponentRareId = simulation.nextRareId[opponentTeam];
  const nextRareDef = ANIMAL_CATALOG[nextRareId];
  const opponentRareDef = ANIMAL_CATALOG[opponentRareId];

  const ownFaction = controlledTeam === 'PLAYER' ? simulation.playerFaction : simulation.enemyFaction;
  const opponentFaction = opponentTeam === 'PLAYER' ? simulation.playerFaction : simulation.enemyFaction;
  const enemyAvatarId = opponentFaction === 'COW' ? 'cow_normal' : 'sheep_normal';
  const playerAvatarId = ownFaction === 'SHEEP' ? 'sheep_normal' : 'cow_normal';

  const deploymentQueue = simulation.deploymentQueues[controlledTeam].slice(0, 3);
  const enemyDeploymentQueue = simulation.deploymentQueues[opponentTeam].slice(0, 3);

  const nextAnimalId = simulation.getNextDeployment(controlledTeam);
  const nextAnimalReady = nextAnimalId
    ? simulation.findAvailableDeploymentLane(controlledTeam, selectedLane, nextAnimalId) !== null
    : false;
  const nextOpponentId = simulation.getNextDeployment(opponentTeam);
  const nextOpponentReady = nextOpponentId
    ? simulation.findAvailableDeploymentLane(opponentTeam, selectedLane, nextOpponentId) !== null
    : false;

  const ownCooldowns = simulation.cooldowns[controlledTeam];
  const ownDeployCooldown = simulation.deployCooldowns[controlledTeam];
  const opponentCooldowns = simulation.cooldowns[opponentTeam];
  const opponentDeployCooldown = simulation.deployCooldowns[opponentTeam];

  const isLocalTwoPlayer = Boolean(onLaunchOpponent);

  return (
    <div className="flex flex-col w-full h-full min-h-0 gap-1 sm:gap-1.5 battle-hud-safe-area select-none">
      {/* === TOP CLUSTER: OPPONENT TERRITORY, PAUSE & OPTIONAL P2 CONTROLS === */}
      <div className="shrink-0 w-full max-w-md mx-auto space-y-0.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-amber-950/90 backdrop-blur-md px-2 py-0.5 rounded-xl border border-amber-700/80 shadow-md">
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-amber-200 to-amber-500 p-0.5 border border-amber-300 shadow shrink-0 flex items-center justify-center overflow-hidden">
              <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center">
                <AnimalPortrait animalId={enemyAvatarId} size={22} animateIdle={false} />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-game font-bold leading-none mb-0.5">
                <span className="text-amber-100 uppercase tracking-wide drop-shadow">
                  {isLocalTwoPlayer ? 'Player 2 Territory' : 'Opponent Territory'}
                </span>
                <span className="font-num text-rose-300 font-extrabold">
                  {Math.ceil(opponentTerritory)}%
                </span>
              </div>

              <div className="w-full h-2 bg-slate-950/90 rounded-full overflow-hidden p-0.5 border border-amber-900/90 shadow-inner">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 rounded-full transition-all duration-150 relative"
                  style={{ width: `${opponentTerritory}%` }}
                >
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-white/30 rounded-full" />
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={onPause}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-b from-sky-700 to-slate-900 hover:from-sky-600 hover:to-slate-800 border border-sky-400/70 text-white flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer shrink-0"
            title="Pause Match"
          >
            <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-white" />
          </button>
        </div>

        {/* Player 2 Compact Control Bar (Only in 2-Player Local Mode) */}
        {isLocalTwoPlayer && (
          <div className="w-fit max-w-full mx-auto bg-gradient-to-b from-rose-950/95 to-slate-950/95 px-2 py-1 rounded-full border-2 border-rose-500/60 shadow-lg flex items-center gap-1.5 sm:gap-2">
            {/* P2 Energy */}
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-b from-rose-500 via-red-600 to-rose-950 flex flex-col items-center justify-center text-white shadow border-2 border-amber-300 shrink-0">
              <Zap className="w-2.5 h-2.5 text-amber-300 fill-amber-300" />
              <span className="font-num text-[9px] font-extrabold leading-none">
                {opponentEnergy}
              </span>
            </div>

            {/* P2 3-Animal Circular Queue */}
            <div className="flex items-center justify-center gap-1.5 sm:gap-2">
              {enemyDeploymentQueue.map((defId, index) => {
                const def = ANIMAL_CATALOG[defId];
                if (!def) return null;
                const cd = opponentCooldowns[defId] || 0;
                const launchGap = opponentDeployCooldown;
                const hasEnergy = opponentEnergy >= def.cost;
                const isNext = index === 0;
                const canLaunch = isNext && nextOpponentReady;
                return (
                  <button
                    key={`${opponentTeam}-${defId}-${index}`}
                    type="button"
                    onClick={onLaunchOpponent}
                    disabled={!canLaunch}
                    title={isNext ? `P2 Next: ${def.name}` : `P2 Upcoming: ${def.name}`}
                    className={`relative flex items-center justify-center rounded-full border-2 transition-all shrink-0 ${
                      isNext ? 'w-10 h-10 sm:w-11 sm:h-11' : 'w-8 h-8 sm:w-9 sm:h-9'
                    } ${
                      canLaunch
                        ? 'border-amber-200 ring-2 ring-amber-300/70 bg-gradient-to-b from-rose-700 to-slate-900 cursor-pointer hover:brightness-110 active:scale-95 animate-pulse-glow'
                        : isNext
                        ? 'border-amber-500/60 bg-rose-950/80 cursor-default opacity-85'
                        : 'border-rose-800/70 bg-slate-900/90 cursor-default opacity-65'
                    }`}
                  >
                    <AnimalPortrait animalId={defId} size={isNext ? 26 : 20} animateIdle={false} />
                    <span
                      className={`absolute -bottom-1.5 px-1 rounded-full font-num text-[7px] sm:text-[8px] font-extrabold leading-tight border border-slate-900 ${
                        hasEnergy ? 'bg-slate-950 text-amber-300' : 'bg-rose-950 text-rose-300'
                      }`}
                    >
                      ⚡{def.cost}
                    </span>
                    {isNext && !canLaunch && (
                      <span className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center rounded-full bg-slate-950/65 font-num text-[8px] font-extrabold text-rose-100">
                        {cd > 0 ? `${cd.toFixed(1)}s` : launchGap > 0 ? 'WAIT' : !hasEnergy ? 'LOW' : 'FULL'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* P2 Evolve Button */}
            {onTriggerOpponentEvolution && opponentRareId && (
              <button
                type="button"
                onClick={onTriggerOpponentEvolution}
                disabled={!isOpponentRareReady}
                title={
                  isOpponentRareReady
                    ? `Player 2: Evolve into ${opponentRareDef?.name}!`
                    : `Player 2 Evolve: ${Math.floor(opponentRareRatio * 100)}%`
                }
                className={`relative flex flex-col items-center justify-center px-2.5 py-0.5 rounded-full border-2 transition-all shrink-0 h-9 sm:h-10 min-w-[62px] sm:min-w-[70px] overflow-hidden ${
                  isOpponentRareReady
                    ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-slate-950 border-yellow-100 shadow-md shadow-amber-500/40 animate-pulse-glow cursor-pointer active:scale-95'
                    : 'bg-slate-900/90 border-amber-500/40 text-amber-200 cursor-not-allowed'
                }`}
              >
                {!isOpponentRareReady && (
                  <div
                    className="absolute inset-y-0 left-0 bg-amber-500/20 transition-all duration-150"
                    style={{ width: `${Math.floor(opponentRareRatio * 100)}%` }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-game font-extrabold uppercase tracking-tight leading-none">
                  <Sparkles className="w-2.5 h-2.5" />
                  {isOpponentRareReady ? 'EVOLVE!' : 'EVOLVE'}
                </span>
                <span className={`relative z-10 font-num text-[8px] sm:text-[9px] font-extrabold leading-tight ${isOpponentRareReady ? 'text-slate-950' : 'text-amber-300'}`}>
                  {isOpponentRareReady ? 'TAP' : `${Math.floor(opponentRareRatio * 100)}%`}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* === MIDDLE: FIT-TO-SCREEN BATTLEGROUND FIELD === */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
        {children}
      </div>

      {/* === BOTTOM CLUSTER: PLAYER TERRITORY & 3-ANIMAL DEPLOYMENT DECK === */}
      <div className="shrink-0 w-full max-w-md mx-auto space-y-0.5">
        {/* Player Territory Bar */}
        <div className={`flex items-center gap-1.5 backdrop-blur-md px-2 py-0.5 rounded-xl border shadow-md ${controlledTeam === 'PLAYER' ? 'bg-slate-950/90 border-sky-500/70' : 'bg-rose-950/90 border-rose-500/70'}`}>
          <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full p-0.5 border shadow shrink-0 flex items-center justify-center overflow-hidden ${controlledTeam === 'PLAYER' ? 'bg-gradient-to-b from-sky-300 to-blue-600 border-sky-200' : 'bg-gradient-to-b from-rose-300 to-red-700 border-rose-200'}`}>
            <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center">
              <AnimalPortrait animalId={playerAvatarId} size={22} animateIdle={false} />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-game font-bold leading-none mb-0.5">
              <span className="text-sky-100 uppercase tracking-wide drop-shadow">
                {isLocalTwoPlayer ? 'Player 1 Territory' : 'Your Territory'}
              </span>
              <span className={`font-num font-extrabold ${controlledTeam === 'PLAYER' ? 'text-sky-300' : 'text-rose-300'}`}>
                {Math.ceil(ownTerritory)}%
              </span>
            </div>

            <div className="w-full h-2 bg-slate-950/90 rounded-full overflow-hidden p-0.5 border border-slate-800 shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-500 rounded-full transition-all duration-150 relative"
                style={{ width: `${ownTerritory}%` }}
              >
                <div className="absolute inset-x-0 top-0 h-0.5 bg-white/35 rounded-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Deployment Tray: Energy Orb + Circular 3-Animal Queue + Clear Evolve Button */}
        <div className="w-fit max-w-full mx-auto bg-gradient-to-b from-emerald-950/95 via-slate-950/95 to-slate-950 px-2 py-1 rounded-full border-2 border-emerald-600/70 shadow-2xl flex items-center gap-1.5 sm:gap-2">
          {/* Energy Orb Readout */}
          <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-b from-sky-500 via-blue-600 to-indigo-900 flex flex-col items-center justify-center text-white shadow-lg border-2 border-amber-300 shrink-0" title={`Energy: ${ownEnergy}/${maxEnergy}`}>
            <Zap className="w-3 h-3 text-amber-300 fill-amber-300 drop-shadow" />
            <span className="font-num text-[10px] sm:text-xs font-extrabold leading-none">
              {ownEnergy}
            </span>
          </div>

          {/* Circular 3-Animal Launch Queue */}
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
            {deploymentQueue.map((defId, index) => {
              const def = ANIMAL_CATALOG[defId];
              if (!def) return null;

              const cd = ownCooldowns[defId] || 0;
              const launchGap = ownDeployCooldown;
              const hasEnergy = ownEnergy >= def.cost;
              const isNext = index === 0;
              const canLaunch = isNext && nextAnimalReady;
              const borderClass = canLaunch
                ? 'border-amber-200 ring-2 ring-amber-300/80 shadow-lg shadow-amber-400/35 bg-gradient-to-b from-emerald-700 to-slate-900 animate-pulse-glow'
                : isNext
                ? 'border-amber-500/70 bg-gradient-to-b from-amber-950/80 to-slate-900'
                : 'border-emerald-700/60 bg-gradient-to-b from-slate-900 to-slate-950';

              return (
                <button
                  key={`${controlledTeam}-${defId}-${index}`}
                  onClick={onLaunchNext}
                  disabled={!canLaunch}
                  title={isNext
                    ? `Next: ${def.name}${canLaunch ? ' — tap to launch in lane ' + (selectedLane + 1) : ''}`
                    : `Upcoming: ${def.name}`}
                  className={`relative flex items-center justify-center rounded-full border-2 transition-all shrink-0 ${
                    isNext ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-10 h-10 sm:w-11 sm:h-11'
                  } ${borderClass} ${
                    canLaunch ? 'cursor-pointer hover:brightness-125 active:scale-95' : 'cursor-default opacity-75 saturate-75'
                  }`}
                >
                  <AnimalPortrait animalId={defId} size={isNext ? 34 : 26} animateIdle={false} />
                  <span
                    className={`absolute -bottom-1.5 px-1.5 rounded-full font-num text-[8px] sm:text-[9px] font-extrabold leading-tight border border-slate-900 inline-flex items-center gap-0.5 ${
                      hasEnergy ? 'bg-slate-950 text-amber-300' : 'bg-rose-950 text-rose-300'
                    }`}
                  >
                    <Zap className="w-2 h-2 fill-current" />
                    {def.cost}
                  </span>
                  {isNext && !canLaunch && (
                    <span className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center rounded-full bg-slate-950/60 font-num text-[8px] sm:text-[9px] font-extrabold text-sky-100">
                      {cd > 0 ? `${cd.toFixed(1)}s` : launchGap > 0 ? 'WAIT' : !hasEnergy ? 'LOW' : 'FULL'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Clear Evolve Button */}
          <button
            onClick={onTriggerRareEvolution}
            disabled={!isRareReady}
            className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 rounded-full border-2 transition-all shrink-0 h-11 sm:h-12 overflow-hidden ${
              isRareReady
                ? 'bg-gradient-to-b from-amber-300 via-yellow-500 to-amber-700 text-slate-950 border-yellow-100 shadow-lg shadow-amber-500/50 animate-pulse-glow cursor-pointer active:scale-95'
                : 'bg-slate-900/95 border-amber-500/45 text-amber-200 cursor-not-allowed'
            }`}
            title={
              isRareReady
                ? `Tap to Evolve into ${nextRareDef?.name}!`
                : `Evolve charging: ${Math.floor(rareRatio * 100)}%`
            }
          >
            {!isRareReady && (
              <div
                className="absolute inset-y-0 left-0 bg-amber-500/20 transition-all duration-150"
                style={{ width: `${Math.floor(rareRatio * 100)}%` }}
              />
            )}
            <div className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-950/40 flex items-center justify-center shrink-0">
              <AnimalPortrait animalId={nextRareId} size={26} animateIdle={false} />
            </div>
            <div className="relative z-10 flex flex-col items-start leading-none">
              <span
                className={`inline-flex items-center gap-0.5 text-[8px] sm:text-[9px] font-game font-extrabold uppercase tracking-tight ${
                  isRareReady ? 'text-slate-950' : 'text-amber-300'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" />
                {isRareReady ? 'EVOLVE!' : 'EVOLVE'}
              </span>
              <span
                className={`font-num text-[9px] sm:text-[10px] font-extrabold mt-0.5 ${
                  isRareReady ? 'text-slate-950' : 'text-amber-200'
                }`}
              >
                {isRareReady ? 'READY!' : `${Math.floor(rareRatio * 100)}%`}
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
