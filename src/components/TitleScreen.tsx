/**
 * Polished Casual-Game Main Menu & Title Screen
 * Features illustrated farm backdrop, 3D-shaded Sheep vs Cow character showcase,
 * faction cards with real artwork, difficulty selector, and mobile graphics toggle.
 */

import React, { useState } from 'react';
import { Faction, AIDifficulty, GameSaveData } from '../game/types';
import { StorageManager } from '../game/storage';
import { sound } from '../game/audio';
import { AnimalPortrait } from './AnimalArtwork';
import {
  Sparkles,
  Volume2,
  VolumeX,
  Play,
  Smartphone,
  Coins,
  Gauge,
  Users,
  Wifi,
} from 'lucide-react';

interface TitleScreenProps {
  saveData: GameSaveData;
  onStartGame: () => void;
  onStartLocalGame: () => void;
  onOpenLanLobby: () => void;
  onOpenCollection: () => void;
  onOpenGodotModal: () => void;
  onUpdateSave: (newSave: GameSaveData) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  saveData,
  onStartGame,
  onStartLocalGame,
  onOpenLanLobby,
  onOpenCollection,
  onOpenGodotModal,
  onUpdateSave,
}) => {
  const [resetConfirm, setResetConfirm] = useState(false);

  const toggleSound = () => {
    const next = !saveData.soundEnabled;
    sound.setMuted(!next);
    const updated = { ...saveData, soundEnabled: next };
    StorageManager.save(updated);
    onUpdateSave(updated);
    if (next) sound.playSpawn(true);
  };

  const toggleLowEffects = () => {
    const next = !saveData.lowEffectsMode;
    const updated = { ...saveData, lowEffectsMode: next };
    StorageManager.save(updated);
    onUpdateSave(updated);
  };

  const handleFactionChange = (faction: Faction) => {
    sound.playSpawn(faction === 'SHEEP');
    const updated = StorageManager.updateFaction(faction);
    onUpdateSave(updated);
  };

  const handleDifficultyChange = (diff: AIDifficulty) => {
    sound.playClash(1.0);
    const updated = StorageManager.updateDifficulty(diff);
    onUpdateSave(updated);
  };

  const handleReset = () => {
    if (!resetConfirm) {
      setResetConfirm(true);
      setTimeout(() => setResetConfirm(false), 3500);
    } else {
      const fresh = StorageManager.reset();
      onUpdateSave(fresh);
      setResetConfirm(false);
    }
  };

  return (
    <div className="title-screen-viewport relative w-full h-full flex flex-col items-center justify-between p-4 sm:p-6 bg-gradient-to-b from-sky-400 via-emerald-600 to-emerald-950 text-white overflow-y-auto overscroll-y-contain">
      {/* Illustrated Sunny Farm Backdrop SVG */}
      <svg
        className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-85"
        viewBox="0 0 800 1000"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="menu_sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284C7" />
            <stop offset="45%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#BAE6FD" />
          </linearGradient>
        </defs>
        <rect width="800" height="520" fill="url(#menu_sky)" />
        {/* Soft Clouds */}
        <g fill="rgba(255,255,255,0.75)">
          <circle cx="140" cy="110" r="36" />
          <circle cx="175" cy="100" r="44" />
          <circle cx="215" cy="112" r="32" />
          <circle cx="610" cy="95" r="38" />
          <circle cx="650" cy="85" r="46" />
          <circle cx="690" cy="98" r="34" />
        </g>
        {/* Rolling Green Pasture Hills */}
        <path
          d="M 0 430 Q 220 330 460 410 Q 650 340 800 395 L 800 1000 L 0 1000 Z"
          fill="#22C55E"
        />
        <path
          d="M 0 510 Q 260 430 520 495 Q 680 450 800 485 L 800 1000 L 0 1000 Z"
          fill="#15803D"
        />
        <path
          d="M 0 640 Q 400 580 800 640 L 800 1000 L 0 1000 Z"
          fill="#064E3B"
        />
      </svg>

      {/* Top Status & Utility Bar */}
      <div className="w-full max-w-4xl flex items-center justify-between z-10">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-slate-950/85 border-2 border-amber-400/80 text-amber-300 shadow-lg">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-num text-sm font-extrabold">{saveData.coins}</span>
          </div>

          <div className="px-3.5 py-1.5 rounded-2xl bg-slate-950/85 border-2 border-sky-400/70 text-xs font-game font-bold text-sky-200 shadow-lg">
            Stage {saveData.level}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleLowEffects}
            className={`px-3 py-2 rounded-2xl border-2 text-xs font-game font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-lg ${
              saveData.lowEffectsMode
                ? 'bg-amber-900/90 border-amber-400 text-amber-200'
                : 'bg-slate-950/85 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Toggle Mobile Performance / Effects Mode"
          >
            <Gauge className="w-4 h-4" />
            <span className="hidden sm:inline">
              {saveData.lowEffectsMode ? 'FX: Lite' : 'FX: High'}
            </span>
          </button>

          <button
            onClick={toggleSound}
            className="p-2.5 rounded-2xl bg-slate-950/85 hover:bg-slate-900 border-2 border-slate-700 text-slate-200 hover:text-white transition-colors cursor-pointer shadow-lg"
            title="Toggle Audio"
          >
            {saveData.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-rose-400" />
            )}
          </button>

          <button
            onClick={onOpenGodotModal}
            className="flex items-center gap-1.5 px-2 sm:px-3.5 py-2 rounded-2xl bg-indigo-950/90 hover:bg-indigo-900 border-2 border-indigo-400/70 text-indigo-200 font-game font-bold text-xs transition-colors cursor-pointer shadow-lg"
          >
            <Smartphone className="w-4 h-4" />
            <span className="hidden sm:inline">Godot 4 Build</span>
          </button>
        </div>
      </div>

      {/* Hero Centerpiece: Illustrated Character Showcase & Title Lockup */}
      <div className="flex-1 flex flex-col items-center justify-center my-3 text-center max-w-xl z-10">
        {/* Character Face-Off Stage */}
        <div className="relative flex items-end justify-center gap-2 sm:gap-5 mb-3 px-4 py-2 rounded-3xl bg-slate-950/45 backdrop-blur-sm border border-white/20 shadow-2xl">
          <div className="flex items-end -space-x-3">
            <AnimalPortrait animalId="sheep_normal" size={58} />
            <AnimalPortrait animalId="sheep_golden" size={88} />
          </div>

          <div className="w-11 h-11 mb-5 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-600 border-2 border-yellow-200 flex items-center justify-center text-slate-950 font-game font-black text-sm shadow-xl rotate-3">
            VS
          </div>

          <div className="flex items-end -space-x-3">
            <AnimalPortrait animalId="cow_thunder_bull" size={88} />
            <AnimalPortrait animalId="cow_normal" size={58} />
          </div>
        </div>

        {/* Game Title Banner */}
        <h1 className="text-4xl sm:text-5xl font-game font-extrabold tracking-tight text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.65)]">
          ANIMAL <span className="text-amber-300">BATTLEGROUND</span>
        </h1>
        <p className="text-xs sm:text-sm font-game font-bold text-amber-200 tracking-widest uppercase mt-1 drop-shadow">
          Choose your side. Defend your territory.
        </p>

        {/* Primary Start Battle CTA */}
        <button
          onClick={onStartGame}
          className="mt-5 w-full max-w-xs py-4 px-8 rounded-3xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 hover:from-amber-200 hover:to-amber-500 text-slate-950 border-2 border-yellow-100 font-game font-black text-xl tracking-wide shadow-[0_8px_25px_rgba(245,158,11,0.5)] transition-transform active:scale-95 flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <Play className="w-6 h-6 fill-slate-950" />
          START BATTLE
        </button>
        <div className="mt-2 grid w-full max-w-xs grid-cols-2 gap-2">
          <button onClick={onStartLocalGame} className="flex items-center justify-center gap-1.5 rounded-2xl border border-sky-300/60 bg-slate-950/90 px-2 py-3 text-[10px] font-game font-extrabold text-sky-100 shadow-lg transition-colors hover:bg-slate-900">
            <Users className="h-4 w-4 shrink-0" /> 2 PLAYERS
          </button>
          <button onClick={onOpenLanLobby} className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-300/60 bg-slate-950/90 px-2 py-3 text-[10px] font-game font-extrabold text-emerald-100 shadow-lg transition-colors hover:bg-slate-900">
            <Wifi className="h-4 w-4 shrink-0" /> WI-FI ROOM
          </button>
        </div>
      </div>

      {/* Bottom Configuration Panel (Faction Cards, AI Difficulty, Collection) */}
      <div className="w-full max-w-xl space-y-3 z-10 bg-slate-950/85 backdrop-blur-md p-4 rounded-3xl border-2 border-emerald-700/70 shadow-2xl">
        {/* Faction Selection Cards with Real Animal Artwork */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => handleFactionChange('SHEEP')}
            className={`p-2.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3 text-left ${
              saveData.selectedFaction === 'SHEEP'
                ? 'bg-gradient-to-r from-sky-900/90 to-indigo-950/90 border-sky-400 ring-2 ring-sky-400/40 shadow-lg'
                : 'bg-slate-900/70 border-slate-800 opacity-75 hover:opacity-100'
            }`}
          >
            <AnimalPortrait animalId="sheep_alpha" size={52} animateIdle={false} />
            <div className="min-w-0">
              <div className="text-xs font-game font-extrabold text-sky-300 truncate">
                SHEEP FLOCK
              </div>
              <div className="text-[10px] text-slate-300 leading-tight">
                Fast · Agile · Golden Aura
              </div>
            </div>
          </button>

          <button
            onClick={() => handleFactionChange('COW')}
            className={`p-2.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3 text-left ${
              saveData.selectedFaction === 'COW'
                ? 'bg-gradient-to-r from-rose-950/90 to-amber-950/90 border-rose-400 ring-2 ring-rose-400/40 shadow-lg'
                : 'bg-slate-900/70 border-slate-800 opacity-75 hover:opacity-100'
            }`}
          >
            <AnimalPortrait animalId="cow_alpha_bull" size={52} animateIdle={false} />
            <div className="min-w-0">
              <div className="text-xs font-game font-extrabold text-rose-300 truncate">
                COW HERD
              </div>
              <div className="text-[10px] text-slate-300 leading-tight">
                Heavy · Durable · Thunder
              </div>
            </div>
          </button>
        </div>

        {/* AI Difficulty Row */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-slate-900/90 border border-slate-800">
          <span className="text-xs font-game font-bold text-slate-300 uppercase tracking-wider">
            AI Difficulty:
          </span>

          <div className="flex items-center gap-1.5">
            {(['EASY', 'NORMAL', 'HARD'] as AIDifficulty[]).map((diff) => (
              <button
                key={diff}
                onClick={() => handleDifficultyChange(diff)}
                className={`px-3.5 py-1.5 rounded-xl font-game font-bold text-xs transition-colors cursor-pointer ${
                  saveData.aiDifficulty === diff
                    ? 'bg-amber-400 text-slate-950 font-black shadow'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* Collection & Reset Row */}
        <div className="flex items-center justify-between gap-2.5">
          <button
            onClick={onOpenCollection}
            className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-game font-extrabold text-xs tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/60 shadow-lg"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            ANIMAL COLLECTION & UPGRADES
          </button>

          <button
            onClick={handleReset}
            className={`py-3 px-4 rounded-2xl text-xs font-game font-bold transition-colors cursor-pointer border ${
              resetConfirm
                ? 'bg-rose-600 border-rose-400 text-white animate-pulse'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-400'
            }`}
          >
            {resetConfirm ? 'CONFIRM RESET' : 'RESET SAVE'}
          </button>
        </div>
      </div>
    </div>
  );
};
