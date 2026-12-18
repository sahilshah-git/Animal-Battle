/**
 * 2D canvas battlefield renderer using the supplied farm and legendary arena artwork.
 * Unit positions, lane selection, and effects are mapped to each image's perspective paths.
 */

import React, { useRef, useEffect } from 'react';
import {
  BattleSimulation,
  NUM_LANES,
  LANE_TOP_Y,
  LANE_BOTTOM_Y,
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
} from '../game/simulation';
import { ANIMAL_CATALOG, LegendaryArenaTheme, UnitInstance } from '../game/types';
import { BATTLE_CHARACTER_SPRITES, drawAnimalUnit25D } from './AnimalArtwork';

interface BattlefieldCanvasProps {
  simulation: BattleSimulation;
  selectedLane: number;
  onLaneClick: (laneIndex: number, side: 'TOP' | 'BOTTOM') => void;
}

// Pre-computed static decorative positions so scenery never flickers
const GRASS_TUFTS = Array.from({ length: 38 }, (_, i) => ({
  x: 34 + ((i * 137) % (VIRTUAL_WIDTH - 68)),
  y: LANE_TOP_Y + 25 + ((i * 193) % (LANE_BOTTOM_Y - LANE_TOP_Y - 50)),
  type: i % 5 === 0 ? 'flower_yellow' : i % 7 === 0 ? 'flower_white' : 'tuft',
}));

const AMBIENT_MOTES = Array.from({ length: 26 }, (_, i) => ({
  baseX: (i * 97) % VIRTUAL_WIDTH,
  baseY: (i * 151) % VIRTUAL_HEIGHT,
  speed: 14 + (i % 5) * 6,
  size: 2 + (i % 3) * 1.5,
  phase: i * 0.9,
}));

const ART_BOARD_WIDTH = VIRTUAL_HEIGHT * (2 / 3);
const ART_BOARD = {
  x: (VIRTUAL_WIDTH - ART_BOARD_WIDTH) * 0.5,
  y: 0,
  width: ART_BOARD_WIDTH,
  height: VIRTUAL_HEIGHT,
};
const ART_LANE_TOP_Y = 120;
const ART_LANE_BOTTOM_Y = 900;

