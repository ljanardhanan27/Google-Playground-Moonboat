import {SpriteConfig} from './utils/helper';

/**
 * Configuration for Moonboat — a serene watercolor nocturnal river journey.
 */
export const CONFIG = {
  // --- GAME ---
  title: {
    value: 'Moonboat',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  baseCanvasWidth: {
    value: 1280,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 720,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },

  // --- SYSTEM ---
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // --- THEME ---
  backgroundColor: {
    value: '#292746',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#F2D68F',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: '"Cormorant Garamond", Georgia, serif',
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // --- AUDIO ---
  defaultMusicVolume: {
    value: 0.35,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.45,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // --- RULES ---
  startingLanternSparks: {
    value: 3,
    type: 'number',
    label: 'Starting Lantern Sparks',
    group: 'Rules',
  },
  maxLanternSparks: {
    value: 3,
    type: 'number',
    label: 'Max Lantern Sparks',
    group: 'Rules',
  },
  fragmentsForSparkRestore: {
    value: 10,
    type: 'number',
    label: 'Fragments Per Spark Restore',
    group: 'Rules',
  },
  fragmentBasePoints: {
    value: 15,
    type: 'number',
    label: 'Fragment Base Points',
    group: 'Rules',
  },
  maxStreakMultiplier: {
    value: 3,
    type: 'number',
    label: 'Max Streak Multiplier',
    group: 'Rules',
  },
  invulnerabilityDuration: {
    value: 1.15,
    type: 'number',
    label: 'Post-Hit Grace Seconds',
    group: 'Rules',
  },
  launchGraceSeconds: {
    value: 1.5,
    type: 'number',
    label: 'Launch Grace Seconds',
    group: 'Rules',
  },
  pixelsPerMeter: {
    value: 26,
    type: 'number',
    label: 'Pixels Per Meter',
    group: 'Rules',
  },

  // --- WORLD & DRIFT PHYSICS ---
  baseScrollSpeed: {
    value: 215,
    type: 'number',
    label: 'Starting Drift Speed',
    group: 'World',
  },
  maxScrollSpeed: {
    value: 280,
    type: 'number',
    label: 'Peak Drift Speed',
    group: 'World',
  },
  scrollSpeedRampMeters: {
    value: 1800,
    type: 'number',
    label: 'Speed Ramp Distance (m)',
    group: 'World',
  },
  boatAnchorYRatio: {
    value: 0.73,
    type: 'number',
    label: 'Boat Vertical Anchor Ratio',
    group: 'World',
  },
  boatMaxLateralSpeed: {
    value: 460,
    type: 'number',
    label: 'Boat Max Steering Speed',
    group: 'World',
  },
  boatLateralAccel: {
    value: 2850,
    type: 'number',
    label: 'Boat Steering Acceleration',
    group: 'World',
  },
  boatWaterDamping: {
    value: 6.4,
    type: 'number',
    label: 'Water Lateral Damping',
    group: 'World',
  },
  boatMaxTiltRad: {
    value: 0.31,
    type: 'number',
    label: 'Boat Max Bank Tilt (rad)',
    group: 'World',
  },
  obstacleSpacingScale: {
    value: 1.0,
    type: 'number',
    label: 'Obstacle Spacing Scale',
    group: 'World',
  },
  minCorridorWidthPx: {
    value: 185,
    type: 'number',
    label: 'Minimum Safe Corridor Width',
    group: 'World',
  },

  // --- CONTROLS ---
  touchDeadZone: {
    value: 0.05,
    type: 'number',
    label: 'Touch Dead Zone',
    group: 'CONTROLS',
  },
  touchSteerExpo: {
    value: 1.22,
    type: 'number',
    label: 'Touch Steer Curve',
    group: 'CONTROLS',
  },
  steerRate: {
    value: 16.5,
    type: 'number',
    label: 'Steer Response Rate',
    group: 'CONTROLS',
  },
  steerReturnRate: {
    value: 20.0,
    type: 'number',
    label: 'Steer Centering Rate',
    group: 'CONTROLS',
  },
  touchBankAssistBlend: {
    value: 0.22,
    type: 'number',
    label: 'Touch Bank Cushion Blend',
    group: 'CONTROLS',
  },
  dragGainMultiplier: {
    value: 1.35,
    type: 'number',
    label: 'Direct Drag Sensitivity',
    group: 'CONTROLS',
  },

  // --- ASSETS (exact aspect ratios derived from read_assets_metadata) ---
  // paper_boat: 828x304 (oriented horizontally in source, rotated -90deg in game to face UP)
  assetPaperBoatAspectRatio: {
    value: 828 / 304,
    type: 'number',
    label: 'Paper Boat Aspect Ratio',
    group: 'ASSETS',
  },
  assetPaperBoatWidth: {
    value: 112,
    type: 'number',
    label: 'Paper Boat Source Draw Length',
    group: 'ASSETS',
  },
  assetPaperBoatHeight: {
    value: Math.round((112 / (828 / 304)) * 10) / 10,
    type: 'number',
    label: 'Paper Boat Source Draw Beam',
    group: 'ASSETS',
  },

  // moon_fragment: 557x590
  assetMoonFragmentAspectRatio: {
    value: 557 / 590,
    type: 'number',
    label: 'Moon Fragment Aspect Ratio',
    group: 'ASSETS',
  },
  assetMoonFragmentWidth: {
    value: Math.round(46 * (557 / 590) * 10) / 10,
    type: 'number',
    label: 'Moon Fragment Width',
    group: 'ASSETS',
  },
  assetMoonFragmentHeight: {
    value: 46,
    type: 'number',
    label: 'Moon Fragment Height',
    group: 'ASSETS',
  },

  // river_rock: 822x539
  assetRiverRockAspectRatio: {
    value: 822 / 539,
    type: 'number',
    label: 'River Rock Aspect Ratio',
    group: 'ASSETS',
  },
  assetRiverRockWidth: {
    value: 96,
    type: 'number',
    label: 'River Rock Width',
    group: 'ASSETS',
  },
  assetRiverRockHeight: {
    value: Math.round((96 / (822 / 539)) * 10) / 10,
    type: 'number',
    label: 'River Rock Height',
    group: 'ASSETS',
  },

  // floating_branch: 930x278
  assetFloatingBranchAspectRatio: {
    value: 930 / 278,
    type: 'number',
    label: 'Floating Branch Aspect Ratio',
    group: 'ASSETS',
  },
  assetFloatingBranchWidth: {
    value: 152,
    type: 'number',
    label: 'Floating Branch Width',
    group: 'ASSETS',
  },
  assetFloatingBranchHeight: {
    value: Math.round((152 / (930 / 278)) * 10) / 10,
    type: 'number',
    label: 'Floating Branch Height',
    group: 'ASSETS',
  },

  // driftwood_log: 914x235
  assetDriftwoodLogAspectRatio: {
    value: 914 / 235,
    type: 'number',
    label: 'Driftwood Log Aspect Ratio',
    group: 'ASSETS',
  },
  assetDriftwoodLogWidth: {
    value: 176,
    type: 'number',
    label: 'Driftwood Log Width',
    group: 'ASSETS',
  },
  assetDriftwoodLogHeight: {
    value: Math.round((176 / (914 / 235)) * 10) / 10,
    type: 'number',
    label: 'Driftwood Log Height',
    group: 'ASSETS',
  },

  // reed_cluster: 822x830
  assetReedClusterAspectRatio: {
    value: 822 / 830,
    type: 'number',
    label: 'Reed Cluster Aspect Ratio',
    group: 'ASSETS',
  },
  assetReedClusterWidth: {
    value: Math.round(104 * (822 / 830) * 10) / 10,
    type: 'number',
    label: 'Reed Cluster Width',
    group: 'ASSETS',
  },
  assetReedClusterHeight: {
    value: 104,
    type: 'number',
    label: 'Reed Cluster Height',
    group: 'ASSETS',
  },

  // willow_canopy: 845x836
  assetWillowCanopyAspectRatio: {
    value: 845 / 836,
    type: 'number',
    label: 'Willow Canopy Aspect Ratio',
    group: 'ASSETS',
  },
  assetWillowCanopyWidth: {
    value: Math.round(240 * (845 / 836) * 10) / 10,
    type: 'number',
    label: 'Willow Canopy Width',
    group: 'ASSETS',
  },
  assetWillowCanopyHeight: {
    value: 240,
    type: 'number',
    label: 'Willow Canopy Height',
    group: 'ASSETS',
  },

  // lily_pad_blossom: 756x754
  assetLilyPadAspectRatio: {
    value: 756 / 754,
    type: 'number',
    label: 'Lily Pad Aspect Ratio',
    group: 'ASSETS',
  },
  assetLilyPadWidth: {
    value: Math.round(68 * (756 / 754) * 10) / 10,
    type: 'number',
    label: 'Lily Pad Width',
    group: 'ASSETS',
  },
  assetLilyPadHeight: {
    value: 68,
    type: 'number',
    label: 'Lily Pad Height',
    group: 'ASSETS',
  },

  // lantern_spark_icon: 435x620
  assetLanternSparkAspectRatio: {
    value: 435 / 620,
    type: 'number',
    label: 'Lantern Spark Aspect Ratio',
    group: 'ASSETS',
  },
  assetLanternSparkWidth: {
    value: Math.round(24 * (435 / 620) * 10) / 10,
    type: 'number',
    label: 'Lantern Spark Width',
    group: 'ASSETS',
  },
  assetLanternSparkHeight: {
    value: 24,
    type: 'number',
    label: 'Lantern Spark Height',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

/** Storybook watercolor palette tokens matching design/game_design_document.json */
export const THEME = {
  midnightLavender: '#292746',
  twilightPurple: '#49436F',
  mistLavender: '#B8A9D9',
  powderBlue: '#B8D5E9',
  blushPink: '#EBC0D1',
  peachCream: '#F4D3BE',
  moonGold: '#F2D68F',
  softIvory: '#F8F3EA',
  deepMutedTeal: '#526D79',
  serifFont: '"Cormorant Garamond", Georgia, serif',
  sansFont: '"Nunito", system-ui, -apple-system, sans-serif',
} as const;

export interface ZonePalette {
  id: string;
  name: string;
  subtitle: string;
  startMeters: number;
  waterDeep: [number, number, number];
  waterMid: [number, number, number];
  waterShallow: [number, number, number];
  waterHighlight: [number, number, number];
  skyReflection: [number, number, number];
  bankOuter: [number, number, number];
  bankMid: [number, number, number];
  bankEdge: [number, number, number];
  distantHill: [number, number, number];
  moonTint: [number, number, number];
  flowerTintA: [number, number, number];
  flowerTintB: [number, number, number];
  fireflyDensity: number;
  lilyDensity: number;
  flowerDensity: number;
  petalDensity: number;
  ambientLightDensity: number;
  starBrightness: number;
  mistAlpha: number;
}

export const ZONES: readonly ZonePalette[] = [
  {
    id: 'duskwater',
    name: 'Duskwater',
    subtitle: 'Lavender twilight over calm currents',
    startMeters: 0,
    waterDeep: [46, 43, 78],
    waterMid: [73, 67, 111],
    waterShallow: [106, 98, 142],
    waterHighlight: [184, 169, 217],
    skyReflection: [235, 192, 209],
    bankOuter: [41, 39, 70],
    bankMid: [61, 61, 96],
    bankEdge: [82, 109, 121],
    distantHill: [56, 51, 90],
    moonTint: [242, 214, 143],
    flowerTintA: [235, 192, 209],
    flowerTintB: [244, 211, 190],
    fireflyDensity: 0.48,
    lilyDensity: 0.42,
    flowerDensity: 0.68,
    petalDensity: 0.65,
    ambientLightDensity: 0.55,
    starBrightness: 0.52,
    mistAlpha: 0.12,
  },
  {
    id: 'firefly_bend',
    name: 'Firefly Bend',
    subtitle: 'Water-lilies and drifting lantern light',
    startMeters: 350,
    waterDeep: [52, 74, 92],
    waterMid: [82, 109, 121],
    waterShallow: [124, 152, 168],
    waterHighlight: [184, 213, 233],
    skyReflection: [184, 213, 233],
    bankOuter: [45, 52, 78],
    bankMid: [64, 83, 100],
    bankEdge: [96, 124, 136],
    distantHill: [62, 77, 99],
    moonTint: [242, 214, 143],
    flowerTintA: [248, 243, 234],
    flowerTintB: [235, 192, 209],
    fireflyDensity: 1.0,
    lilyDensity: 1.0,
    flowerDensity: 0.95,
    petalDensity: 0.78,
    ambientLightDensity: 0.95,
    starBrightness: 0.64,
    mistAlpha: 0.15,
  },
  {
    id: 'starlight_reach',
    name: 'Starlight Reach',
    subtitle: 'Deep indigo reflections of the night sky',
    startMeters: 800,
    waterDeep: [41, 39, 70],
    waterMid: [61, 56, 95],
    waterShallow: [92, 86, 131],
    waterHighlight: [184, 169, 217],
    skyReflection: [184, 192, 225],
    bankOuter: [41, 39, 70],
    bankMid: [58, 54, 92],
    bankEdge: [76, 89, 115],
    distantHill: [53, 49, 86],
    moonTint: [248, 243, 234],
    flowerTintA: [184, 169, 217],
    flowerTintB: [184, 213, 233],
    fireflyDensity: 0.68,
    lilyDensity: 0.36,
    flowerDensity: 0.55,
    petalDensity: 0.55,
    ambientLightDensity: 0.72,
    starBrightness: 1.0,
    mistAlpha: 0.09,
  },
  {
    id: 'dawn_mist',
    name: 'Dawn Mist',
    subtitle: 'Soft peach glow through drifting river haze',
    startMeters: 1350,
    waterDeep: [73, 67, 111],
    waterMid: [106, 98, 138],
    waterShallow: [156, 144, 174],
    waterHighlight: [244, 211, 190],
    skyReflection: [244, 211, 190],
    bankOuter: [62, 57, 94],
    bankMid: [86, 82, 117],
    bankEdge: [116, 121, 138],
    distantHill: [92, 84, 124],
    moonTint: [244, 211, 190],
    flowerTintA: [244, 211, 190],
    flowerTintB: [242, 214, 143],
    fireflyDensity: 0.42,
    lilyDensity: 0.55,
    flowerDensity: 0.82,
    petalDensity: 1.0,
    ambientLightDensity: 0.48,
    starBrightness: 0.28,
    mistAlpha: 0.34,
  },
];

export const ZONE_CYCLE_LENGTH_METERS = 1950;

export const ASSETS_MANIFEST: Record<string, string> = {
  paper_boat: 'assets/images/paper_boat.png',
  moon_fragment: 'assets/images/moon_fragment.png',
  river_rock: 'assets/images/river_rock.png',
  floating_branch: 'assets/images/floating_branch.png',
  driftwood_log: 'assets/images/driftwood_log.png',
  reed_cluster: 'assets/images/reed_cluster.png',
  willow_canopy: 'assets/images/willow_canopy.png',
  lily_pad_blossom: 'assets/images/lily_pad_blossom.png',
  lantern_spark_icon: 'assets/images/lantern_spark_icon.png',
};

export const BACKGROUND_MUSIC_URL = 'assets/audio/bgm_moonlit_river.mp3';
export const PERSONAL_BEST_STORAGE_KEY = 'moonboat_personal_best_v1';
export const PROGRESS_STORAGE_KEY = 'moonboat_progress_v1';
export const JOURNEY_STORAGE_KEY = 'moonboat_journey_v2';
export const AUDIO_PREFS_STORAGE_KEY = 'moonboat_audio_prefs_v1';
export const ACCESSIBILITY_PREFS_STORAGE_KEY = 'moonboat_accessibility_v1';
export const ARC_COMPLETE_BONUS_POINTS = 30;
export const WIND_RUSH_DURATION_SECONDS = 2.5;
export const WIND_RUSH_SPEED_MULTIPLIER = 1.34;
export const STEADY_HANDS_DISTANCE_METERS = 500;

export type DestinationId =
  | 'first_light'
  | 'firefly_garden'
  | 'starlight_cove'
  | 'moonlit_falls';

export interface DestinationDef {
  id: DestinationId;
  name: string;
  requiredDistance: number;
  tagline: string;
  worldDetail: string;
  accentColor: string;
  secondaryColor: string;
}

export const DESTINATIONS: readonly DestinationDef[] = [
  {
    id: 'first_light',
    name: 'First Light',
    requiredDistance: 500,
    tagline: 'Warm peach horizon beams & floating lantern petals',
    worldDetail: 'Adds warm dawn glow beams and golden lantern petals across the river.',
    accentColor: '#F4D3BE',
    secondaryColor: '#F2D68F',
  },
  {
    id: 'firefly_garden',
    name: 'Firefly Garden',
    requiredDistance: 1500,
    tagline: 'Luminous firefly clusters & softly glowing lily rings',
    worldDetail: 'Enriches the banks with pastel firefly clusters and glowing lily halos.',
    accentColor: '#F2D68F',
    secondaryColor: '#B8D5E9',
  },
  {
    id: 'starlight_cove',
    name: 'Starlight Cove',
    requiredDistance: 3500,
    tagline: 'Water-reflected constellation arcs & starlight motes',
    worldDetail: 'Paints delicate shimmering constellation arcs and starlight motes on the water.',
    accentColor: '#B8D5E9',
    secondaryColor: '#B8A9D9',
  },
  {
    id: 'moonlit_falls',
    name: 'Moonlit Falls',
    requiredDistance: 7000,
    tagline: 'Silver-lavender mist ribbons & waterfall ripples',
    worldDetail: 'Drifts translucent silver-lavender mist ribbons and ripples along outer banks.',
    accentColor: '#B8A9D9',
    secondaryColor: '#EBC0D1',
  },
];

export type BoatDesignId =
  | 'original_boat'
  | 'lavender_dream'
  | 'blush_petal'
  | 'golden_voyage'
  | 'starlight';

/** Compatibility alias for renderer imports. */
export type BoatTintId = BoatDesignId;

export interface BoatDesignDef {
  id: BoatDesignId;
  name: string;
  description: string;
  requiredFragments: number;
  swatchPrimary: string;
  swatchAccent: string;
  swatchLantern: string;
  /** Soft pastel watercolor multiply wash applied over the handmade paper hull. */
  multiplyColor: string;
  /** Subtle luminous paper sheen so folds remain airy. */
  sheenColor: string;
  /** Inner lantern glow RGB for the offscreen sprite + water lantern halo. */
  lanternCoreRgb: [number, number, number];
  lanternOuterRgb: [number, number, number];
  /** Geometric fallback hull fill when sprite is loading. */
  fallbackHull: string;
  /** Optional shimmering starlight specks painted along the hull. */
  hasStarlightSpecks?: boolean;
}

export const BOAT_DESIGNS: readonly BoatDesignDef[] = [
  {
    id: 'original_boat',
    name: 'Original Boat',
    description: 'Soft ivory paper with blush-lavender fold & warm moon-gold lantern',
    requiredFragments: 0,
    swatchPrimary: '#F8F3EA',
    swatchAccent: '#EBC0D1',
    swatchLantern: '#F2D68F',
    multiplyColor: '#FFFFFF',
    sheenColor: 'rgba(248, 243, 234, 0)',
    lanternCoreRgb: [255, 246, 214],
    lanternOuterRgb: [242, 214, 143],
    fallbackHull: '#F8F3EA',
  },
  {
    id: 'lavender_dream',
    name: 'Lavender Dream',
    description: 'Mist lavender hull, twilight violet folds & silver-moon lantern',
    requiredFragments: 25,
    swatchPrimary: '#B8A9D9',
    swatchAccent: '#7C6EB0',
    swatchLantern: '#E6F0FA',
    multiplyColor: '#C4B3E6',
    sheenColor: 'rgba(184, 169, 217, 0.2)',
    lanternCoreRgb: [242, 247, 255],
    lanternOuterRgb: [184, 213, 233],
    fallbackHull: '#C4B5E3',
  },
  {
    id: 'blush_petal',
    name: 'Blush Petal',
    description: 'Soft blush pink paper, peach cream folds & rose-gold lantern',
    requiredFragments: 60,
    swatchPrimary: '#EBC0D1',
    swatchAccent: '#F4D3BE',
    swatchLantern: '#F6C6B2',
    multiplyColor: '#F3C2D3',
    sheenColor: 'rgba(244, 211, 190, 0.18)',
    lanternCoreRgb: [255, 240, 232],
    lanternOuterRgb: [244, 194, 184],
    fallbackHull: '#EBC0D1',
  },
  {
    id: 'golden_voyage',
    name: 'Golden Voyage',
    description: 'Warm moon gold folds, soft ivory rim & luminous amber lantern',
    requiredFragments: 120,
    swatchPrimary: '#F2D68F',
    swatchAccent: '#F8F3EA',
    swatchLantern: '#FFE299',
    multiplyColor: '#F7D98B',
    sheenColor: 'rgba(248, 232, 178, 0.2)',
    lanternCoreRgb: [255, 248, 214],
    lanternOuterRgb: [245, 206, 118],
    fallbackHull: '#F2D68F',
  },
  {
    id: 'starlight',
    name: 'Starlight',
    description: 'Powder blue hull, twilight accents & shimmering starlight specks',
    requiredFragments: 220,
    swatchPrimary: '#B8D5E9',
    swatchAccent: '#49436F',
    swatchLantern: '#FFF6D1',
    multiplyColor: '#B5D4EC',
    sheenColor: 'rgba(184, 213, 233, 0.22)',
    lanternCoreRgb: [255, 250, 224],
    lanternOuterRgb: [242, 214, 143],
    fallbackHull: '#B8D5E9',
    hasStarlightSpecks: true,
  },
];

export type WakeEffectId =
  | 'water_wake'
  | 'sparkle_wake'
  | 'firefly_wake'
  | 'golden_stardust_wake';

export interface WakeEffectDef {
  id: WakeEffectId;
  name: string;
  description: string;
  requiredFragments: number;
  swatchPrimary: string;
  swatchSecondary: string;
}

export const WAKE_EFFECTS: readonly WakeEffectDef[] = [
  {
    id: 'water_wake',
    name: 'Water Wake',
    description: 'Classic delicate ivory & powder-blue V-ripples',
    requiredFragments: 0,
    swatchPrimary: '#F8F3EA',
    swatchSecondary: '#B8D5E9',
  },
  {
    id: 'sparkle_wake',
    name: 'Sparkle Wake',
    description: 'Twinkling ivory & moon-gold star glints along the wake',
    requiredFragments: 15,
    swatchPrimary: '#F8F3EA',
    swatchSecondary: '#F2D68F',
  },
  {
    id: 'firefly_wake',
    name: 'Firefly Wake',
    description: 'Warm drifting pastel firefly orbs swirling behind the hull',
    requiredFragments: 50,
    swatchPrimary: '#F2D68F',
    swatchSecondary: '#EBC0D1',
  },
  {
    id: 'golden_stardust_wake',
    name: 'Golden Stardust Wake',
    description: 'Luminous moon-gold & blush stardust ribbons fading into water',
    requiredFragments: 110,
    swatchPrimary: '#F2D68F',
    swatchSecondary: '#F4D3BE',
  },
];

export type AchievementId =
  | 'first_drift'
  | 'little_collector'
  | 'moon_chaser'
  | 'long_journey'
  | 'steady_hands'
  | 'wind_rider'
  | 'dream_explorer';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  accentColor: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first_drift',
    title: 'First Drift',
    description: 'Complete your first journey',
    accentColor: '#B8D5E9',
  },
  {
    id: 'little_collector',
    title: 'Little Collector',
    description: 'Collect 25 lifetime moon fragments',
    accentColor: '#F2D68F',
  },
  {
    id: 'moon_chaser',
    title: 'Moon Chaser',
    description: 'Collect 15 moon fragments in one journey',
    accentColor: '#F4D3BE',
  },
  {
    id: 'long_journey',
    title: 'Long Journey',
    description: 'Travel 1,000m in a single journey',
    accentColor: '#B8A9D9',
  },
  {
    id: 'steady_hands',
    title: 'Steady Hands',
    description: 'Drift 500m without losing a lantern spark',
    accentColor: '#F2D68F',
  },
  {
    id: 'wind_rider',
    title: 'Wind Rider',
    description: 'Activate 5 Wind Rushes',
    accentColor: '#B8D5E9',
  },
  {
    id: 'dream_explorer',
    title: 'Dream Explorer',
    description: 'Discover all four destinations',
    accentColor: '#EBC0D1',
  },
];

export function getBoatDesignById(id: string): BoatDesignDef {
  return BOAT_DESIGNS.find((b) => b.id === id) ?? BOAT_DESIGNS[0];
}

export function getWakeEffectById(id: string): WakeEffectDef {
  return WAKE_EFFECTS.find((w) => w.id === id) ?? WAKE_EFFECTS[0];
}

export function getDestinationById(id: string): DestinationDef | undefined {
  return DESTINATIONS.find((d) => d.id === id);
}

export function getAchievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}
