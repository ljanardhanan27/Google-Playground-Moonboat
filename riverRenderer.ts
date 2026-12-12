import {
  BoatDesignId,
  DestinationId,
  getBoatDesignById,
  getConfig,
  THEME,
  WakeEffectId,
} from './constants';
import {
  BankProp,
  BlendedZone,
  CurrentStreak,
  FireflyParticle,
  FloatingCallout,
  getRiverAt,
  MistPuff,
  MoonFragmentEntity,
  PetalParticle,
  rgbToCss,
  RiverObstacle,
  SparkleParticle,
  WakeOrnamentParticle,
  WakeParticle,
  WindCurrentEntity,
} from './riverWorld';
import {drawAsset} from './utils/helper';

export interface BoatRenderState {
  x: number;
  y: number;
  vx: number;
  tilt: number;
  bobPhase: number;
  sparks: number;
  maxSparks: number;
  streakMultiplier: number;
  invulnTimer: number;
  lanternBloom: number;
  bankRippleAlpha: number;
  bankRippleSide: -1 | 0 | 1;
  boatDesignId: BoatDesignId;
  wakeEffectId: WakeEffectId;
  celebrationRingTimer: number;
  speedRatio: number;
  windRushStrength: number;
  windLiftOffset: number;
}

// Lightweight offscreen design cache so all 5 cosmetic paper boats
// preserve the exact handmade paper_boat sprite folds at zero per-frame cost.
const tintedBoatCache = new Map<
  string,
  {source: HTMLImageElement; canvas: HTMLCanvasElement}
>();

