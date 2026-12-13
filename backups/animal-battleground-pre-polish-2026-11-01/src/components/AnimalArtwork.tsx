/**
 * Sheep vs Cow: Animal Territory Battle
 * Stylized 3D-Shaded Cartoon Character Artwork & 2.5D Battlefield Animation System
 * Replaces all emoji placeholders with bespoke multi-layered character renders.
 */

import React from 'react';
import { ANIMAL_CATALOG, UnitInstance } from '../game/types';
import { VIRTUAL_WIDTH, NUM_LANES } from '../game/simulation';

interface AnimalPortraitProps {
  animalId: string;
  size?: number;
  className?: string;
  animateIdle?: boolean;
}

const CHARACTER_SPRITES: Record<string, string> = {
  sheep_normal: 'sheep_normal', sheep_medium: 'sheep_medium', sheep_big: 'sheep_big',
  sheep_alpha: 'sheep_alpha', sheep_golden: 'sheep_golden', cow_normal: 'cow_normal',
  cow_medium: 'cow_medium', cow_big: 'cow_big', cow_alpha_bull: 'cow_alpha_bull',
  cow_thunder_bull: 'cow_thunder_bull', legend_ice_ram: 'legend_ice_ram', legend_rhino: 'legend_rhino',
};

/** Transparent production character renders used for animated battle units. */
export const BATTLE_CHARACTER_SPRITES: Record<string, string> = {
  sheep_normal: '/assets/animals/battle/sheep_normal.png',
  sheep_medium: '/assets/animals/battle/sheep_medium.png',
  sheep_big: '/assets/animals/battle/sheep_big.png',
  sheep_alpha: '/assets/animals/battle/sheep_alpha.png',
  sheep_golden: '/assets/animals/battle/sheep_golden.png',
  cow_normal: '/assets/animals/battle/cow_normal.png',
  cow_medium: '/assets/animals/battle/cow_medium.png',
  cow_big: '/assets/animals/battle/cow_big.png',
  cow_alpha_bull: '/assets/animals/battle/cow_alpha_bull.png',
  cow_thunder_bull: '/assets/animals/battle/cow_thunder_bull.png',
  legend_ice_ram: '/assets/animals/battle/legend_ice_ram.png',
  legend_rhino: '/assets/animals/battle/legend_rhino.png',
};

/**
 * Renders a 3D-shaded stylized cartoon portrait for UI cards, territory avatars,
 * main menu showcases, collection trees, and evolution cutscenes.
 */
