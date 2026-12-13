/**
 * Sheep vs Cow: Animal Territory Battle
 * Local Threat-Matrix AI Opponent
 */

import { BattleSimulation, NUM_LANES, LANE_BOTTOM_Y, LANE_TOP_Y } from './simulation';
import { AIDifficulty, ANIMAL_CATALOG } from './types';

export class LocalAIOpponent {
  private simulation: BattleSimulation;
  private difficulty: AIDifficulty;
  private decisionTimer: number = 1.5;

  constructor(simulation: BattleSimulation, difficulty: AIDifficulty = 'NORMAL') {
    this.simulation = simulation;
    this.difficulty = difficulty;
    this.resetTimer();
  }

  public setDifficulty(diff: AIDifficulty) {
    this.difficulty = diff;
    this.resetTimer();
  }

  private resetTimer() {
    switch (this.difficulty) {
      case 'EASY':
        this.decisionTimer = 2.4 + Math.random() * 1.2;
        break;
      case 'NORMAL':
        this.decisionTimer = 1.3 + Math.random() * 0.9;
        break;
      case 'HARD':
        this.decisionTimer = 0.75 + Math.random() * 0.5;
        break;
    }
  }

  public tick(delta: number): void {
    if (this.simulation.isGameOver) return;

    this.decisionTimer -= delta;
    if (this.decisionTimer > 0) return;
    this.resetTimer();

    // 1. Check if AI can activate Rare Evolution
    if (this.simulation.enemyRareMeter >= this.simulation.rareMeterMax) {
      if (this.difficulty !== 'EASY' || Math.random() < 0.6) {
        const bestEvoLane = this.findMostContestedLane();
        this.simulation.triggerRareEvolution('ENEMY', bestEvoLane);
        return;
      }
    }

    // 2. Evaluate threats across all 5 lanes
    let highestThreatLane = 0;
    let highestThreatScore = -999;
    let undefendedLane = -1;

    for (let lane = 0; lane < NUM_LANES; lane++) {
      const pUnits = this.simulation.playerUnits[lane];
      const eUnits = this.simulation.enemyUnits[lane];

      let pPush = 0;
      let closestPlayerY = LANE_BOTTOM_Y;
      for (const u of pUnits) {
        const def = ANIMAL_CATALOG[u.defId];
        pPush += def.pushPower;
        closestPlayerY = Math.min(closestPlayerY, u.y);
      }

      let ePush = 0;
      for (const u of eUnits) {
        const def = ANIMAL_CATALOG[u.defId];
        ePush += def.pushPower;
      }

      // Proximity urgency: The closer player units are to AI goal (LANE_TOP_Y), the higher the urgency!
      const laneLength = LANE_BOTTOM_Y - LANE_TOP_Y;
      const proximity = Math.max(0, 1 - (closestPlayerY - LANE_TOP_Y) / laneLength);
      const threatScore = (pPush - ePush) + proximity * 90;

      if (threatScore > highestThreatScore) {
        highestThreatScore = threatScore;
        highestThreatLane = lane;
      }

      if (pUnits.length === 0 && eUnits.length === 0) {
        undefendedLane = lane;
      }
    }

    // 3. Choose lane & suitable animal
    let targetLane = highestThreatLane;
    if (highestThreatScore <= 10 && undefendedLane !== -1 && this.difficulty === 'HARD') {
      targetLane = undefendedLane; // Sneak push on Hard
    } else if (this.difficulty === 'EASY' && Math.random() < 0.35) {
      targetLane = Math.floor(Math.random() * NUM_LANES);
    }

    // Pick animal
    const chosenDefId = this.simulation.getNextDeployment('ENEMY');
    const availableEnergy = this.simulation.enemyEnergy;

    if (this.difficulty === 'HARD' && availableEnergy < 90 && highestThreatScore < 20) {
      return; // Conserve energy for a stronger random draw on Hard
    }

    if (chosenDefId && this.simulation.canDeploy('ENEMY', targetLane, chosenDefId)) {
      this.simulation.deployUnit('ENEMY', targetLane, chosenDefId);
    }
  }

  private findMostContestedLane(): number {
    let bestLane = 2;
    let maxUnits = -1;
    for (let l = 0; l < NUM_LANES; l++) {
      const count = this.simulation.playerUnits[l].length + this.simulation.enemyUnits[l].length;
      if (count > maxUnits) {
        maxUnits = count;
        bestLane = l;
      }
    }
    return bestLane;
  }
}
