/**
 * Sheep vs Cow: Animal Territory Battle
 * Core Game Types & Data Catalog
 */

export type Faction = 'SHEEP' | 'COW';
export type Team = 'PLAYER' | 'ENEMY';
export type Rarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export type LegendaryArenaTheme = 'none' | 'golden' | 'thunder' | 'ice' | 'rhino' | 'lion';

export type SpecialAbilityType =
  | 'NONE'
  | 'CHARGE_IMPACT'   // Bonus knockback & burst on initial collision
  | 'HEADBUTT_STUN'   // Stuns frontline enemy, reducing push resistance
  | 'GOLDEN_AURA'      // Radiant Charge: Area damage, pushback, and ally heal
  | 'THUNDER_CHARGE'  // Chain lightning damages up to 3 units & disrupts advance
  | 'RHINO_STAMPEDE'  // Unstoppable push multiplier
  | 'ICE_FROST_NOVA'  // Freezes enemies, cutting speed and push power by 50%
  | 'LION_ROAR';       // Roar weakens enemy attack damage

export interface AnimalDefinition {
  id: string;
  name: string;
  subtitle: string;
  faction: Faction;
  rarity: Rarity;
  cost: number;
  cooldownSec: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;        // pixels per second along lane
  pushPower: number;    // force applied to opposing unit
  pushResist: number;   // resistance against being pushed backward
  collisionRadius: number;
  territoryDps: number; // damage to territory meter per second when reaching end
  specialAbility: SpecialAbilityType;
  abilityName?: string;
  abilityDesc?: string;
  abilityPower?: number;
  abilityRadius?: number;
  nextEvoId?: string;
  badgeColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  sizeScale: number;
  hasAura?: 'golden' | 'thunder' | 'ice' | 'rhino' | 'lion' | 'none';
}

export interface UnitInstance {
  id: number;
  defId: string;
  team: Team;
  lane: number;
  y: number;               // Vertical position (0 to 1000)
  territoryDamageRemaining: number; // Finite siege damage available after reaching the opposing territory
  hp: number;
  maxHp: number;
  attackTimer: number;
  abilityTimer: number;
  stunTimer: number;
  slowTimer: number;
  hitFlashTimer: number;
  attackAnimTimer: number; // Controls headbutt lunge animation (0.35s -> 0)
  spawnAnimTimer: number;  // Controls pop-in entrance animation (0.3s -> 0)
  blinkTimer: number;      // Controls eye blink cycle
  isPushedBack: boolean;   // True when unit is being displaced backward
  hasUsedCharge: boolean;
  isCombatant: boolean;
  scale: number;
  walkBob: number;
}

