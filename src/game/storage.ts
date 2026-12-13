/**
 * Local Save & Progression System
 * Offline storage with fallback recovery and progression tracking.
 */

import { ANIMAL_CATALOG, GameSaveData, Faction, AIDifficulty } from './types';

const STORAGE_KEY = 'sheep_vs_cow_save_v1';

export const DEFAULT_SAVE_DATA: GameSaveData = {
  version: 1,
  level: 1,
  coins: 200,
  selectedFaction: 'SHEEP',
  aiDifficulty: 'NORMAL',
  soundEnabled: true,
  musicEnabled: true,
  upgrades: {
    sheep_normal: 1,
    sheep_big: 1,
    sheep_alpha: 1,
    cow_normal: 1,
    cow_big: 1,
    cow_alpha_bull: 1,
  },
  matchHistory: [],
};

export class StorageManager {
  public static load(): GameSaveData {
    if (typeof window === 'undefined') return { ...DEFAULT_SAVE_DATA };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.save(DEFAULT_SAVE_DATA);
        return { ...DEFAULT_SAVE_DATA };
      }
      const parsed = JSON.parse(raw);
      // Merge with defaults in case of new fields
      return {
        ...DEFAULT_SAVE_DATA,
        ...parsed,
        upgrades: {
          ...DEFAULT_SAVE_DATA.upgrades,
          ...(parsed.upgrades || {}),
        },
      };
    } catch (e) {
      console.warn('Corrupted save data encountered. Restoring default progress:', e);
      return { ...DEFAULT_SAVE_DATA };
    }
  }

  public static save(data: GameSaveData): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  public static updateFaction(faction: Faction): GameSaveData {
    const cur = this.load();
    cur.selectedFaction = faction;
    this.save(cur);
    return cur;
  }

  public static updateDifficulty(diff: AIDifficulty): GameSaveData {
    const cur = this.load();
    cur.aiDifficulty = diff;
    this.save(cur);
    return cur;
  }

  public static upgradeAnimal(animalId: string, cost: number): { success: boolean; data: GameSaveData } {
    const cur = this.load();
    const curLvl = cur.upgrades[animalId] || 1;
    if (!ANIMAL_CATALOG[animalId] || curLvl >= 5 || !Number.isFinite(cost) || cost < 0) {
      return { success: false, data: cur };
    }
    if (cur.coins < cost) {
      return { success: false, data: cur };
    }
    cur.coins -= cost;
    cur.upgrades[animalId] = curLvl + 1;
    this.save(cur);
    return { success: true, data: cur };
  }

  public static recordMatch(won: boolean, coinsWon: number, durationSec: number): GameSaveData {
    const cur = this.load();
    cur.coins += coinsWon;
    if (won) {
      cur.level += 1;
    }
    cur.matchHistory.unshift({
      won,
      coins: coinsWon,
      duration: durationSec,
      timestamp: Date.now(),
    });
    if (cur.matchHistory.length > 20) {
      cur.matchHistory = cur.matchHistory.slice(0, 20);
    }
    this.save(cur);
    return cur;
  }

  public static reset(): GameSaveData {
    this.save(DEFAULT_SAVE_DATA);
    return { ...DEFAULT_SAVE_DATA };
  }
}