export const AnimalPortrait: React.FC<AnimalPortraitProps> = ({
  animalId,
  size = 64,
  className = '',
  animateIdle = true,
}) => {
  const def = ANIMAL_CATALOG[animalId] || ANIMAL_CATALOG['sheep_normal'];
  const uid = `art_${animalId}_${Math.random().toString(36).slice(2, 7)}`;

  const isSheep = def.faction === 'SHEEP' && animalId !== 'legend_lion';
  const isLion = animalId === 'legend_lion';
  const isRhino = animalId === 'legend_rhino';
  const isIceRam = animalId === 'legend_ice_ram';
  const isGoldenSheep = animalId === 'sheep_golden';
  const isAlphaSheep = animalId === 'sheep_alpha';
  const isBigSheep = animalId === 'sheep_big';
  const isMediumSheep = animalId === 'sheep_medium';

  const isThunderBull = animalId === 'cow_thunder_bull';
  const isAlphaBull = animalId === 'cow_alpha_bull';
  const isBigCow = animalId === 'cow_big';
  const isMediumCow = animalId === 'cow_medium';

  const hasHorns =
    isMediumSheep ||
    isBigSheep ||
    isAlphaSheep ||
    isGoldenSheep ||
    isIceRam ||
    def.faction === 'COW';

  const sprite = CHARACTER_SPRITES[animalId];
  if (sprite) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`relative inline-flex items-center justify-center select-none shrink-0 ${animateIdle ? 'animal-portrait-idle' : ''} ${className}`}
      >
        <img
          src={`/assets/animals/${sprite}.png`}
          alt={def.name}
          draggable={false}
          className="w-full h-full object-contain drop-shadow-[0_3px_4px_rgba(2,6,23,0.55)]"
        />
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${
        animateIdle ? 'transition-transform duration-500' : ''
      } ${className}`}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full overflow-visible drop-shadow-md"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* 3D Wool / Body Radial Gradients */}
          <radialGradient id={`${uid}_body`} cx="38%" cy="32%" r="68%">
            <stop
              offset="0%"
              stopColor={
                isGoldenSheep
                  ? '#FEF9C3'
                  : isIceRam
                  ? '#E0F2FE'
                  : isAlphaBull
                  ? '#57282A'
                  : isThunderBull
                  ? '#1E3A8A'
                  : isRhino
                  ? '#94A3B8'
                  : isLion
                  ? '#FDE047'
                  : '#FFFFFF'
              }
            />
            <stop
              offset="65%"
              stopColor={
                isGoldenSheep
                  ? '#FACC15'
                  : isIceRam
                  ? '#7DD3FC'
                  : isAlphaBull
                  ? '#271214'
                  : isThunderBull
                  ? '#0F172A'
                  : isRhino
                  ? '#64748B'
                  : isLion
                  ? '#F59E0B'
                  : def.primaryColor
              }
            />
            <stop
              offset="100%"
              stopColor={
                isGoldenSheep
                  ? '#CA8A04'
                  : isIceRam
                  ? '#0284C7'
                  : isAlphaBull
                  ? '#140809'
                  : isThunderBull
                  ? '#020617'
                  : isRhino
                  ? '#334155'
                  : isLion
                  ? '#B45309'
                  : '#CBD5E1'
              }
            />
          </radialGradient>

          {/* Face / Skin 3D Gradient */}
          <radialGradient id={`${uid}_face`} cx="45%" cy="35%" r="65%">
            <stop
              offset="0%"
              stopColor={
                isGoldenSheep
                  ? '#FEF08A'
                  : isIceRam
                  ? '#BAE6FD'
                  : isAlphaBull
                  ? '#451A1C'
                  : isThunderBull
                  ? '#1E293B'
                  : isRhino
                  ? '#CBD5E1'
                  : isLion
                  ? '#FDE047'
                  : '#FFF7ED'
              }
            />
            <stop
              offset="100%"
              stopColor={
                isGoldenSheep
                  ? '#EAB308'
                  : isIceRam
                  ? '#38BDF8'
                  : isAlphaBull
                  ? '#1C0A0B'
                  : isThunderBull
                  ? '#090D16'
                  : isRhino
                  ? '#475569'
                  : isLion
                  ? '#D97706'
                  : '#FDE68A'
              }
            />
          </radialGradient>

          {/* Horn 3D Gradient */}
          <linearGradient id={`${uid}_horn`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop
              offset="0%"
              stopColor={
                isGoldenSheep || isAlphaSheep
                  ? '#FEF08A'
                  : isThunderBull || isIceRam
                  ? '#E0F2FE'
                  : '#FFFBEB'
              }
            />
            <stop
              offset="55%"
              stopColor={
                isGoldenSheep || isAlphaSheep
                  ? '#F59E0B'
                  : isThunderBull || isIceRam
                  ? '#38BDF8'
                  : isBigSheep || isMediumSheep
                  ? '#D97706'
                  : '#D6D3D1'
              }
            />
            <stop
              offset="100%"
              stopColor={
                isGoldenSheep || isAlphaSheep
                  ? '#B45309'
                  : isThunderBull || isIceRam
                  ? '#0284C7'
                  : '#78350F'
              }
            />
          </linearGradient>

          {/* Pink Muzzle Gradient */}
          <radialGradient id={`${uid}_muzzle`} cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FECDD3" />
            <stop offset="100%" stopColor="#FB7185" />
          </radialGradient>
        </defs>

        {/* === LEGENDARY RADIANT / THUNDER / ICE BACKDROP HALO === */}
        {def.rarity === 'LEGENDARY' && (
          <g>
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke={
                isThunderBull || isIceRam
                  ? '#38BDF8'
                  : '#FACC15'
              }
              strokeWidth="3"
              strokeDasharray="8 5"
              opacity="0.75"
            />
            <circle
              cx="60"
              cy="60"
              r="46"
              fill={
                isThunderBull || isIceRam
                  ? 'rgba(56, 189, 248, 0.18)'
                  : 'rgba(250, 204, 21, 0.22)'
              }
            />
          </g>
        )}

        {/* === GROUND SHADOW === */}
        <ellipse cx="60" cy="105" rx="34" ry="8" fill="rgba(0,0,0,0.32)" />

        {/* === FOUR STURDY LEGS & HOOVES === */}
        <g>
          {/* Back Legs */}
          <rect x="34" y="80" width="11" height="22" rx="5" fill="#475569" />
          <rect x="75" y="80" width="11" height="22" rx="5" fill="#475569" />
          <rect x="33" y="96" width="13" height="7" rx="3" fill="#1E293B" />
          <rect x="74" y="96" width="13" height="7" rx="3" fill="#1E293B" />

          {/* Front Legs */}
          <rect
            x="42"
            y="84"
            width="12"
            height="22"
            rx="5.5"
            fill={isGoldenSheep ? '#EAB308' : isAlphaBull ? '#271214' : '#E2E8F0'}
          />
          <rect
            x="66"
            y="84"
            width="12"
            height="22"
            rx="5.5"
            fill={isGoldenSheep ? '#EAB308' : isAlphaBull ? '#271214' : '#E2E8F0'}
          />
          {/* Front Hooves */}
          <rect
            x="41"
            y="99"
            width="14"
            height="8"
            rx="3.5"
            fill={isGoldenSheep ? '#B45309' : '#0F172A'}
          />
          <rect
            x="65"
            y="99"
            width="14"
            height="8"
            rx="3.5"
            fill={isGoldenSheep ? '#B45309' : '#0F172A'}
          />
        </g>

        {/* === BODY / WOOL / ARMOR === */}
        {isSheep || isIceRam ? (
          <g>
            {/* Fluffy Multi-Sphere Wool Body */}
            <circle cx="34" cy="64" r="19" fill={`url(#${uid}_body)`} />
            <circle cx="86" cy="64" r="19" fill={`url(#${uid}_body)`} />
            <circle cx="42" cy="46" r="18" fill={`url(#${uid}_body)`} />
            <circle cx="78" cy="46" r="18" fill={`url(#${uid}_body)`} />
            <circle cx="60" cy="70" r="26" fill={`url(#${uid}_body)`} />
            <circle cx="60" cy="56" r="27" fill={`url(#${uid}_body)`} />

            {/* Royal Golden Armor Collar for Alpha & Golden Sheep */}
            {(isAlphaSheep || isGoldenSheep) && (
              <g>
                <path
                  d="M 32 68 Q 60 88 88 68 L 82 82 Q 60 96 38 82 Z"
                  fill="url(#art_horn)"
                  stroke="#B45309"
                  strokeWidth="2"
                />
                {/* Cyan Sapphire Chest Gem */}
                <polygon
                  points="60,73 67,80 60,89 53,80"
                  fill="#38BDF8"
                  stroke="#FEF08A"
                  strokeWidth="2"
                />
              </g>
            )}
          </g>
        ) : isLion ? (
          <g>
            {/* Lion King Regal Mane */}
            <circle cx="60" cy="54" r="37" fill="#B45309" />
            <circle cx="34" cy="42" r="16" fill="#D97706" />
            <circle cx="86" cy="42" r="16" fill="#D97706" />
            <circle cx="30" cy="64" r="16" fill="#B45309" />
            <circle cx="90" cy="64" r="16" fill="#B45309" />
            <circle cx="44" cy="24" r="15" fill="#F59E0B" />
            <circle cx="76" cy="24" r="15" fill="#F59E0B" />
            <circle cx="60" cy="20" r="16" fill="#F59E0B" />
            <ellipse cx="60" cy="70" rx="26" ry="22" fill={`url(#${uid}_body)`} />
          </g>
        ) : isRhino ? (
          <g>
            {/* Rhino Armored Plates */}
            <ellipse cx="60" cy="64" rx="34" ry="26" fill={`url(#${uid}_body)`} stroke="#334155" strokeWidth="2.5" />
            <path d="M 32 52 Q 60 40 88 52" fill="none" stroke="#CBD5E1" strokeWidth="3" />
          </g>
        ) : (
          <g>
            {/* Cow / Bull Muscular Torso */}
            <ellipse cx="60" cy="66" rx="31" ry="25" fill={`url(#${uid}_body)`} />
            {/* Black/Dark Coat Patches for Normal, Medium, Powerful Cow */}
            {!isAlphaBull && !isThunderBull && (
              <g fill="#0F172A">
                <path d="M 32 56 Q 46 48 48 64 Q 40 74 30 66 Z" />
                <path d="M 74 52 Q 88 56 89 70 Q 76 76 72 62 Z" />
              </g>
            )}
            {/* Electric Lightning Veins for Thunder Bull */}
            {isThunderBull && (
              <path
                d="M 34 60 L 46 54 L 42 68 M 86 58 L 74 54 L 78 68"
                stroke="#38BDF8"
                strokeWidth="2.5"
                fill="none"
              />
            )}
          </g>
        )}

        {/* === HORNS (Behind/Around Head) === */}
        {hasHorns && (
          <g>
            {isSheep || isIceRam ? (
              <g>
                {/* Left Curved Ram Horn */}
                <path
                  d="M 42 36 C 20 22, 12 46, 26 58 C 34 64, 42 56, 36 48"
                  fill="none"
                  stroke={`url(#${uid}_horn)`}
                  strokeWidth={isGoldenSheep || isAlphaSheep || isBigSheep || isIceRam ? '10' : '7'}
                  strokeLinecap="round"
                />
                {/* Right Curved Ram Horn */}
                <path
                  d="M 78 36 C 100 22, 108 46, 94 58 C 86 64, 78 56, 84 48"
                  fill="none"
                  stroke={`url(#${uid}_horn)`}
                  strokeWidth={isGoldenSheep || isAlphaSheep || isBigSheep || isIceRam ? '10' : '7'}
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <g>
                {/* Left Bull Horn */}
                <path
                  d={
                    isAlphaBull || isThunderBull || isBigCow
                      ? 'M 38 38 Q 14 28 18 12 Q 26 24 44 32 Z'
                      : 'M 40 38 Q 28 30 28 20 Q 34 26 44 33 Z'
                  }
                  fill={`url(#${uid}_horn)`}
                  stroke={isThunderBull ? '#38BDF8' : '#78350F'}
                  strokeWidth="1.5"
                />
                {/* Right Bull Horn */}
                <path
                  d={
                    isAlphaBull || isThunderBull || isBigCow
                      ? 'M 82 38 Q 106 28 102 12 Q 94 24 76 32 Z'
                      : 'M 80 38 Q 92 30 92 20 Q 86 26 76 33 Z'
                  }
                  fill={`url(#${uid}_horn)`}
                  stroke={isThunderBull ? '#38BDF8' : '#78350F'}
                  strokeWidth="1.5"
                />
              </g>
            )}
          </g>
        )}

        {/* === EARS === */}
        <g>
          <ellipse
            cx="30"
            cy="44"
            rx="10"
            ry="5.5"
            transform="rotate(-22 30 44)"
            fill={`url(#${uid}_face)`}
          />
          <ellipse
            cx="30"
            cy="44"
            rx="6.5"
            ry="3"
            transform="rotate(-22 30 44)"
            fill="#FB7185"
          />
          <ellipse
            cx="90"
            cy="44"
            rx="10"
            ry="5.5"
            transform="rotate(22 90 44)"
            fill={`url(#${uid}_face)`}
          />
          <ellipse
            cx="90"
            cy="44"
            rx="6.5"
            ry="3"
            transform="rotate(22 90 44)"
            fill="#FB7185"
          />
        </g>

        {/* === HEAD & FACIAL STRUCTURE === */}
        <g>
          <ellipse cx="60" cy="48" rx="22" ry="20" fill={`url(#${uid}_face)`} />

          {/* Cow Forehead Spot */}
          {def.faction === 'COW' && !isAlphaBull && !isThunderBull && !isRhino && (
            <path
              d="M 44 32 Q 60 26 76 32 Q 78 48 66 50 Q 60 38 48 48 Z"
              fill="#0F172A"
            />
          )}

          {/* Top Fluffy Wool Tuft on Sheep Head */}
          {(isSheep || isIceRam) && (
            <g>
              <circle cx="51" cy="29" r="9" fill={`url(#${uid}_body)`} />
              <circle cx="69" cy="29" r="9" fill={`url(#${uid}_body)`} />
              <circle cx="60" cy="26" r="11" fill={`url(#${uid}_body)`} />
              {isGoldenSheep && (
                <polygon
                  points="60,22 65,29 60,36 55,29"
                  fill="#38BDF8"
                  stroke="#FEF08A"
                  strokeWidth="1.5"
                />
              )}
            </g>
          )}

          {/* Expressive Glossy Cartoon Eyes */}
          <g>
            {/* Left Eye */}
            <circle
              cx="49"
              cy="46"
              r="5.2"
              fill={isAlphaBull ? '#EF4444' : isThunderBull || isIceRam ? '#38BDF8' : '#0F172A'}
            />
            <circle cx="47.5" cy="44" r="2" fill="#FFFFFF" />
            <circle cx="51" cy="48" r="1" fill="#FFFFFF" />

            {/* Right Eye */}
            <circle
              cx="71"
              cy="46"
              r="5.2"
              fill={isAlphaBull ? '#EF4444' : isThunderBull || isIceRam ? '#38BDF8' : '#0F172A'}
            />
            <circle cx="69.5" cy="44" r="2" fill="#FFFFFF" />
            <circle cx="73" cy="48" r="1" fill="#FFFFFF" />

            {/* Determined / Fierce Eyebrows for Rare, Epic, Legendary */}
            {def.rarity !== 'COMMON' && (
              <g
                stroke={isGoldenSheep ? '#B45309' : '#0F172A'}
                strokeWidth="3"
                strokeLinecap="round"
              >
                <line x1="42" y1="39" x2="54" y2="42" />
                <line x1="78" y1="39" x2="66" y2="42" />
              </g>
            )}
          </g>

          {/* Muzzle / Snout / Rhino Horn */}
          {isRhino ? (
            <g>
              {/* Massive Rhino Horn */}
              <path
                d="M 52 54 Q 60 22 60 16 Q 66 28 68 54 Z"
                fill="#FEF3C7"
                stroke="#78350F"
                strokeWidth="2"
              />
            </g>
          ) : def.faction === 'COW' ? (
            <g>
              {/* Wide Rounded Cow Muzzle */}
              <ellipse cx="60" cy="60" rx="16" ry="10.5" fill={`url(#${uid}_muzzle)`} />
              <ellipse cx="53" cy="59" rx="2.8" ry="3.6" fill="#4C0519" />
              <ellipse cx="67" cy="59" rx="2.8" ry="3.6" fill="#4C0519" />
              {/* Gold Bull Nose Ring for Alpha Bull & Thunder Bull */}
              {(isAlphaBull || isThunderBull) && (
                <circle
                  cx="60"
                  cy="67"
                  r="5.5"
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="2.8"
                />
              )}
            </g>
          ) : (
            <g>
              {/* Cute Sheep / Lion Snout & Smile */}
              <ellipse cx="60" cy="56" rx="9" ry="6.5" fill={`url(#${uid}_muzzle)`} />
              <path
                d="M 57 55 L 60 58 L 63 55 M 60 58 L 60 61"
                stroke="#881337"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};

/**
 * Renders a 2.5D animated character directly on the HTML5 Canvas Battlefield.
 * Synchronized with unit movement, attack headbutt lunges, pushback skid, and idle blinking.
 */
export function drawAnimalUnit25D(
  ctx: CanvasRenderingContext2D,
  unit: UnitInstance,
  time: number,
  pathX?: number,
  renderY: number = unit.y,
  perspectiveScale: number = 1,
  battleSprite?: HTMLImageElement
) {
  const def = ANIMAL_CATALOG[unit.defId];
  if (!def) return;

  const laneW = VIRTUAL_WIDTH / NUM_LANES;
  const cx = pathX ?? (unit.lane * laneW + laneW * 0.5);

  // Direction: Player moves UP (-1), Enemy moves DOWN (+1)
  const dir = unit.team === 'PLAYER' ? -1 : 1;

  // Calculate Attack Headbutt Lunge offset
  let lungeY = 0;
  let lungeScale = 1.0;
  if (unit.attackAnimTimer > 0) {
    // 0.35s total: first 30% winds back, next 70% slams forward
    const p = 1.0 - unit.attackAnimTimer / 0.35;
    if (p < 0.3) {
      lungeY = -dir * (p / 0.3) * 8;
    } else {
      const forwardPhase = Math.sin(((p - 0.3) / 0.7) * Math.PI);
      lungeY = dir * forwardPhase * 16;
      lungeScale = 1.0 + forwardPhase * 0.12;
    }
  }

  // Spawn pop-in animation
  let spawnScale = 1.0;
  if (unit.spawnAnimTimer > 0) {
    const sp = Math.max(0, Math.min(1, 1.0 - unit.spawnAnimTimer / 0.3));
    spawnScale = 0.4 + Math.sin(sp * Math.PI * 0.75) * 0.72;
  }

  // Walk bounce & breathing
  const bobY = Math.sin(unit.walkBob) * (unit.isCombatant ? 1.8 : 3.5);
  const cy = renderY + bobY + lungeY;
  const r = def.collisionRadius * (unit.scale / def.sizeScale) * lungeScale * spawnScale * perspectiveScale;

  ctx.save();
  ctx.translate(cx, cy);
  const isFlashing = unit.hitFlashTimer > 0;

  if (battleSprite?.complete && battleSprite.naturalWidth > 0) {
    drawBattleCharacterSprite(ctx, battleSprite, unit, def, time, dir, r, bobY, isFlashing);
    ctx.restore();
    return;
  }

  const isSheep = def.faction === 'SHEEP' && unit.defId !== 'legend_lion';
  const isLion = unit.defId === 'legend_lion';
  const isRhino = unit.defId === 'legend_rhino';
  const isIceRam = unit.defId === 'legend_ice_ram';
  const isGolden = unit.defId === 'sheep_golden';
  const isAlphaSheep = unit.defId === 'sheep_alpha';
  const isThunder = unit.defId === 'cow_thunder_bull';
  const isAlphaBull = unit.defId === 'cow_alpha_bull';

  // === 1. LEGENDARY FLOOR AURA & SPOTLIGHT ===
  if (def.rarity === 'LEGENDARY') {
    ctx.save();
    const pulse = 1 + Math.sin(time * 0.006) * 0.12;
    const auraRadius = (r + 24) * pulse;
    const grad = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, auraRadius);

    if (def.hasAura === 'golden' || def.hasAura === 'lion') {
      grad.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      grad.addColorStop(0.6, 'rgba(234, 179, 8, 0.25)');
      grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    } else if (def.hasAura === 'thunder' || def.hasAura === 'ice') {
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      grad.addColorStop(0.6, 'rgba(2, 132, 199, 0.25)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else {
      grad.addColorStop(0, 'rgba(245, 158, 11, 0.5)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // Rotating sacred rune ring
    ctx.rotate(time * 0.002);
    ctx.strokeStyle =
      def.hasAura === 'thunder' || def.hasAura === 'ice'
        ? 'rgba(125, 211, 252, 0.8)'
        : 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // === 2. GROUND CONTACT SHADOW & TEAM FOOT RING ===
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.62 - bobY * 0.6, r * 0.92, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle =
    unit.team === 'PLAYER' ? 'rgba(56, 189, 248, 0.85)' : 'rgba(244, 63, 94, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.62 - bobY * 0.6, r * 0.88, r * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();

  // === 3. FOUR ANIMATED LEGS & HOOVES ===
  const legStride = unit.isPushedBack ? 0 : Math.sin(unit.walkBob * 1.4) * (r * 0.22);
  const legSpreadX = r * 0.54;
  const legSpreadY = r * 0.38;

  const drawLeg = (lx: number, ly: number) => {
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#334155';
    ctx.beginPath();
    ctx.roundRect(lx - r * 0.14, ly, r * 0.28, r * 0.42, 4);
    ctx.fill();
    // Dark Hoof
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#0F172A';
    ctx.beginPath();
    ctx.roundRect(lx - r * 0.16, ly + r * 0.28, r * 0.32, r * 0.16, 3);
    ctx.fill();
  };

  drawLeg(-legSpreadX, -legSpreadY + legStride);
  drawLeg(legSpreadX, -legSpreadY - legStride);
  drawLeg(-legSpreadX * 0.9, legSpreadY - legStride);
  drawLeg(legSpreadX * 0.9, legSpreadY + legStride);

  // === 4. SCULPTED 3D TORSO / FLUFFY WOOL ===
  const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.05);
  if (isFlashing) {
    bodyGrad.addColorStop(0, '#FFFFFF');
    bodyGrad.addColorStop(1, '#F8FAFC');
  } else if (unit.slowTimer > 0) {
    bodyGrad.addColorStop(0, '#E0F2FE');
    bodyGrad.addColorStop(1, '#38BDF8');
  } else {
    bodyGrad.addColorStop(0, def.primaryColor);
    bodyGrad.addColorStop(0.75, def.secondaryColor);
    bodyGrad.addColorStop(1, '#475569');
  }

  ctx.fillStyle = bodyGrad;

  if (isSheep || isIceRam) {
    // Multi-clustered fluffy 3D wool puffs
    const puffs = [
      { x: -r * 0.48, y: -r * 0.22, rad: r * 0.52 },
      { x: r * 0.48, y: -r * 0.22, rad: r * 0.52 },
      { x: -r * 0.44, y: r * 0.25, rad: r * 0.5 },
      { x: r * 0.44, y: r * 0.25, rad: r * 0.5 },
      { x: 0, y: -dir * r * 0.32, rad: r * 0.56 },
      { x: 0, y: 0, rad: r * 0.82 },
    ];
    for (const pf of puffs) {
      ctx.beginPath();
      ctx.arc(pf.x, pf.y, pf.rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Royal Shoulder Armor for Alpha & Golden Sheep
    if ((isAlphaSheep || isGolden) && !isFlashing) {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, dir * r * 0.15, r * 0.78, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cyan Gem
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, dir * r * 0.22, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isLion) {
    // Lion Golden Torso + Regal Mane
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.88, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!isFlashing) {
      ctx.fillStyle = '#B45309';
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(
          Math.cos(ang) * r * 0.55,
          dir * r * 0.25 + Math.sin(ang) * r * 0.48,
          r * 0.34,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
  } else {
    // Cow / Bull / Rhino Muscular Body
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.92, r * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();

    // Organic Cow Spots
    if (!isAlphaBull && !isThunder && !isRhino && !isFlashing) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(-r * 0.36, -r * 0.18, r * 0.32, r * 0.24, 0.4, 0, Math.PI * 2);
      ctx.ellipse(r * 0.38, r * 0.22, r * 0.26, r * 0.22, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === 5. HEAD, EARS, CURVED HORNS, EYES & MUZZLE (Oriented in Movement Dir) ===
  const headY = dir * r * 0.44;

  // Ears
  ctx.fillStyle = isFlashing ? '#FFFFFF' : isSheep ? '#FDE68A' : def.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-r * 0.68, headY, r * 0.24, r * 0.13, -0.3 * dir, 0, Math.PI * 2);
  ctx.ellipse(r * 0.68, headY, r * 0.24, r * 0.13, 0.3 * dir, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isFlashing ? '#FFFFFF' : '#FB7185';
  ctx.beginPath();
  ctx.ellipse(-r * 0.68, headY, r * 0.15, r * 0.08, -0.3 * dir, 0, Math.PI * 2);
  ctx.ellipse(r * 0.68, headY, r * 0.15, r * 0.08, 0.3 * dir, 0, Math.PI * 2);
  ctx.fill();

  // Head Sphere
  ctx.fillStyle = isFlashing
    ? '#FFFFFF'
    : isGolden
    ? '#FDE047'
    : isAlphaBull
    ? '#3F1D1D'
    : isThunder
    ? '#1E293B'
    : isSheep
    ? '#FFFBEB'
    : def.primaryColor;
  ctx.beginPath();
  ctx.ellipse(0, headY, r * 0.56, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Horns
  if (def.rarity !== 'COMMON' || def.faction === 'COW' || unit.defId === 'sheep_medium') {
    ctx.strokeStyle = isFlashing
      ? '#FFFFFF'
      : isThunder || isIceRam
      ? '#38BDF8'
      : isGolden || isAlphaSheep
      ? '#F59E0B'
      : '#D97706';
    ctx.lineWidth = Math.max(3.5, r * 0.22);
    ctx.lineCap = 'round';

    if (isSheep || isIceRam) {
      // Curled Ram Horns
      ctx.beginPath();
      ctx.arc(-r * 0.52, headY, r * 0.28, 0.2, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.52, headY, r * 0.28, -Math.PI * 0.4, Math.PI * 0.8);
      ctx.stroke();
    } else if (isRhino) {
      // Center Rhino Horn
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, headY + dir * r * 0.2);
      ctx.lineTo(0, headY + dir * r * 0.85);
      ctx.lineTo(r * 0.22, headY + dir * r * 0.2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Forward-pointing Bull Horns
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, headY);
      ctx.lineTo(-r * 0.82, headY + dir * r * 0.48);
      ctx.moveTo(r * 0.44, headY);
      ctx.lineTo(r * 0.82, headY + dir * r * 0.48);
      ctx.stroke();
    }
  }

  // Muzzle / Snout at leading edge
  if (!isRhino) {
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#FDA4AF';
    ctx.beginPath();
    ctx.ellipse(
      0,
      headY + dir * r * 0.34,
      def.faction === 'COW' ? r * 0.38 : r * 0.24,
      r * 0.2,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Bull Gold Nose Ring
    if ((isAlphaBull || isThunder) && !isFlashing) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, headY + dir * r * 0.48, r * 0.14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Expressive Eyes (with natural blinking)
  const isBlinking = unit.blinkTimer < 0;
  const eyeY = headY + dir * r * 0.08;
  ctx.fillStyle =
    isAlphaBull ? '#EF4444' : isThunder || isIceRam ? '#38BDF8' : '#0F172A';

  if (isBlinking) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, eyeY);
    ctx.lineTo(-r * 0.14, eyeY);
    ctx.moveTo(r * 0.14, eyeY);
    ctx.lineTo(r * 0.32, eyeY);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-r * 0.24, eyeY, r * 0.12, 0, Math.PI * 2);
    ctx.arc(r * 0.24, eyeY, r * 0.12, 0, Math.PI * 2);
    ctx.fill();

    // White eye specular catchlight
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.27, eyeY - 1.5, r * 0.045, 0, Math.PI * 2);
    ctx.arc(r * 0.21, eyeY - 1.5, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }

  // Attack Headbutt Impact Crescent
  if (unit.attackAnimTimer > 0.1) {
    ctx.strokeStyle = isThunder ? '#38BDF8' : '#FEF08A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(
      0,
      headY + dir * r * 0.35,
      r * 0.65,
      dir > 0 ? 0.2 * Math.PI : 1.2 * Math.PI,
      dir > 0 ? 0.8 * Math.PI : 1.8 * Math.PI
    );
    ctx.stroke();
  }

  // === 6. HEALTH BAR & STATUS INDICATORS ===
  const barW = Math.max(38, r * 1.55);
  const barH = 6.5;
  const barY = -r - 20;

  // Bar frame
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(-barW * 0.5 - 1, barY - 1, barW + 2, barH + 2, 4);
  ctx.fill();

  const hpRatio = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
  ctx.fillStyle = unit.team === 'PLAYER' ? '#22C55E' : '#EF4444';
  ctx.beginPath();
  ctx.roundRect(-barW * 0.5, barY, barW * hpRatio, barH, 3);
  ctx.fill();

  // Top gloss on HP bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(-barW * 0.5, barY, barW * hpRatio, barH * 0.4);

  // Stun / Freeze visual stars (No emojis: drawn with crisp geometric stars)
  if (unit.stunTimer > 0) {
    ctx.save();
    ctx.translate(0, barY - 8);
    for (let s = 0; s < 3; s++) {
      const ang = time * 0.008 + (s * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * 14;
      const sy = Math.sin(ang) * 4;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawBattleCharacterSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLImageElement,
  unit: UnitInstance,
  def: (typeof ANIMAL_CATALOG)[string],
  time: number,
  dir: number,
  radius: number,
  bobY: number,
  isFlashing: boolean
) {
  const glowColor = def.hasAura === 'golden' || def.hasAura === 'lion'
    ? 'rgba(250, 204, 21, 0.44)'
    : def.hasAura === 'thunder' || def.hasAura === 'ice'
      ? 'rgba(56, 189, 248, 0.46)'
      : 'rgba(245, 158, 11, 0.4)';

  if (def.rarity === 'LEGENDARY') {
    const pulse = 1 + Math.sin(time * 0.006) * 0.1;
    const aura = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, (radius + 22) * pulse);
    aura.addColorStop(0, glowColor);
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, (radius + 22) * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grounding and team identity remain independent of the character artwork.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.56 - bobY * 0.35, radius * 0.95, radius * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = unit.team === 'PLAYER' ? 'rgba(56, 189, 248, 0.9)' : 'rgba(244, 63, 94, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.58 - bobY * 0.35, radius * 0.9, radius * 0.28, 0, 0, Math.PI * 2);
  ctx.stroke();

  // These battle sprites are authored from above and face the bottom edge.
  // Enemy animals keep that orientation; player animals face upward.
  const maxSpriteSide = radius * 2.55;
  const aspect = sprite.naturalWidth / sprite.naturalHeight;
  const drawWidth = aspect >= 1 ? maxSpriteSide : maxSpriteSide * aspect;
  const drawHeight = aspect >= 1 ? maxSpriteSide / aspect : maxSpriteSide;
  ctx.save();
  ctx.scale(1, dir > 0 ? 1 : -1);
  ctx.rotate(Math.sin(unit.walkBob * 0.65 + unit.id) * 0.025);
  ctx.drawImage(sprite, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);

  if (isFlashing) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(-drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  } else if (unit.slowTimer > 0) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fillRect(-drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  }
  ctx.restore();

  if (unit.attackAnimTimer > 0.1) {
    ctx.strokeStyle = def.hasAura === 'thunder' ? '#38BDF8' : '#FEF08A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, dir * radius * 0.3, radius * 0.72, dir > 0 ? 0.2 * Math.PI : 1.2 * Math.PI, dir > 0 ? 0.8 * Math.PI : 1.8 * Math.PI);
    ctx.stroke();
  }

  const barWidth = Math.max(38, radius * 1.65);
  const barY = -radius * 1.5 - 5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(-barWidth / 2 - 1, barY - 1, barWidth + 2, 8, 4);
  ctx.fill();
  const hpRatio = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
  ctx.fillStyle = unit.team === 'PLAYER' ? '#22C55E' : '#EF4444';
  ctx.beginPath();
  ctx.roundRect(-barWidth / 2, barY, barWidth * hpRatio, 6, 3);
  ctx.fill();

  if (unit.stunTimer > 0) {
    for (let i = 0; i < 3; i++) {
      const angle = time * 0.008 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 13, barY - 8 + Math.sin(angle) * 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