function getTintedBoatCanvas(
  img: HTMLImageElement | null | undefined,
  designId: BoatDesignId,
): HTMLCanvasElement | null {
  if (
    designId === 'original_boat' ||
    !img ||
    !img.complete ||
    img.naturalWidth <= 0 ||
    typeof document === 'undefined'
  ) {
    return null;
  }

  const cached = tintedBoatCache.get(designId);
  if (cached && cached.source === img) {
    return cached.canvas;
  }

  try {
    const design = getBoatDesignById(designId);
    const w = Math.min(320, img.naturalWidth);
    const h = Math.max(
      1,
      Math.round((w * img.naturalHeight) / img.naturalWidth),
    );

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return null;

    // 1. Draw original handmade paper boat
    octx.drawImage(img, 0, 0, w, h);

    // 2. Apply delicate pastel watercolor wash via multiply so creases & shading stay crisp
    octx.globalCompositeOperation = 'multiply';
    octx.fillStyle = design.multiplyColor;
    octx.fillRect(0, 0, w, h);

    // 3. Soft luminous paper sheen so pastel tones stay airy rather than muddy
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = design.sheenColor;
    octx.fillRect(0, 0, w, h);

    // 3B. Starlight design gets subtle deep-twilight fold rim & shimmering starlight specks
    if (design.hasStarlightSpecks) {
      octx.fillStyle = 'rgba(73, 67, 111, 0.22)';
      octx.beginPath();
      octx.ellipse(w * 0.5, h * 0.5, w * 0.28, h * 0.22, 0, 0, Math.PI * 2);
      octx.fill();

      const specks = [
        [0.24, 0.44, 2.2],
        [0.36, 0.34, 1.8],
        [0.33, 0.64, 1.7],
        [0.64, 0.36, 2.0],
        [0.74, 0.52, 2.1],
        [0.66, 0.66, 1.6],
      ] as const;
      octx.fillStyle = 'rgba(255, 250, 226, 0.88)';
      for (const [fx, fy, r] of specks) {
        octx.beginPath();
        octx.arc(w * fx, h * fy, r, 0, Math.PI * 2);
        octx.fill();
      }
    }

    // 4. Preserve custom pastel lantern orb right at the heart of the origami boat
    const [cr, cg, cb] = design.lanternCoreRgb;
    const [or, og, ob] = design.lanternOuterRgb;
    const lanternGrad = octx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      1,
      w * 0.5,
      h * 0.5,
      Math.max(2, h * 0.35),
    );
    lanternGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.78)`);
    lanternGrad.addColorStop(0.55, `rgba(${or}, ${og}, ${ob}, 0.38)`);
    lanternGrad.addColorStop(1, `rgba(${or}, ${og}, ${ob}, 0)`);
    octx.fillStyle = lanternGrad;
    octx.beginPath();
    octx.arc(w * 0.5, h * 0.5, Math.max(2, h * 0.35), 0, Math.PI * 2);
    octx.fill();

    // 5. Clip cleanly back to the exact alpha silhouette of paper_boat.png
    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(img, 0, 0, w, h);
    octx.globalCompositeOperation = 'source-over';

    tintedBoatCache.set(designId, {source: img, canvas: off});
    return off;
  } catch {
    return null;
  }
}

export interface RiverRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  worldY: number;
  boatAnchorY: number;
  speedRatio: number;
  zone: BlendedZone;
  boat: BoatRenderState;
  obstacles: RiverObstacle[];
  fragments: MoonFragmentEntity[];
  windCurrents: WindCurrentEntity[];
  props: BankProp[];
  wakes: WakeParticle[];
  wakeOrnaments: WakeOrnamentParticle[];
  sparkles: SparkleParticle[];
  fireflies: FireflyParticle[];
  petals: PetalParticle[];
  mists: MistPuff[];
  currentStreaks: CurrentStreak[];
  callouts: FloatingCallout[];
  discoveredDestinations: readonly DestinationId[];
  assets: Record<string, HTMLImageElement | null>;
  reducedMotion?: boolean;
  screenEffects?: boolean;
  impactNudgeTimer?: number;
  highContrastUi?: boolean;
}

// Deterministic lightweight seeds (zero per-frame allocations)
const STAR_SEEDS = Array.from({length: 64}, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const s3 = Math.sin(i * 419.2 + 97.1) * 43758.5453;
  return {
    xFrac: s1 - Math.floor(s1),
    yFrac: s2 - Math.floor(s2),
    size: 1.0 + (s3 - Math.floor(s3)) * 1.9,
    phase: i * 1.37,
    isCross: i % 5 === 0,
    parallax: 0.06 + (i % 3) * 0.025,
  };
});

const CLOUD_SEEDS = Array.from({length: 11}, (_, i) => ({
  xFrac: (i * 0.19 + 0.07) % 1,
  yFrac: (i * 0.27 + 0.05) % 1,
  rx: 135 + (i % 4) * 48,
  ry: 44 + (i % 3) * 18,
  driftY: 0.068 + (i % 3) * 0.022,
  driftX: (i % 2 === 0 ? 1 : -1) * (5 + (i % 3) * 3),
  lobeOffset: 24 + (i % 3) * 18,
}));

const WATER_BLOOM_SEEDS = Array.from({length: 10}, (_, i) => ({
  laneOffset: ((i % 5) - 2) * 0.34,
  yFrac: (i * 0.17 + 0.06) % 1,
  rx: 115 + (i % 3) * 46,
  ry: 65 + (i % 4) * 24,
  speed: 0.24 + (i % 3) * 0.09,
  useSkyTint: i % 2 === 0,
}));

const DISTANT_HILL_LAYERS = [
  {parallax: 0.055, amp: 28, freq: 0.0046, baseInset: 155, alpha: 0.32, phase: 0.4},
  {parallax: 0.105, amp: 22, freq: 0.0068, baseInset: 108, alpha: 0.42, phase: 2.1},
];

// Deterministic lightweight destination enrichment seeds (zero per-frame allocations)
const FIRST_LIGHT_LANTERN_PETALS = Array.from({length: 9}, (_, i) => ({
  xFrac: (i * 0.17 + 0.12) % 0.8 + 0.1,
  yFrac: (i * 0.23 + 0.08) % 1,
  size: 3.4 + (i % 3) * 1.1,
  phase: i * 1.4,
  speed: 0.38 + (i % 3) * 0.12,
}));

const CONSTELLATION_ARCS = [
  {
    laneBias: -0.34,
    yFrac: 0.16,
    points: [
      [-34, -22],
      [-8, -4],
      [20, -14],
      [42, 12],
    ],
  },
  {
    laneBias: 0.32,
    yFrac: 0.52,
    points: [
      [-30, 14],
      [-6, -12],
      [18, -4],
      [38, -24],
    ],
  },
  {
    laneBias: -0.06,
    yFrac: 0.84,
    points: [
      [-28, -10],
      [2, 10],
      [28, -6],
    ],
  },
] as const;

// Reusable point buffers to avoid per-frame array churn
const leftBankPts: Array<{x: number; y: number}> = [];
const rightBankPts: Array<{x: number; y: number}> = [];
const midLeftPts: Array<{x: number; y: number}> = [];
const midRightPts: Array<{x: number; y: number}> = [];

function safeRadialGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
): CanvasGradient {
  const sx0 = Number.isFinite(x0) ? x0 : 0;
  const sy0 = Number.isFinite(y0) ? y0 : 0;
  const sr0 = Number.isFinite(r0) ? Math.max(0, r0) : 0;
  const sx1 = Number.isFinite(x1) ? x1 : sx0;
  const sy1 = Number.isFinite(y1) ? y1 : sy0;
  const sr1 = Number.isFinite(r1) ? Math.max(sr0 + 0.1, r1) : 1;
  return ctx.createRadialGradient(sx0, sy0, sr0, sx1, sy1, sr1);
}

function safeLinearGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  return ctx.createLinearGradient(
    Number.isFinite(x0) ? x0 : 0,
    Number.isFinite(y0) ? y0 : 0,
    Number.isFinite(x1) ? x1 : 0,
    Number.isFinite(y1) ? y1 : 1,
  );
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  const r = Math.max(0.5, size);
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2.2);
  ctx.quadraticCurveTo(x, y, x + r * 2.2, y);
  ctx.quadraticCurveTo(x, y, x, y + r * 2.2);
  ctx.quadraticCurveTo(x, y, x - r * 2.2, y);
  ctx.quadraticCurveTo(x, y, x, y - r * 2.2);
  ctx.closePath();
  ctx.fill();
}

/** Lightweight storybook cluster of rounded pastel riverbank flowers */
function drawPastelFlowerCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  phase: number,
  variant: number,
  time: number,
  petalRgb: [number, number, number],
  leafRgb: [number, number, number],
) {
  const sway = Math.sin(time * 1.45 + phase) * 2.2 * scale;
  const count = variant === 0 ? 3 : variant === 1 ? 4 : 2;
  const offsets = [
    {dx: 0, dy: 0, r: 6.2},
    {dx: 9.5, dy: -6, r: 5.0},
    {dx: -8.5, dy: 5.5, r: 4.8},
    {dx: 4, dy: 9, r: 4.2},
  ];

  ctx.save();
  ctx.translate(x + sway, y);

  // Soft muted-teal watercolor foliage pad beneath blossoms
  ctx.fillStyle = rgbToCss(leafRgb, 0.55);
  ctx.beginPath();
  ctx.ellipse(0, 2, Math.max(2, 16 * scale), Math.max(2, 11 * scale), phase * 0.4, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < count; i++) {
    const o = offsets[i];
    const fx = o.dx * scale;
    const fy = o.dy * scale;
    const pr = Math.max(1.2, o.r * scale);

    // Five soft rounded petals
    ctx.fillStyle = rgbToCss(petalRgb, 0.88);
    for (let p = 0; p < 5; p++) {
      const a = phase + (p * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(
        fx + Math.cos(a) * pr * 0.56,
        fy + Math.sin(a) * pr * 0.56,
        Math.max(1, pr * 0.52),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // Warm moon-gold center
    ctx.fillStyle = 'rgba(242, 214, 143, 0.92)';
    ctx.beginPath();
    ctx.arc(fx, fy, Math.max(1, pr * 0.34), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Lightweight procedural draping willow branch swaying peacefully over the bank */
function drawWillowBough(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: -1 | 1,
  scale: number,
  phase: number,
  time: number,
  branchRgb: [number, number, number],
  leafRgb: [number, number, number],
) {
  const dir = -side; // Drape gently inward toward the river
  const breeze = Math.sin(time * 1.15 + phase) * 8 * scale;
  const span = 78 * scale;

  ctx.save();
  ctx.translate(x, y);

  // Soft lavender shadow beneath willow strands
  ctx.strokeStyle = 'rgba(41, 39, 70, 0.16)';
  ctx.lineWidth = Math.max(1.2, 3.2 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.quadraticCurveTo(dir * span * 0.52, -8 * scale + 8, dir * span + breeze * 0.4, 24 * scale + 6);
  ctx.stroke();

  // Main arched bough stem
  ctx.strokeStyle = rgbToCss(branchRgb, 0.72);
  ctx.lineWidth = Math.max(1.2, 2.4 * scale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(dir * span * 0.52, -10 * scale, dir * span + breeze * 0.35, 18 * scale);
  ctx.stroke();

  // 4 slender drooping willow fronds with delicate oval leaves
  const fronds = 4;
  for (let i = 0; i < fronds; i++) {
    const t = 0.28 + (i / (fronds - 1)) * 0.68;
    const ax = dir * span * t + breeze * 0.25 * t;
    const ay = (-10 * (1 - t) + 18 * t) * scale;
    const frondLen = (30 + (i % 2) * 14) * scale;
    const tipSway = breeze * (0.55 + i * 0.14);

    ctx.strokeStyle = rgbToCss(leafRgb, 0.52);
    ctx.lineWidth = Math.max(0.8, 1.3 * scale);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(ax + tipSway * 0.4, ay + frondLen * 0.55, ax + tipSway, ay + frondLen);
    ctx.stroke();

    // Soft elongated watercolor leaves along each frond
    ctx.fillStyle = rgbToCss(leafRgb, 0.68);
    for (let j = 1; j <= 3; j++) {
      const lt = j / 3.4;
      const lx = ax + tipSway * lt * lt;
      const ly = ay + frondLen * lt;
      ctx.beginPath();
      ctx.ellipse(
        lx,
        ly,
        Math.max(1, 2.4 * scale),
        Math.max(1.5, 5.2 * scale),
        (j % 2 === 0 ? 0.25 : -0.25) + tipSway * 0.015,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Lightweight bankside slender reed tuft swaying in the river breeze */
function drawReedTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  phase: number,
  variant: number,
  time: number,
  reedRgb: [number, number, number],
  tipRgb: [number, number, number],
) {
  const blades = variant === 0 ? 5 : 4;
  const sway = Math.sin(time * 1.65 + phase) * 5 * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';

  for (let i = 0; i < blades; i++) {
    const spread = (i - (blades - 1) * 0.5) * 6.5 * scale;
    const h = (20 + ((i * 7) % 13)) * scale;
    ctx.strokeStyle = rgbToCss(reedRgb, 0.72);
    ctx.lineWidth = Math.max(1, 2.0 * scale);
    ctx.beginPath();
    ctx.moveTo(spread * 0.35, 3);
    ctx.quadraticCurveTo(
      spread * 0.75 + sway * 0.45,
      -h * 0.55,
      spread + sway,
      -h,
    );
    ctx.stroke();

    // Delicate pastel reed plume / cattail tip on central stalks
    if (i === 1 || i === blades - 2) {
      ctx.fillStyle = rgbToCss(tipRgb, 0.75);
      ctx.beginPath();
      ctx.ellipse(
        spread + sway,
        -h,
        Math.max(1, 2.1 * scale),
        Math.max(1.5, 4.8 * scale),
        sway * 0.02,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderMoonlitRiver(rc: RiverRenderContext): void {
  const {
    ctx,
    width,
    height,
    time,
    worldY,
    boatAnchorY,
    speedRatio,
    zone,
    boat,
    obstacles,
    fragments,
    windCurrents,
    props,
    wakes,
    wakeOrnaments,
    sparkles,
    fireflies,
    petals,
    mists,
    currentStreaks,
    callouts,
    discoveredDestinations,
    assets,
    reducedMotion = false,
    screenEffects = true,
    impactNudgeTimer = 0,
    highContrastUi = false,
  } = rc;

  if (width <= 0 || height <= 0) return;
  const worldToScreenY = (wy: number) => boatAnchorY - (wy - worldY);
  const widthScale = Math.max(0.5, Math.min(1.35, width / 1280));
  const parallaxScale = reducedMotion ? 0.25 : 1.0;
  const swayScale = reducedMotion ? 0.2 : 1.0;
  const shimmerTime = reducedMotion ? time * 0.28 : time;

  // Optional subtle non-jarring horizontal water nudge on obstacle collision
  const nudgeActive = screenEffects && !reducedMotion && impactNudgeTimer > 0;
  const nudgeX = nudgeActive
    ? Math.sin(impactNudgeTimer * 36) * 4.5 * Math.min(1, impactNudgeTimer / 0.28)
    : 0;
  const nudgeY = nudgeActive
    ? Math.cos(impactNudgeTimer * 28) * 2.0 * Math.min(1, impactNudgeTimer / 0.28)
    : 0;
  ctx.save();
  if (nudgeX !== 0 || nudgeY !== 0) {
    ctx.translate(nudgeX, nudgeY);
  }

  const hasFirstLight = discoveredDestinations.includes('first_light');
  const hasFireflyGarden = discoveredDestinations.includes('firefly_garden');
  const hasStarlightCove = discoveredDestinations.includes('starlight_cove');
  const hasMoonlitFalls = discoveredDestinations.includes('moonlit_falls');

  // =========================================================================
  // LAYER 1: DISTANT BACKGROUND — LAYERED WATERCOLOR WATER, DISTANT HILLS,
  //          DRIFTING CLOUDS, TWINKLING STARS & SERENE MOON REFLECTION
  // =========================================================================

  // 1A. Calm vertical watercolor river base gradient
  const waterGrad = safeLinearGradient(ctx, 0, 0, 0, height);
  waterGrad.addColorStop(0, zone.waterMid);
  waterGrad.addColorStop(0.32, zone.waterDeep);
  waterGrad.addColorStop(0.72, zone.waterDeep);
  waterGrad.addColorStop(1, zone.waterMid);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 0, width, height);

  // 1B. Subtle cross-river watercolor depth variation (softer lighter water toward banks)
  const centerSlice = getRiverAt(worldY + height * 0.2, width);
  const crossGrad = safeLinearGradient(
    ctx,
    centerSlice.leftBank - 40,
    0,
    centerSlice.rightBank + 40,
    0,
  );
  crossGrad.addColorStop(0, rgbToCss(zone.waterShallowRgb, 0.36));
  crossGrad.addColorStop(0.22, rgbToCss(zone.waterMidRgb, 0.14));
  crossGrad.addColorStop(0.5, rgbToCss(zone.waterDeepRgb, 0));
  crossGrad.addColorStop(0.78, rgbToCss(zone.waterMidRgb, 0.14));
  crossGrad.addColorStop(1, rgbToCss(zone.waterShallowRgb, 0.36));
  ctx.fillStyle = crossGrad;
  ctx.fillRect(0, 0, width, height);

  // 1C. Wet-on-wet watercolor sky reflection wash along upper river
  const skyWash = safeRadialGradient(
    ctx,
    width * 0.5,
    height * 0.12,
    24,
    width * 0.5,
    height * 0.22,
    width * 0.58,
  );
  skyWash.addColorStop(0, rgbToCss(zone.skyReflectionRgb, 0.28));
  skyWash.addColorStop(0.48, rgbToCss(zone.waterHighlightRgb, 0.12));
  skyWash.addColorStop(1, rgbToCss(zone.waterDeepRgb, 0));
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, 0, width, height);

  // Destination Enrichment 1 — First Light: warm peach/gold horizon glow beams
  if (hasFirstLight) {
    ctx.save();
    for (let b = 0; b < 3; b++) {
      const sway = Math.sin(shimmerTime * 0.32 + b * 1.7) * 32 * swayScale;
      const bx = width * (0.28 + b * 0.22) + sway;
      const beamW = 78 + b * 18;
      const beamGrad = safeLinearGradient(ctx, bx, 0, bx + 48, height * 0.58);
      beamGrad.addColorStop(0, 'rgba(244, 211, 190, 0.13)');
      beamGrad.addColorStop(0.45, 'rgba(242, 214, 143, 0.065)');
      beamGrad.addColorStop(1, 'rgba(244, 211, 190, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(bx - beamW * 0.35, 0);
      ctx.lineTo(bx + beamW * 0.35, 0);
      ctx.lineTo(bx + beamW * 0.85 + 48, height * 0.58);
      ctx.lineTo(bx - beamW * 0.25 + 48, height * 0.58);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 1D. Gentle drifting watercolor pigment blooms in the water (calm organic hue variation)
  ctx.save();
  const bloomStep = reducedMotion ? 2 : 1;
  for (let i = 0; i < WATER_BLOOM_SEEDS.length; i += bloomStep) {
    const b = WATER_BLOOM_SEEDS[i];
    const sy =
      ((b.yFrac * (height + 240) + worldY * b.speed * parallaxScale) %
        (height + 240)) -
      120;
    const wyAtSy = worldY + (boatAnchorY - sy);
    const sl = getRiverAt(wyAtSy, width);
    const bx = sl.centerX + b.laneOffset * sl.halfWidth;
    const tint = b.useSkyTint ? zone.skyReflectionRgb : zone.waterShallowRgb;
    const bloomGrad = safeRadialGradient(ctx, bx, sy, 6, bx, sy, b.rx);
    bloomGrad.addColorStop(0, rgbToCss(tint, 0.095));
    bloomGrad.addColorStop(0.55, rgbToCss(zone.waterHighlightRgb, 0.04));
    bloomGrad.addColorStop(1, rgbToCss(tint, 0));
    ctx.fillStyle = bloomGrad;
    ctx.beginPath();
    ctx.ellipse(bx, sy, Math.max(2, b.rx), Math.max(2, b.ry), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 1E. Distant Background Parallax — soft reflected rolling hills along far outer horizons
  ctx.save();
  const hillStep = 40;
  for (let l = 0; l < DISTANT_HILL_LAYERS.length; l++) {
    const layer = DISTANT_HILL_LAYERS[l];
    const scaledInset = layer.baseInset * widthScale;
    const scaledAmp = layer.amp * widthScale * (reducedMotion ? 0.65 : 1);
    const hillParallax = layer.parallax * parallaxScale;
    ctx.fillStyle = rgbToCss(zone.distantHillRgb, layer.alpha);
    // Left distant silhouette reflection
    ctx.beginPath();
    ctx.moveTo(0, -hillStep);
    for (let sy = -hillStep; sy <= height + hillStep; sy += hillStep) {
      const sample = worldY * hillParallax - sy;
      const hx =
        scaledInset +
        Math.sin(sample * layer.freq + layer.phase) * scaledAmp +
        Math.cos(sample * layer.freq * 0.55) * (scaledAmp * 0.5);
      ctx.lineTo(hx, sy);
    }
    ctx.lineTo(0, height + hillStep);
    ctx.closePath();
    ctx.fill();

    // Right distant silhouette reflection
    ctx.beginPath();
    ctx.moveTo(width, -hillStep);
    for (let sy = -hillStep; sy <= height + hillStep; sy += hillStep) {
      const sample = worldY * hillParallax - sy;
      const hx =
        width -
        scaledInset -
        Math.cos(sample * layer.freq + layer.phase + 1.3) * scaledAmp -
        Math.sin(sample * layer.freq * 0.52) * (scaledAmp * 0.5);
      ctx.lineTo(hx, sy);
    }
    ctx.lineTo(width, height + hillStep);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 1F. Distant Background Parallax — gentle translucent watercolor clouds (slow drift)
  ctx.save();
  const cloudStep = reducedMotion ? 2 : 1;
  for (let i = 0; i < CLOUD_SEEDS.length; i += cloudStep) {
    const c = CLOUD_SEEDS[i];
    const spanW = width + 320;
    const rawX = c.xFrac * spanW + shimmerTime * c.driftX * swayScale;
    const cx = (((rawX % spanW) + spanW) % spanW) - 160;
    const cy =
      ((c.yFrac * (height + 220) + worldY * c.driftY * parallaxScale) %
        (height + 220)) -
      110;
    const cg = safeRadialGradient(ctx, cx, cy, 4, cx, cy, c.rx);
    cg.addColorStop(0, rgbToCss(zone.skyReflectionRgb, 0.14));
    cg.addColorStop(0.58, rgbToCss(zone.waterHighlightRgb, 0.065));
    cg.addColorStop(1, rgbToCss(zone.waterHighlightRgb, 0));
    ctx.fillStyle = cg;
    // Layered twin-puff soft cloud shape
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(2, c.rx), Math.max(2, c.ry), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(
      cx + c.lobeOffset,
      cy - c.ry * 0.28,
      Math.max(2, c.rx * 0.64),
      Math.max(2, c.ry * 0.72),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();

  // 1G. Distant Background Parallax — subtle twinkling stars reflected in calm water
  ctx.save();
  const starStep = reducedMotion ? 2 : 1;
  for (let i = 0; i < STAR_SEEDS.length; i += starStep) {
    const st = STAR_SEEDS[i];
    const sx = st.xFrac * width;
    const sy =
      ((st.yFrac * (height + 40) + worldY * st.parallax * parallaxScale) %
        (height + 40)) -
      20;
    const twinkle = reducedMotion
      ? 0.65
      : 0.42 + 0.58 * Math.sin(time * 1.9 + st.phase);
    const alpha = Math.min(0.84, zone.starBrightness * twinkle * 0.72);
    if (alpha <= 0.04) continue;
    ctx.fillStyle = `rgba(248, 243, 234, ${alpha.toFixed(3)})`;
    if (st.isCross) {
      drawFourPointStar(ctx, sx, sy, st.size);
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.5, st.size * 0.62), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Destination Enrichment 3 — Starlight Cove: shimmering water-reflected constellation arcs & motes
  if (hasStarlightCove) {
    ctx.save();
    for (let c = 0; c < CONSTELLATION_ARCS.length; c++) {
      const arc = CONSTELLATION_ARCS[c];
      const cy =
        ((arc.yFrac * (height + 140) + worldY * 0.11 * parallaxScale) %
          (height + 140)) -
        70;
      const wyAtCy = worldY + (boatAnchorY - cy);
      const sl = getRiverAt(wyAtCy, width);
      const cx = sl.centerX + arc.laneBias * sl.halfWidth * 0.85;
      const shimmer = reducedMotion
        ? 0.72
        : 0.58 + 0.42 * Math.sin(time * 1.45 + c * 2.1);

      ctx.strokeStyle = `rgba(184, 213, 233, ${(0.18 * shimmer).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let p = 0; p < arc.points.length; p++) {
        const px = cx + arc.points[p][0];
        const py = cy + arc.points[p][1];
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      for (let p = 0; p < arc.points.length; p++) {
        const px = cx + arc.points[p][0];
        const py = cy + arc.points[p][1];
        ctx.fillStyle = `rgba(248, 243, 234, ${(0.56 * shimmer).toFixed(3)})`;
        drawFourPointStar(ctx, px, py, 1.55);
      }
    }
    ctx.restore();
  }

  // 1H. Serene Moon & Gently Rippling Moon Reflections gliding along the river
  const moonRiverSlice = getRiverAt(worldY + height * 0.45, width);
  const moonX = width * 0.5 + (moonRiverSlice.centerX - width * 0.5) * 0.5;
  const moonY = height * 0.19;
  ctx.save();

  // Broad dreamy moon halo across the water
  const moonGlow = safeRadialGradient(ctx, moonX, moonY, 14, moonX, moonY, 245);
  moonGlow.addColorStop(0, rgbToCss(zone.moonTintRgb, 0.34));
  moonGlow.addColorStop(0.36, rgbToCss(zone.moonTintRgb, 0.15));
  moonGlow.addColorStop(0.7, rgbToCss(zone.skyReflectionRgb, 0.055));
  moonGlow.addColorStop(1, rgbToCss(zone.moonTintRgb, 0));
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 245, 0, Math.PI * 2);
  ctx.fill();

  // Soft watercolor reflected moon disc
  const discGrad = safeRadialGradient(
    ctx,
    moonX - 10,
    moonY - 8,
    4,
    moonX,
    moonY,
    64,
  );
  discGrad.addColorStop(0, 'rgba(248, 243, 234, 0.46)');
  discGrad.addColorStop(0.65, rgbToCss(zone.moonTintRgb, 0.24));
  discGrad.addColorStop(1, rgbToCss(zone.moonTintRgb, 0));
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 64, 0, Math.PI * 2);
  ctx.fill();

  // Calm concentric ripple distortion bands gently breathing across the reflected moon
  const moonRippleCount = reducedMotion ? 2 : 4;
  for (let k = 0; k < moonRippleCount; k++) {
    const breathe = (shimmerTime * 0.28 + k * 0.25) % 1;
    const rx = 38 + breathe * 68;
    const ry = 10 + breathe * 18;
    const ringAlpha =
      Math.sin(breathe * Math.PI) * (reducedMotion ? 0.08 : 0.14);
    if (ringAlpha <= 0.008) continue;
    ctx.strokeStyle = rgbToCss(zone.moonTintRgb, ringAlpha);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(moonX, moonY + 14 + breathe * 22, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Gently meandering moonlit shimmer ribbons gliding down the river surface
  const moonRibbonStep = reducedMotion ? 2 : 1;
  for (let i = 0; i < 18; i += moonRibbonStep) {
    const frac = i / 17;
    const ry = moonY + 34 + frac * (height * 0.72);
    const wyAtRy = worldY + (boatAnchorY - ry);
    const sliceAtRy = getRiverAt(wyAtRy, width);
    const meanderX = moonX + (sliceAtRy.centerX - moonX) * (frac * 0.42);
    const waveX =
      Math.sin(shimmerTime * 1.25 + i * 0.85 + worldY * 0.004 * parallaxScale) *
      (9 + frac * 16) *
      swayScale;
    const barW = Math.max(
      16,
      (94 - frac * 58) *
        (0.86 + 0.14 * Math.sin(shimmerTime * 1.7 + i * 1.1) * swayScale),
    );
    const alpha =
      Math.max(
        0.018,
        (0.21 - frac * 0.15) *
          (0.78 + 0.22 * Math.sin(shimmerTime * 2.1 + i) * swayScale),
      ) * (reducedMotion ? 0.65 : 1);
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(248, 243, 234, ${(alpha * 0.95).toFixed(3)})`
        : rgbToCss(zone.moonTintRgb, alpha);
    ctx.beginPath();
    ctx.ellipse(
      meanderX + waveX,
      ry,
      Math.max(4, barW * 0.5),
      1.85,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();

  // =========================================================================
  // FOREGROUND WATER SURFACE RIPPLES & FLOWING PASTEL CURRENT STREAKS
  // =========================================================================
  ctx.save();
  ctx.lineCap = 'round';
  const rippleWorldY = worldY * 1.04;
  const ribbonStep = 94;
  const startRibbon = Math.floor((rippleWorldY - 220) / ribbonStep) * ribbonStep;
  const endRibbon = rippleWorldY + height + 180;
  const ripplePhaseBoost = 1 + speedRatio * 0.35;
  for (let rwy = startRibbon; rwy <= endRibbon; rwy += ribbonStep) {
    const sy = boatAnchorY - (rwy - rippleWorldY);
    if (sy < -60 || sy > height + 60) continue;
    const geomWy = worldY + (boatAnchorY - sy);
    const slice = getRiverAt(geomWy, width);
    const seed = Math.sin(rwy * 0.013);
    const seed2 = Math.cos(rwy * 0.019 + 0.8);

    // Primary graceful curved ripple arc
    const rx = slice.centerX + seed * slice.halfWidth * 0.62;
    const len = 46 + Math.abs(seed) * 44;
    const curveDip = 6 + Math.sin(time * 1.9 * ripplePhaseBoost + rwy * 0.009) * 3.2;
    ctx.strokeStyle = rgbToCss(zone.waterHighlightRgb, 0.155 + speedRatio * 0.04);
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(rx - len * 0.5, sy);
    ctx.quadraticCurveTo(rx, sy + curveDip, rx + len * 0.5, sy);
    ctx.stroke();

    // Secondary delicate pale-ivory shimmer highlight thread
    if (Math.abs(seed2) > 0.35) {
      const gx = slice.centerX + seed2 * slice.halfWidth * 0.54;
      const glen = 22 + Math.abs(seed2) * 24;
      const glintAlpha =
        0.11 + speedRatio * 0.035 + 0.09 * Math.sin(time * 2.5 * ripplePhaseBoost + rwy * 0.014);
      ctx.strokeStyle = `rgba(248, 243, 234, ${Math.max(0.03, glintAlpha).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(gx - glen * 0.5, sy + 18);
      ctx.quadraticCurveTo(gx, sy + 22, gx + glen * 0.5, sy + 18);
      ctx.stroke();
    }
  }

  // Delicate pooled pastel current lines gliding smoothly along the river channel
  const streakLengthScale = 0.88 + speedRatio * 0.52;
  const streakAlphaScale = (0.82 + speedRatio * 0.48) * (reducedMotion ? 0.6 : 1);
  const streakStep = reducedMotion ? 2 : 1;
  for (let i = 0; i < currentStreaks.length; i += streakStep) {
    const cs = currentStreaks[i];
    const len = cs.length * streakLengthScale;
    const y0 = cs.y;
    const y1 = y0 + len * 0.5;
    const y2 = y0 + len;
    if (y2 < -40 || y0 > height + 40) continue;

    const wy0 = worldY + (boatAnchorY - y0);
    const wy1 = worldY + (boatAnchorY - y1);
    const wy2 = worldY + (boatAnchorY - y2);
    const s0 = getRiverAt(wy0, width);
    const s1 = getRiverAt(wy1, width);
    const s2 = getRiverAt(wy2, width);

    const sway = Math.sin(shimmerTime * 1.4 + cs.phase) * 3.5 * swayScale;
    const x0 = s0.centerX + cs.laneNorm * (s0.halfWidth - 28) + sway;
    const x1 = s1.centerX + cs.laneNorm * (s1.halfWidth - 28) + sway * 0.7;
    const x2 = s2.centerX + cs.laneNorm * (s2.halfWidth - 28) + sway * 0.4;

    const pulse = reducedMotion
      ? 0.78
      : 0.7 + 0.3 * Math.sin(time * 2.1 + cs.phase);
    const alpha = Math.min(0.28, cs.alpha * streakAlphaScale * pulse);
    if (alpha <= 0.015) continue;

    const rgb =
      cs.tintSlot === 0
        ? '184, 213, 233'
        : cs.tintSlot === 1
          ? '184, 169, 217'
          : '248, 243, 234';
    ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
    ctx.lineWidth = cs.thickness;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x1, y1, x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  // =========================================================================
  // LAYER 2: MIDDLE-DISTANCE BANKS & FLORA (MODERATE PARALLAX OUTER RIDGES +
  //          FEATHERED WATERCOLOR SHORELINE + WILLOWS, FLOWERS, REEDS & LIGHTS)
  // =========================================================================
  const stepY = 24;
  leftBankPts.length = 0;
  rightBankPts.length = 0;
  midLeftPts.length = 0;
  midRightPts.length = 0;

  for (let sy = -stepY; sy <= height + stepY * 2; sy += stepY) {
    const wy = worldY + (boatAnchorY - sy);
    const slice = getRiverAt(wy, width);
    const organicL =
      Math.sin(wy * 0.0085) * 10 + Math.cos(wy * 0.021) * 5;
    const organicR =
      Math.cos(wy * 0.0092 + 1.2) * 10 + Math.sin(wy * 0.019) * 5;
    const lx = slice.leftBank + organicL;
    const rx = slice.rightBank + organicR;
    leftBankPts.push({x: lx, y: sy});
    rightBankPts.push({x: rx, y: sy});

    // Moderate-parallax (0.52x) middle-distance bank ridge undulating behind the inner shoreline
    const midWy = worldY * 0.52 + (boatAnchorY - sy);
    const ridgeL =
      Math.sin(midWy * 0.0068 + 0.5) * 16 + Math.cos(midWy * 0.015) * 8;
    const ridgeR =
      Math.cos(midWy * 0.0072 + 1.7) * 16 + Math.sin(midWy * 0.014) * 8;
    midLeftPts.push({x: lx - 28 + ridgeL, y: sy});
    midRightPts.push({x: rx + 28 + ridgeR, y: sy});
  }

  ctx.save();

  // 2A. Soft feathered watercolor shallow-water transition where river meets land
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 36;
  ctx.strokeStyle = rgbToCss(zone.waterShallowRgb, 0.24);
  ctx.beginPath();
  for (let i = 0; i < leftBankPts.length; i++) {
    const p = leftBankPts[i];
    if (i === 0) ctx.moveTo(p.x + 14, p.y);
    else ctx.lineTo(p.x + 14, p.y);
  }
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < rightBankPts.length; i++) {
    const p = rightBankPts[i];
    if (i === 0) ctx.moveTo(p.x - 14, p.y);
    else ctx.lineTo(p.x - 14, p.y);
  }
  ctx.stroke();

  // 2B. Soft shoreline water-foam shimmer hugging both banks
  ctx.lineWidth = 15;
  ctx.strokeStyle = rgbToCss(zone.waterHighlightRgb, 0.19);
  ctx.beginPath();
  for (let i = 0; i < leftBankPts.length; i++) {
    const p = leftBankPts[i];
    const ripple = Math.sin(time * 2.0 + p.y * 0.028) * 2.8;
    if (i === 0) ctx.moveTo(p.x + 7 + ripple, p.y);
    else ctx.lineTo(p.x + 7 + ripple, p.y);
  }
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < rightBankPts.length; i++) {
    const p = rightBankPts[i];
    const ripple = Math.cos(time * 2.0 + p.y * 0.028) * 2.8;
    if (i === 0) ctx.moveTo(p.x - 7 + ripple, p.y);
    else ctx.lineTo(p.x - 7 + ripple, p.y);
  }
  ctx.stroke();

  // Delicate pale-ivory shoreline foam hairline
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(248, 243, 234, 0.28)';
  ctx.beginPath();
  for (let i = 0; i < leftBankPts.length; i++) {
    const p = leftBankPts[i];
    const ripple = Math.sin(time * 2.4 + p.y * 0.036) * 2.2;
    if (i === 0) ctx.moveTo(p.x + 3.5 + ripple, p.y);
    else ctx.lineTo(p.x + 3.5 + ripple, p.y);
  }
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < rightBankPts.length; i++) {
    const p = rightBankPts[i];
    const ripple = Math.cos(time * 2.4 + p.y * 0.036) * 2.2;
    if (i === 0) ctx.moveTo(p.x - 3.5 + ripple, p.y);
    else ctx.lineTo(p.x - 3.5 + ripple, p.y);
  }
  ctx.stroke();

  // 2C. Inner muted-teal watercolor riverbank shelf (Left & Right — exact 1.0x boundary)
  ctx.fillStyle = zone.bankEdge;
  ctx.beginPath();
  ctx.moveTo(-24, -stepY);
  for (let i = 0; i < leftBankPts.length; i++) {
    ctx.lineTo(leftBankPts[i].x, leftBankPts[i].y);
  }
  ctx.lineTo(-24, height + stepY * 2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width + 24, -stepY);
  for (let i = 0; i < rightBankPts.length; i++) {
    ctx.lineTo(rightBankPts[i].x, rightBankPts[i].y);
  }
  ctx.lineTo(width + 24, height + stepY * 2);
  ctx.closePath();
  ctx.fill();

  // 2D. Middle-distance twilight-lavender rolling bank layer (0.58x parallax depth)
  ctx.fillStyle = zone.bankMid;
  ctx.beginPath();
  ctx.moveTo(-24, -stepY);
  for (let i = 0; i < midLeftPts.length; i++) {
    ctx.lineTo(midLeftPts[i].x, midLeftPts[i].y);
  }
  ctx.lineTo(-24, height + stepY * 2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width + 24, -stepY);
  for (let i = 0; i < midRightPts.length; i++) {
    ctx.lineTo(midRightPts[i].x, midRightPts[i].y);
  }
  ctx.lineTo(width + 24, height + stepY * 2);
  ctx.closePath();
  ctx.fill();

  // 2E. Deep midnight-lavender outer woodland margin covering 100% of side edges
  ctx.fillStyle = zone.bankOuter;
  ctx.beginPath();
  ctx.moveTo(-24, -stepY);
  for (let i = 0; i < midLeftPts.length; i++) {
    ctx.lineTo(midLeftPts[i].x - 36, midLeftPts[i].y);
  }
  ctx.lineTo(-24, height + stepY * 2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width + 24, -stepY);
  for (let i = 0; i < midRightPts.length; i++) {
    ctx.lineTo(midRightPts[i].x + 36, midRightPts[i].y);
  }
  ctx.lineTo(width + 24, height + stepY * 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2F. Bankside Flora & Quiet Shore Lily Pads
  const lilyBaseW = getConfig('assetLilyPadWidth');
  const lilyBaseH = getConfig('assetLilyPadHeight');
  const reedBaseW = getConfig('assetReedClusterWidth');
  const reedBaseH = getConfig('assetReedClusterHeight');

  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.kind === 'willow' || p.kind === 'willow_bough' || p.kind === 'shore_light') {
      continue; // Canopies, draping boughs, and bank lights render in upper depth pass
    }
    const sy = worldToScreenY(p.worldY);
    if (sy < -160 || sy > height + 160) continue;

    if (p.kind === 'lily') {
      const w = lilyBaseW * p.scale;
      const h = lilyBaseH * p.scale;
      const sway = Math.sin(time * 1.3 + p.phase) * 0.08;
      const bobX = Math.cos(time * 1.05 + p.phase) * 2.4;
      const ripplePulse = 1 + Math.sin(time * 1.9 + p.phase) * 0.05;
      ctx.save();
      ctx.translate(p.x + bobX, sy);
      // Soft concentric water ripple hugging the lily pad
      ctx.strokeStyle = rgbToCss(zone.waterHighlightRgb, 0.22);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(
        0,
        2,
        Math.max(2, w * 0.54 * ripplePulse),
        Math.max(2, h * 0.5 * ripplePulse),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();

      // Destination Enrichment 2 — Firefly Garden: gentle glowing pastel halo ring around lily pads
      if (hasFireflyGarden) {
        const haloPulse = 0.55 + 0.45 * Math.sin(time * 2.2 + p.phase);
        ctx.strokeStyle = `rgba(242, 214, 143, ${(0.28 * haloPulse).toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(
          0,
          1,
          Math.max(3, w * 0.64 * ripplePulse),
          Math.max(3, h * 0.58 * ripplePulse),
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }

      ctx.rotate(p.rotation + sway);
      // Soft midnight-lavender watercolor shadow beneath lily pad
      ctx.fillStyle = 'rgba(41, 39, 70, 0.24)';
      ctx.beginPath();
      ctx.ellipse(
        2,
        5,
        Math.max(1, w * 0.42),
        Math.max(1, h * 0.4),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      drawAsset(ctx, assets['lily_pad_blossom'], -w / 2, -h / 2, w, h, (f) => {
        f.fillStyle = THEME.deepMutedTeal;
        f.beginPath();
        f.arc(0, 0, Math.max(1, w * 0.42), 0.3, Math.PI * 2 - 0.3);
        f.lineTo(0, 0);
        f.closePath();
        f.fill();
        f.fillStyle = THEME.blushPink;
        f.beginPath();
        f.arc(w * 0.08, -h * 0.05, Math.max(1, w * 0.16), 0, Math.PI * 2);
        f.fill();
      });
      ctx.restore();
    } else if (p.kind === 'shore_reed') {
      const w = reedBaseW * p.scale;
      const h = reedBaseH * p.scale;
      const sway = Math.sin(time * 1.7 + p.phase) * 0.05;
      ctx.save();
      ctx.translate(p.x, sy);
      ctx.rotate(p.rotation + sway);
      ctx.globalAlpha = 0.88;
      drawAsset(ctx, assets['reed_cluster'], -w / 2, -h / 2, w, h, (f) => {
        f.fillStyle = THEME.deepMutedTeal;
        f.beginPath();
        f.arc(0, 0, Math.max(1, w * 0.35), 0, Math.PI * 2);
        f.fill();
      });
      ctx.restore();
    } else if (p.kind === 'reed_tuft') {
      drawReedTuft(
        ctx,
        p.x,
        sy,
        p.scale,
        p.phase,
        p.variant ?? 0,
        shimmerTime,
        zone.bankEdgeRgb,
        zone.flowerTintBRgb,
      );
    } else if (p.kind === 'flower_cluster') {
      const tint =
        (p.tintIndex ?? 0) % 2 === 0 ? zone.flowerTintARgb : zone.flowerTintBRgb;
      drawPastelFlowerCluster(
        ctx,
        p.x,
        sy,
        p.scale,
        p.phase,
        p.variant ?? 0,
        shimmerTime,
        tint,
        zone.bankEdgeRgb,
      );
    }
  }

  // =========================================================================
  // LAYER 3: FOREGROUND RIVER — WAKES, WIND CURRENTS, FLOATING PETALS,
  //          OBSTACLES, MOON FRAGMENTS & PAPER BOAT
  // =========================================================================

  // Destination Enrichment 4 — Moonlit Falls: shimmering waterfall-mist ripples along outer banks
  if (hasMoonlitFalls) {
    ctx.save();
    for (let m = 0; m < 6; m++) {
      const side: -1 | 1 = m % 2 === 0 ? -1 : 1;
      const ry = ((m * 140 + worldY * 0.42) % (height + 120)) - 60;
      const wyAtRy = worldY + (boatAnchorY - ry);
      const sl = getRiverAt(wyAtRy, width);
      const rx = side < 0 ? sl.leftBank + 22 : sl.rightBank - 22;
      const pulse = (time * 0.55 + m * 0.21) % 1;
      const rad = 10 + pulse * 30;
      const alpha = Math.sin(pulse * Math.PI) * 0.24;
      if (alpha <= 0.01) continue;
      ctx.strokeStyle = `rgba(184, 169, 217, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(rx, ry, Math.max(2, rad), Math.max(1.5, rad * 0.48), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3A. Pooled water wakes & impact/collection ripple rings
  ctx.save();
  for (let i = 0; i < wakes.length; i++) {
    const w = wakes[i];
    if (!w.active) continue;
    const t = Math.min(1, w.age / w.life);
    const alpha = w.alpha * (1 - t);
    if (alpha <= 0.01) continue;
    const r = Math.max(0.5, w.radius + (w.maxRadius - w.radius) * t);
    ctx.strokeStyle = `rgba(${w.tint}, ${alpha.toFixed(3)})`;
    ctx.lineWidth = w.ring
      ? Math.max(0.8, 2.4 * (1 - t))
      : Math.max(0.8, 1.9 * (1 - t));
    ctx.beginPath();
    if (w.ring) {
      ctx.ellipse(w.x, w.y, r, r * 0.72, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 3A-ii. Pooled Cosmetic Wake Ornaments (Sparkle / Firefly / Golden Stardust) & Wind Rush Trails
  ctx.save();
  for (let i = 0; i < wakeOrnaments.length; i++) {
    const wo = wakeOrnaments[i];
    if (!wo.active) continue;
    const t = Math.min(1, wo.age / wo.life);
    const fade = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
    if (fade <= 0.02) continue;

    if (wo.kind === 'sparkle') {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 9 + wo.phase);
      ctx.globalAlpha = fade * twinkle;
      ctx.fillStyle = wo.color;
      drawFourPointStar(ctx, wo.x, wo.y, Math.max(0.8, wo.size * (1 - t * 0.35)));
    } else if (wo.kind === 'firefly') {
      const pulse = 0.55 + 0.45 * Math.sin(time * 6 + wo.phase);
      const r = Math.max(2, wo.size * 4.2);
      const fg = safeRadialGradient(ctx, wo.x, wo.y, 0.5, wo.x, wo.y, r);
      fg.addColorStop(0, `rgba(248, 243, 234, ${(fade * pulse * 0.92).toFixed(3)})`);
      fg.addColorStop(0.4, `rgba(${wo.rgb}, ${(fade * pulse * 0.58).toFixed(3)})`);
      fg.addColorStop(1, `rgba(${wo.rgb}, 0)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(wo.x, wo.y, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (wo.kind === 'stardust') {
      ctx.globalAlpha = fade * 0.85;
      ctx.fillStyle = wo.color;
      ctx.beginPath();
      ctx.arc(wo.x, wo.y, Math.max(0.8, wo.size * (1 - t * 0.3)), 0, Math.PI * 2);
      ctx.fill();
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(248, 243, 234, 0.72)';
        drawFourPointStar(ctx, wo.x, wo.y, Math.max(0.7, wo.size * 0.55));
      }
    } else {
      // 'wind_rush' streaming pastel wind-ribbon particle
      ctx.globalAlpha = fade * 0.72;
      ctx.strokeStyle = wo.color;
      ctx.lineWidth = Math.max(1.1, wo.size * 0.48);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wo.x, wo.y - 16 * (1 - t * 0.3));
      ctx.lineTo(wo.x - wo.vx * 0.04, wo.y + 18 * (1 - t * 0.2));
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3A-iii. Glowing Pastel Wind Currents ("WIND RUSH") — unmistakable flowing ribbons & chevrons
  for (let i = 0; i < windCurrents.length; i++) {
    const wc = windCurrents[i];
    if (wc.activated && wc.activateAnim >= 1) continue;
    const sy = worldToScreenY(wc.worldY);
    if (sy < -wc.length - 80 || sy > height + wc.length + 80) continue;

    const alphaScale = wc.activated ? Math.max(0, 1 - wc.activateAnim) : 1;
    const expandScale = wc.activated ? 1 + wc.activateAnim * 0.45 : 1;
    const halfLen = wc.length * 0.5 * expandScale;
    const halfW = wc.width * 0.5 * expandScale;

    ctx.save();
    ctx.translate(wc.x, sy);
    ctx.globalAlpha = alphaScale;

    // Soft glowing pastel air-channel halo on the water surface
    const wcGrad = safeRadialGradient(ctx, 0, 0, 6, 0, 0, Math.max(halfW, halfLen * 0.78));
    wcGrad.addColorStop(0, 'rgba(242, 214, 143, 0.24)');
    wcGrad.addColorStop(0.48, 'rgba(184, 213, 233, 0.2)');
    wcGrad.addColorStop(1, 'rgba(184, 213, 233, 0)');
    ctx.fillStyle = wcGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(6, halfW * 1.15), Math.max(12, halfLen * 1.05), 0, 0, Math.PI * 2);
    ctx.fill();

    // Three graceful flowing pastel air ribbons (powder-blue, ivory, moon-gold)
    const ribbonSpecs = [
      {offsetX: -halfW * 0.52, color: 'rgba(184, 213, 233, 0.68)', width: 2.6, phaseOff: 0},
      {offsetX: 0, color: 'rgba(248, 243, 234, 0.8)', width: 3.1, phaseOff: 1.4},
      {offsetX: halfW * 0.52, color: 'rgba(242, 214, 143, 0.7)', width: 2.5, phaseOff: 2.8},
    ] as const;

    ctx.lineCap = 'round';
    for (const rSpec of ribbonSpecs) {
      ctx.strokeStyle = rSpec.color;
      ctx.lineWidth = rSpec.width;
      ctx.beginPath();
      const segs = 12;
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const py = halfLen - u * halfLen * 2;
        const wave =
          Math.sin(u * Math.PI * 2.2 - time * 5.2 + wc.phase + rSpec.phaseOff) *
          (7 + Math.sin(u * Math.PI) * 5);
        const px = rSpec.offsetX + wave;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Softly animated upward-gliding chevrons inviting the boat forward
    for (let c = 0; c < 4; c++) {
      const flowT = ((time * 0.95 + c * 0.25 + wc.phase * 0.1) % 1);
      const cy = halfLen * 0.85 - flowT * halfLen * 1.7;
      const chevAlpha = Math.sin(flowT * Math.PI) * 0.82;
      const chevW = halfW * 0.42;
      ctx.strokeStyle =
        c % 2 === 0
          ? `rgba(248, 243, 234, ${chevAlpha.toFixed(3)})`
          : `rgba(242, 214, 143, ${chevAlpha.toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-chevW, cy + 9);
      ctx.quadraticCurveTo(0, cy - 6, chevW, cy + 9);
      ctx.stroke();
    }

    // Two tiny dancing wind-starlight motes
    for (let m = 0; m < 2; m++) {
      const mt = (time * 0.8 + m * 0.5 + wc.phase) % 1;
      const my = halfLen * 0.7 - mt * halfLen * 1.4;
      const mx = Math.sin(time * 4.2 + m * 3.1 + wc.phase) * (halfW * 0.55);
      ctx.fillStyle = `rgba(248, 243, 234, ${(Math.sin(mt * Math.PI) * 0.88).toFixed(3)})`;
      drawFourPointStar(ctx, mx, my, 1.8);
    }

    ctx.restore();
  }

  // 3B. Surface-drifting watercolor petals on the calm river (scaled smoothly by zone.petalDensity)
  const activePetals = reducedMotion
    ? Math.max(4, Math.floor(petals.length * 0.18))
    : Math.max(10, Math.floor(petals.length * (0.45 + zone.petalDensity * 0.55)));
  ctx.save();
  for (let i = 0; i < activePetals; i++) {
    const pt = petals[i];
    ctx.save();
    ctx.translate(pt.x, pt.y);
    // Tiny soft water reflection beneath each floating petal
    ctx.fillStyle = 'rgba(248, 243, 234, 0.14)';
    ctx.beginPath();
    ctx.ellipse(
      1,
      2.5,
      Math.max(1.2, pt.size * 1.25),
      Math.max(0.9, pt.size * 0.65),
      pt.rot,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    ctx.rotate(pt.rot);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      Math.max(1, pt.size),
      Math.max(0.8, pt.size * 0.56),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Destination Enrichment 1B — First Light: warm floating golden-peach lantern petals
  if (hasFirstLight) {
    ctx.save();
    const lpStep = reducedMotion ? 2 : 1;
    for (let i = 0; i < FIRST_LIGHT_LANTERN_PETALS.length; i += lpStep) {
      const lp = FIRST_LIGHT_LANTERN_PETALS[i];
      const px =
        ((lp.xFrac * width +
          Math.sin(shimmerTime * 0.9 + lp.phase) * 28 * swayScale) +
          width) %
        width;
      const py =
        ((lp.yFrac * (height + 60) + worldY * lp.speed * parallaxScale) %
          (height + 60)) -
        30;
      const glow = reducedMotion
        ? 0.72
        : 0.55 + 0.45 * Math.sin(time * 2.4 + lp.phase);
      const rg = safeRadialGradient(ctx, px, py, 0.5, px, py, lp.size * 3.6);
      rg.addColorStop(0, `rgba(248, 243, 234, ${(0.72 * glow).toFixed(3)})`);
      rg.addColorStop(0.45, `rgba(242, 214, 143, ${(0.4 * glow).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(244, 211, 190, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(px, py, lp.size * 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time * 0.6 + lp.phase);
      ctx.fillStyle = 'rgba(244, 211, 190, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 0, lp.size, lp.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // 3C. Four river obstacle types — soft harmonized watercolor shadows & pale foam rings (ZERO black borders)
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const sy = worldToScreenY(obs.worldY);
    if (sy < -180 || sy > height + 180) continue;

    const foamPulse = 1 + Math.sin(time * 2.5 + obs.phase) * 0.055;
    const sway =
      obs.kind === 'branch'
        ? Math.sin(time * 1.8 + obs.phase) * 0.05
        : obs.kind === 'driftwood'
          ? Math.sin(time * 1.25 + obs.phase) * 0.025
          : 0;

    ctx.save();
    ctx.translate(obs.x, sy);
    ctx.rotate(obs.rotation + sway);

    // 1. Gentle double-layer pastel water-foam halo for crystal-clear hazard readability
    const haloRx = Math.max(4, obs.width * 0.52 * foamPulse);
    const haloRy = Math.max(4, obs.height * 0.56 * foamPulse);
    ctx.strokeStyle = 'rgba(184, 213, 233, 0.24)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(0, 3, haloRx + 4, haloRy + 3, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 243, 234, 0.38)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, 2, haloRx, haloRy, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Soft midnight-lavender watercolor shadow beneath obstacle
    ctx.fillStyle = 'rgba(41, 39, 70, 0.34)';
    ctx.beginPath();
    ctx.ellipse(
      0,
      obs.height * 0.14,
      Math.max(2, obs.width * 0.45),
      Math.max(2, obs.height * 0.36),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // 3. Hand-painted obstacle sprite with exact aspect ratio
    const assetKey =
      obs.kind === 'rock'
        ? 'river_rock'
        : obs.kind === 'branch'
          ? 'floating_branch'
          : obs.kind === 'driftwood'
            ? 'driftwood_log'
            : 'reed_cluster';

    drawAsset(
      ctx,
      assets[assetKey],
      -obs.width / 2,
      -obs.height / 2,
      obs.width,
      obs.height,
      (f) => {
        f.fillStyle =
          obs.kind === 'reeds' ? THEME.deepMutedTeal : THEME.twilightPurple;
        f.beginPath();
        f.ellipse(
          0,
          0,
          Math.max(2, obs.width * 0.42),
          Math.max(2, obs.height * 0.38),
          0,
          0,
          Math.PI * 2,
        );
        f.fill();
        f.strokeStyle = THEME.mistLavender;
        f.lineWidth = 1.8;
        f.stroke();
      },
    );

    ctx.restore();
  }

  // 3D. Collectible Moon Fragments arranged in graceful glowing arcs
  const fragW = getConfig('assetMoonFragmentWidth');
  const fragH = getConfig('assetMoonFragmentHeight');
  for (let i = 0; i < fragments.length; i++) {
    const frag = fragments[i];
    if (frag.collected && frag.collectAnim >= 1) continue;
    const sy = worldToScreenY(frag.worldY);
    if (sy < -90 || sy > height + 90) continue;

    const pulse = reducedMotion
      ? 0.96
      : 0.88 + 0.12 * Math.sin(time * 3.1 + frag.phase);
    const bobY = reducedMotion
      ? Math.sin(shimmerTime * 2.0 + frag.phase) * 1.2
      : Math.sin(time * 2.3 + frag.phase) * 4;
    const tilt = reducedMotion
      ? 0
      : Math.sin(time * 1.7 + frag.phase) * 0.14;
    const scale = frag.collected ? 1 + frag.collectAnim * 0.65 : pulse;
    const alpha = frag.collected ? Math.max(0, 1 - frag.collectAnim) : 1;

    ctx.save();
    ctx.translate(frag.x, sy + bobY);
    ctx.globalAlpha = alpha;

    // Soft water reflection shimmer directly beneath the floating crescent
    ctx.fillStyle = 'rgba(242, 214, 143, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 18, Math.max(2, 16 * pulse), 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm ivory-to-moon-gold outer glow halo
    const auraR = Math.max(4, 42 * pulse);
    const aura = safeRadialGradient(ctx, 0, 0, 2, 0, 0, auraR);
    aura.addColorStop(0, 'rgba(248, 243, 234, 0.56)');
    aura.addColorStop(0.45, 'rgba(242, 214, 143, 0.32)');
    aura.addColorStop(1, 'rgba(242, 214, 143, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Tiny gentle orbiting starlight mote
    if (!frag.collected) {
      const orbitAngle = time * 1.9 + frag.phase;
      const mx = Math.cos(orbitAngle) * 20;
      const my = Math.sin(orbitAngle) * 14;
      ctx.fillStyle = 'rgba(248, 243, 234, 0.78)';
      drawFourPointStar(ctx, mx, my, 1.5);
    }

    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    drawAsset(
      ctx,
      assets['moon_fragment'],
      -fragW / 2,
      -fragH / 2,
      fragW,
      fragH,
      (f) => {
        f.fillStyle = THEME.moonGold;
        f.beginPath();
        f.arc(0, 0, Math.max(2, fragW * 0.36), 0.4, Math.PI * 2 - 0.4);
        f.arc(
          fragW * 0.14,
          0,
          Math.max(2, fragW * 0.28),
          Math.PI * 2 - 0.5,
          0.5,
          true,
        );
        f.closePath();
        f.fill();
      },
    );
    ctx.restore();
  }

  // Bankside proximity shimmer when boat glides softly near shore
  if (boat.bankRippleAlpha > 0.02 && boat.bankRippleSide !== 0) {
    const boatSlice = getRiverAt(worldY, width);
    const bankX =
      boat.bankRippleSide < 0
        ? boatSlice.leftBank + 12
        : boatSlice.rightBank - 12;
    ctx.save();
    const rg = safeRadialGradient(ctx, bankX, boat.y, 4, bankX, boat.y, 60);
    rg.addColorStop(
      0,
      `rgba(248, 243, 234, ${(boat.bankRippleAlpha * 0.44).toFixed(3)})`,
    );
    rg.addColorStop(
      0.55,
      `rgba(184, 213, 233, ${(boat.bankRippleAlpha * 0.22).toFixed(3)})`,
    );
    rg.addColorStop(1, 'rgba(184, 213, 233, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(bankX, boat.y, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // PLAYER: HANDMADE PAPER BOAT WITH WARM LANTERN GLOW & COSMETIC WAKE
  // =========================================================================
  const boatDrawLen = getConfig('assetPaperBoatWidth');
  const boatDrawBeam = getConfig('assetPaperBoatHeight');
  const activeBoatDesign = getBoatDesignById(boat.boatDesignId);
  const windRush = Math.max(0, Math.min(1, boat.windRushStrength));
  const bobY =
    Math.sin(boat.bobPhase) * (3.8 - windRush * 1.1) * (reducedMotion ? 0.3 : 1);
  const bx = boat.x;
  const by = boat.y + bobY + boat.windLiftOffset;

  ctx.save();
  ctx.translate(bx, by);

  // Subtle twin V-shaped water wake lines + cosmetic wake tints + Wind Rush boost stretch
  const wakeSpeed = Math.max(0, Math.min(1, boat.speedRatio));
  const wakeLenScale = 1.14 + wakeSpeed * 0.34 + windRush * 0.46;
  const wakeSpread =
    22 +
    wakeSpeed * 7 +
    windRush * 9 +
    Math.min(18, Math.abs(boat.vx) * 0.042);
  const wakeSkew = -boat.vx * 0.052;
  ctx.save();
  ctx.lineCap = 'round';

  // Delicate luminous bow water-curl parting softly around the prow
  const bowAlpha = 0.22 + wakeSpeed * 0.16 + windRush * 0.22;
  ctx.strokeStyle =
    windRush > 0.05
      ? `rgba(242, 214, 143, ${Math.min(0.75, bowAlpha).toFixed(3)})`
      : `rgba(248, 243, 234, ${bowAlpha.toFixed(3)})`;
  ctx.lineWidth = 1.5 + wakeSpeed * 0.4 + windRush * 0.9;
  ctx.beginPath();
  ctx.moveTo(-11 - wakeSpeed * 3 - windRush * 5, -boatDrawLen * 0.24);
  ctx.quadraticCurveTo(
    0,
    -boatDrawLen * (0.49 + windRush * 0.08),
    11 + wakeSpeed * 3 + windRush * 5,
    -boatDrawLen * 0.24,
  );
  ctx.stroke();

  // Translucent Wind Rush slipstream arc hugging the bow while boosted
  if (windRush > 0.04) {
    ctx.strokeStyle = `rgba(184, 213, 233, ${(windRush * 0.46).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-24, -boatDrawLen * 0.06);
    ctx.quadraticCurveTo(0, -boatDrawLen * 0.72, 24, -boatDrawLen * 0.06);
    ctx.stroke();

    ctx.strokeStyle = `rgba(242, 214, 143, ${(windRush * 0.34).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-30, boatDrawLen * 0.12);
    ctx.quadraticCurveTo(0, -boatDrawLen * 0.84, 30, boatDrawLen * 0.12);
    ctx.stroke();
  }

  // Soft outer watercolor wake sheen (tinted gently by cosmetic wake or Wind Rush)
  const outerWakeAlpha = 0.2 + wakeSpeed * 0.11 + windRush * 0.16;
  const outerWakeRgb =
    windRush > 0.15
      ? '242, 214, 143'
      : boat.wakeEffectId === 'golden_stardust_wake'
        ? '242, 214, 143'
        : boat.wakeEffectId === 'firefly_wake'
          ? '235, 192, 209'
          : '184, 213, 233';
  ctx.strokeStyle = `rgba(${outerWakeRgb}, ${Math.min(0.55, outerWakeAlpha).toFixed(3)})`;
  ctx.lineWidth = 4.5 + wakeSpeed * 1.3 + windRush * 1.8;
  ctx.beginPath();
  ctx.moveTo(-10, boatDrawLen * 0.3);
  ctx.quadraticCurveTo(
    -wakeSpread * 0.82 + wakeSkew * 0.45,
    boatDrawLen * (0.72 + wakeSpeed * 0.14 + windRush * 0.2),
    -wakeSpread * 1.24 + wakeSkew,
    boatDrawLen * (wakeLenScale + 0.06),
  );
  ctx.moveTo(10, boatDrawLen * 0.3);
  ctx.quadraticCurveTo(
    wakeSpread * 0.82 + wakeSkew * 0.45,
    boatDrawLen * (0.72 + wakeSpeed * 0.14 + windRush * 0.2),
    wakeSpread * 1.24 + wakeSkew,
    boatDrawLen * (wakeLenScale + 0.06),
  );
  ctx.stroke();

  // Primary luminous ivory V-wake lines
  const innerWakeAlpha = 0.34 + wakeSpeed * 0.15 + windRush * 0.18;
  ctx.strokeStyle =
    boat.wakeEffectId === 'golden_stardust_wake'
      ? `rgba(255, 242, 204, ${Math.min(0.75, innerWakeAlpha).toFixed(3)})`
      : `rgba(248, 243, 234, ${Math.min(0.75, innerWakeAlpha).toFixed(3)})`;
  ctx.lineWidth = 2.1 + wakeSpeed * 0.35 + windRush * 0.6;
  ctx.beginPath();
  ctx.moveTo(-6, boatDrawLen * 0.24);
  ctx.quadraticCurveTo(
    -wakeSpread * 0.65 + wakeSkew * 0.4,
    boatDrawLen * (0.68 + wakeSpeed * 0.14 + windRush * 0.18),
    -wakeSpread + wakeSkew,
    boatDrawLen * wakeLenScale,
  );
  ctx.moveTo(6, boatDrawLen * 0.24);
  ctx.quadraticCurveTo(
    wakeSpread * 0.65 + wakeSkew * 0.4,
    boatDrawLen * (0.68 + wakeSpeed * 0.14 + windRush * 0.18),
    wakeSpread + wakeSkew,
    boatDrawLen * wakeLenScale,
  );
  ctx.stroke();

  // Inner soft trailing feather for heightened glide momentum
  const featherAlpha = 0.12 + wakeSpeed * 0.14 + windRush * 0.18;
  ctx.strokeStyle =
    boat.wakeEffectId === 'golden_stardust_wake'
      ? `rgba(235, 192, 209, ${Math.min(0.55, featherAlpha + 0.08).toFixed(3)})`
      : `rgba(248, 243, 234, ${Math.min(0.55, featherAlpha).toFixed(3)})`;
  ctx.lineWidth = 1.25 + windRush * 0.5;
  ctx.beginPath();
  ctx.moveTo(-3, boatDrawLen * 0.36);
  ctx.quadraticCurveTo(
    -wakeSpread * 0.36 + wakeSkew * 0.3,
    boatDrawLen * (0.74 + wakeSpeed * 0.15 + windRush * 0.18),
    -wakeSpread * 0.56 + wakeSkew * 0.8,
    boatDrawLen * (wakeLenScale * 0.92),
  );
  ctx.moveTo(3, boatDrawLen * 0.36);
  ctx.quadraticCurveTo(
    wakeSpread * 0.36 + wakeSkew * 0.3,
    boatDrawLen * (0.74 + wakeSpeed * 0.15 + windRush * 0.18),
    wakeSpread * 0.56 + wakeSkew * 0.8,
    boatDrawLen * (wakeLenScale * 0.92),
  );
  ctx.stroke();
  ctx.restore();

  // Gentle streak aura at 2x / 3x consecutive moon fragments
  if (boat.streakMultiplier >= 2) {
    const auraRadius =
      (boat.streakMultiplier >= 3 ? 78 : 60) + Math.sin(time * 4.0) * 5;
    const auraAlpha = boat.streakMultiplier >= 3 ? 0.32 : 0.2;
    const streakGrad = safeRadialGradient(ctx, 0, 0, 12, 0, 0, auraRadius);
    streakGrad.addColorStop(
      0,
      `rgba(242, 214, 143, ${(auraAlpha * 0.9).toFixed(3)})`,
    );
    streakGrad.addColorStop(
      0.55,
      `rgba(235, 192, 209, ${(auraAlpha * 0.5).toFixed(3)})`,
    );
    streakGrad.addColorStop(1, 'rgba(184, 169, 217, 0)');
    ctx.fillStyle = streakGrad;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, auraRadius), 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous golden shimmer ring celebrating completed crescent arcs & 3x streaks
  if (screenEffects && boat.celebrationRingTimer > 0) {
    const celebDuration = 1.15;
    const p = Math.min(1, Math.max(0, 1 - boat.celebrationRingTimer / celebDuration));
    const fade = Math.sin(p * Math.PI);
    const ringR = Math.max(12, 34 + p * 74);
    const innerR = Math.max(8, 22 + p * 44);

    ctx.save();
    ctx.strokeStyle = `rgba(242, 214, 143, ${(fade * 0.72).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 3.2 * (1 - p * 0.55));
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(248, 243, 234, ${(fade * 0.48).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.8, 1.8 * (1 - p * 0.4));
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();

    // 4 soft starlight glints riding the expanding golden ring
    ctx.fillStyle = `rgba(248, 243, 234, ${(fade * 0.85).toFixed(3)})`;
    for (let s = 0; s < 4; s++) {
      const ang = time * 1.8 + (s * Math.PI) / 2;
      drawFourPointStar(
        ctx,
        Math.cos(ang) * ringR,
        Math.sin(ang) * ringR,
        2.1 * (1 - p * 0.35),
      );
    }
    ctx.restore();
  }

  // Warm lantern glow illuminating the river around the paper boat (tinted to boat design)
  const sparkRatio =
    boat.maxSparks > 0 ? Math.max(0.2, boat.sparks / boat.maxSparks) : 0.5;
  const lowFlicker =
    boat.sparks === 1 ? 0.84 + 0.16 * Math.sin(time * 11) : 1;
  const effectiveBloom = screenEffects
    ? boat.lanternBloom
    : Math.min(0.25, boat.lanternBloom * 0.35);
  const lanternRadius =
    (70 + sparkRatio * 36 + effectiveBloom * 52 + windRush * 20) *
    (reducedMotion || !screenEffects ? 1 : lowFlicker);
  const [lcr, lcg, lcb] = activeBoatDesign.lanternCoreRgb;
  const [lor, log, lob] = activeBoatDesign.lanternOuterRgb;
  const lanternGrad = safeRadialGradient(ctx, 0, 0, 4, 0, 0, lanternRadius);
  lanternGrad.addColorStop(
    0,
    `rgba(${lcr}, ${lcg}, ${lcb}, ${(0.36 + effectiveBloom * 0.3 + windRush * 0.08).toFixed(3)})`,
  );
  lanternGrad.addColorStop(
    0.38,
    `rgba(${lor}, ${log}, ${lob}, ${(0.24 * sparkRatio + effectiveBloom * 0.22 + windRush * 0.1).toFixed(3)})`,
  );
  lanternGrad.addColorStop(
    0.72,
    `rgba(${lor}, ${log}, ${lob}, ${(0.09 * sparkRatio).toFixed(3)})`,
  );
  lanternGrad.addColorStop(1, `rgba(${lor}, ${log}, ${lob}, 0)`);
  ctx.fillStyle = lanternGrad;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1, lanternRadius), 0, Math.PI * 2);
  ctx.fill();

  // Protective soft translucent halo during post-hit grace (steady when Reduced Motion or Screen Effects Off)
  if (boat.invulnTimer > 0) {
    const calmGrace = reducedMotion || !screenEffects;
    const shieldAlpha = calmGrace ? 0.42 : 0.26 + 0.18 * Math.sin(time * 16);
    ctx.strokeStyle = `rgba(248, 243, 234, ${shieldAlpha.toFixed(3)})`;
    ctx.lineWidth = calmGrace ? 2.8 : 2.4;
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      boatDrawBeam * 0.9,
      boatDrawLen * 0.58,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.globalAlpha = calmGrace ? 0.78 : 0.62 + 0.32 * Math.sin(time * 18);
  }

  // Rotate -90 deg so the horizontal paper_boat.png (828x304) faces UP (12 o'clock)
  ctx.rotate(-Math.PI / 2 + boat.tilt);

  // Soft midnight-lavender under-hull watercolor reflection/shadow
  ctx.fillStyle = 'rgba(41, 39, 70, 0.28)';
  ctx.beginPath();
  ctx.ellipse(
    -4,
    4,
    Math.max(2, boatDrawLen * 0.44),
    Math.max(2, boatDrawBeam * 0.46),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  const tintedBoatCanvas = getTintedBoatCanvas(
    assets['paper_boat'],
    boat.boatDesignId,
  );
  if (tintedBoatCanvas) {
    ctx.drawImage(
      tintedBoatCanvas,
      -boatDrawLen / 2,
      -boatDrawBeam / 2,
      boatDrawLen,
      boatDrawBeam,
    );
  } else {
    drawAsset(
      ctx,
      assets['paper_boat'],
      -boatDrawLen / 2,
      -boatDrawBeam / 2,
      boatDrawLen,
      boatDrawBeam,
      (f) => {
        // Graceful handmade origami boat fallback matching selected boat design
        f.fillStyle = activeBoatDesign.fallbackHull;
        f.beginPath();
        f.moveTo(boatDrawLen * 0.5, 0);
        f.lineTo(0, -boatDrawBeam * 0.48);
        f.lineTo(-boatDrawLen * 0.5, 0);
        f.lineTo(0, boatDrawBeam * 0.48);
        f.closePath();
        f.fill();
        f.fillStyle = activeBoatDesign.swatchAccent;
        f.beginPath();
        f.ellipse(
          0,
          0,
          boatDrawLen * 0.24,
          boatDrawBeam * 0.24,
          0,
          0,
          Math.PI * 2,
        );
        f.fill();
        f.fillStyle = activeBoatDesign.swatchLantern;
        f.beginPath();
        f.arc(0, 0, Math.max(2, boatDrawBeam * 0.16), 0, Math.PI * 2);
        f.fill();
      },
    );
  }

  // Subtle animated starlight twinkle specks on the Starlight boat hull
  if (activeBoatDesign.hasStarlightSpecks) {
    const twinkleA = 0.4 + 0.6 * Math.sin(time * 4.2);
    const twinkleB = 0.4 + 0.6 * Math.cos(time * 3.6 + 1.4);
    ctx.fillStyle = `rgba(255, 249, 224, ${twinkleA.toFixed(3)})`;
    drawFourPointStar(ctx, boatDrawLen * 0.2, -boatDrawBeam * 0.12, 1.5);
    ctx.fillStyle = `rgba(248, 243, 234, ${twinkleB.toFixed(3)})`;
    drawFourPointStar(ctx, -boatDrawLen * 0.22, boatDrawBeam * 0.1, 1.35);
  }
  ctx.restore();

  // =========================================================================
  // UPPER BANK DEPTH PASS: DRAPING WILLOW BOUGHS, CANOPIES & TINY SHORE LIGHTS
  // =========================================================================
  const willowBaseW = getConfig('assetWillowCanopyWidth');
  const willowBaseH = getConfig('assetWillowCanopyHeight');
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (
      p.kind !== 'willow' &&
      p.kind !== 'willow_bough' &&
      p.kind !== 'shore_light'
    ) {
      continue;
    }
    const sy = worldToScreenY(p.worldY);
    if (sy < -260 || sy > height + 260) continue;

    if (p.kind === 'willow_bough') {
      drawWillowBough(
        ctx,
        p.x,
        sy,
        p.side,
        p.scale,
        p.phase,
        shimmerTime,
        zone.bankMidRgb,
        zone.bankEdgeRgb,
      );
    } else if (p.kind === 'willow') {
      // Subtle elevated foreground parallax on overhanging willow canopies for richer depth
      const canopySy = boatAnchorY + (sy - boatAnchorY) * 1.07;
      if (canopySy < -280 || canopySy > height + 280) continue;
      const w = willowBaseW * p.scale;
      const h = willowBaseH * p.scale;
      const breeze = Math.sin(time * 0.85 + p.phase) * 0.035;

      ctx.save();
      ctx.translate(p.x, canopySy);
      ctx.rotate(p.rotation + breeze);
      // Soft midnight-lavender canopy shadow on bank/shore water
      ctx.fillStyle = 'rgba(41, 39, 70, 0.2)';
      ctx.beginPath();
      ctx.arc(p.side * -8, 12, Math.max(4, w * 0.4), 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.92;
      drawAsset(ctx, assets['willow_canopy'], -w / 2, -h / 2, w, h, (f) => {
        f.fillStyle = THEME.twilightPurple;
        f.beginPath();
        f.arc(0, 0, Math.max(4, w * 0.42), 0, Math.PI * 2);
        f.fill();
      });
      ctx.restore();
    } else if (p.kind === 'shore_light') {
      const pulse = 0.55 + 0.45 * Math.sin(time * 1.8 + p.phase);
      const r = Math.max(4, 18 * p.scale * (0.9 + pulse * 0.2));
      const lightRgb: [number, number, number] =
        (p.tintIndex ?? 0) % 2 === 0 ? [242, 214, 143] : [244, 211, 190];
      const lg = safeRadialGradient(ctx, p.x, sy, 1, p.x, sy, r);
      lg.addColorStop(0, `rgba(248, 243, 234, ${(0.78 * pulse).toFixed(3)})`);
      lg.addColorStop(0.38, rgbToCss(lightRgb, 0.4 * pulse));
      lg.addColorStop(1, rgbToCss(lightRgb, 0));
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(p.x, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // =========================================================================
  // POOLED FOREGROUND ATMOSPHERE: SPARKLES, FIREFLIES, RIVER MIST & CALLOUTS
  // =========================================================================

  // Golden moon-fragment collection sparkles
  ctx.save();
  for (let i = 0; i < sparkles.length; i++) {
    const sp = sparkles[i];
    if (!sp.active) continue;
    const t = Math.min(1, sp.age / sp.life);
    const alpha = Math.max(0, 1 - t);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = sp.color;
    if (sp.isStar) {
      drawFourPointStar(ctx, sp.x, sp.y, sp.size * (1 - t * 0.4));
    } else {
      ctx.beginPath();
      ctx.arc(
        sp.x,
        sp.y,
        Math.max(0.5, sp.size * (1 - t * 0.5)),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.restore();

  // Drifting glowing fireflies & tiny ambient lights (enriched gently by Firefly Garden discovery)
  const effectiveFireflyDensity = hasFireflyGarden
    ? Math.min(1, zone.fireflyDensity + 0.28)
    : zone.fireflyDensity;
  const activeFireflies = reducedMotion
    ? Math.max(4, Math.floor(fireflies.length * effectiveFireflyDensity * 0.2))
    : Math.floor(fireflies.length * effectiveFireflyDensity);
  ctx.save();
  for (let i = 0; i < activeFireflies; i++) {
    const ff = fireflies[i];
    const glow =
      0.32 + 0.68 * (0.5 + 0.5 * Math.sin(time * ff.speed + ff.phase));
    const r = Math.max(2, ff.size * (hasFireflyGarden ? 6.0 : 5.4));
    const fg = safeRadialGradient(ctx, ff.x, ff.y, 0.5, ff.x, ff.y, r);
    fg.addColorStop(0, `rgba(248, 243, 234, ${(glow * 0.92).toFixed(3)})`);
    fg.addColorStop(0.35, `rgba(${ff.tint}, ${(glow * 0.52).toFixed(3)})`);
    fg.addColorStop(1, `rgba(${ff.tint}, 0)`);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(ff.x, ff.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Destination Enrichment 4B — Moonlit Falls: translucent silver-lavender mist ribbons near outer banks
  if (hasMoonlitFalls) {
    ctx.save();
    for (let s = 0; s < 2; s++) {
      const side: -1 | 1 = s === 0 ? -1 : 1;
      for (let r = 0; r < 3; r++) {
        const my = ((r * 260 + worldY * 0.26 + s * 110) % (height + 240)) - 120;
        const wyAtMy = worldY + (boatAnchorY - my);
        const sl = getRiverAt(wyAtMy, width);
        const mx = side < 0 ? sl.leftBank - 10 : sl.rightBank + 10;
        const sway = Math.sin(time * 0.8 + r * 2.1 + s) * 16;
        const mg = safeRadialGradient(ctx, mx + sway, my, 8, mx + sway, my, 125);
        mg.addColorStop(0, 'rgba(210, 202, 236, 0.2)');
        mg.addColorStop(0.5, 'rgba(184, 213, 233, 0.09)');
        mg.addColorStop(1, 'rgba(184, 169, 217, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx + sway, my, 118, 42, side * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Soft translucent watercolor river mist (prominent in Dawn Mist, subtle elsewhere)
  if (zone.mistAlpha > 0.03) {
    ctx.save();
    const mistStep = reducedMotion ? 2 : 1;
    for (let i = 0; i < mists.length; i += mistStep) {
      const m = mists[i];
      const a = m.alpha * zone.mistAlpha * (reducedMotion ? 0.5 : 1);
      if (a <= 0.008) continue;
      const mg = safeRadialGradient(ctx, m.x, m.y, 8, m.x, m.y, m.rx);
      mg.addColorStop(0, rgbToCss(zone.skyReflectionRgb, a));
      mg.addColorStop(0.58, rgbToCss(zone.waterHighlightRgb, a * 0.42));
      mg.addColorStop(1, rgbToCss(zone.waterHighlightRgb, 0));
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(
        m.x,
        m.y,
        Math.max(1, m.rx),
        Math.max(1, m.ry),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // Subtle non-intrusive collision edge cue (disabled cleanly when Screen Effects is Off;
  // floating "Spark Dimmed" callout, ripple ring, and HUD spark change remain 100% clear)
  if (screenEffects && impactNudgeTimer > 0) {
    const cueRatio = Math.min(1, impactNudgeTimer / 0.32);
    const edgeAlpha = (reducedMotion ? 0.14 : 0.24) * cueRatio;
    const edgeGrad = safeRadialGradient(
      ctx,
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72,
    );
    edgeGrad.addColorStop(0, 'rgba(235, 192, 209, 0)');
    edgeGrad.addColorStop(1, `rgba(235, 192, 209, ${edgeAlpha.toFixed(3)})`);
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Delicate floating feedback callouts (+15, x2 Streak, Lantern Restored, Spark Lost)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < callouts.length; i++) {
    const c = callouts[i];
    if (!c.active) continue;
    const t = Math.min(1, c.age / c.life);
    const alpha = t < 0.18 ? t / 0.18 : Math.max(0, 1 - (t - 0.18) / 0.82);
    ctx.globalAlpha = alpha;
    ctx.font = highContrastUi
      ? `700 20px ${THEME.sansFont}`
      : `600 18px ${THEME.sansFont}`;
    if (highContrastUi) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(24, 22, 46, 0.92)';
      ctx.strokeText(c.text, c.x, c.y);
    } else {
      ctx.fillStyle = 'rgba(41, 39, 70, 0.72)';
      ctx.fillText(c.text, c.x + 1, c.y + 1.5);
    }
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
  }
  ctx.restore();

  // Close root camera nudge transform
  ctx.restore();
}

export interface ShopPreviewRenderOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  boatDesignId: BoatDesignId;
  wakeEffectId: WakeEffectId;
  assets: Record<string, HTMLImageElement | null>;
  reducedMotion?: boolean;
  screenEffects?: boolean;
  /** 0..1 decaying celebratory moon-gold glow & sparkle burst after clicking Unlock. */
  unlockPulse?: number;
  /** True when previewing a locked item (renders slightly misted moon-veil badge hint without obscuring detail). */
  isLocked?: boolean;
}

/**
 * Live 2D Canvas Boutique Preview Stage — reuses the exact in-game handmade
 * paper_boat sprite, pastel watercolor tint pipeline (getTintedBoatCanvas),
 * lantern radial bloom, twin V-shaped water wakes, and cosmetic wake trails
 * gliding calmly over a tranquil moonlit-water reflection strip.
 */
export function renderShopPreviewFrame(opts: ShopPreviewRenderOptions): void {
  const {
    ctx,
    width,
    height,
    time,
    boatDesignId,
    wakeEffectId,
    assets,
    reducedMotion = false,
    screenEffects = true,
    unlockPulse = 0,
    isLocked = false,
  } = opts;
  if (width <= 0 || height <= 0) return;

  const animTime = reducedMotion ? time * 0.25 : time;
  const design = getBoatDesignById(boatDesignId);

  // 1. Tranquil moonlit-water gradient background matching MOONBOAT palette
  const bg = safeLinearGradient(ctx, 0, 0, 0, height);
  bg.addColorStop(0, '#36315B');
  bg.addColorStop(0.42, '#2B284C');
  bg.addColorStop(1, '#3F3A67');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft upper moon reflection glow
  const moonX = width * 0.5;
  const moonY = height * 0.16;
  const moonGlow = safeRadialGradient(
    ctx,
    moonX,
    moonY,
    6,
    moonX,
    moonY,
    Math.max(width, height) * 0.62,
  );
  moonGlow.addColorStop(0, 'rgba(242, 214, 143, 0.26)');
  moonGlow.addColorStop(0.45, 'rgba(184, 169, 217, 0.12)');
  moonGlow.addColorStop(1, 'rgba(41, 39, 70, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, width, height);

  // 3. Delicate reflected twilight stars & gentle water shimmer bars
  ctx.save();
  const starCount = reducedMotion ? 8 : 16;
  for (let i = 0; i < starCount; i++) {
    const sx = ((i * 73.1 + 19) % 100) * 0.01 * width;
    const sy =
      (((i * 41.7 + 11) % 100) * 0.01 * height +
        (reducedMotion ? 0 : animTime * 14)) %
      height;
    const tw = reducedMotion ? 0.55 : 0.35 + 0.65 * Math.sin(time * 2.1 + i * 1.3);
    ctx.fillStyle = `rgba(248, 243, 234, ${(tw * 0.52).toFixed(3)})`;
    if (i % 4 === 0) {
      drawFourPointStar(ctx, sx, sy, 1.3);
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft scrolling moonlit water ripples
  ctx.lineCap = 'round';
  const rippleCount = reducedMotion ? 4 : 7;
  for (let i = 0; i < rippleCount; i++) {
    const flow = (animTime * 0.24 + i / rippleCount) % 1;
    const ry = flow * (height + 40) - 20;
    const rx =
      width * 0.5 +
      Math.sin(i * 2.3 + (reducedMotion ? 0 : time * 0.6)) * (width * 0.28);
    const rLen = 28 + (i % 3) * 16;
    const alpha = Math.sin(flow * Math.PI) * 0.16;
    ctx.strokeStyle = `rgba(184, 213, 233, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx - rLen * 0.5, ry);
    ctx.quadraticCurveTo(rx, ry + 3.5, rx + rLen * 0.5, ry);
    ctx.stroke();
  }

  // Soft moonlit reflection shimmer strip down center water
  for (let i = 0; i < (reducedMotion ? 5 : 9); i++) {
    const frac = i / 8;
    const ry = height * 0.12 + frac * height * 0.78;
    const waveX = reducedMotion ? 0 : Math.sin(time * 1.4 + i * 0.9) * 7;
    const barW = Math.max(18, 66 - frac * 34);
    ctx.fillStyle = `rgba(242, 214, 143, ${(0.14 - frac * 0.09).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(moonX + waveX, ry, barW * 0.5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Boat position & scale sized generously to showcase craft + live trail
  const scale = Math.min(1.12, Math.max(0.76, Math.min(width / 320, height / 200)));
  const boatDrawLen = getConfig('assetPaperBoatWidth') * scale;
  const boatDrawBeam = getConfig('assetPaperBoatHeight') * scale;
  const swayX = reducedMotion ? 0 : Math.sin(time * 0.9) * 10 * scale;
  const bobY = reducedMotion ? 0 : Math.sin(time * 2.1) * 3.2 * scale;
  const tilt = reducedMotion ? 0 : Math.cos(time * 0.9) * 0.06;
  const bx = width * 0.5 + swayX;
  const by = height * 0.43 + bobY;

  ctx.save();
  ctx.translate(bx, by);

  // 5. Live Cosmetic Wake Trail (matches in-game Water / Sparkle / Firefly / Golden Stardust!)
  const wakeSpread = 28 * scale;
  const wakeLen = boatDrawLen * 1.24;

  // Expanding water ripple rings gliding smoothly behind the stern
  const ringCount = reducedMotion ? 2 : 4;
  for (let r = 0; r < ringCount; r++) {
    const p = (animTime * 0.65 + r / ringCount) % 1;
    const ry = boatDrawLen * 0.34 + p * wakeLen * 0.76;
    const rxOff = (8 + p * 22) * scale;
    const rad = Math.max(2, (5 + p * 18) * scale);
    const alpha = (1 - p) * 0.28;
    const tint =
      wakeEffectId === 'golden_stardust_wake'
        ? '242, 214, 143'
        : wakeEffectId === 'firefly_wake'
          ? '235, 192, 209'
          : '248, 243, 234';
    ctx.strokeStyle = `rgba(${tint}, ${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(0.8, 1.6 * (1 - p));
    ctx.beginPath();
    ctx.arc(-rxOff, ry, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rxOff, ry, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Twin V-shaped water wake lines (identical palette & layering to riverRenderer)
  ctx.save();
  ctx.lineCap = 'round';
  const outerWakeRgb =
    wakeEffectId === 'golden_stardust_wake'
      ? '242, 214, 143'
      : wakeEffectId === 'firefly_wake'
        ? '235, 192, 209'
        : '184, 213, 233';
  ctx.strokeStyle = `rgba(${outerWakeRgb}, 0.36)`;
  ctx.lineWidth = 4.6 * scale;
  ctx.beginPath();
  ctx.moveTo(-9 * scale, boatDrawLen * 0.28);
  ctx.quadraticCurveTo(-wakeSpread * 0.82, boatDrawLen * 0.75, -wakeSpread * 1.28, wakeLen);
  ctx.moveTo(9 * scale, boatDrawLen * 0.28);
  ctx.quadraticCurveTo(wakeSpread * 0.82, boatDrawLen * 0.75, wakeSpread * 1.28, wakeLen);
  ctx.stroke();

  ctx.strokeStyle =
    wakeEffectId === 'golden_stardust_wake'
      ? 'rgba(255, 242, 204, 0.56)'
      : 'rgba(248, 243, 234, 0.48)';
  ctx.lineWidth = 2.1 * scale;
  ctx.beginPath();
  ctx.moveTo(-5 * scale, boatDrawLen * 0.22);
  ctx.quadraticCurveTo(-wakeSpread * 0.65, boatDrawLen * 0.7, -wakeSpread, wakeLen * 0.94);
  ctx.moveTo(5 * scale, boatDrawLen * 0.22);
  ctx.quadraticCurveTo(wakeSpread * 0.65, boatDrawLen * 0.7, wakeSpread, wakeLen * 0.94);
  ctx.stroke();

  // Bow water-curl parting gently around the prow
  ctx.strokeStyle = 'rgba(248, 243, 234, 0.34)';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(-12 * scale, -boatDrawLen * 0.24);
  ctx.quadraticCurveTo(0, -boatDrawLen * 0.49, 12 * scale, -boatDrawLen * 0.24);
  ctx.stroke();

  // Cosmetic Wake Ornaments rendered deterministically along the live wake
  if (wakeEffectId !== 'water_wake') {
    const ornamentCount = reducedMotion ? 6 : 14;
    for (let i = 0; i < ornamentCount; i++) {
      const p = (animTime * 0.72 + i / ornamentCount) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const spread = (9 + p * 30 + Math.sin(i * 2.1) * 5) * scale;
      const sway =
        wakeEffectId === 'firefly_wake' && !reducedMotion
          ? Math.sin(time * 4.2 + i * 1.7) * 9 * scale
          : wakeEffectId === 'golden_stardust_wake' && !reducedMotion
            ? Math.sin(time * 3.0 + i * 1.3) * 4 * scale
            : 0;
      const ox = side * spread + sway;
      const oy = boatDrawLen * 0.3 + p * wakeLen * 0.82;
      const fade = p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.15) / 0.85);

      if (wakeEffectId === 'sparkle_wake') {
        const tw = reducedMotion ? 0.8 : 0.55 + 0.45 * Math.sin(time * 8 + i * 1.9);
        ctx.globalAlpha = fade * tw;
        ctx.fillStyle = i % 2 === 0 ? THEME.moonGold : THEME.softIvory;
        drawFourPointStar(ctx, ox, oy, Math.max(1, (2.4 - p * 0.7) * scale));
      } else if (wakeEffectId === 'firefly_wake') {
        const pulse = reducedMotion ? 0.8 : 0.55 + 0.45 * Math.sin(time * 5.2 + i * 1.5);
        const rad = Math.max(3, 9.5 * scale * (1 - p * 0.25));
        const rgb = i % 3 === 0 ? '235, 192, 209' : '242, 214, 143';
        const fg = safeRadialGradient(ctx, ox, oy, 0.5, ox, oy, rad);
        fg.addColorStop(0, `rgba(248, 243, 234, ${(fade * pulse * 0.92).toFixed(3)})`);
        fg.addColorStop(0.45, `rgba(${rgb}, ${(fade * pulse * 0.6).toFixed(3)})`);
        fg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(ox, oy, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (wakeEffectId === 'golden_stardust_wake') {
        ctx.globalAlpha = fade * 0.88;
        ctx.fillStyle = i % 3 === 0 ? THEME.blushPink : THEME.moonGold;
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(1, (2.6 - p * 0.8) * scale), 0, Math.PI * 2);
        ctx.fill();
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(248, 243, 234, 0.85)';
          drawFourPointStar(ctx, ox, oy, Math.max(0.8, 1.6 * scale));
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // 6. Lantern glow halo tinted faithfully to active BoatDesignDef
  const [lcr, lcg, lcb] = design.lanternCoreRgb;
  const [lor, log, lob] = design.lanternOuterRgb;
  const haloR = (84 + unlockPulse * 38) * scale;
  const lanternGrad = safeRadialGradient(ctx, 0, 0, 4, 0, 0, haloR);
  lanternGrad.addColorStop(
    0,
    `rgba(${lcr}, ${lcg}, ${lcb}, ${(0.4 + unlockPulse * 0.28).toFixed(3)})`,
  );
  lanternGrad.addColorStop(
    0.42,
    `rgba(${lor}, ${log}, ${lob}, ${(0.24 + unlockPulse * 0.22).toFixed(3)})`,
  );
  lanternGrad.addColorStop(1, `rgba(${lor}, ${log}, ${lob}, 0)`);
  ctx.fillStyle = lanternGrad;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2, haloR), 0, Math.PI * 2);
  ctx.fill();

  // 7. Celebratory moon-gold glow & subtle sparkle burst on Shop Unlock!
  if (unlockPulse > 0.01 && screenEffects) {
    const p = 1 - unlockPulse;
    const ringR = Math.max(12, (36 + p * 68) * scale);
    ctx.save();
    ctx.strokeStyle = `rgba(242, 214, 143, ${(unlockPulse * 0.78).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 2.8 * unlockPulse);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    if (!reducedMotion) {
      const count = 8;
      for (let s = 0; s < count; s++) {
        const ang = (s * Math.PI * 2) / count + p * 0.6;
        const dist = (26 + p * 64) * scale;
        ctx.fillStyle =
          s % 2 === 0
            ? `rgba(242, 214, 143, ${(unlockPulse * 0.92).toFixed(3)})`
            : `rgba(248, 243, 234, ${(unlockPulse * 0.85).toFixed(3)})`;
        drawFourPointStar(
          ctx,
          Math.cos(ang) * dist,
          Math.sin(ang) * dist,
          Math.max(1, 2.6 * unlockPulse * scale),
        );
      }
    }
    ctx.restore();
  }

  // 8. Exact handmade paper boat sprite (or matching tinted offscreen canvas / origami fallback)
  ctx.save();
  ctx.rotate(-Math.PI / 2 + tilt);

  // Soft under-hull shadow
  ctx.fillStyle = 'rgba(41, 39, 70, 0.3)';
  ctx.beginPath();
  ctx.ellipse(
    -4 * scale,
    4 * scale,
    Math.max(2, boatDrawLen * 0.44),
    Math.max(2, boatDrawBeam * 0.46),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  if (isLocked) {
    ctx.globalAlpha = 0.88;
  }

  const tintedCanvas = getTintedBoatCanvas(assets['paper_boat'], boatDesignId);
  if (tintedCanvas) {
    ctx.drawImage(
      tintedCanvas,
      -boatDrawLen / 2,
      -boatDrawBeam / 2,
      boatDrawLen,
      boatDrawBeam,
    );
  } else {
    drawAsset(
      ctx,
      assets['paper_boat'],
      -boatDrawLen / 2,
      -boatDrawBeam / 2,
      boatDrawLen,
      boatDrawBeam,
      (f) => {
        f.fillStyle = design.fallbackHull;
        f.beginPath();
        f.moveTo(boatDrawLen * 0.5, 0);
        f.lineTo(0, -boatDrawBeam * 0.48);
        f.lineTo(-boatDrawLen * 0.5, 0);
        f.lineTo(0, boatDrawBeam * 0.48);
        f.closePath();
        f.fill();
        f.fillStyle = design.swatchAccent;
        f.beginPath();
        f.ellipse(
          0,
          0,
          boatDrawLen * 0.24,
          boatDrawBeam * 0.24,
          0,
          0,
          Math.PI * 2,
        );
        f.fill();
        f.fillStyle = design.swatchLantern;
        f.beginPath();
        f.arc(0, 0, Math.max(2, boatDrawBeam * 0.16), 0, Math.PI * 2);
        f.fill();
      },
    );
  }

  if (design.hasStarlightSpecks) {
    const twA = reducedMotion ? 0.78 : 0.45 + 0.55 * Math.sin(time * 4.0);
    const twB = reducedMotion ? 0.78 : 0.45 + 0.55 * Math.cos(time * 3.5 + 1.4);
    ctx.fillStyle = `rgba(255, 249, 224, ${twA.toFixed(3)})`;
    drawFourPointStar(ctx, boatDrawLen * 0.2, -boatDrawBeam * 0.12, 1.6 * scale);
    ctx.fillStyle = `rgba(248, 243, 234, ${twB.toFixed(3)})`;
    drawFourPointStar(ctx, -boatDrawLen * 0.22, boatDrawBeam * 0.1, 1.4 * scale);
  }
  ctx.restore();
  ctx.restore();
}
