/**
 * Animal Collection & Evolution Tree Modal
 * Displays all animal cards with 3D-shaded AnimalPortrait artwork, evolution paths,
 * stats, upgrade levels, and the Concept Art Gallery.
 */

import React, { useState } from 'react';
import { ANIMAL_CATALOG, AnimalDefinition, Faction, GameSaveData } from '../game/types';
import { StorageManager } from '../game/storage';
import { sound } from '../game/audio';
import { AnimalPortrait } from './AnimalArtwork';
import { X, Sparkles, Swords, Shield, Heart, Zap, Coins, Image as ImageIcon } from 'lucide-react';

interface CollectionModalProps {
  saveData: GameSaveData;
  onUpdateSave: (newSave: GameSaveData) => void;
  onClose: () => void;
}

export const CollectionModal: React.FC<CollectionModalProps> = ({
  saveData,
  onUpdateSave,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<Faction | 'LEGENDARY' | 'CONCEPT_ART'>('SHEEP');

  const sheepChain = ['sheep_normal', 'sheep_medium', 'sheep_big', 'sheep_alpha', 'sheep_golden'];
  const cowChain = ['cow_normal', 'cow_medium', 'cow_big', 'cow_alpha_bull', 'cow_thunder_bull'];
  const otherLegendaries = ['legend_rhino', 'legend_lion', 'legend_ice_ram'];

  const handleUpgrade = (animalId: string) => {
    const curLevel = saveData.upgrades[animalId] || 1;
    if (curLevel >= 5) return;
    const cost = curLevel * 100;
    const res = StorageManager.upgradeAnimal(animalId, cost);
    if (res.success) {
      sound.playGoldenAura();
      onUpdateSave(res.data);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))', paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
      <div className="relative w-full max-w-5xl max-h-[92vh] max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-3xl bg-slate-900 border-2 border-slate-700 shadow-2xl text-white overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-400/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-game font-bold text-white">
                Animal Collection & Evolution Tree
              </h2>
              <p className="hidden sm:block text-xs text-slate-400">
                Inspect character artwork, special abilities, and upgrade unit stats
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-800 border border-amber-400/40 text-amber-300">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-num text-sm font-extrabold">{saveData.coins}</span>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 sm:px-6 sm:py-3 border-b border-slate-800 bg-slate-900/60">
          <button
            onClick={() => setActiveTab('SHEEP')}
            className={`px-4 py-2 rounded-xl font-game font-bold text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'SHEEP'
                ? 'bg-sky-500 text-white shadow-md shadow-sky-900/30'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <AnimalPortrait animalId="sheep_normal" size={22} animateIdle={false} />
            SHEEP LINEUP
          </button>

          <button
            onClick={() => setActiveTab('COW')}
            className={`px-4 py-2 rounded-xl font-game font-bold text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'COW'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-900/30'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <AnimalPortrait animalId="cow_normal" size={22} animateIdle={false} />
            COW LINEUP
          </button>

          <button
            onClick={() => setActiveTab('LEGENDARY')}
            className={`px-4 py-2 rounded-xl font-game font-bold text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'LEGENDARY'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-900/30'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            RARE TRANSFORMATIONS
          </button>

          <button
            onClick={() => setActiveTab('CONCEPT_ART')}
            className={`px-4 py-2 rounded-xl font-game font-bold text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'CONCEPT_ART'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            CONCEPT ART SHEET
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-6 space-y-6">
          {activeTab === 'SHEEP' && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <AnimalPortrait animalId="sheep_golden" size={44} animateIdle={false} />
                <div>
                  <h3 className="text-base font-game font-bold text-sky-400">
                    Sheep Evolution Path
                  </h3>
                  <p className="text-xs text-slate-400">Fast · Agile · Stronger Together</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                {sheepChain.map((id) =>
                  renderAnimalCard(ANIMAL_CATALOG[id], saveData, handleUpgrade)
                )}
              </div>
            </div>
          )}

          {activeTab === 'COW' && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <AnimalPortrait animalId="cow_thunder_bull" size={44} animateIdle={false} />
                <div>
                  <h3 className="text-base font-game font-bold text-rose-400">
                    Cow Evolution Path
                  </h3>
                  <p className="text-xs text-slate-400">Powerful · Durable · Unstoppable</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                {cowChain.map((id) =>
                  renderAnimalCard(ANIMAL_CATALOG[id], saveData, handleUpgrade)
                )}
              </div>
            </div>
          )}

          {activeTab === 'LEGENDARY' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-game font-bold text-amber-400 mb-1">
                  Primary Faction Legendaries
                </h3>
                <p className="text-xs text-slate-400 mb-3">
                  Unleashed when the Rare Evolution meter reaches 100% and transforms the arena into the Legendary Dark Field
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderAnimalCard(ANIMAL_CATALOG['sheep_golden'], saveData, handleUpgrade)}
                  {renderAnimalCard(ANIMAL_CATALOG['cow_thunder_bull'], saveData, handleUpgrade)}
                </div>
              </div>

              <div>
                <h3 className="text-base font-game font-bold text-amber-400 mb-1">
                  Additional Rare Transformations
                </h3>
                <p className="text-xs text-slate-400 mb-3">
                  Each unlocks its own unique Legendary Dark Field environment (Glacial Ice, Tectonic Earth, Solar Roar)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {otherLegendaries.map((id) =>
                    renderAnimalCard(ANIMAL_CATALOG[id], saveData, handleUpgrade)
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'CONCEPT_ART' && (
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 p-2">
                <img
                  src="/assets/aistudio/image_4a4cfee5.png"
                  alt="Animal Battleground Character Lineup Concept Sheet"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto rounded-xl object-contain"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function renderAnimalCard(
  def: AnimalDefinition,
  saveData: GameSaveData,
  onUpgrade: (id: string) => void
) {
  if (!def) return null;

  const curLevel = saveData.upgrades[def.id] || 1;
  const upgradeCost = curLevel * 100;
  const atMaxLevel = curLevel >= 5;
  const canAfford = !atMaxLevel && saveData.coins >= upgradeCost;
  const statMult = 1.0 + (curLevel - 1) * 0.08;

  const hp = Math.round(def.maxHp * statMult);
  const atk = Math.round(def.attack * statMult);
  const push = Math.round(def.pushPower * statMult);

  return (
    <div
      key={def.id}
      className={`relative rounded-2xl p-3.5 flex flex-col justify-between border-2 transition-all ${
        def.rarity === 'LEGENDARY'
          ? 'bg-gradient-to-b from-amber-950/60 via-slate-900 to-slate-950 border-amber-400/70 shadow-lg shadow-amber-900/20'
          : def.rarity === 'EPIC'
          ? 'bg-gradient-to-b from-purple-950/50 via-slate-900 to-slate-950 border-purple-400/60'
          : def.rarity === 'RARE'
          ? 'bg-gradient-to-b from-sky-950/50 via-slate-900 to-slate-950 border-sky-400/50'
          : 'bg-slate-900/90 border-slate-800'
      }`}
    >
      {/* Top Rarity & Cost */}
      <div className="flex items-center justify-between mb-1">
        <span
          className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white shadow"
          style={{ backgroundColor: def.badgeColor }}
        >
          {def.rarity}
        </span>
        <span className="font-num text-xs font-extrabold text-amber-300 flex items-center gap-0.5">
          <Zap className="w-3 h-3 fill-amber-300" />
          {def.cost}
        </span>
      </div>

      {/* Illustrated 3D-Shaded Character Portrait */}
      <div className="w-full py-2 flex flex-col items-center justify-center">
        <AnimalPortrait animalId={def.id} size={82} />
        <h4 className="text-sm font-game font-extrabold text-white text-center mt-1">
          {def.name}
        </h4>
        <span className="text-[10px] text-amber-300/90 font-num font-bold">
          Lv. {curLevel}
        </span>
      </div>

      {/* Stats Readout */}
      <div className="space-y-1.5 my-2 text-xs bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
        <div className="flex items-center justify-between text-slate-200">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Heart className="w-3.5 h-3.5 text-rose-500" /> Health
          </span>
          <span className="font-num font-bold">{hp}</span>
        </div>

        <div className="flex items-center justify-between text-slate-200">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Swords className="w-3.5 h-3.5 text-amber-500" /> Attack
          </span>
          <span className="font-num font-bold">{atk}</span>
        </div>

        <div className="flex items-center justify-between text-slate-200">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Shield className="w-3.5 h-3.5 text-sky-400" /> Defense
          </span>
          <span className="font-num font-bold">{Math.round(def.defense * statMult)}</span>
        </div>

        <div className="flex items-center justify-between text-slate-200">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Zap className="w-3.5 h-3.5 text-cyan-400" /> Speed / Push
          </span>
          <span className="font-num font-bold">
            {def.speed} / {push}
          </span>
        </div>
      </div>

      {/* Special Ability Box */}
      {def.specialAbility !== 'NONE' && (
        <div className="p-2 mb-2 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[10px]">
          <div className="font-bold text-amber-300 truncate">{def.abilityName}</div>
          <div className="text-slate-300 line-clamp-2 mt-0.5 leading-tight">
            {def.abilityDesc}
          </div>
        </div>
      )}

      {/* Upgrade Button */}
      <button
        onClick={() => onUpgrade(def.id)}
        disabled={!canAfford}
        className={`w-full py-2 px-2 rounded-xl font-game font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
          canAfford
            ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow active:scale-95'
            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
        }`}
      >
        <Coins className="w-3.5 h-3.5" />
        <span>{atMaxLevel ? 'MAX LEVEL' : `Upgrade (${upgradeCost})`}</span>
      </button>
    </div>
  );
}
