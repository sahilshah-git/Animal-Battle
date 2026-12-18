/**
 * Sheep vs Cow: Animal Territory Battle
 * Deterministic 5-Lane Push Simulation Engine with Synchronized Animation & Arena FX
 */

import {
  ANIMAL_CATALOG,
  CombatParticle,
  FloatingText,
  MatchStats,
  Team,
  UnitInstance,
  EvolutionSummary,
  Faction,
  LegendaryArenaTheme,
} from './types';
import { sound } from './audio';

export const NUM_LANES = 5;
export const LANE_TOP_Y = 120;       // Enemy goal line on the portrait arena artwork
export const LANE_BOTTOM_Y = 900;    // Player goal line; 780 logical units of lane travel
export const VIRTUAL_WIDTH = 720;
export const VIRTUAL_HEIGHT = 1000;
const MAX_PARTICLES = 90;            // Mobile performance cap
const DEPLOY_INTERVAL_SEC = 0.35;    // Small pacing gap between units deployed by the same side
const DEPLOY_QUEUE_SIZE = 3;
const TERRITORY_SIEGE_SECONDS = 8;   // Give a successful breach time to deal meaningful damage
const MAX_TERRITORY_DAMAGE_PER_UNIT = 80; // One animal can never destroy a full 100-point territory
const getTerritorySiegeBudget = (territoryDps: number, statMultiplier = 1) =>
  Math.min(MAX_TERRITORY_DAMAGE_PER_UNIT, territoryDps * TERRITORY_SIEGE_SECONDS * statMultiplier);
// Canvas-space centerlines traced from the tall arena artwork at top, middle, and bottom.
const FARM_LANE_X = {
  top: [245, 305, 365, 424, 482],
  middle: [216, 289, 363, 436, 507],
  bottom: [192, 277, 360, 445, 529],
};
const DARK_LANE_X = {
  top: [240, 303, 365, 428, 490],
  middle: [216, 289, 363, 436, 507],
  bottom: [192, 277, 360, 445, 529],
};

export class BattleSimulation {
  public playerFaction: Faction = 'SHEEP';
  public enemyFaction: Faction = 'COW';

  // Territory percentages (100 -> 0)
  public playerTerritory: number = 100;
  public enemyTerritory: number = 100;

  // Energy economy
  public playerEnergy: number = 120;
  public enemyEnergy: number = 120;
  public maxEnergy: number = 200;
  public energyRegenRate: number = 14.0; // energy per second

  // Rare Evolution Meter (0 -> 100%)
  public playerRareMeter: number = 30;
  public enemyRareMeter: number = 15;
  public rareMeterMax: number = 100;
  public nextRareId: { PLAYER: string; ENEMY: string } = {
    PLAYER: 'sheep_golden',
    ENEMY: 'cow_thunder_bull',
  };

  // Cooldowns: team -> defId -> seconds remaining
  public cooldowns: {
    PLAYER: Record<string, number>;
    ENEMY: Record<string, number>;
  } = {
    PLAYER: {},
    ENEMY: {},
  };
  // Shared per-side launch interval, in addition to each animal's individual cooldown.
  public deployCooldowns: Record<Team, number> = { PLAYER: 0, ENEMY: 0 };
  // Each side receives a visible sequence of random, faction-appropriate non-legendary units.
  public deploymentQueues: Record<Team, string[]> = { PLAYER: [], ENEMY: [] };

  // Active units per lane: [laneIndex][unitIndex]
  public playerUnits: UnitInstance[][] = [[], [], [], [], []];
  public enemyUnits: UnitInstance[][] = [[], [], [], [], []];

  // Visual & Arena transformation state
  public particles: CombatParticle[] = [];
  public floatingTexts: FloatingText[] = [];
  public screenShake: number = 0;
  public isLegendaryField: boolean = false;
  public legendaryTheme: LegendaryArenaTheme = 'none';
  public arenaTransitionTimer: number = 0;      // 1.5s -> 0 magical wave transition
  public arenaTransitionMax: number = 1.5;
  public arenaTransitionOrigin: { x: number; y: number } = { x: 360, y: 500 };
  public isGameOver: boolean = false;
  public lowEffectsMode: boolean = false;

  // Match statistics
  public matchDuration: number = 0;
  public unitsDeployedCount: number = 0;
  public unitsDefeatedCount: number = 0;
  public evolutionsTriggeredCount: number = 0;

  private nextUnitId: number = 1;
  private nextParticleId: number = 1;
  private nextTextId: number = 1;
  private hitStopTimer: number = 0;

  // Callback hooks for UI events
  public onEvolutionTriggered?: (summary: EvolutionSummary, team: Team) => void;
  public onMatchEnd?: (stats: MatchStats) => void;

  constructor(playerFaction: Faction) {
    this.reset(playerFaction);
  }

