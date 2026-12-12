import {
  getConfig,
  ZONE_CYCLE_LENGTH_METERS,
  ZonePalette,
  ZONES,
} from './constants';

export type ObstacleKind = 'rock' | 'branch' | 'driftwood' | 'reeds';

export interface RiverSlice {
  centerX: number;
  halfWidth: number;
  leftBank: number;
  rightBank: number;
}

export interface BlendedZone {
  currentZone: ZonePalette;
  zoneIndex: number;
  nextZoneIndex: number;
  transitionBlend: number;
  waterDeep: string;
  waterMid: string;
  waterShallow: string;
  waterHighlight: string;
  skyReflection: string;
  bankOuter: string;
  bankMid: string;
  bankEdge: string;
  distantHill: string;
  moonTint: string;
  waterDeepRgb: [number, number, number];
  waterMidRgb: [number, number, number];
  waterShallowRgb: [number, number, number];
  waterHighlightRgb: [number, number, number];
  skyReflectionRgb: [number, number, number];
  bankOuterRgb: [number, number, number];
  bankMidRgb: [number, number, number];
  bankEdgeRgb: [number, number, number];
  distantHillRgb: [number, number, number];
  moonTintRgb: [number, number, number];
  flowerTintARgb: [number, number, number];
  flowerTintBRgb: [number, number, number];
  fireflyDensity: number;
  lilyDensity: number;
  flowerDensity: number;
  petalDensity: number;
  ambientLightDensity: number;
  starBrightness: number;
  mistAlpha: number;
}

export interface RiverObstacle {
  id: number;
  kind: ObstacleKind;
  worldY: number;
  x: number;
  width: number;
  height: number;
  hitHalfW: number;
  hitHalfH: number;
  rotation: number;
  phase: number;
  bumped: boolean;
}

export interface MoonFragmentEntity {
  id: number;
  arcId: number;
  arcTotal: number;
  worldY: number;
  x: number;
  phase: number;
  collected: boolean;
  collectAnim: number;
}

export interface WindCurrentEntity {
  id: number;
  worldY: number;
  x: number;
  width: number;
  length: number;
  phase: number;
  activated: boolean;
  activateAnim: number;
}

export type WakeOrnamentKind = 'sparkle' | 'firefly' | 'stardust' | 'wind_rush';

export interface WakeOrnamentParticle {
  active: boolean;
  kind: WakeOrnamentKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  phase: number;
  color: string;
  rgb: string;
}

export type BankPropKind =
  | 'willow'
  | 'lily'
  | 'shore_reed'
  | 'flower_cluster'
  | 'willow_bough'
  | 'reed_tuft'
  | 'shore_light';

export interface BankProp {
  id: number;
  kind: BankPropKind;
  worldY: number;
  x: number;
  scale: number;
  rotation: number;
  side: -1 | 1;
  phase: number;
  variant?: number;
  tintIndex?: number;
}

export interface WakeParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  age: number;
  life: number;
  alpha: number;
  tint: string;
  ring: boolean;
}

export interface SparkleParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  color: string;
  isStar: boolean;
}

export interface FireflyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  size: number;
  tint: string;
}

export interface PetalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: string;
}

export interface MistPuff {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vx: number;
  alpha: number;
}

export interface CurrentStreak {
  /** Normalized horizontal lane offset within the river channel (-0.78..0.78). */
  laneNorm: number;
  /** Vertical screen Y coordinate (wrapped smoothly across viewport). */
  y: number;
  /** Base visual stroke length before speed stretch. */
  length: number;
  /** Delicate stroke thickness (1.0 - 1.9 px). */
  thickness: number;
  /** Relative current drift speed multiplier (0.85 - 1.25). */
  speedScale: number;
  /** Base pastel translucency (0.08 - 0.18). */
  alpha: number;
  /** Phase for gentle organic shimmer & subtle lateral sway. */
  phase: number;
  /** Palette slot: 0 = powder blue, 1 = mist lavender, 2 = soft ivory. */
  tintSlot: 0 | 1 | 2;
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  life: number;
}