export const BattlefieldCanvas: React.FC<BattlefieldCanvasProps> = ({
  simulation,
  selectedLane,
  onLaneClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const farmArenaRef = useRef<HTMLImageElement | null>(null);
  const darkArenaRef = useRef<HTMLImageElement | null>(null);
  const battleSpritesRef = useRef<Record<string, HTMLImageElement>>({});

  useEffect(() => {
    const farm = new Image();
    farm.decoding = 'async';
    farm.src = '/assets/arenas/farm_battlefield_full.png';
    farmArenaRef.current = farm;
    battleSpritesRef.current = Object.fromEntries(
      Object.entries(BATTLE_CHARACTER_SPRITES).map(([animalId, src]) => {
        const image = new Image();
        image.decoding = 'async';
        image.src = src;
        return [animalId, image];
      })
    );
    return () => {
      farmArenaRef.current = null;
      darkArenaRef.current = null;
      battleSpritesRef.current = {};
    };
  }, []);

  // The large legendary backdrop is not needed for the opening battle; defer it
  // until the first evolution instead of loading roughly 3 MB on every match.
  useEffect(() => {
    if (!simulation.isLegendaryField || darkArenaRef.current) return;
    const dark = new Image();
    dark.decoding = 'async';
    dark.src = '/assets/arenas/dark_legendary_battlefield.png';
    darkArenaRef.current = dark;
  }, [simulation.isLegendaryField]);

  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderLoop = (time: number) => {
      ctx.save();

      // Screen shake translation
      if (simulation.screenShake > 0) {
        const shakeX = (Math.random() - 0.5) * simulation.screenShake;
        const shakeY = (Math.random() - 0.5) * simulation.screenShake;
        ctx.translate(shakeX, shakeY);
      }

      // 1. Draw the supplied arena art inside a fixed virtual-coordinate frame.
      ctx.fillStyle = '#12351D';
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      drawArenaArtwork(ctx, farmArenaRef.current, 1);
      if (simulation.isLegendaryField) {
        const rawProgress = simulation.arenaTransitionMax > 0
          ? 1 - simulation.arenaTransitionTimer / simulation.arenaTransitionMax
          : 1;
        const progress = Math.max(0, Math.min(1, rawProgress));
        const transitionProgress = progress * progress * (3 - 2 * progress);

        drawArenaArtwork(ctx, darkArenaRef.current, transitionProgress);

        // Keep a brief expanding energy ring while the two fields blend.
        if (progress > 0 && progress < 1) {
          ctx.save();
          ctx.globalAlpha = 1 - progress;
          ctx.strokeStyle = simulation.legendaryTheme === 'thunder' || simulation.legendaryTheme === 'ice'
            ? '#38BDF8'
            : '#FACC15';
          ctx.lineWidth = 8 * (1 - progress * 0.45);
          ctx.beginPath();
          ctx.arc(
            simulation.arenaTransitionOrigin.x,
            mapArenaY(simulation.arenaTransitionOrigin.y),
            progress * 1150,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }
      }

      drawSelectedArenaLane(ctx, simulation, selectedLane, time);

      // 2. Render All Units (Y-Sorted for accurate 2.5D depth overlapping)
      const allUnits: UnitInstance[] = [];
      for (let l = 0; l < NUM_LANES; l++) {
        allUnits.push(...simulation.playerUnits[l], ...simulation.enemyUnits[l]);
      }
      allUnits.sort((a, b) => a.y - b.y);

      for (const unit of allUnits) {
        const laneWidth =
          laneEdgeX(simulation, unit.lane, 'right', unit.y) -
          laneEdgeX(simulation, unit.lane, 'left', unit.y);
        const unitRadius = ANIMAL_CATALOG[unit.defId]?.collisionRadius ?? 24;
        const fitScale = Math.min(1, (laneWidth / (unitRadius * 2.55)) * 0.92);
        drawAnimalUnit25D(
          ctx,
          unit,
          time,
          simulation.getLaneCenterX(unit.lane, unit.y),
          mapArenaY(unit.y),
          fitScale,
          battleSpritesRef.current[unit.defId]
        );
      }

      // 3. Render Combat Particles (Shockwave rings, lightning bolts, dust puffs, stars)
      for (const p of simulation.particles) {
        ctx.save();
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;

        if (p.shape === 'smoke') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, mapArenaY(p.y), p.size * (1 + (1 - alpha) * 0.8), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'ring') {
          const progress = 1.0 - alpha;
          const currentRadius = 12 + p.size * progress;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4.5 * alpha;
          ctx.beginPath();
          ctx.ellipse(p.x, mapArenaY(p.y), currentRadius, currentRadius * 0.55, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.shape === 'lightning' && p.tx !== undefined && p.ty !== undefined) {
          ctx.strokeStyle = '#E0F2FE';
          ctx.shadowColor = '#38BDF8';
          ctx.shadowBlur = 12;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(p.x, mapArenaY(p.y));
          const midX = (p.x + p.tx) * 0.5 + (Math.random() - 0.5) * 28;
          const midY = (p.y + p.ty) * 0.5 + (Math.random() - 0.5) * 16;
          ctx.lineTo(midX, mapArenaY(midY));
          ctx.lineTo(p.tx, mapArenaY(p.ty));
          ctx.stroke();
        } else if (p.shape === 'star' || p.shape === 'spark') {
          ctx.fillStyle = p.color;
          ctx.translate(p.x, mapArenaY(p.y));
          ctx.rotate(time * 0.005);
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.35, -p.size * 0.35);
          ctx.lineTo(p.size, 0);
          ctx.lineTo(p.size * 0.35, p.size * 0.35);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.35, p.size * 0.35);
          ctx.lineTo(-p.size, 0);
          ctx.lineTo(-p.size * 0.35, -p.size * 0.35);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Ambient Floating Particles in Legendary Field
      if (simulation.isLegendaryField && !simulation.lowEffectsMode) {
        drawLegendaryAmbientParticles(ctx, simulation.legendaryTheme, time);
      }

      // 5. Floating Damage & Ability Texts
      for (const t of simulation.floatingTexts) {
        ctx.save();
        const alpha = Math.max(0, t.life / t.maxLife);
        ctx.globalAlpha = alpha;
        ctx.font = '800 22px Fredoka, sans-serif';
        ctx.fillStyle = t.color;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 5;
        ctx.textAlign = 'center';
        ctx.strokeText(t.text, t.x, mapArenaY(t.y));
        ctx.fillText(t.text, t.x, mapArenaY(t.y));
        ctx.restore();
      }

      ctx.restore();
      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [simulation, selectedLane]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIRTUAL_WIDTH / rect.width;
    const scaleY = VIRTUAL_HEIGHT / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (y < ART_LANE_TOP_Y - 24 || y > ART_LANE_BOTTOM_Y + 24) return;

    const laneProgress = Math.max(
      0,
      Math.min(1, (y - ART_LANE_TOP_Y) / (ART_LANE_BOTTOM_Y - ART_LANE_TOP_Y))
    );
    const worldY = LANE_TOP_Y + laneProgress * (LANE_BOTTOM_Y - LANE_TOP_Y);
    let clickedLane = 0;
    let closestDistance = Number.POSITIVE_INFINITY;
    for (let lane = 0; lane < NUM_LANES; lane++) {
      const distance = Math.abs(x - simulation.getLaneCenterX(lane, worldY));
      if (distance < closestDistance) {
        closestDistance = distance;
        clickedLane = lane;
      }
    }
    if (closestDistance <= VIRTUAL_WIDTH / NUM_LANES * 0.45) {
      onLaneClick(clickedLane, laneProgress < 0.5 ? 'TOP' : 'BOTTOM');
    }
  };

  return (
    <div
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
      style={{ containerType: 'size' }}
    >
      <canvas
        ref={canvasRef}
        width={VIRTUAL_WIDTH}
        height={VIRTUAL_HEIGHT}
        onPointerDown={handlePointerDown}
        className="cursor-pointer shadow-2xl rounded-2xl sm:rounded-3xl border-2 border-amber-900/40"
        style={{
          width: 'min(100cqw, calc(100cqh * 720 / 1000))',
          height: 'min(100cqh, calc(100cqw * 1000 / 720))',
          touchAction: 'none',
        }}
      />
    </div>
  );
};

function mapArenaY(worldY: number): number {
  const progress = Math.max(0, Math.min(1, (worldY - LANE_TOP_Y) / (LANE_BOTTOM_Y - LANE_TOP_Y)));
  return ART_LANE_TOP_Y + progress * (ART_LANE_BOTTOM_Y - ART_LANE_TOP_Y);
}

function drawArenaArtwork(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  opacity: number
): void {
  if (!image?.complete || image.naturalWidth === 0 || opacity <= 0) return;

  const targetRatio = ART_BOARD.width / ART_BOARD.height;
  const sourceRatio = image.naturalWidth / image.naturalHeight;
  let sourceX = 0;
  let sourceY = 0;
  let sourceWidth = image.naturalWidth;
  let sourceHeight = image.naturalHeight;

  // Cover the shared battlefield frame without distorting either supplied image.
  if (sourceRatio > targetRatio) {
    sourceWidth = image.naturalHeight * targetRatio;
    sourceX = (image.naturalWidth - sourceWidth) * 0.5;
  } else {
    sourceHeight = image.naturalWidth / targetRatio;
    sourceY = (image.naturalHeight - sourceHeight) * 0.5;
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    ART_BOARD.x,
    ART_BOARD.y,
    ART_BOARD.width,
    ART_BOARD.height
  );
  ctx.restore();
}

function laneEdgeX(
  simulation: BattleSimulation,
  lane: number,
  side: 'left' | 'right',
  worldY: number
): number {
  const center = simulation.getLaneCenterX(lane, worldY);
  if (side === 'left') {
    const neighbor = lane > 0
      ? simulation.getLaneCenterX(lane - 1, worldY)
      : simulation.getLaneCenterX(lane + 1, worldY);
    return lane > 0 ? (center + neighbor) * 0.5 : center - (neighbor - center) * 0.5;
  }

  const neighbor = lane < NUM_LANES - 1
    ? simulation.getLaneCenterX(lane + 1, worldY)
    : simulation.getLaneCenterX(lane - 1, worldY);
  return lane < NUM_LANES - 1 ? (center + neighbor) * 0.5 : center + (center - neighbor) * 0.5;
}

function drawSelectedArenaLane(
  ctx: CanvasRenderingContext2D,
  simulation: BattleSimulation,
  selectedLane: number,
  time: number
): void {
  const top = LANE_TOP_Y;
  const bottom = LANE_BOTTOM_Y;
  ctx.save();
  ctx.fillStyle = simulation.isLegendaryField
    ? 'rgba(168, 85, 247, 0.12)'
    : 'rgba(254, 240, 138, 0.12)';
  ctx.beginPath();
  ctx.moveTo(laneEdgeX(simulation, selectedLane, 'left', top), mapArenaY(top));
  ctx.lineTo(laneEdgeX(simulation, selectedLane, 'right', top), mapArenaY(top));
  ctx.lineTo(laneEdgeX(simulation, selectedLane, 'right', bottom), mapArenaY(bottom));
  ctx.lineTo(laneEdgeX(simulation, selectedLane, 'left', bottom), mapArenaY(bottom));
  ctx.closePath();
  ctx.fill();

  // Light goal markers follow the artwork's slight lane perspective.
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.strokeStyle = simulation.isLegendaryField
    ? 'rgba(192, 132, 252, 0.65)'
    : 'rgba(248, 113, 113, 0.65)';
  ctx.beginPath();
  ctx.moveTo(laneEdgeX(simulation, 0, 'left', top), mapArenaY(top));
  ctx.lineTo(laneEdgeX(simulation, NUM_LANES - 1, 'right', top), mapArenaY(top));
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.beginPath();
  ctx.moveTo(laneEdgeX(simulation, 0, 'left', bottom), mapArenaY(bottom));
  ctx.lineTo(laneEdgeX(simulation, NUM_LANES - 1, 'right', bottom), mapArenaY(bottom));
  ctx.stroke();
  ctx.setLineDash([]);

  const ringPulse = 1 + Math.sin(time * 0.006) * 0.08;
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(
    simulation.getLaneCenterX(selectedLane, bottom),
    mapArenaY(bottom) - 10,
    28 * ringPulse,
    12 * ringPulse,
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();
  ctx.restore();
}

/**
 * STAGE C: Rich Sunny Farm Environment
 */
function drawSunnyFarmEnvironment(
  ctx: CanvasRenderingContext2D,
  selectedLane: number,
  time: number
) {
  const laneXStart = 24;
  const playfieldW = VIRTUAL_WIDTH - 48;
  const laneW = playfieldW / NUM_LANES;

  // 1. Sky & Rolling Hills Horizon (y: 0 -> LANE_TOP_Y)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, LANE_TOP_Y);
  skyGrad.addColorStop(0, '#38BDF8');
  skyGrad.addColorStop(1, '#BAE6FD');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, LANE_TOP_Y);

  // Soft Drifting Clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  const cloudDrift = (time * 0.008) % VIRTUAL_WIDTH;
  drawCloud(ctx, (120 + cloudDrift) % VIRTUAL_WIDTH, 42, 0.9);
  drawCloud(ctx, (460 + cloudDrift * 0.7) % VIRTUAL_WIDTH, 34, 1.1);

  // Distant Rolling Green Hills
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.moveTo(0, LANE_TOP_Y);
  ctx.quadraticCurveTo(180, 75, 380, 125);
  ctx.quadraticCurveTo(560, 68, VIRTUAL_WIDTH, 118);
  ctx.lineTo(VIRTUAL_WIDTH, LANE_TOP_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.moveTo(0, LANE_TOP_Y);
  ctx.quadraticCurveTo(240, 105, 470, 138);
  ctx.quadraticCurveTo(620, 95, VIRTUAL_WIDTH, 135);
  ctx.lineTo(VIRTUAL_WIDTH, LANE_TOP_Y);
  ctx.closePath();
  ctx.fill();

  // Cozy Farmhouse (Top Left) & Classic Red Barn (Top Right)
  drawFarmhouse(ctx, 88, 124);
  drawRedBarn(ctx, 595, 120);

  // Background Trees along hill crest
  drawCartoonTree(ctx, 32, 132, 0.85);
  drawCartoonTree(ctx, 185, 136, 0.75);
  drawCartoonTree(ctx, 515, 134, 0.8);
  drawCartoonTree(ctx, 685, 130, 0.9);

  // 2. Main Pasture Base & Bottom Meadow
  const grassBaseGrad = ctx.createLinearGradient(0, LANE_TOP_Y, 0, VIRTUAL_HEIGHT);
  grassBaseGrad.addColorStop(0, '#22C55E');
  grassBaseGrad.addColorStop(0.8, '#16A34A');
  grassBaseGrad.addColorStop(1, '#15803D');
  ctx.fillStyle = grassBaseGrad;
  ctx.fillRect(0, LANE_TOP_Y, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - LANE_TOP_Y);

  // 3. Five Distinct Mowed Grass Lanes (Natural lawn stripes, no dark boxes)
  for (let i = 0; i < NUM_LANES; i++) {
    const lx = laneXStart + i * laneW;
    ctx.fillStyle = i % 2 === 0 ? '#4ADE80' : '#22C55E';
    ctx.globalAlpha = i % 2 === 0 ? 0.42 : 0.18;
    ctx.fillRect(lx, LANE_TOP_Y, laneW, LANE_BOTTOM_Y - LANE_TOP_Y);
    ctx.globalAlpha = 1.0;

    // Soft organic mowed grass edge line
    if (i > 0) {
      ctx.strokeStyle = 'rgba(21, 128, 61, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(lx, LANE_TOP_Y);
      ctx.lineTo(lx, LANE_BOTTOM_Y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Subtle Selected Lane Sunlit Highlight + Deployment Target Ring
  if (selectedLane >= 0 && selectedLane < NUM_LANES) {
    const selX = laneXStart + selectedLane * laneW;
    const selGrad = ctx.createLinearGradient(0, LANE_TOP_Y, 0, LANE_BOTTOM_Y);
    selGrad.addColorStop(0, 'rgba(254, 240, 138, 0.06)');
    selGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.16)');
    selGrad.addColorStop(1, 'rgba(254, 240, 138, 0.24)');
    ctx.fillStyle = selGrad;
    ctx.fillRect(selX, LANE_TOP_Y, laneW, LANE_BOTTOM_Y - LANE_TOP_Y);

    // Subtle golden ground target ring at player spawn point
    const ringPulse = 1 + Math.sin(time * 0.006) * 0.08;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(
      selX + laneW * 0.5,
      LANE_BOTTOM_Y - 22,
      laneW * 0.34 * ringPulse,
      14 * ringPulse,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  // 4. Grass Blades & Wildflowers
  for (const dec of GRASS_TUFTS) {
    if (dec.type === 'tuft') {
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dec.x, dec.y);
      ctx.lineTo(dec.x - 4, dec.y - 7);
      ctx.moveTo(dec.x, dec.y);
      ctx.lineTo(dec.x + 4, dec.y - 6);
      ctx.stroke();
    } else {
      ctx.fillStyle = dec.type === 'flower_yellow' ? '#FDE047' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Wooden Perimeter Farm Fences, Hay Bales & Rocks
  drawHorizontalFence(ctx, 20, LANE_TOP_Y - 12, VIRTUAL_WIDTH - 40);
  drawSideFence(ctx, 12, LANE_TOP_Y, LANE_BOTTOM_Y);
  drawSideFence(ctx, VIRTUAL_WIDTH - 12, LANE_TOP_Y, LANE_BOTTOM_Y);

  // Decorative Hay Bales & Rocks on sidelines
  drawHayBale(ctx, 22, 310);
  drawHayBale(ctx, 698, 460);
  drawHayBale(ctx, 24, 680);
  drawRock(ctx, 696, 260, 11);
  drawRock(ctx, 20, 520, 10);

  // Subtle Territory Threshold Lines (Soft natural wooden/chalk lines)
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(laneXStart, LANE_TOP_Y);
  ctx.lineTo(VIRTUAL_WIDTH - laneXStart, LANE_TOP_Y);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.beginPath();
  ctx.moveTo(laneXStart, LANE_BOTTOM_Y);
  ctx.lineTo(VIRTUAL_WIDTH - laneXStart, LANE_BOTTOM_Y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * STAGE D: Legendary Dark Field with 5 Evolution-Specific Variations
 */
function drawLegendaryDarkEnvironment(
  ctx: CanvasRenderingContext2D,
  theme: LegendaryArenaTheme,
  selectedLane: number,
  time: number,
  opacity: number = 1
) {
  ctx.globalAlpha = opacity;
  const laneXStart = 24;
  const playfieldW = VIRTUAL_WIDTH - 48;
  const laneW = playfieldW / NUM_LANES;

  // Theme palette selection
  const palette = {
    golden: {
      skyTop: '#1E1B4B',
      skyBot: '#422006',
      groundA: '#1C1917',
      groundB: '#292524',
      crack: '#FACC15',
      glow: 'rgba(250, 204, 21, 0.22)',
      flame: '#FBBF24',
    },
    thunder: {
      skyTop: '#020617',
      skyBot: '#1E1B4B',
      groundA: '#0F172A',
      groundB: '#1E1B4B',
      crack: '#38BDF8',
      glow: 'rgba(56, 189, 248, 0.22)',
      flame: '#A855F7',
    },
    ice: {
      skyTop: '#082F49',
      skyBot: '#0284C7',
      groundA: '#0F172A',
      groundB: '#164E63',
      crack: '#7DD3FC',
      glow: 'rgba(125, 211, 252, 0.25)',
      flame: '#38BDF8',
    },
    rhino: {
      skyTop: '#1C1917',
      skyBot: '#451A03',
      groundA: '#1C1917',
      groundB: '#292524',
      crack: '#F97316',
      glow: 'rgba(249, 115, 22, 0.22)',
      flame: '#F97316',
    },
    lion: {
      skyTop: '#3B0764',
      skyBot: '#7C2D12',
      groundA: '#1F122B',
      groundB: '#2E151B',
      crack: '#FBBF24',
      glow: 'rgba(251, 191, 36, 0.24)',
      flame: '#F59E0B',
    },
    none: {
      skyTop: '#0F172A',
      skyBot: '#1E1B4B',
      groundA: '#0F172A',
      groundB: '#1E293B',
      crack: '#A855F7',
      glow: 'rgba(168, 85, 247, 0.2)',
      flame: '#A855F7',
    },
  }[theme || 'golden'];

  // 1. Dark Citadel Horizon Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, LANE_TOP_Y);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(1, palette.skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, LANE_TOP_Y);

  // Distant Citadel Silhouettes & Darkened Trees
  ctx.fillStyle = '#090D16';
  ctx.beginPath();
  ctx.moveTo(0, LANE_TOP_Y);
  ctx.lineTo(0, 95);
  ctx.lineTo(75, 95);
  ctx.lineTo(90, 55);
  ctx.lineTo(115, 95);
  ctx.lineTo(260, 125);
  ctx.lineTo(480, 115);
  ctx.lineTo(590, 48);
  ctx.lineTo(625, 48);
  ctx.lineTo(640, 105);
  ctx.lineTo(VIRTUAL_WIDTH, 110);
  ctx.lineTo(VIRTUAL_WIDTH, LANE_TOP_Y);
  ctx.closePath();
  ctx.fill();

  // Golden Light Rays (for Golden Sheep / Lion) or Sky Lightning (for Thunder Bull)
  if (theme === 'golden' || theme === 'lion') {
    ctx.save();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      const rx = 120 + r * 160 + Math.sin(time * 0.001 + r) * 20;
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 65, 0);
      ctx.lineTo(rx + 170, VIRTUAL_HEIGHT);
      ctx.lineTo(rx - 40, VIRTUAL_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (theme === 'thunder' && Math.sin(time * 0.015) > 0.92) {
    // Periodic dramatic sky lightning bolt
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(360, 0);
    ctx.lineTo(340, 60);
    ctx.lineTo(375, 95);
    ctx.lineTo(350, LANE_TOP_Y);
    ctx.stroke();
  }

  // 2. Obsidian Stone Arena Floor & 5 Lanes
  ctx.fillStyle = palette.groundA;
  ctx.fillRect(0, LANE_TOP_Y, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - LANE_TOP_Y);
  for (let i = 0; i < NUM_LANES; i++) {
    const lx = laneXStart + i * laneW;
    ctx.fillStyle = i % 2 === 0 ? palette.groundA : palette.groundB;
    ctx.fillRect(lx, LANE_TOP_Y, laneW, LANE_BOTTOM_Y - LANE_TOP_Y);

    // Glowing Magical Cracks / Energy Lines along lanes
    ctx.strokeStyle = palette.crack;
    ctx.globalAlpha = opacity * (0.28 + Math.sin(time * 0.004 + i) * 0.1);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx + laneW * 0.5, LANE_TOP_Y + 40);
    ctx.lineTo(lx + laneW * 0.35, LANE_TOP_Y + 190);
    ctx.lineTo(lx + laneW * 0.62, LANE_TOP_Y + 360);
    ctx.lineTo(lx + laneW * 0.42, LANE_TOP_Y + 520);
    ctx.stroke();
    ctx.globalAlpha = opacity;
  }

  // Selected Lane Spotlight in Legendary Mode
  if (selectedLane >= 0 && selectedLane < NUM_LANES) {
    const selX = laneXStart + selectedLane * laneW;
    ctx.fillStyle = palette.glow;
    ctx.fillRect(selX, LANE_TOP_Y, laneW, LANE_BOTTOM_Y - LANE_TOP_Y);
  }

  // 3. Obsidian Battlements, Crystals & Flaming Braziers on Sidelines
  for (let py = LANE_TOP_Y + 60; py < LANE_BOTTOM_Y; py += 160) {
    drawObsidianBrazier(ctx, 16, py, palette.flame, time);
    drawObsidianBrazier(ctx, VIRTUAL_WIDTH - 16, py, palette.flame, time);
  }

  // 4. Subtle Atmospheric Vignette along screen edges
  const vig = ctx.createRadialGradient(
    VIRTUAL_WIDTH * 0.5,
    VIRTUAL_HEIGHT * 0.5,
    VIRTUAL_WIDTH * 0.35,
    VIRTUAL_WIDTH * 0.5,
    VIRTUAL_HEIGHT * 0.5,
    VIRTUAL_HEIGHT * 0.65
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2, 6, 23, 0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
}

function drawLegendaryAmbientParticles(
  ctx: CanvasRenderingContext2D,
  theme: LegendaryArenaTheme,
  time: number
) {
  ctx.save();
  for (const m of AMBIENT_MOTES) {
    const y =
      theme === 'ice'
        ? (m.baseY + time * 0.03 * m.speed) % VIRTUAL_HEIGHT
        : (m.baseY - time * 0.03 * m.speed + VIRTUAL_HEIGHT * 10) % VIRTUAL_HEIGHT;
    const x = m.baseX + Math.sin(time * 0.002 + m.phase) * 18;

    ctx.fillStyle =
      theme === 'thunder'
        ? '#38BDF8'
        : theme === 'ice'
        ? '#E0F2FE'
        : theme === 'rhino'
        ? '#FB923C'
        : '#FDE047';
    ctx.globalAlpha = 0.55 + Math.sin(time * 0.005 + m.phase) * 0.3;
    ctx.beginPath();
    ctx.arc(x, y, m.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// === SCENERY DRAWING HELPERS ===

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.arc(16, -4, 22, 0, Math.PI * 2);
  ctx.arc(34, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRedBarn(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  // Silo
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(32, -38, 18, 52);
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(41, -38, 9, Math.PI, 0);
  ctx.fill();

  // Barn Body
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-28, -22, 64, 38);

  // Gambrel Roof
  ctx.fillStyle = '#7F1D1D';
  ctx.beginPath();
  ctx.moveTo(-34, -22);
  ctx.lineTo(-18, -42);
  ctx.lineTo(4, -50);
  ctx.lineTo(26, -42);
  ctx.lineTo(42, -22);
  ctx.closePath();
  ctx.fill();

  // White Barn Door X
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-10, -10, 24, 24);
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(14, 14);
  ctx.moveTo(14, -10);
  ctx.lineTo(-10, 14);
  ctx.stroke();
  ctx.restore();
}

function drawFarmhouse(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(-24, -18, 48, 32);
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.moveTo(-30, -18);
  ctx.lineTo(0, -40);
  ctx.lineTo(30, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(-12, -10, 10, 10);
  ctx.fillRect(4, -10, 10, 10);
  ctx.restore();
}

function drawCartoonTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-5, -8, 10, 22);
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.arc(0, -20, 20, 0, Math.PI * 2);
  ctx.arc(-12, -12, 15, 0, Math.PI * 2);
  ctx.arc(12, -12, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(-4, -24, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHorizontalFence(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = '#92400E';
  ctx.fillRect(x, y, w, 4);
  ctx.fillRect(x, y + 7, w, 4);
  ctx.fillStyle = '#78350F';
  for (let px = x; px <= x + w; px += 36) {
    ctx.fillRect(px - 3, y - 5, 6, 19);
  }
}

function drawSideFence(ctx: CanvasRenderingContext2D, x: number, yStart: number, yEnd: number) {
  ctx.fillStyle = '#78350F';
  ctx.fillRect(x - 4, yStart, 8, yEnd - yStart);
  ctx.fillStyle = '#B45309';
  for (let py = yStart; py < yEnd; py += 42) {
    ctx.beginPath();
    ctx.arc(x, py, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHayBale(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#CA8A04';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 12, y - 9, 24, 18, 5);
  ctx.fill();
  ctx.stroke();
}

function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawObsidianBrazier(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flameColor: string,
  time: number
) {
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();

  const flicker = Math.sin(time * 0.012 + y) * 2.5;
  ctx.fillStyle = flameColor;
  ctx.beginPath();
  ctx.arc(x, y - 3 + flicker * 0.4, 7 + flicker * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(x, y - 3, 3.5, 0, Math.PI * 2);
  ctx.fill();
}