  public reset(playerFaction: Faction) {
    this.playerFaction = playerFaction;
    this.enemyFaction = playerFaction === 'SHEEP' ? 'COW' : 'SHEEP';

    this.playerTerritory = 100;
    this.enemyTerritory = 100;

    this.playerEnergy = 120;
    this.enemyEnergy = 120;

    this.playerRareMeter = 35;
    this.enemyRareMeter = 20;

    this.nextRareId = {
      PLAYER: playerFaction === 'SHEEP' ? 'sheep_golden' : 'cow_thunder_bull',
      ENEMY: playerFaction === 'SHEEP' ? 'cow_thunder_bull' : 'sheep_golden',
    };

    this.cooldowns = { PLAYER: {}, ENEMY: {} };
    this.deployCooldowns = { PLAYER: 0, ENEMY: 0 };
    this.deploymentQueues = { PLAYER: [], ENEMY: [] };
    this.refillDeploymentQueue('PLAYER');
    this.refillDeploymentQueue('ENEMY');
    this.playerUnits = [[], [], [], [], []];
    this.enemyUnits = [[], [], [], [], []];

    this.particles = [];
    this.floatingTexts = [];
    this.screenShake = 0;
    this.isLegendaryField = false;
    this.legendaryTheme = 'none';
    this.arenaTransitionTimer = 0;
    this.isGameOver = false;

    this.matchDuration = 0;
    this.unitsDeployedCount = 0;
    this.unitsDefeatedCount = 0;
    this.evolutionsTriggeredCount = 0;
    this.hitStopTimer = 0;
  }

  public canDeploy(team: Team, lane: number, defId: string): boolean {
    if (this.isGameOver) return false;
    if (lane < 0 || lane >= NUM_LANES) return false;
    if (this.deployCooldowns[team] > 0) return false;
    if (this.getNextDeployment(team) !== defId) return false;
    const def = ANIMAL_CATALOG[defId];
    if (!def) return false;

    const curEnergy = team === 'PLAYER' ? this.playerEnergy : this.enemyEnergy;
    if (curEnergy < def.cost) return false;

    const cd = this.cooldowns[team][defId] || 0;
    if (cd > 0) return false;

    const list = team === 'PLAYER' ? this.playerUnits[lane] : this.enemyUnits[lane];
    if (list.length >= 7) return false;

    // Check spawn point clearance
    const spawnY = team === 'PLAYER' ? LANE_BOTTOM_Y : LANE_TOP_Y;
    for (const u of list) {
      const uDef = ANIMAL_CATALOG[u.defId];
      const gap = Math.abs(u.y - spawnY);
      if (gap < uDef.collisionRadius + def.collisionRadius + 4) {
        return false;
      }
    }
    return true;
  }

  public getNextDeployment(team: Team): string | null {
    return this.deploymentQueues[team][0] ?? null;
  }

  /** Keeps deployment available when the selected lane's spawn point is occupied. */
  public findAvailableDeploymentLane(team: Team, preferredLane: number, defId = this.getNextDeployment(team)): number | null {
    if (!defId) return null;
    const lanes = [preferredLane, ...Array.from({ length: NUM_LANES }, (_, lane) => lane).filter((lane) => lane !== preferredLane)];
    return lanes.find((lane) => this.canDeploy(team, lane, defId)) ?? null;
  }

  public deployUnit(team: Team, lane: number, defId: string, statMultiplier: number = 1.0): boolean {
    if (!this.canDeploy(team, lane, defId)) return false;

    const def = ANIMAL_CATALOG[defId];
    if (team === 'PLAYER') {
      this.playerEnergy -= def.cost;
      this.cooldowns.PLAYER[defId] = def.cooldownSec;
      this.playerRareMeter = Math.min(this.rareMeterMax, this.playerRareMeter + def.cost * 0.25);
      sound.playSpawn(true, def.faction);
    } else {
      this.enemyEnergy -= def.cost;
      this.cooldowns.ENEMY[defId] = def.cooldownSec;
      this.enemyRareMeter = Math.min(this.rareMeterMax, this.enemyRareMeter + def.cost * 0.25);
      sound.playSpawn(false, def.faction);
    }
    this.unitsDeployedCount++;
    this.deployCooldowns[team] = DEPLOY_INTERVAL_SEC;

    const spawnY = team === 'PLAYER' ? LANE_BOTTOM_Y : LANE_TOP_Y;
    const maxHp = def.maxHp * statMultiplier;

    const unit: UnitInstance = {
      id: this.nextUnitId++,
      defId,
      team,
      lane,
      y: spawnY,
      territoryDamageRemaining: getTerritorySiegeBudget(def.territoryDps, statMultiplier),
      hp: maxHp,
      maxHp,
      attackTimer: 0.2,
      abilityTimer: def.specialAbility !== 'NONE' ? 3.0 : 0,
      stunTimer: 0,
      slowTimer: 0,
      hitFlashTimer: 0,
      attackAnimTimer: 0,
      spawnAnimTimer: 0.3,
      blinkTimer: 1.5 + Math.random() * 2.5,
      isPushedBack: false,
      hasUsedCharge: false,
      isCombatant: false,
      scale: def.sizeScale,
      walkBob: Math.random() * Math.PI * 2,
    };

    if (team === 'PLAYER') {
      this.playerUnits[lane].push(unit);
    } else {
      this.enemyUnits[lane].push(unit);
    }

    // Advance the random queue only after a unit has actually spawned.
    this.deploymentQueues[team].shift();
    this.refillDeploymentQueue(team);

    const laneCenterX = this.getLaneCenterX(lane, spawnY);
    this.spawnDust(laneCenterX, spawnY, 5, '#FFFFFF');
    this.spawnShockwaveRing(laneCenterX, spawnY, def.collisionRadius * 1.4, team === 'PLAYER' ? '#38BDF8' : '#F43F5E');
    return true;
  }