export interface PersonalBest {
  bestScore: number;
  bestDistance: number;
  bestFragments: number;
  bestStreak?: number;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const lerpRgb = (
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] => [
  Math.round(lerp(a[0], b[0], t)),
  Math.round(lerp(a[1], b[1], t)),
  Math.round(lerp(a[2], b[2], t)),
];

export const rgbToCss = (
  rgb: [number, number, number],
  alpha = 1,
): string => {
  if (alpha >= 0.999) return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
};

/**
 * Single source of truth for the organic winding river channel.
 * Used identically by shoreline rendering, boat boundary cushions, and spawners.
 * Blends smooth macro-phrases of long sweeping curves, gentle S-shaped turns,
 * wider open stretches, and slightly narrower scenic passages while always
 * guaranteeing generous navigable width (>= 390px, >9x boat beam) on every viewport.
 */
export function getRiverAt(
  worldY: number,
  canvasWidth: number,
): RiverSlice {
  const safeWidth = Math.max(420, Number.isFinite(canvasWidth) ? canvasWidth : 1280);
  const widthScale = safeWidth / 1280;

  // Smooth C-infinity progression envelope so opening 0-15s is welcoming,
  // 15-40s introduces livelier bends, and 40s+ weaves varied musical patterns.
  const rawProg = Math.min(1, Math.max(0, (worldY - 450) / 14500));
  const progress = rawProg * rawProg * (3 - 2 * rawProg);

  // Organic channel breathing: alternates between wider serene basins and
  // gently narrower flowing passages while preserving ample room for weaving.
  const openStretchWave =
    Math.sin(worldY * 0.00132 + 0.55) * 0.62 +
    Math.cos(worldY * 0.00058 - 0.7) * 0.38;
  const baseHalfWidth = safeWidth * (0.312 - progress * 0.024);
  const breathAmp = (34 + progress * 22) * widthScale;
  const minHalfWidth = Math.max(safeWidth * 0.245, 195);
  const maxHalfWidth = safeWidth * 0.355;
  const halfWidth = Math.min(
    maxHalfWidth,
    Math.max(minHalfWidth, baseHalfWidth + openStretchWave * breathAmp),
  );

  // Scale organic river meander cleanly so both banks remain framed on every aspect ratio.
  const maxSafeMeander = Math.max(
    24,
    safeWidth * 0.5 - halfWidth - safeWidth * 0.055,
  );
  const meanderAmp = Math.min(
    (118 + progress * 108) * widthScale,
    maxSafeMeander,
  );

  // Smoothly modulated harmonics:
  // - Long sweeping curves (primary wave)
  // - Gentle S-shaped turns pulsing smoothly in and out via sTurnEnvelope
  // - Subtle melodic asymmetry wave so curves stay continuously varied
  const sTurnEnvelope = 0.45 + 0.55 * Math.sin(worldY * 0.00046 - 0.85);
  const longSweep = Math.sin(worldY * 0.00116) * 0.56;
  const gentleSTurn =
    Math.sin(worldY * 0.00242 + 0.95) * (0.22 + 0.2 * progress) * sTurnEnvelope;
  const graceCurve =
    Math.sin(worldY * 0.00335 + 2.15) * (0.04 + 0.1 * progress) * sTurnEnvelope;

  // Keep total normalized meander smoothly bounded within [-1, 1]
  const combinedCurve = Math.max(-1, Math.min(1, longSweep + gentleSTurn + graceCurve));
  const centerX = safeWidth * 0.5 + combinedCurve * meanderAmp;

  return {
    centerX,
    halfWidth,
    leftBank: centerX - halfWidth,
    rightBank: centerX + halfWidth,
  };
}

/**
 * Computes smoothly crossfaded zone colors and atmospheric parameters for any distance.
 */
export function getZoneBlend(distanceMeters: number): BlendedZone {
  const wrapped =
    ((distanceMeters % ZONE_CYCLE_LENGTH_METERS) + ZONE_CYCLE_LENGTH_METERS) %
    ZONE_CYCLE_LENGTH_METERS;

  let idx = 0;
  for (let i = ZONES.length - 1; i >= 0; i--) {
    if (wrapped >= ZONES[i].startMeters) {
      idx = i;
      break;
    }
  }

  const nextIdx = (idx + 1) % ZONES.length;
  const current = ZONES[idx];
  const next = ZONES[nextIdx];
  const nextStart =
    nextIdx === 0 ? ZONE_CYCLE_LENGTH_METERS : ZONES[nextIdx].startMeters;

  // Unhurried 140-meter crossfade with quintic smootherstep for seamless watercolor transitions
  const transitionSpan = 140;
  const distToNext = nextStart - wrapped;
  let blend = 0;
  if (distToNext < transitionSpan) {
    const rawT = 1 - Math.max(0, distToNext) / transitionSpan;
    blend = rawT * rawT * rawT * (rawT * (rawT * 6 - 15) + 10);
  }

  const waterDeepRgb = lerpRgb(current.waterDeep, next.waterDeep, blend);
  const waterMidRgb = lerpRgb(current.waterMid, next.waterMid, blend);
  const waterShallowRgb = lerpRgb(
    current.waterShallow,
    next.waterShallow,
    blend,
  );
  const waterHighlightRgb = lerpRgb(
    current.waterHighlight,
    next.waterHighlight,
    blend,
  );
  const skyReflectionRgb = lerpRgb(
    current.skyReflection,
    next.skyReflection,
    blend,
  );
  const bankOuterRgb = lerpRgb(current.bankOuter, next.bankOuter, blend);
  const bankMidRgb = lerpRgb(current.bankMid, next.bankMid, blend);
  const bankEdgeRgb = lerpRgb(current.bankEdge, next.bankEdge, blend);
  const distantHillRgb = lerpRgb(current.distantHill, next.distantHill, blend);
  const moonTintRgb = lerpRgb(current.moonTint, next.moonTint, blend);
  const flowerTintARgb = lerpRgb(current.flowerTintA, next.flowerTintA, blend);
  const flowerTintBRgb = lerpRgb(current.flowerTintB, next.flowerTintB, blend);

  return {
    currentZone: current,
    zoneIndex: idx,
    nextZoneIndex: nextIdx,
    transitionBlend: blend,
    waterDeep: rgbToCss(waterDeepRgb),
    waterMid: rgbToCss(waterMidRgb),
    waterShallow: rgbToCss(waterShallowRgb),
    waterHighlight: rgbToCss(waterHighlightRgb),
    skyReflection: rgbToCss(skyReflectionRgb),
    bankOuter: rgbToCss(bankOuterRgb),
    bankMid: rgbToCss(bankMidRgb),
    bankEdge: rgbToCss(bankEdgeRgb),
    distantHill: rgbToCss(distantHillRgb),
    moonTint: rgbToCss(moonTintRgb),
    waterDeepRgb,
    waterMidRgb,
    waterShallowRgb,
    waterHighlightRgb,
    skyReflectionRgb,
    bankOuterRgb,
    bankMidRgb,
    bankEdgeRgb,
    distantHillRgb,
    moonTintRgb,
    flowerTintARgb,
    flowerTintBRgb,
    fireflyDensity: lerp(current.fireflyDensity, next.fireflyDensity, blend),
    lilyDensity: lerp(current.lilyDensity, next.lilyDensity, blend),
    flowerDensity: lerp(current.flowerDensity, next.flowerDensity, blend),
    petalDensity: lerp(current.petalDensity, next.petalDensity, blend),
    ambientLightDensity: lerp(
      current.ambientLightDensity,
      next.ambientLightDensity,
      blend,
    ),
    starBrightness: lerp(current.starBrightness, next.starBrightness, blend),
    mistAlpha: lerp(current.mistAlpha, next.mistAlpha, blend),
  };
}

/**
 * Returns the 1-based zone level for any total distance (supports endless cycles).
 */
export function getLevelForDistance(distanceMeters: number): number {
  const safeMeters = Math.max(0, distanceMeters);
  const fullCycles = Math.floor(safeMeters / ZONE_CYCLE_LENGTH_METERS);
  const wrapped = safeMeters - fullCycles * ZONE_CYCLE_LENGTH_METERS;
  let idx = 0;
  for (let i = ZONES.length - 1; i >= 0; i--) {
    if (wrapped >= ZONES[i].startMeters) {
      idx = i;
      break;
    }
  }
  return fullCycles * ZONES.length + idx + 1;
}

/**
 * Returns the starting distance in meters for a given 1-based zone level (for Save/Resume).
 */
export function getStartMetersForLevel(level: number): number {
  const clamped = Math.max(1, Math.floor(level));
  const zeroBased = clamped - 1;
  const cycles = Math.floor(zeroBased / ZONES.length);
  const zoneIdx = zeroBased % ZONES.length;
  return cycles * ZONE_CYCLE_LENGTH_METERS + ZONES[zoneIdx].startMeters;
}

export interface ObstacleDimensions {
  width: number;
  height: number;
  hitHalfW: number;
  hitHalfH: number;
}

export function getObstacleDimensions(kind: ObstacleKind): ObstacleDimensions {
  switch (kind) {
    case 'rock': {
      const w = getConfig('assetRiverRockWidth');
      const h = w / getConfig('assetRiverRockAspectRatio');
      return {width: w, height: h, hitHalfW: w * 0.36, hitHalfH: h * 0.34};
    }
    case 'branch': {
      const w = getConfig('assetFloatingBranchWidth');
      const h = w / getConfig('assetFloatingBranchAspectRatio');
      return {width: w, height: h, hitHalfW: w * 0.4, hitHalfH: h * 0.25};
    }
    case 'driftwood': {
      const w = getConfig('assetDriftwoodLogWidth');
      const h = w / getConfig('assetDriftwoodLogAspectRatio');
      return {width: w, height: h, hitHalfW: w * 0.43, hitHalfH: h * 0.3};
    }
    case 'reeds': {
      const h = getConfig('assetReedClusterHeight');
      const w = h * getConfig('assetReedClusterAspectRatio');
      return {width: w, height: h, hitHalfW: w * 0.32, hitHalfH: h * 0.32};
    }
  }
}