export interface CombatParticle {
  id: number;
  x: number;
  y: number;
  tx?: number;             // Target X for lightning arcs
  ty?: number;             // Target Y for lightning arcs
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'spark' | 'smoke' | 'ring' | 'lightning' | 'grass' | 'snow' | 'star';
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface EvolutionSummary {
  oldName: string;
  newName: string;
  oldDef: AnimalDefinition;
  newDef: AnimalDefinition;
  hpDiff: number;
  atkDiff: number;
  defDiff: number;
  spdDiff: number;
  abilityName: string;
  abilityDesc: string;
}

export interface MatchStats {
  winner: Team;
  coinsEarned: number;
  durationSec: number;
  unitsDeployed: number;
  unitsDefeated: number;
  evolutionsTriggered: number;
  playerTerritoryLeft: number;
  enemyTerritoryLeft: number;
}

export type AIDifficulty = 'EASY' | 'NORMAL' | 'HARD';

export interface GameSaveData {
  version: number;
  level: number;
  coins: number;
  selectedFaction: Faction;
  aiDifficulty: AIDifficulty;
  soundEnabled: boolean;
  musicEnabled: boolean;
  lowEffectsMode?: boolean;
  upgrades: Record<string, number>; // animalId -> level (1-5)
  matchHistory: {
    won: boolean;
    coins: number;
    duration: number;
    timestamp: number;
  }[];
}

// Complete animal definitions matching the visual designs in image_4a4cfee5.png & image_79b17ec2.png
export const ANIMAL_CATALOG: Record<string, AnimalDefinition> = {
  // === SHEEP LINEUP ===
  sheep_normal: {
    id: 'sheep_normal',
    name: 'Normal Sheep',
    subtitle: 'Fast · Agile · Stronger Together',
    faction: 'SHEEP',
    rarity: 'COMMON',
    cost: 50,
    cooldownSec: 1.2,
    maxHp: 100,
    attack: 15,
    defense: 5,
    speed: 70,
    pushPower: 22,
    pushResist: 16,
    collisionRadius: 24,
    territoryDps: 4.0,
    specialAbility: 'NONE',
    nextEvoId: 'sheep_medium',
    badgeColor: '#64748B',
    primaryColor: '#FFFFFF',
    secondaryColor: '#E2E8F0',
    accentColor: '#F472B6',
    sizeScale: 0.92,
    hasAura: 'none',
  },
  sheep_medium: {
    id: 'sheep_medium',
    name: 'Medium Sheep',
    subtitle: 'Resilient Flock Member',
    faction: 'SHEEP',
    rarity: 'COMMON',
    cost: 65,
    cooldownSec: 1.8,
    maxHp: 150,
    attack: 25,
    defense: 10,
    speed: 60,
    pushPower: 35,
    pushResist: 28,
    collisionRadius: 27,
    territoryDps: 5.5,
    specialAbility: 'CHARGE_IMPACT',
    abilityName: 'Flock Ram',
    abilityDesc: 'Deals 20 bonus burst damage on first clash.',
    abilityPower: 20,
    nextEvoId: 'sheep_big',
    badgeColor: '#64748B',
    primaryColor: '#F8FAFC',
    secondaryColor: '#CBD5E1',
    accentColor: '#D97706',
    sizeScale: 1.04,
    hasAura: 'none',
  },
  sheep_big: {
    id: 'sheep_big',
    name: 'Powerful Sheep',
    subtitle: 'Heavy Wool Frontline Anchor',
    faction: 'SHEEP',
    rarity: 'RARE',
    cost: 70,
    cooldownSec: 2.2,
    maxHp: 250,
    attack: 40,
    defense: 20,
    speed: 50,
    pushPower: 50,
    pushResist: 45,
    collisionRadius: 31,
    territoryDps: 7.0,
    specialAbility: 'CHARGE_IMPACT',
    abilityName: 'Wooly Ram',
    abilityDesc: 'Deals 35 bonus knockback on initial lane collision.',
    abilityPower: 35,
    nextEvoId: 'sheep_alpha',
    badgeColor: '#0284C7',
    primaryColor: '#FFFBEB',
    secondaryColor: '#D6D3D1',
    accentColor: '#B45309',
    sizeScale: 1.16,
    hasAura: 'none',
  },
  sheep_alpha: {
    id: 'sheep_alpha',
    name: 'Alpha Sheep',
    subtitle: 'Golden-Horned Chieftain',
    faction: 'SHEEP',
    rarity: 'EPIC',
    cost: 100,
    cooldownSec: 3.5,
    maxHp: 400,
    attack: 70,
    defense: 35,
    speed: 45,
    pushPower: 75,
    pushResist: 70,
    collisionRadius: 35,
    territoryDps: 10.0,
    specialAbility: 'HEADBUTT_STUN',
    abilityName: 'Royal Headbutt',
    abilityDesc: 'Stuns the frontline enemy for 2.0s and cracks their defense.',
    abilityPower: 55,
    nextEvoId: 'sheep_golden',
    badgeColor: '#9333EA',
    primaryColor: '#FEF9C3',
    secondaryColor: '#FDE047',
    accentColor: '#F59E0B',
    sizeScale: 1.28,
    hasAura: 'none',
  },
  sheep_golden: {
    id: 'sheep_golden',
    name: 'Golden Sheep',
    subtitle: 'Legendary Sun Herald',
    faction: 'SHEEP',
    rarity: 'LEGENDARY',
    cost: 140,
    cooldownSec: 6.0,
    maxHp: 700,
    attack: 120,
    defense: 60,
    speed: 60,
    pushPower: 120,
    pushResist: 100,
    collisionRadius: 40,
    territoryDps: 16.0,
    specialAbility: 'GOLDEN_AURA',
    abilityName: 'Radiant Charge & Golden Aura',
    abilityDesc: 'Blasts nearby enemies (-120 AoE), heals allies (+60 HP), and forces huge knockback.',
    abilityPower: 120,
    abilityRadius: 180,
    badgeColor: '#EAB308',
    primaryColor: '#FDE047',
    secondaryColor: '#EAB308',
    accentColor: '#38BDF8',
    sizeScale: 1.48,
    hasAura: 'golden',
  },

  // === COW LINEUP ===
  cow_normal: {
    id: 'cow_normal',
    name: 'Normal Cow',
    subtitle: 'Powerful · Durable · Unstoppable',
    faction: 'COW',
    rarity: 'COMMON',
    cost: 60,
    cooldownSec: 1.4,
    maxHp: 120,
    attack: 20,
    defense: 8,
    speed: 60,
    pushPower: 28,
    pushResist: 22,
    collisionRadius: 25,
    territoryDps: 4.5,
    specialAbility: 'NONE',
    nextEvoId: 'cow_medium',
    badgeColor: '#64748B',
    primaryColor: '#FFFFFF',
    secondaryColor: '#1E293B',
    accentColor: '#FDA4AF',
    sizeScale: 0.95,
    hasAura: 'none',
  },
  cow_medium: {
    id: 'cow_medium',
    name: 'Medium Cow',
    subtitle: 'Stout Pasture Bruiser',
    faction: 'COW',
    rarity: 'COMMON',
    cost: 75,
    cooldownSec: 2.0,
    maxHp: 180,
    attack: 35,
    defense: 15,
    speed: 50,
    pushPower: 42,
    pushResist: 36,
    collisionRadius: 28,
    territoryDps: 6.0,
    specialAbility: 'CHARGE_IMPACT',
    abilityName: 'Hoof Smash',
    abilityDesc: 'Deals 25 initial clash impact damage.',
    abilityPower: 25,
    nextEvoId: 'cow_big',
    badgeColor: '#64748B',
    primaryColor: '#F8FAFC',
    secondaryColor: '#0F172A',
    accentColor: '#FB7185',
    sizeScale: 1.06,
    hasAura: 'none',
  },
  cow_big: {
    id: 'cow_big',
    name: 'Powerful Cow',
    subtitle: 'Heavy Bull Tank',
    faction: 'COW',
    rarity: 'RARE',
    cost: 90,
    cooldownSec: 2.5,
    maxHp: 300,
    attack: 60,
    defense: 25,
    speed: 40,
    pushPower: 60,
    pushResist: 55,
    collisionRadius: 32,
    territoryDps: 8.0,
    specialAbility: 'CHARGE_IMPACT',
    abilityName: 'Heavy Hoof Stamp',
    abilityDesc: 'High momentum charge that pushes the opposing line back.',
    abilityPower: 45,
    nextEvoId: 'cow_alpha_bull',
    badgeColor: '#0284C7',
    primaryColor: '#F1F5F9',
    secondaryColor: '#090D16',
    accentColor: '#F43F5E',
    sizeScale: 1.18,
    hasAura: 'none',
  },
  cow_alpha_bull: {
    id: 'cow_alpha_bull',
    name: 'Alpha Bull',
    subtitle: 'Raging Horn Titan',
    faction: 'COW',
    rarity: 'EPIC',
    cost: 120,
    cooldownSec: 4.0,
    maxHp: 500,
    attack: 100,
    defense: 45,
    speed: 35,
    pushPower: 90,
    pushResist: 82,
    collisionRadius: 36,
    territoryDps: 12.0,
    specialAbility: 'HEADBUTT_STUN',
    abilityName: 'Crimson Gore',
    abilityDesc: 'Gores the enemy lead, dealing 75 damage and stunning for 2.2s.',
    abilityPower: 75,
    nextEvoId: 'cow_thunder_bull',
    badgeColor: '#9333EA',
    primaryColor: '#27171A',
    secondaryColor: '#451A1C',
    accentColor: '#EF4444',
    sizeScale: 1.32,
    hasAura: 'none',
  },
  cow_thunder_bull: {
    id: 'cow_thunder_bull',
    name: 'Thunder Bull',
    subtitle: 'Storm Incarnate',
    faction: 'COW',
    rarity: 'LEGENDARY',
    cost: 150,
    cooldownSec: 6.5,
    maxHp: 800,
    attack: 160,
    defense: 75,
    speed: 50,
    pushPower: 130,
    pushResist: 110,
    collisionRadius: 42,
    territoryDps: 18.0,
    specialAbility: 'THUNDER_CHARGE',
    abilityName: 'Thunder Charge',
    abilityDesc: 'Strikes up to 3 enemies with chain lightning, dealing 135 damage and stunning.',
    abilityPower: 135,
    badgeColor: '#EAB308',
    primaryColor: '#0F172A',
    secondaryColor: '#1E3A8A',
    accentColor: '#38BDF8',
    sizeScale: 1.50,
    hasAura: 'thunder',
  },

  // === OTHER RARE TRANSFORMATIONS ===
  legend_rhino: {
    id: 'legend_rhino',
    name: 'Rhino Beast',
    subtitle: 'Unstoppable Iron Horn',
    faction: 'COW',
    rarity: 'LEGENDARY',
    cost: 160,
    cooldownSec: 7.0,
    maxHp: 950,
    attack: 140,
    defense: 85,
    speed: 45,
    pushPower: 150,
    pushResist: 135,
    collisionRadius: 42,
    territoryDps: 19.0,
    specialAbility: 'RHINO_STAMPEDE',
    abilityName: 'Armored Stampede',
    abilityDesc: 'Doubles pushing power and shatters enemy footing for 3.5s.',
    abilityPower: 110,
    badgeColor: '#EAB308',
    primaryColor: '#64748B',
    secondaryColor: '#334155',
    accentColor: '#F59E0B',
    sizeScale: 1.52,
    hasAura: 'rhino',
  },
  legend_lion: {
    id: 'legend_lion',
    name: 'Lion King',
    subtitle: 'Golden Savanna Sovereign',
    faction: 'SHEEP',
    rarity: 'LEGENDARY',
    cost: 155,
    cooldownSec: 6.5,
    maxHp: 820,
    attack: 175,
    defense: 70,
    speed: 55,
    pushPower: 125,
    pushResist: 105,
    collisionRadius: 40,
    territoryDps: 17.5,
    specialAbility: 'LION_ROAR',
    abilityName: 'Terrifying Roar',
    abilityDesc: 'Roars loudly, cutting enemy attack damage and stunning nearby foes.',
    abilityPower: 125,
    badgeColor: '#EAB308',
    primaryColor: '#F59E0B',
    secondaryColor: '#B45309',
    accentColor: '#FEF08A',
    sizeScale: 1.48,
    hasAura: 'lion',
  },
  legend_ice_ram: {
    id: 'legend_ice_ram',
    name: 'Ice Ram',
    subtitle: 'Glacial Mountain Emperor',
    faction: 'SHEEP',
    rarity: 'LEGENDARY',
    cost: 150,
    cooldownSec: 6.5,
    maxHp: 780,
    attack: 135,
    defense: 65,
    speed: 55,
    pushPower: 115,
    pushResist: 95,
    collisionRadius: 39,
    territoryDps: 16.0,
    specialAbility: 'ICE_FROST_NOVA',
    abilityName: 'Glacial Nova',
    abilityDesc: 'Freezes all nearby opponents, reducing their speed and push power by 50% for 4s.',
    abilityPower: 105,
    abilityRadius: 170,
    badgeColor: '#EAB308',
    primaryColor: '#BAE6FD',
    secondaryColor: '#0284C7',
    accentColor: '#E0F2FE',
    sizeScale: 1.46,
    hasAura: 'ice',
  },
};

export const DEFAULT_SHEEP_DECK = ['sheep_normal', 'sheep_big', 'cow_normal', 'sheep_alpha', 'cow_alpha_bull'];
export const DEFAULT_COW_DECK = ['cow_normal', 'cow_big', 'sheep_normal', 'cow_alpha_bull', 'sheep_alpha'];