  private refillDeploymentQueue(team: Team): void {
    const faction = team === 'PLAYER' ? this.playerFaction : this.enemyFaction;
    const pool = Object.values(ANIMAL_CATALOG).filter(
      (animal) => animal.faction === faction && animal.rarity !== 'LEGENDARY'
    );
    const queue = this.deploymentQueues[team];
    while (queue.length < DEPLOY_QUEUE_SIZE && pool.length > 0) {
      const lastId = queue[queue.length - 1];
      const choices = pool.length > 1 ? pool.filter((animal) => animal.id !== lastId) : pool;
      queue.push(choices[Math.floor(Math.random() * choices.length)].id);
    }
  }

  /**
   * Activates Rare Evolution when meter is 100%
   */
  public triggerRareEvolution(team: Team, preferredLane: number = 2, showDialog: boolean = false): boolean {
    const curMeter = team === 'PLAYER' ? this.playerRareMeter : this.enemyRareMeter;
    if (curMeter < this.rareMeterMax) return false;

    if (team === 'PLAYER') {
      this.playerRareMeter = 0;
    } else {
      this.enemyRareMeter = 0;
    }

    this.evolutionsTriggeredCount++;
    const targetDefId = this.nextRareId[team];
    const newDef = ANIMAL_CATALOG[targetDefId];
    if (!newDef) return false;

    // Set specific Legendary Arena Theme based on the evolved creature
    this.isLegendaryField = true;
    this.legendaryTheme =
      newDef.hasAura && newDef.hasAura !== 'none' ? newDef.hasAura : 'golden';
    this.arenaTransitionTimer = this.arenaTransitionMax;
    this.screenShake = 14;

    const listGroup = team === 'PLAYER' ? this.playerUnits : this.enemyUnits;

    // Find an eligible unit on field to transform, prioritizing preferredLane
    let targetUnit: UnitInstance | null = null;
    if (listGroup[preferredLane].length > 0) {
      targetUnit = listGroup[preferredLane][0];
    } else {
      for (let l = 0; l < NUM_LANES; l++) {
        if (listGroup[l].length > 0) {
          targetUnit = listGroup[l][0];
          break;
        }
      }
    }

    if (targetUnit) {
      const oldDef = ANIMAL_CATALOG[targetUnit.defId];
      const summary: EvolutionSummary = {
        oldName: oldDef.name,
        newName: newDef.name,
        oldDef,
        newDef,
        hpDiff: Math.round(newDef.maxHp - targetUnit.maxHp),
        atkDiff: Math.round(newDef.attack - oldDef.attack),
        defDiff: Math.round(newDef.defense - oldDef.defense),
        spdDiff: Math.round(newDef.speed - oldDef.speed),
        abilityName: newDef.abilityName || 'Legendary Awakening',
        abilityDesc: newDef.abilityDesc || 'Massive strength boost.',
      };

      targetUnit.defId = targetDefId;
      targetUnit.territoryDamageRemaining = getTerritorySiegeBudget(newDef.territoryDps);
      targetUnit.maxHp = newDef.maxHp;
      targetUnit.hp = targetUnit.maxHp; // Full heal on evolution
      targetUnit.scale = newDef.sizeScale * 1.38;
      targetUnit.spawnAnimTimer = 0.3;
      targetUnit.abilityTimer = 0.4;

      const laneX = this.getLaneCenterX(targetUnit.lane, targetUnit.y);
      this.arenaTransitionOrigin = { x: laneX, y: targetUnit.y };
      this.spawnAuraBurst(laneX, targetUnit.y, newDef.accentColor);
      this.spawnShockwaveRing(laneX, targetUnit.y, 130, newDef.primaryColor);

      sound.playEvolution(newDef.faction);
      if (team !== 'PLAYER') {
        sound.playLightning();
        this.addFloatingText(laneX, targetUnit.y - 30, `EVOLVED: ${newDef.name}!`, '#FBBF24');
      }
      if (showDialog) this.onEvolutionTriggered?.(summary, team);
    } else {
      // Spawn new Legendary unit directly in lane
      const spawnLane = Math.max(0, Math.min(NUM_LANES - 1, preferredLane));
      const spawnY = team === 'PLAYER' ? LANE_BOTTOM_Y : LANE_TOP_Y;
      const unit: UnitInstance = {
        id: this.nextUnitId++,
        defId: targetDefId,
        team,
        lane: spawnLane,
        y: spawnY,
        territoryDamageRemaining: getTerritorySiegeBudget(newDef.territoryDps),
        hp: newDef.maxHp,
        maxHp: newDef.maxHp,
        attackTimer: 0.2,
        abilityTimer: 0.4,
        stunTimer: 0,
        slowTimer: 0,
        hitFlashTimer: 0,
        attackAnimTimer: 0,
        spawnAnimTimer: 0.3,
        blinkTimer: 2.0,
        isPushedBack: false,
        hasUsedCharge: false,
        isCombatant: false,
        scale: newDef.sizeScale * 1.35,
        walkBob: 0,
      };
      listGroup[spawnLane].push(unit);
      const laneX = this.getLaneCenterX(spawnLane, spawnY);
      this.arenaTransitionOrigin = { x: laneX, y: spawnY };
      this.spawnAuraBurst(laneX, spawnY, newDef.accentColor);
      this.spawnShockwaveRing(laneX, spawnY, 130, newDef.primaryColor);

      sound.playEvolution(newDef.faction);
      if (team !== 'PLAYER') sound.playLightning();
      if (showDialog) this.onEvolutionTriggered?.({
        oldName: 'Field Summon',
        newName: newDef.name,
        oldDef: newDef,
        newDef,
        hpDiff: newDef.maxHp,
        atkDiff: newDef.attack,
        defDiff: newDef.defense,
        spdDiff: newDef.speed,
        abilityName: newDef.abilityName || '',
        abilityDesc: newDef.abilityDesc || '',
      }, team);
    }

    // Cycle next rare transformation across all 5 legendary beasts
    const cycleOrder = ['sheep_golden', 'cow_thunder_bull', 'legend_ice_ram', 'legend_rhino', 'legend_lion'];
    const curIdx = cycleOrder.indexOf(this.nextRareId[team]);
    this.nextRareId[team] = cycleOrder[(curIdx + 1) % cycleOrder.length];

    return true;
  }

