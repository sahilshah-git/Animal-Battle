/**
 * Polished Casual-Game Battle HUD Component
 * Uses actual 3D-shaded AnimalPortrait artwork, glossy territory meters,
 * clear disabled states, and animated Next Rare transformation slot.
 */

import React from 'react';
import { BattleSimulation } from '../game/simulation';
import { ANIMAL_CATALOG, Team } from '../game/types';
import { AnimalPortrait, BATTLE_CHARACTER_SPRITES } from './AnimalArtwork';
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
}) => {
  const opponentTeam: Team = controlledTeam === 'PLAYER' ? 'ENEMY' : 'PLAYER';
  const ownTerritoryRaw = controlledTeam === 'PLAYER' ? simulation.playerTerritory : simulation.enemyTerritory;
  const opponentTerritoryRaw = opponentTeam === 'PLAYER' ? simulation.playerTerritory : simulation.enemyTerritory;
  const ownTerritory = Math.max(0, Math.min(100, ownTerritoryRaw));
  const opponentTerritory = Math.max(0, Math.min(100, opponentTerritoryRaw));
  const ownEnergy = Math.floor(controlledTeam === 'PLAYER' ? simulation.playerEnergy : simulation.enemyEnergy);
  const maxEnergy = simulation.maxEnergy;

  const ownRareMeter = controlledTeam === 'PLAYER' ? simulation.playerRareMeter : simulation.enemyRareMeter;
  const opponentRareMeter = opponentTeam === 'PLAYER' ? simulation.playerRareMeter : simulation.enemyRareMeter;
  const rareRatio = ownRareMeter / simulation.rareMeterMax;
  const opponentRareRatio = opponentRareMeter / simulation.rareMeterMax;
  const isRareReady = rareRatio >= 1.0;
  const isOpponentRareReady = opponentRareRatio >= 1.0;
  const nextRareId = simulation.nextRareId[controlledTeam];
  const opponentRareId = simulation.nextRareId[opponentTeam];
  const nextRareDef = ANIMAL_CATALOG[nextRareId];

  const ownFaction = controlledTeam === 'PLAYER' ? simulation.playerFaction : simulation.enemyFaction;
  const opponentFaction = opponentTeam === 'PLAYER' ? simulation.playerFaction : simulation.enemyFaction;
  const enemyAvatarId = opponentFaction === 'COW' ? 'cow_normal' : 'sheep_normal';
  const playerAvatarId = ownFaction === 'SHEEP' ? 'sheep_normal' : 'cow_normal';
  const deploymentQueue = simulation.deploymentQueues[controlledTeam];
  const enemyDeploymentQueue = simulation.deploymentQueues[opponentTeam];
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

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 select-none z-20">
      {/* === TOP CLUSTER: ENEMY TERRITORY METER & PAUSE === */}
      <div className="pointer-events-auto flex items-center justify-between gap-2.5 max-w-lg mx-auto w-full">
        <div className="flex-1 flex items-center gap-2.5 bg-amber-950/90 backdrop-blur-md px-3 py-1.5 rounded-2xl border-2 border-amber-700/80 shadow-xl">
          {/* Illustrated Enemy Portrait Medallion */}
          <div className="w-12 h-12 rounded-full bg-gradient-to-b from-amber-200 to-amber-500 p-0.5 border-2 border-amber-300 shadow-md shrink-0 flex items-center justify-center overflow-hidden">
            <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center">
              <AnimalPortrait animalId={enemyAvatarId} size={42} animateIdle={false} />
            </div>
          </div>

          {/* Enemy Territory Progress Bar */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs font-game font-bold mb-1">
              <span className="text-amber-100 uppercase tracking-wide text-[11px] drop-shadow">
                Opponent Territory
              </span>
              <span className="font-num text-rose-300 font-extrabold text-xs">
                {Math.ceil(opponentTerritory)}%
              </span>
            </div>

            <div className="w-full h-4 bg-slate-950/90 rounded-full overflow-hidden p-0.5 border border-amber-900/90 shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 rounded-full transition-all duration-150 relative"
                style={{ width: `${opponentTerritory}%` }}
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-white/30 rounded-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Pause Button */}
        <button
          onClick={onPause}
          className="w-12 h-12 rounded-2xl bg-gradient-to-b from-sky-700 to-slate-900 hover:from-sky-600 hover:to-slate-800 border-2 border-sky-400/70 text-white flex items-center justify-center shadow-xl transition-transform active:scale-95 cursor-pointer shrink-0"
          title="Pause Match"
        >
          <Pause className="w-5 h-5 fill-white" />
        </button>
      </div>

      {/* Side queues show both upcoming launch sequences without replacing the
          existing bottom deployment tray or changing its launch controls. */}
      <SideDeploymentQueue
        team={opponentTeam}
        queue={enemyDeploymentQueue}
        canLaunch={nextOpponentReady}
        energy={opponentTeam === 'PLAYER' ? simulation.playerEnergy : simulation.enemyEnergy}
        onLaunch={onLaunchOpponent}
        isControlled={false}
        label={onLaunchOpponent ? 'PLAYER 2' : 'OPPONENT'}
        rareId={opponentRareId}
        rareRatio={opponentRareRatio}
        rareReady={isOpponentRareReady}
        onTriggerRare={onTriggerOpponentEvolution}
      />
      <SideDeploymentQueue
        team={controlledTeam}
        queue={deploymentQueue}
        canLaunch={nextAnimalReady}
        energy={ownEnergy}
        onLaunch={onLaunchNext}
        isControlled
        label="YOU"
      />

      {/* === BOTTOM CLUSTER: PLAYER TERRITORY & DEPLOYMENT DECK === */}
      <div className="pointer-events-auto max-w-lg mx-auto w-full space-y-2">
        {/* Player Territory Bar */}
        <div className={`flex items-center gap-2.5 backdrop-blur-md px-3 py-1.5 rounded-2xl border-2 shadow-xl ${controlledTeam === 'PLAYER' ? 'bg-slate-950/90 border-sky-500/70' : 'bg-rose-950/90 border-rose-500/70'}`}>
          {/* Illustrated Player Portrait Medallion */}
          <div className={`w-12 h-12 rounded-full p-0.5 border-2 shadow-md shrink-0 flex items-center justify-center overflow-hidden ${controlledTeam === 'PLAYER' ? 'bg-gradient-to-b from-sky-300 to-blue-600 border-sky-200' : 'bg-gradient-to-b from-rose-300 to-red-700 border-rose-200'}`}>
            <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center">
              <AnimalPortrait animalId={playerAvatarId} size={42} animateIdle={false} />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs font-game font-bold mb-1">
              <span className="text-sky-100 uppercase tracking-wide text-[11px] drop-shadow">
                Your Territory
              </span>
              <span className={`font-num font-extrabold text-xs ${controlledTeam === 'PLAYER' ? 'text-sky-300' : 'text-rose-300'}`}>
                {Math.ceil(ownTerritory)}%
              </span>
            </div>

            <div className="w-full h-4 bg-slate-950/90 rounded-full overflow-hidden p-0.5 border border-slate-800 shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-500 rounded-full transition-all duration-150 relative"
                style={{ width: `${ownTerritory}%` }}
              >
                <div className="absolute inset-x-0 top-0 h-1.5 bg-white/35 rounded-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Deployment Tray: Energy Orb + random upcoming units + Next Rare Slot */}
        <div className="bg-gradient-to-b from-emerald-950/95 via-slate-950/95 to-slate-950 p-2 sm:p-2.5 rounded-3xl border-2 border-emerald-600/70 shadow-2xl flex items-center gap-1.5 sm:gap-2">
          {/* Energy Orb Readout */}
          <div className="flex flex-col items-center justify-center shrink-0 px-1">
            <div className="relative w-12 h-12 rounded-full bg-gradient-to-b from-sky-500 via-blue-600 to-indigo-900 flex flex-col items-center justify-center text-white shadow-lg border-2 border-amber-300">
              <Zap className="w-4 h-4 text-amber-300 fill-amber-300 drop-shadow" />
              <span className="font-num text-xs font-extrabold leading-none mt-0.5">
                {ownEnergy}
              </span>
            </div>
            <span className="text-[10px] font-num text-emerald-300 mt-1 font-bold">
              /{maxEnergy}
            </span>
          </div>

          {/* Random launch queue. Only the glowing first animal can be launched. */}
          <div className="flex-1 grid grid-cols-5 gap-1.5">
            {deploymentQueue.map((defId, index) => {
              const def = ANIMAL_CATALOG[defId];
              if (!def) return null;

              const cd = ownCooldowns[defId] || 0;
              const launchGap = ownDeployCooldown;
              const hasEnergy = ownEnergy >= def.cost;
              const isNext = index === 0;
              const canLaunch = isNext && nextAnimalReady;
              const borderClass = canLaunch
                ? 'border-amber-200 ring-2 ring-amber-300/70 shadow-lg shadow-amber-400/40 bg-gradient-to-b from-emerald-700 to-slate-900 animate-pulse-glow'
                : isNext
                ? 'border-amber-500/70 bg-gradient-to-b from-amber-950/80 to-slate-900'
                : 'border-emerald-800/70 bg-gradient-to-b from-slate-900 to-slate-950';

              return (
                <button
                  key={`${controlledTeam}-${defId}-${index}`}
                  onClick={onLaunchNext}
                  disabled={!canLaunch}
                  title={isNext
                    ? `Next: ${def.name}${canLaunch ? ' — tap to launch in lane ' + (selectedLane + 1) : ''}`
                    : `Upcoming: ${def.name}`}
                  className={`relative flex flex-col items-center justify-between p-1 rounded-2xl border-2 transition-all h-22 sm:h-24 overflow-hidden ${borderClass} ${
                    canLaunch ? 'cursor-pointer hover:brightness-125 active:scale-95' : 'cursor-default opacity-75 saturate-75'
                  }`}
                >
                  <span className={`absolute top-0.5 text-[7px] font-game font-extrabold uppercase ${isNext ? 'text-amber-200' : 'text-slate-500'}`}>
                    {isNext ? (canLaunch ? 'READY' : 'NEXT') : `UP ${index + 1}`}
                  </span>
                  <div className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center mt-2">
                    <AnimalPortrait animalId={defId} size={42} animateIdle={false} />
                  </div>
                  <span className="text-[9px] font-game font-bold text-white truncate w-full text-center leading-tight drop-shadow">
                    {def.name.replace('Normal ', '').replace('Powerful ', 'Big ')}
                  </span>
                  <div
                    className={`w-full py-0.5 rounded-lg font-num text-[9px] font-extrabold flex items-center justify-center gap-0.5 ${hasEnergy ? 'bg-slate-950/80 text-amber-300' : 'bg-rose-950/90 text-rose-300'}`}
                  >
                    <Zap className="w-2.5 h-2.5 fill-current" />
                    <span>{def.cost}</span>
                  </div>
                  {isNext && !canLaunch && (
                    <span className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center rounded-xl bg-slate-950/55 font-num text-[9px] font-extrabold text-sky-100">
                      {cd > 0 ? `${cd.toFixed(1)}s` : launchGap > 0 ? `${Math.ceil(launchGap * 1000)} ms` : !hasEnergy ? 'LOW ⚡' : 'BLOCKED'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Next Rare Evolution Slot */}
          <button
            onClick={onTriggerRareEvolution}
            disabled={!isRareReady}
            className={`relative flex flex-col items-center justify-between p-1 rounded-2xl border-2 transition-all shrink-0 w-16 sm:w-18 h-22 sm:h-24 overflow-hidden ${
              isRareReady
                ? 'bg-gradient-to-b from-amber-400 via-yellow-500 to-amber-700 text-slate-950 border-yellow-200 shadow-lg shadow-amber-500/50 animate-pulse-glow cursor-pointer'
                : 'bg-slate-900/90 border-amber-500/40 text-slate-300 cursor-not-allowed'
            }`}
            title={
              isRareReady
                ? `Tap to Evolve into ${nextRareDef?.name}!`
                : `Rare Evolution Charging: ${Math.floor(rareRatio * 100)}%`
            }
          >
            <span
              className={`text-[9px] font-game font-extrabold uppercase tracking-tight z-10 ${
                isRareReady ? 'text-slate-950' : 'text-amber-300'
              }`}
            >
              {isRareReady ? 'EVOLVE!' : 'NEXT'}
            </span>

            <div className="w-11 h-11 flex items-center justify-center z-10">
              <AnimalPortrait animalId={nextRareId} size={44} animateIdle={false} />
            </div>

            <div
              className={`w-full py-0.5 rounded-lg font-num text-[10px] font-extrabold text-center z-10 ${
                isRareReady
                  ? 'bg-slate-950 text-amber-300'
                  : 'bg-slate-950/80 text-amber-400'
              }`}
            >
            {isRareReady ? (
                <span className="inline-flex items-center gap-0.5">
                  <Sparkles className="w-2.5 h-2.5" /> GO
                </span>
              ) : (
                `${Math.floor(rareRatio * 100)}%`
              )}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

function SideDeploymentQueue({
  team,
  queue,
  canLaunch,
  energy,
  onLaunch,
  isControlled,
  label,
  rareId,
  rareRatio,
  rareReady,
  onTriggerRare,
}: {
  team: Team;
  queue: string[];
  canLaunch: boolean;
  energy: number;
  onLaunch?: () => void;
  isControlled: boolean;
  label: string;
  rareId?: string;
  rareRatio?: number;
  rareReady?: boolean;
  onTriggerRare?: () => void;
}) {
  const isPlayer = isControlled;
  return (
    <div
      className={`absolute flex flex-col items-center justify-start gap-1 overflow-y-auto overflow-x-hidden px-1 py-1 ${onLaunch || onTriggerRare ? 'pointer-events-auto' : 'pointer-events-none'}`}
      style={{ left: isControlled ? undefined : 4, right: isControlled ? 4 : undefined, top: 124, bottom: 132 }}
    >
      <span className={`text-[7px] font-game font-extrabold uppercase tracking-wide drop-shadow ${isPlayer ? 'text-sky-100' : 'text-rose-100'}`}>
        {label} · ⚡{Math.floor(energy)}
      </span>
      {queue.map((defId, index) => {
        const def = ANIMAL_CATALOG[defId];
        if (!def) return null;
        const isFront = index === 0;
        const sprite = BATTLE_CHARACTER_SPRITES[defId];
        const ringClass = isFront
          ? 'border-amber-200 ring-2 ring-amber-300/80 shadow-lg shadow-amber-400/50 animate-pulse-glow'
          : isPlayer
            ? 'border-sky-500/80 shadow-md shadow-sky-950/60'
            : 'border-rose-500/80 shadow-md shadow-rose-950/60';
        const shortName = def.name.replace('Normal ', '').replace('Powerful ', 'Big ');

        return (
          <div key={`${team}-${defId}-${index}`} className="flex w-11 shrink-0 flex-col items-center gap-0.5" title={`${isFront ? 'Next' : `Queue ${index + 1}`}: ${def.name}`}>
            <button
              type="button"
              onClick={onLaunch}
              disabled={!onLaunch || !isFront || !canLaunch}
              className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 bg-gradient-to-b from-slate-700 to-slate-950 ${ringClass} ${isFront && isPlayer && !canLaunch ? 'opacity-75' : ''} ${onLaunch && isFront && canLaunch ? 'cursor-pointer hover:brightness-125 active:scale-95' : 'cursor-default'}`}
              title={`${isFront ? (canLaunch ? 'Ready to launch' : 'Next in queue') : `Queue position ${index + 1}`}: ${def.name}`}
            >
              {sprite ? (
                <img src={sprite} alt={def.name} draggable={false} className="h-7 w-7 object-contain drop-shadow-md" style={{ transform: team === 'PLAYER' ? 'scaleY(-1)' : undefined }} />
              ) : <AnimalPortrait animalId={defId} size={27} animateIdle={false} />}
            </button>
            <span className={`w-full truncate text-center font-game text-[6px] font-bold leading-[8px] drop-shadow ${isPlayer ? 'text-sky-100' : 'text-rose-100'}`}>
              {isFront && isPlayer && canLaunch ? 'READY' : shortName}
            </span>
          </div>
        );
      })}
      {onTriggerRare && rareId && (
        <button
          type="button"
          onClick={onTriggerRare}
          disabled={!rareReady}
          title={rareReady ? `Evolve into ${ANIMAL_CATALOG[rareId]?.name}` : `Rare evolution ${Math.floor((rareRatio ?? 0) * 100)}%`}
          className={`mt-1 flex shrink-0 flex-col items-center rounded-xl border px-1 py-1 text-[6px] font-game font-extrabold ${rareReady ? 'border-amber-200 bg-amber-400 text-slate-950 animate-pulse-glow' : 'border-amber-700/70 bg-slate-950/90 text-amber-300'}`}
        >
          <AnimalPortrait animalId={rareId} size={25} animateIdle={false} />
          {rareReady ? 'EVOLVE' : `${Math.floor((rareRatio ?? 0) * 100)}%`}
        </button>
      )}
    </div>
  );
}