  public step(rawDelta: number): void {
    if (this.isGameOver) return;

    // Ignore invalid frame deltas and cap long frames so a tab switch or lag spike
    // cannot inject NaN/negative time into movement, cooldowns, or match duration.
    const delta = Number.isFinite(rawDelta) ? Math.max(0, Math.min(rawDelta, 0.05)) : 0;
    if (delta === 0) return;

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= delta;
      return;
    }

    this.matchDuration += delta;

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - delta * 24);
    }

    if (this.arenaTransitionTimer > 0) {
      this.arenaTransitionTimer = Math.max(0, this.arenaTransitionTimer - delta);
    }

    // Check if any legendary unit is still alive on field; if not and transition finished, revert to sunny field after a grace period
    let anyLegendaryAlive = false;
    for (let l = 0; l < NUM_LANES; l++) {
      for (const u of this.playerUnits[l]) {
        if (ANIMAL_CATALOG[u.defId]?.rarity === 'LEGENDARY') anyLegendaryAlive = true;
      }
      for (const u of this.enemyUnits[l]) {
        if (ANIMAL_CATALOG[u.defId]?.rarity === 'LEGENDARY') anyLegendaryAlive = true;
      }
    }
    if (!anyLegendaryAlive && this.arenaTransitionTimer <= 0 && this.isLegendaryField) {
      // Keep legendary arena while a legendary beast commands the field; restore sunny pasture when defeated
      this.isLegendaryField = false;
      this.legendaryTheme = 'none';
    }

    // 1. Economy regeneration & cooldown ticks
    this.playerEnergy = Math.min(this.maxEnergy, this.playerEnergy + this.energyRegenRate * delta);
    this.enemyEnergy = Math.min(this.maxEnergy, this.enemyEnergy + this.energyRegenRate * delta);

    this.playerRareMeter = Math.min(this.rareMeterMax, this.playerRareMeter + 2.2 * delta);
    this.enemyRareMeter = Math.min(this.rareMeterMax, this.enemyRareMeter + 2.0 * delta);

    for (const k of Object.keys(this.cooldowns.PLAYER)) {
      this.cooldowns.PLAYER[k] = Math.max(0, this.cooldowns.PLAYER[k] - delta);
    }
    for (const k of Object.keys(this.cooldowns.ENEMY)) {
      this.cooldowns.ENEMY[k] = Math.max(0, this.cooldowns.ENEMY[k] - delta);
    }
    this.deployCooldowns.PLAYER = Math.max(0, this.deployCooldowns.PLAYER - delta);
    this.deployCooldowns.ENEMY = Math.max(0, this.deployCooldowns.ENEMY - delta);

    // 2. Simulate each lane deterministically
    for (let lane = 0; lane < NUM_LANES; lane++) {
      this.simulateLane(lane, delta);
    }

    // 3. Update particles & floating texts
    this.updateParticles(delta);

    // 4. Check win/loss conditions
    if (this.playerTerritory <= 0 || this.enemyTerritory <= 0) {
      this.isGameOver = true;
      const winner: Team = this.enemyTerritory <= 0 ? 'PLAYER' : 'ENEMY';
      const coinsEarned = winner === 'PLAYER' ? 150 : 40;
      if (winner === 'PLAYER') {
        sound.playVictory();
      } else {
        sound.playDefeat();
      }
      if (this.onMatchEnd) {
        this.onMatchEnd({
          winner,
          coinsEarned,
          durationSec: Math.round(this.matchDuration),
          unitsDeployed: this.unitsDeployedCount,
          unitsDefeated: this.unitsDefeatedCount,
          evolutionsTriggered: this.evolutionsTriggeredCount,
          playerTerritoryLeft: Math.round(this.playerTerritory),
          enemyTerritoryLeft: Math.round(this.enemyTerritory),
        });
      }
    }
  }

  private simulateLane(lane: number, delta: number): void {
    const pUnits = this.playerUnits[lane];
    const eUnits = this.enemyUnits[lane];

    pUnits.sort((a, b) => a.y - b.y);
    eUnits.sort((a, b) => b.y - a.y);

    for (const u of pUnits) this.tickUnit(u, delta);
    for (const u of eUnits) this.tickUnit(u, delta);

    let engaged = false;
    if (pUnits.length > 0 && eUnits.length > 0) {
      const pLead = pUnits[0];
      const eLead = eUnits[0];
      const pDef = ANIMAL_CATALOG[pLead.defId];
      const eDef = ANIMAL_CATALOG[eLead.defId];
      const minDistance = pDef.collisionRadius + eDef.collisionRadius;
      const gap = pLead.y - eLead.y;

      if (gap <= minDistance + 4) {
        engaged = true;
      }
    }

    if (!engaged) {
      this.advanceColumn(pUnits, -1, delta);
      this.advanceColumn(eUnits, 1, delta);
    } else {
      const pLead = pUnits[0];
      const eLead = eUnits[0];
      const pDef = ANIMAL_CATALOG[pLead.defId];
      const eDef = ANIMAL_CATALOG[eLead.defId];

      pLead.isCombatant = true;
      eLead.isCombatant = true;

      this.advanceTrailingAllies(pUnits, -1, delta);
      this.advanceTrailingAllies(eUnits, 1, delta);

      let pPush = this.computeColumnPush(pUnits);
      let ePush = this.computeColumnPush(eUnits);

      const laneX = this.getLaneCenterX(lane, (pLead.y + eLead.y) * 0.5);

      // Charge impact bonus
      if (pLead.hp > 0 && pDef.specialAbility === 'CHARGE_IMPACT' && !pLead.hasUsedCharge) {
        pLead.hasUsedCharge = true;
        pLead.attackAnimTimer = 0.35;
        pPush += (pDef.abilityPower || 30) * 2.5;
        this.applyDamage(eLead, pDef.abilityPower || 30, lane);
        sound.playClash(1.5);
        this.addFloatingText(laneX, eLead.y - 10, `RAM! -${pDef.abilityPower}`, '#F59E0B');
        this.spawnDust(laneX, eLead.y, 7, '#FDE047');
        this.spawnShockwaveRing(laneX, (pLead.y + eLead.y) * 0.5, 48, '#FBBF24');
      }

      if (eLead.hp > 0 && eDef.specialAbility === 'CHARGE_IMPACT' && !eLead.hasUsedCharge) {
        eLead.hasUsedCharge = true;
        eLead.attackAnimTimer = 0.35;
        ePush += (eDef.abilityPower || 30) * 2.5;
        this.applyDamage(pLead, eDef.abilityPower || 30, lane);
        sound.playClash(1.5);
        this.spawnShockwaveRing(laneX, (pLead.y + eLead.y) * 0.5, 48, '#F87171');
      }

      const netForce = pPush - ePush;
      let pushVelocity = 0;

      if (netForce > 0) {
        // Player pushes Enemy UP (-Y)
        const resist = Math.max(10, eDef.pushResist * (eLead.stunTimer > 0 ? 0.4 : 1.0));
        pushVelocity = -Math.min(95, Math.max(6, (netForce / resist) * 30));
        eLead.isPushedBack = true;
      } else if (netForce < 0) {
        // Enemy pushes Player DOWN (+Y)
        const resist = Math.max(10, pDef.pushResist * (pLead.stunTimer > 0 ? 0.4 : 1.0));
        pushVelocity = Math.min(95, Math.max(6, (Math.abs(netForce) / resist) * 30));
        pLead.isPushedBack = true;
      }

      const dy = pushVelocity * delta;
      pLead.y += dy;
      eLead.y = pLead.y - (pDef.collisionRadius + eDef.collisionRadius);

      this.enforceStackSpacing(pUnits, -1);
      this.enforceStackSpacing(eUnits, 1);

      const clashY = (pLead.y + eLead.y) * 0.5;
      if (Math.random() < (this.lowEffectsMode ? 0.1 : 0.25)) {
        this.spawnDust(laneX, clashY, 2, '#F8FAFC');
      }

      this.resolveAttacks(pLead, eLead, lane);
    }

    // Check territory boundary breaches
    for (const u of pUnits) {
      if (u.hp > 0 && u.y <= LANE_TOP_Y) {
        u.y = LANE_TOP_Y;
        const uDef = ANIMAL_CATALOG[u.defId];
        const damage = Math.min(uDef.territoryDps * delta, u.territoryDamageRemaining);
        this.enemyTerritory = Math.max(0, this.enemyTerritory - damage);
        u.territoryDamageRemaining = Math.max(0, u.territoryDamageRemaining - damage);
        if (u.territoryDamageRemaining <= 0.0001) {
          u.territoryDamageRemaining = 0;
          u.hp = 0;
          this.finishTerritorySiege(u, lane, uDef.primaryColor);
        }
      }
    }
    for (const u of eUnits) {
      if (u.hp > 0 && u.y >= LANE_BOTTOM_Y) {
        u.y = LANE_BOTTOM_Y;
        const uDef = ANIMAL_CATALOG[u.defId];
        const damage = Math.min(uDef.territoryDps * delta, u.territoryDamageRemaining);
        this.playerTerritory = Math.max(0, this.playerTerritory - damage);
        u.territoryDamageRemaining = Math.max(0, u.territoryDamageRemaining - damage);
        if (u.territoryDamageRemaining <= 0.0001) {
          u.territoryDamageRemaining = 0;
          u.hp = 0;
          this.finishTerritorySiege(u, lane, uDef.primaryColor);
        }
      }
    }

    this.playerUnits[lane] = pUnits.filter((u) => u.hp > 0);
    this.enemyUnits[lane] = eUnits.filter((u) => u.hp > 0);
  }

  private finishTerritorySiege(unit: UnitInstance, lane: number, color: string): void {
    const laneX = this.getLaneCenterX(lane, unit.y);
    this.spawnDust(laneX, unit.y, 8, color);
    this.spawnShockwaveRing(laneX, unit.y, 32, color);
  }

  private advanceColumn(units: UnitInstance[], dirSign: number, delta: number): void {
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const uDef = ANIMAL_CATALOG[u.defId];
      let spd = uDef.speed;
      if (u.slowTimer > 0) spd *= 0.5;
      if (u.stunTimer > 0) spd = 0;

      let desiredY = u.y + dirSign * spd * delta;
      if (i > 0) {
        const ahead = units[i - 1];
        const aheadDef = ANIMAL_CATALOG[ahead.defId];
        const minGap = aheadDef.collisionRadius + uDef.collisionRadius + 4;
        if (dirSign < 0) {
          desiredY = Math.max(desiredY, ahead.y + minGap);
        } else {
          desiredY = Math.min(desiredY, ahead.y - minGap);
        }
      }
      u.y = desiredY;
    }
  }

  private advanceTrailingAllies(units: UnitInstance[], dirSign: number, delta: number): void {
    for (let i = 1; i < units.length; i++) {
      const u = units[i];
      const uDef = ANIMAL_CATALOG[u.defId];
      const ahead = units[i - 1];
      const aheadDef = ANIMAL_CATALOG[ahead.defId];
      const minGap = aheadDef.collisionRadius + uDef.collisionRadius + 2;
      const desiredY = u.y + dirSign * uDef.speed * delta;
      if (dirSign < 0) {
        u.y = Math.max(desiredY, ahead.y + minGap);
        if (ahead.isPushedBack) u.isPushedBack = true;
      } else {
        u.y = Math.min(desiredY, ahead.y - minGap);
        if (ahead.isPushedBack) u.isPushedBack = true;
      }
    }
  }

  private enforceStackSpacing(units: UnitInstance[], dirSign: number): void {
    for (let i = 1; i < units.length; i++) {
      const ahead = units[i - 1];
      const cur = units[i];
      const aheadDef = ANIMAL_CATALOG[ahead.defId];
      const curDef = ANIMAL_CATALOG[cur.defId];
      const minGap = aheadDef.collisionRadius + curDef.collisionRadius + 2;

      if (dirSign < 0) {
        if (cur.y < ahead.y + minGap) {
          cur.y = ahead.y + minGap;
          cur.isPushedBack = true;
        }
      } else {
        if (cur.y > ahead.y - minGap) {
          cur.y = ahead.y - minGap;
          cur.isPushedBack = true;
        }
      }
    }
  }

  private computeColumnPush(units: UnitInstance[]): number {
    if (units.length === 0) return 0;
    const lead = units[0];
    const leadDef = ANIMAL_CATALOG[lead.defId];
    let total = leadDef.pushPower * (lead.stunTimer > 0 ? 0.35 : 1.0);

    for (let i = 1; i < units.length; i++) {
      const prev = units[i - 1];
      const cur = units[i];
      const prevDef = ANIMAL_CATALOG[prev.defId];
      const curDef = ANIMAL_CATALOG[cur.defId];
      const gap = Math.abs(cur.y - prev.y);
      const touchDist = prevDef.collisionRadius + curDef.collisionRadius + 8;

      if (gap <= touchDist) {
        total += curDef.pushPower * 0.55;
      } else {
        break;
      }
    }
    return total;
  }

  private resolveAttacks(pLead: UnitInstance, eLead: UnitInstance, lane: number): void {
    if (pLead.hp <= 0 || eLead.hp <= 0) return;
    const pDef = ANIMAL_CATALOG[pLead.defId];
    const eDef = ANIMAL_CATALOG[eLead.defId];
    const laneX = this.getLaneCenterX(lane, (pLead.y + eLead.y) * 0.5);

    if (pLead.attackTimer <= 0 && pLead.stunTimer <= 0) {
      pLead.attackTimer = 1.05;
      pLead.attackAnimTimer = 0.32;
      const dmg = this.applyDamage(eLead, pDef.attack, lane);
      this.addFloatingText(laneX - 18, eLead.y - 12, `-${dmg}`, '#EF4444');
      sound.playAnimalFight(pDef.faction, pDef.rarity === 'COMMON' ? 0.9 : 1.3);

      if (pLead.abilityTimer <= 0 && pDef.specialAbility !== 'NONE') {
        this.executeSpecialAbility(pLead, lane);
      }
    }

    if (eLead.attackTimer <= 0 && eLead.stunTimer <= 0 && eLead.hp > 0) {
      eLead.attackTimer = 1.05;
      eLead.attackAnimTimer = 0.32;
      const dmg = this.applyDamage(pLead, eDef.attack, lane);
      this.addFloatingText(laneX + 18, pLead.y + 12, `-${dmg}`, '#F97316');
      sound.playAnimalFight(eDef.faction, eDef.rarity === 'COMMON' ? 0.85 : 1.2);

      if (eLead.abilityTimer <= 0 && eDef.specialAbility !== 'NONE') {
        this.executeSpecialAbility(eLead, lane);
      }
    }
  }

  private executeSpecialAbility(unit: UnitInstance, lane: number): void {
    const def = ANIMAL_CATALOG[unit.defId];
    unit.abilityTimer = 5.5;
    unit.attackAnimTimer = 0.4;
    const laneX = this.getLaneCenterX(lane, unit.y);

    switch (def.specialAbility) {
      case 'HEADBUTT_STUN': {
        const oppGroup = unit.team === 'PLAYER' ? this.enemyUnits[lane] : this.playerUnits[lane];
        if (oppGroup.length > 0) {
          const oppLead = oppGroup[0];
          if (oppLead.hp > 0) {
            oppLead.stunTimer = 2.2;
            const dmg = this.applyDamage(oppLead, def.abilityPower || 50, lane);
            this.addFloatingText(laneX, oppLead.y - 14, `STUN! -${dmg}`, '#EAB308');
            this.spawnShockwaveRing(laneX, oppLead.y, 65, '#F59E0B');
            this.screenShake = 7;
            sound.playClash(1.8);
          }
        }
        break;
      }

      case 'GOLDEN_AURA': {
        sound.playGoldenAura();
        this.spawnAuraBurst(laneX, unit.y, '#FBBF24');
        this.spawnShockwaveRing(laneX, unit.y, 175, '#FDE047');
        this.screenShake = 11;
        this.hitStopTimer = 0.05;

        const radius = def.abilityRadius || 180;
        const enemyGroup = unit.team === 'PLAYER' ? this.enemyUnits : this.playerUnits;
        const allyGroup = unit.team === 'PLAYER' ? this.playerUnits : this.enemyUnits;

        for (let l = 0; l < NUM_LANES; l++) {
          for (const opp of enemyGroup[l]) {
            if (opp.hp <= 0) continue;
            const lx = this.getLaneCenterX(l, opp.y);
            const dist = Math.hypot(lx - laneX, opp.y - unit.y);
            if (dist <= radius) {
              const dmg = this.applyDamage(opp, def.abilityPower || 120, l);
              opp.y += unit.team === 'PLAYER' ? -48 : 48;
              opp.isPushedBack = true;
              this.addFloatingText(lx, opp.y, `-${dmg}`, '#EF4444');
            }
          }
          for (const ally of allyGroup[l]) {
            if (ally.hp <= 0) continue;
            const allyX = this.getLaneCenterX(l, ally.y);
            const dist = Math.hypot(allyX - laneX, ally.y - unit.y);
            if (dist <= radius) {
              ally.hp = Math.min(ally.maxHp, ally.hp + 60);
              this.addFloatingText(allyX, ally.y, '+60 HP', '#22C55E');
            }
          }
        }
        break;
      }

      case 'THUNDER_CHARGE': {
        sound.playLightning();
        this.screenShake = 9;
        this.spawnShockwaveRing(laneX, unit.y, 110, '#38BDF8');
        const enemyGroup = unit.team === 'PLAYER' ? this.enemyUnits[lane] : this.playerUnits[lane];
        let hits = 0;
        let prevX = laneX;
        let prevY = unit.y;
        for (const opp of enemyGroup) {
          if (hits < 3 && opp.hp > 0) {
            const oppX = this.getLaneCenterX(lane, opp.y);
            const dmg = this.applyDamage(opp, def.abilityPower || 135, lane);
            opp.stunTimer = 1.6;
            opp.y += unit.team === 'PLAYER' ? -36 : 36;
            opp.isPushedBack = true;
            this.addFloatingText(laneX, opp.y, `ZAP! -${dmg}`, '#38BDF8');
            this.spawnLightningArc(prevX, prevY, oppX, opp.y);
            prevX = oppX;
            prevY = opp.y;
            hits++;
          }
        }
        break;
      }

      case 'ICE_FROST_NOVA': {
        sound.playGoldenAura();
        const radius = def.abilityRadius || 170;
        this.spawnShockwaveRing(laneX, unit.y, radius, '#7DD3FC');
        const enemyGroup = unit.team === 'PLAYER' ? this.enemyUnits : this.playerUnits;
        for (let l = 0; l < NUM_LANES; l++) {
          for (const opp of enemyGroup[l]) {
            if (opp.hp <= 0) continue;
            const lx = this.getLaneCenterX(l, opp.y);
            const dist = Math.hypot(lx - laneX, opp.y - unit.y);
            if (dist <= radius) {
              opp.slowTimer = 4.0;
              const dmg = this.applyDamage(opp, def.abilityPower || 90, l);
              this.addFloatingText(lx, opp.y, `FROZEN! -${dmg}`, '#7DD3FC');
            }
          }
        }
        break;
      }

      case 'RHINO_STAMPEDE':
      case 'LION_ROAR': {
        sound.playClash(2.0);
        this.screenShake = 10;
        this.spawnShockwaveRing(laneX, unit.y, 145, def.accentColor);
        const oppGroup = unit.team === 'PLAYER' ? this.enemyUnits[lane] : this.playerUnits[lane];
        for (const opp of oppGroup.slice(0, 2)) {
          if (opp.hp <= 0) continue;
          const dmg = this.applyDamage(opp, def.abilityPower || 110, lane);
          opp.stunTimer = 1.8;
          opp.y += unit.team === 'PLAYER' ? -45 : 45;
          this.addFloatingText(laneX, opp.y, `CRUSH! -${dmg}`, '#F59E0B');
        }
        break;
      }
    }
  }

  private applyDamage(unit: UnitInstance, rawDmg: number, lane: number): number {
    // A unit can be hit several times during a single lane step; only its first
    // lethal hit should award evolution meter or spawn defeat effects.
    if (unit.hp <= 0 || rawDmg <= 0) return 0;
    const def = ANIMAL_CATALOG[unit.defId];
    const mitigated = Math.max(rawDmg * 0.2, rawDmg - def.defense * 0.35);
    unit.hp = Math.max(0, unit.hp - mitigated);
    unit.hitFlashTimer = 0.14;

    if (unit.hp <= 0) {
      this.unitsDefeatedCount++;
      sound.playAnimalDeath(def.faction);
      if (unit.team === 'PLAYER') {
        this.enemyRareMeter = Math.min(this.rareMeterMax, this.enemyRareMeter + 8.0);
      } else {
        this.playerRareMeter = Math.min(this.rareMeterMax, this.playerRareMeter + 8.0);
      }
      const lx = this.getLaneCenterX(lane, unit.y);
      this.spawnDust(lx, unit.y, 9, def.primaryColor);
      this.spawnShockwaveRing(lx, unit.y, def.collisionRadius * 1.3, '#FFFFFF');
    }
    return Math.round(mitigated);
  }

  private tickUnit(unit: UnitInstance, delta: number): void {
    if (unit.stunTimer > 0) unit.stunTimer = Math.max(0, unit.stunTimer - delta);
    if (unit.slowTimer > 0) unit.slowTimer = Math.max(0, unit.slowTimer - delta);
    if (unit.hitFlashTimer > 0) unit.hitFlashTimer = Math.max(0, unit.hitFlashTimer - delta);
    if (unit.attackAnimTimer > 0) unit.attackAnimTimer = Math.max(0, unit.attackAnimTimer - delta);
    if (unit.spawnAnimTimer > 0) unit.spawnAnimTimer = Math.max(0, unit.spawnAnimTimer - delta);

    unit.blinkTimer -= delta;
    if (unit.blinkTimer <= -0.15) {
      unit.blinkTimer = 2.2 + Math.random() * 2.5;
    }

    const speedFactor = unit.slowTimer > 0 ? 0.5 : 1.0;
    if (unit.stunTimer <= 0) {
      unit.attackTimer = Math.max(0, unit.attackTimer - delta * speedFactor);
      unit.abilityTimer = Math.max(0, unit.abilityTimer - delta * speedFactor);
    }
    unit.walkBob += delta * (unit.isCombatant ? 5.5 : 9.5) * speedFactor;
    unit.isCombatant = false;
    unit.isPushedBack = false;

    const def = ANIMAL_CATALOG[unit.defId];
    if (unit.scale > def.sizeScale) {
      unit.scale = Math.max(def.sizeScale, unit.scale - delta * 1.5);
    }
  }

  public getLaneCenterX(lane: number, y: number = (LANE_TOP_Y + LANE_BOTTOM_Y) * 0.5): number {
    const safeLane = Math.max(0, Math.min(NUM_LANES - 1, lane));
    const progress = Math.max(0, Math.min(1, (y - LANE_TOP_Y) / (LANE_BOTTOM_Y - LANE_TOP_Y)));
    const path = this.isLegendaryField ? DARK_LANE_X : FARM_LANE_X;
    const pathProgress = progress < 0.5 ? progress * 2 : (progress - 0.5) * 2;
    const pathStart = progress < 0.5 ? path.top[safeLane] : path.middle[safeLane];
    const pathEnd = progress < 0.5 ? path.middle[safeLane] : path.bottom[safeLane];
    const pathX = pathStart + (pathEnd - pathStart) * pathProgress;

    if (this.isLegendaryField && this.arenaTransitionTimer > 0) {
      const rawBlend = Math.max(0, Math.min(1, 1 - this.arenaTransitionTimer / this.arenaTransitionMax));
      const blend = rawBlend * rawBlend * (3 - 2 * rawBlend);
      const farmStart = progress < 0.5 ? FARM_LANE_X.top[safeLane] : FARM_LANE_X.middle[safeLane];
      const farmEnd = progress < 0.5 ? FARM_LANE_X.middle[safeLane] : FARM_LANE_X.bottom[safeLane];
      const farmX = farmStart + (farmEnd - farmStart) * pathProgress;
      return farmX + (pathX - farmX) * blend;
    }

    return pathX;
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      id: this.nextTextId++,
      x,
      y,
      text,
      color,
      life: 0.7,
      maxLife: 0.7,
      scale: 1.0,
    });
  }

  private spawnDust(x: number, y: number, count: number, color: string): void {
    const actualCount = this.lowEffectsMode ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < actualCount; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 65;
      this.particles.push({
        id: this.nextParticleId++,
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.38 + Math.random() * 0.25,
        maxLife: 0.63,
        size: 5 + Math.random() * 6,
        color,
        shape: 'smoke',
      });
    }
  }

  private spawnShockwaveRing(x: number, y: number, maxRadius: number, color: string): void {
    if (this.particles.length >= MAX_PARTICLES) return;
    this.particles.push({
      id: this.nextParticleId++,
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.38,
      maxLife: 0.38,
      size: maxRadius,
      color,
      shape: 'ring',
    });
  }

  private spawnLightningArc(x1: number, y1: number, x2: number, y2: number): void {
    this.particles.push({
      id: this.nextParticleId++,
      x: x1,
      y: y1,
      tx: x2,
      ty: y2,
      vx: 0,
      vy: 0,
      life: 0.32,
      maxLife: 0.32,
      size: 4,
      color: '#38BDF8',
      shape: 'lightning',
    });
  }

  private spawnAuraBurst(x: number, y: number, color: string): void {
    const count = this.lowEffectsMode ? 10 : 20;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const angle = (i / count) * Math.PI * 2;
      const speed = 65 + Math.random() * 90;
      this.particles.push({
        id: this.nextParticleId++,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.6,
        maxLife: 0.6,
        size: 6 + Math.random() * 5,
        color,
        shape: 'star',
      });
    }
  }

  private updateParticles(delta: number): void {
    for (const p of this.particles) {
      p.life -= delta;
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const t of this.floatingTexts) {
      t.life -= delta;
      t.y -= delta * 45;
    }
    this.floatingTexts = this.floatingTexts.filter((t) => t.life > 0);
  }
}
