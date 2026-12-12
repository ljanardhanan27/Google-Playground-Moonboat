// tslint:disable
/* eslint-disable */
import {
  Home,
  Pause,
  Play,
  RotateCw,
  Settings,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AccessibilityPrefs,
  GameMode,
  getRootFontSizePx,
  getSteeringSensitivityMultipliers,
  loadAccessibilityPrefs,
  saveAccessibilityPrefs,
} from './accessibility';
import {BoatShopModal} from './BoatShopModal';
import {
  AchievementId,
  ARC_COMPLETE_BONUS_POINTS,
  ASSETS_MANIFEST,
  AUDIO_PREFS_STORAGE_KEY,
  BACKGROUND_MUSIC_URL,
  BoatDesignId,
  DestinationId,
  getAchievementById,
  getBoatDesignById,
  getConfig,
  getDestinationById,
  getWakeEffectById,
  THEME,
  WakeEffectId,
  WIND_RUSH_DURATION_SECONDS,
  WIND_RUSH_SPEED_MULTIPLIER,
  ZONES,
} from './constants';
import {
  claimCosmeticBoat,
  claimCosmeticWake,
  clearUnseenByPrefixes,
  clearUnseenKey,
  createEmptyRunNewlyEarned,
  evaluateJourneyUnlocks,
  getNextCosmeticProgress,
  getNextDestinationProgress,
  hasUnseenCosmeticItems,
  hasUnseenJournalItems,
  JourneyProgression,
  loadJourneyProgression,
  RunNewlyEarned,
  saveJourneyProgression,
} from './journeyProgression';
import {AudioMode, moonboatAudio} from './moonboatAudio';
import {
  AchievementIcon,
  DestinationIcon,
  MoonJournalModal,
} from './MoonJournalModals';
import {renderMoonlitRiver} from './riverRenderer';
import {
  BankProp,
  CurrentStreak,
  FireflyParticle,
  FloatingCallout,
  getLevelForDistance,
  getObstacleDimensions,
  getRiverAt,
  getStartMetersForLevel,
  getZoneBlend,
  MistPuff,
  MoonFragmentEntity,
  ObstacleKind,
  PetalParticle,
  RiverObstacle,
  SparkleParticle,
  WakeOrnamentKind,
  WakeOrnamentParticle,
  WakeParticle,
  WindCurrentEntity,
} from './riverWorld';
import {SettingsModal} from './SettingsModal';
import {
  approach,
  createTouchState,
  HoldButton,
  shapeAxis,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  clamp,
  createFixedStepper,
  gameAudio,
  GameState,
  MenuOverlay,
  prepareCanvas,
  useAssets,
  useInput,
  useIsMobile,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

interface HudSnapshot {
  score: number;
  distance: number;
  fragments: number;
  streak: number;
  bestStreak: number;
  streakMultiplier: number;
  bestStreakMultiplier: number;
  sparks: number;
  maxSparks: number;
  zoneName: string;
  restoreProgress: number;
  restoreTarget: number;
  windRushActive: boolean;
  windRushStrength: number;
  runMode: GameMode;
}

interface TopBannerItem {
  eyebrow?: string;
  title: string;
  subtitle: string;
  accent: 'zone' | 'destination' | 'achievement' | 'cosmetic' | 'best';
  destinationId?: DestinationId;
  achievementId?: AchievementId;
  durationMs?: number;
}

interface TopBannerState extends TopBannerItem {
  visible: boolean;
}

function ShareIcon({size = 15}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}

function CheckIcon({size = 15}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function JournalBookIcon({size = 15}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M12 7a3 3 0 1 0 3 3 2.3 2.3 0 1 1-3-3z" />
    </svg>
  );
}

function BoatNavIcon({size = 15}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M3 15 L12 6 L21 15 L17 19 H7 Z" />
      <path d="M12 6 V19" />
    </svg>
  );
}

function WindSwirlIcon({size = 14}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M3 9h12.5a2.5 2.5 0 1 0-2.5-2.5" />
      <path d="M3 14h15.5a2.5 2.5 0 1 1-2.5 2.5" />
      <path d="M5 19h7" />
    </svg>
  );
}

interface AudioPrefs {
  musicMuted: boolean;
  sfxMuted: boolean;
}

function loadAudioPrefs(): AudioPrefs {
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!raw) return {musicMuted: false, sfxMuted: false};
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      musicMuted: Boolean(parsed.musicMuted),
      sfxMuted: Boolean(parsed.sfxMuted),
    };
  } catch {
    return {musicMuted: false, sfxMuted: false};
  }
}

function saveAudioPrefs(prefs: AudioPrefs): void {
  try {
    window.localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage failures in restricted sandboxed contexts.
  }
}

interface LogicalViewport {
  width: number;
  height: number;
  boatAnchorY: number;
}

function computeLogicalViewport(
  containerW: number,
  containerH: number,
): LogicalViewport {
  const safeW = Math.max(240, Number.isFinite(containerW) ? containerW : 1280);
  const safeH = Math.max(200, Number.isFinite(containerH) ? containerH : 720);
  const aspect = safeW / safeH;
  const anchorRatio = getConfig('boatAnchorYRatio');

  let lw: number;
  let lh: number;
  if (aspect >= 1) {
    lh = safeH < 450 ? 640 : 720;
    lw = Math.round(lh * aspect);
    if (lw < 680) {
      lw = 680;
      lh = Math.round(lw / aspect);
    }
  } else {
    lw = 680;
    lh = Math.round(lw / Math.max(0.38, aspect));
  }

  return {
    width: lw,
    height: lh,
    boatAnchorY: lh * anchorRatio,
  };
}

interface WeaveCue {
  active: boolean;
  startY: number;
  endY: number;
  startNorm: number;
  endNorm: number;
}

interface SimulationState {
  time: number;
  runElapsedTime: number;
  worldY: number;
  baseDistanceMeters: number;
  distanceMeters: number;
  bonusScore: number;
  startScore: number;
  fragmentsCollected: number;
  fragmentsTowardRestore: number;
  streak: number;
  bestStreak: number;
  streakMultiplier: number;
  bestStreakMultiplier: number;
  sparks: number;
  maxSparks: number;
  boatX: number;
  boatVx: number;
  steerSmoothed: number;
  boatTilt: number;
  boatBobPhase: number;
  invulnTimer: number;
  impactNudgeTimer: number;
  usedRelaxedMode: boolean;
  lanternBloom: number;
  celebrationRingTimer: number;
  bankRippleAlpha: number;
  bankRippleSide: -1 | 0 | 1;
  launchTimer: number;
  launchElapsed: number;
  launchSpeedBlend: number;
  currentScrollSpeed: number;
  speedRatio: number;
  windRushTimer: number;
  windRushDuration: number;
  windRushStrength: number;
  windLiftOffset: number;
  windRushesThisRun: number;
  hitCountThisRun: number;
  wakeSpawnTimer: number;
  wakeOrnamentTimer: number;
  windParticleTimer: number;
  nextEntityId: number;
  nextArcId: number;
  arcCollectedCounts: Record<number, number>;
  nextObstacleWorldY: number;
  nextFragmentWorldY: number;
  nextWindCurrentWorldY: number;
  nextPropWorldY: number;
  safeCorridorNorm: number;
  lastTrailPattern: number;
  weaveCue: WeaveCue;
  lastZoneIndex: number;
  lastReportedScore: number;
  lastReportedLevel: number;
  lastHudSyncTime: number;
  lastUnlockCheckTime: number;
  initialRunBestScore: number;
  personalBestBeatenInRun: boolean;
  persistedRunDistance: number;
  persistedRunFragments: number;
  persistedRunWindRushes: number;
  newlyEarnedThisRun: RunNewlyEarned;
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
}

function computeRunScore(sim: SimulationState): number {
  return (
    sim.startScore +
    Math.max(0, Math.floor(sim.distanceMeters - sim.baseDistanceMeters)) +
    sim.bonusScore
  );
}

/**
 * Smooth C-infinity progression curve driven by run elapsed time:
 * - 0-15s: comfortable inviting flow around the +30% base speed (0.00 -> 0.12)
 * - 15-40s: faster flowing current & livelier trails (0.12 -> 0.48)
 * - 40-75s: varied sweeping curves & weaving sequences (0.48 -> 0.84)
 * - 75s+: smoothly approaches peak flow (~1.65-1.70x original base) without abrupt jumps
 */
function computeFlowProgress(
  runElapsedTime: number,
  distanceMeters: number,
): number {
  const safeTime = Math.max(0, runElapsedTime);
  const timeProgress = 1 - Math.exp(-Math.pow(safeTime / 52, 1.65));
  const rampMeters = Math.max(100, getConfig('scrollSpeedRampMeters'));
  const distProgress = clamp(distanceMeters / rampMeters, 0, 1) * 0.25;
  return clamp(Math.max(timeProgress, distProgress), 0, 1);
}

function createInitialPools(width: number, height: number) {
  const wakes: WakeParticle[] = Array.from({length: 104}, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 4,
    maxRadius: 28,
    age: 0,
    life: 1,
    alpha: 0.35,
    tint: '248, 243, 234',
    ring: false,
  }));

  const wakeOrnaments: WakeOrnamentParticle[] = Array.from({length: 56}, () => ({
    active: false,
    kind: 'sparkle',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 2.4,
    age: 0,
    life: 0.9,
    phase: 0,
    color: THEME.moonGold,
    rgb: '242, 214, 143',
  }));

  const sparkles: SparkleParticle[] = Array.from({length: 120}, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 3,
    age: 0,
    life: 0.8,
    color: THEME.moonGold,
    isStar: true,
  }));

  const fireflies: FireflyParticle[] = Array.from({length: 62}, (_, i) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 18,
    vy: 14 + Math.random() * 24,
    phase: i * 0.91,
    speed: 1.8 + Math.random() * 2.2,
    size: 1.8 + Math.random() * 2.1,
    tint:
      i % 5 === 0
        ? '235, 192, 209'
        : i % 3 === 0
          ? '184, 213, 233'
          : '242, 214, 143',
  }));

  const petalPalette = [
    'rgba(235, 192, 209, 0.58)',
    'rgba(248, 243, 234, 0.52)',
    'rgba(244, 211, 190, 0.5)',
    'rgba(184, 169, 217, 0.45)',
  ];
  const petals: PetalParticle[] = Array.from({length: 38}, (_, i) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: -18 - Math.random() * 22,
    vy: 28 + Math.random() * 34,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 1.6,
    size: 3.5 + Math.random() * 3.5,
    color: petalPalette[i % petalPalette.length],
  }));

  const mists: MistPuff[] = Array.from({length: 16}, (_, i) => ({
    x: (i / 16) * (width + 400) - 200,
    y: ((i * 97) % (height + 160)) - 80,
    rx: 190 + (i % 4) * 70,
    ry: 55 + (i % 3) * 24,
    vx: 10 + (i % 3) * 7,
    alpha: 0.45 + (i % 4) * 0.14,
  }));

  const currentStreaks: CurrentStreak[] = Array.from({length: 28}, (_, i) => ({
    laneNorm: ((i * 0.37) % 1.48) - 0.74,
    y: ((i + 0.5) / 28) * (height + 160) - 80,
    length: 44 + (i % 5) * 16,
    thickness: 1.05 + (i % 3) * 0.35,
    speedScale: 0.9 + (i % 4) * 0.1,
    alpha: 0.095 + (i % 4) * 0.024,
    phase: i * 1.13,
    tintSlot: (i % 3) as 0 | 1 | 2,
  }));

  const callouts: FloatingCallout[] = Array.from({length: 18}, () => ({
    active: false,
    x: 0,
    y: 0,
    text: '',
    color: THEME.softIvory,
    age: 0,
    life: 1.2,
  }));

  return {
    wakes,
    wakeOrnaments,
    sparkles,
    fireflies,
    petals,
    mists,
    currentStreaks,
    callouts,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playfieldRef = useRef<HTMLDivElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();
  const lastCancelRef = useRef(false);

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');

  // --- ASSETS ---
  const {assets, isReady: assetsReady} = useAssets(ASSETS_MANIFEST);

  const initialViewport = computeLogicalViewport(
    typeof window !== 'undefined'
      ? window.innerWidth
      : (getConfig('baseCanvasWidth') as number),
    typeof window !== 'undefined'
      ? Math.max(240, window.innerHeight - 56)
      : (getConfig('baseCanvasHeight') as number),
  );
  const viewportRef = useRef<LogicalViewport>(initialViewport);

  if (!stepperRef.current) {
    stepperRef.current = createFixedStepper(
      getConfig('stepMs'),
      getConfig('maxSubSteps'),
    );
  }

  // Load Google Fonts & serene keyframe animations once
  useEffect(() => {
    const linkId = 'moonboat-google-fonts';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400;1,600&family=Nunito:wght@400;600;700&display=swap';
      document.head.appendChild(link);
    }
    const styleId = 'moonboat-motion-styles';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        @keyframes moonboatFadeUp {
          from { opacity: 0; transform: translateY(10px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes moonboatToastIn {
          from { opacity: 0; transform: translate(-50%, -8px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        [data-moonboat-root="true"] button:focus-visible,
        [data-moonboat-root="true"] [role="tab"]:focus-visible,
        [data-moonboat-root="true"] [role="radio"]:focus-visible,
        [data-moonboat-root="true"] [role="switch"]:focus-visible {
          outline: 2.5px solid #F2D68F;
          outline-offset: 2px;
        }
        [data-high-contrast="true"] button:focus-visible,
        [data-high-contrast="true"] [role="tab"]:focus-visible,
        [data-high-contrast="true"] [role="radio"]:focus-visible,
        [data-high-contrast="true"] [role="switch"]:focus-visible {
          outline: 3px solid #FFF7D6;
          outline-offset: 2px;
          box-shadow: 0 0 0 5px rgba(26, 24, 51, 0.85);
        }
        [data-reduced-motion="true"] *,
        [data-reduced-motion="true"] *::before,
        [data-reduced-motion="true"] *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      `;
      document.head.appendChild(style);
    }
    gameAudio.setVolume(getConfig('defaultSfxVolume'));
    moonboatAudio.setVolumes(
      getConfig('defaultMusicVolume'),
      getConfig('defaultSfxVolume'),
    );
  }, []);

  // --- TOUCH & DRAG INPUT STATE ---
  const isMobile = useIsMobile();
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.max(1, initialLevel);
  const startScore = Math.max(0, initialScore);

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
    lives: getConfig('startingLanternSparks'),
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Separate overlay state so opening Menus / Settings / Journal / Shop keeps gameState === 'PLAYING'
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const [isBoatsOpen, setIsBoatsOpen] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const initialAudioPrefs = useRef<AudioPrefs | null>(null);
  if (!initialAudioPrefs.current) {
    initialAudioPrefs.current = loadAudioPrefs();
  }
  const [musicMuted, setMusicMuted] = useState(
    () => initialAudioPrefs.current?.musicMuted ?? false,
  );
  const [sfxMuted, setSfxMuted] = useState(
    () => initialAudioPrefs.current?.sfxMuted ?? false,
  );
  const [assistOn, setAssistOn] = useState(false);
  const [accessibility, setAccessibility] = useState<AccessibilityPrefs>(() =>
    loadAccessibilityPrefs(),
  );
  const [journeyProg, setJourneyProg] = useState<JourneyProgression>(() =>
    loadJourneyProgression(),
  );
  const [runNewlyEarned, setRunNewlyEarned] = useState<RunNewlyEarned>(() =>
    createEmptyRunNewlyEarned(),
  );
  const [runEndDeltas, setRunEndDeltas] = useState<{
    distanceAdded: number;
    fragmentsAdded: number;
  }>({distanceAdded: 0, fragmentsAdded: 0});
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [launchBadgeText, setLaunchBadgeText] = useState<string | null>(null);
  const [topBanner, setTopBanner] = useState<TopBannerState>({
    title: ZONES[0].name,
    subtitle: ZONES[0].subtitle,
    accent: 'zone',
    visible: false,
  });

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    score: startScore,
    distance: getStartMetersForLevel(startLevel),
    fragments: 0,
    streak: 0,
    bestStreak: 0,
    streakMultiplier: 1,
    bestStreakMultiplier: 1,
    sparks: getConfig('startingLanternSparks'),
    maxSparks: getConfig('maxLanternSparks'),
    zoneName: ZONES[(startLevel - 1) % ZONES.length].name,
    restoreProgress: 0,
    restoreTarget: getConfig('fragmentsForSparkRestore'),
    windRushActive: false,
    windRushStrength: 0,
    runMode: loadAccessibilityPrefs().gameMode,
  }));

  const isGameMenuOpenRef = useRef(isGameMenuOpen);
  isGameMenuOpenRef.current = isGameMenuOpen;
  const isSettingsOpenRef = useRef(isSettingsOpen);
  isSettingsOpenRef.current = isSettingsOpen;
  const isHowToPlayOpenRef = useRef(isHowToPlayOpen);
  isHowToPlayOpenRef.current = isHowToPlayOpen;
  const isJournalOpenRef = useRef(isJournalOpen);
  isJournalOpenRef.current = isJournalOpen;
  const isBoatsOpenRef = useRef(isBoatsOpen);
  isBoatsOpenRef.current = isBoatsOpen;
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;
  const accessibilityRef = useRef(accessibility);
  accessibilityRef.current = accessibility;

  // Apply UI Text Size cleanly at document root so rem typography scales harmoniously
  useEffect(() => {
    document.documentElement.style.fontSize = getRootFontSizePx(
      accessibility.uiTextSize,
    );
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [accessibility.uiTextSize]);
  const audioUnlockedRef = useRef(audioUnlocked);
  audioUnlockedRef.current = audioUnlocked;
  const musicMutedRef = useRef(musicMuted);
  musicMutedRef.current = musicMuted;
  const sfxMutedRef = useRef(sfxMuted);
  sfxMutedRef.current = sfxMuted;
  const journeyProgRef = useRef(journeyProg);
  journeyProgRef.current = journeyProg;
  const bannerQueueRef = useRef<TopBannerItem[]>([]);
  const bannerActiveRef = useRef(false);
  const zoneBannerTimerRef = useRef<number | null>(null);
  const launchFadeTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const newBestChimeTimerRef = useRef<number | null>(null);

  // Unlock Web Audio + BGM strictly upon intentional user gesture
  const unlockAudio = useCallback(() => {
    moonboatAudio.unlock();
    if (!audioUnlockedRef.current) {
      audioUnlockedRef.current = true;
      setAudioUnlocked(true);
    }
  }, []);

  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
    };
    window.addEventListener('pointerdown', onFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', onFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchstart', onFirstGesture, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
    };
  }, [unlockAudio]);

  // Synchronize audio engine mode (gentle pause ducking, serene game-over soften)
  useEffect(() => {
    const isPausedOverlay =
      isGameMenuOpen ||
      isSettingsOpen ||
      isHowToPlayOpen ||
      isJournalOpen ||
      isBoatsOpen ||
      gameState.status === 'PAUSED';
    const nextMode: AudioMode =
      isPausedOverlay && gameState.status === 'PLAYING'
        ? 'PAUSED'
        : gameState.status === 'PLAYING'
          ? 'PLAYING'
          : gameState.status === 'GAME_OVER'
            ? 'GAME_OVER'
            : 'TITLE';
    moonboatAudio.setMode(nextMode);
  }, [
    gameState.status,
    isGameMenuOpen,
    isSettingsOpen,
    isHowToPlayOpen,
    isJournalOpen,
    isBoatsOpen,
  ]);

  // Keep independent Music & SFX mute flags synchronized across audio engines & storage
  useEffect(() => {
    moonboatAudio.setMusicMuted(musicMuted);
    saveAudioPrefs({musicMuted, sfxMuted: sfxMutedRef.current});
  }, [musicMuted]);

  useEffect(() => {
    moonboatAudio.setSfxMuted(sfxMuted);
    gameAudio.setMuted(sfxMuted);
    saveAudioPrefs({musicMuted: musicMutedRef.current, sfxMuted});
  }, [sfxMuted]);

  // Auto-pause active journey cleanly on tab hide so boat never drifts into hazards unattended
  useEffect(() => {
    const onVisibilityChange = () => {
      if (
        document.hidden &&
        gameStateRef.current.status === 'PLAYING' &&
        !isGameMenuOpenRef.current
      ) {
        setIsGameMenuOpen(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Placed strictly AFTER gameState and overlay state declarations
  const anyOverlayOpen =
    isGameMenuOpen ||
    isSettingsOpen ||
    isHowToPlayOpen ||
    isJournalOpen ||
    isBoatsOpen;
  useTouchReset(touchRef, gameState.status, showTouchControls, anyOverlayOpen);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
    }
  }, [gameState.status]);

  useEffect(() => {
    if (gameState.status === 'GAME_OVER') {
      moonboatAudio.playJourneyEnd();
    }
  }, [gameState.status]);

  useEffect(() => {
    const canHandleBackKey =
      gameState.status !== 'START' ||
      isGameMenuOpen ||
      isSettingsOpen ||
      isHowToPlayOpen ||
      isJournalOpen ||
      isBoatsOpen;
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [
    gameState.status,
    isGameMenuOpen,
    isSettingsOpen,
    isHowToPlayOpen,
    isJournalOpen,
    isBoatsOpen,
  ]);

  // Clean up banner/launch/share timeouts and audio engine cleanly on unmount
  useEffect(() => {
    return () => {
      if (zoneBannerTimerRef.current !== null) {
        window.clearTimeout(zoneBannerTimerRef.current);
      }
      if (launchFadeTimerRef.current !== null) {
        window.clearTimeout(launchFadeTimerRef.current);
      }
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
      if (newBestChimeTimerRef.current !== null) {
        window.clearTimeout(newBestChimeTimerRef.current);
      }
      moonboatAudio.dispose();
    };
  }, []);

  const inputRef = useInput(canvasRef, true);

  // --- SIMULATION STATE REF (60 FPS zero-allocation core) ---
  const createSimState = useCallback(
    (level: number, score: number): SimulationState => {
      const {width: vw, height: vh} = viewportRef.current;
      const startMeters = getStartMetersForLevel(level);
      const pxPerMeter = getConfig('pixelsPerMeter');
      const startWorldY = startMeters * pxPerMeter;
      const startSlice = getRiverAt(startWorldY, vw);
      const startSparks = Math.max(
        1,
        Math.min(
          getConfig('maxLanternSparks'),
          getConfig('startingLanternSparks'),
        ),
      );
      const maxSparks = Math.max(startSparks, getConfig('maxLanternSparks'));
      const pools = createInitialPools(vw, vh);

      const initialLaunchSpeed = getConfig('baseScrollSpeed') * 0.46;

      return {
        time: 0,
        runElapsedTime: 0,
        worldY: startWorldY,
        baseDistanceMeters: startMeters,
        distanceMeters: startMeters,
        bonusScore: 0,
        startScore: score,
        fragmentsCollected: 0,
        fragmentsTowardRestore: 0,
        streak: 0,
        bestStreak: 0,
        streakMultiplier: 1,
        bestStreakMultiplier: 1,
        sparks: startSparks,
        maxSparks,
        boatX: startSlice.centerX,
        boatVx: 0,
        steerSmoothed: 0,
        boatTilt: 0,
        boatBobPhase: 0,
        invulnTimer: 0,
        impactNudgeTimer: 0,
        usedRelaxedMode: accessibilityRef.current.gameMode === 'relaxed',
        lanternBloom: 0.45,
        celebrationRingTimer: 0,
        bankRippleAlpha: 0,
        bankRippleSide: 0,
        launchTimer: getConfig('launchGraceSeconds'),
        launchElapsed: 0,
        launchSpeedBlend: 0.46,
        currentScrollSpeed: initialLaunchSpeed,
        speedRatio: 0.15,
        windRushTimer: 0,
        windRushDuration: WIND_RUSH_DURATION_SECONDS,
        windRushStrength: 0,
        windLiftOffset: 0,
        windRushesThisRun: 0,
        hitCountThisRun: 0,
        wakeSpawnTimer: 0,
        wakeOrnamentTimer: 0,
        windParticleTimer: 0,
        nextEntityId: 1,
        nextArcId: 1,
        arcCollectedCounts: {},
        nextObstacleWorldY:
          startWorldY +
          (accessibilityRef.current.gameMode === 'relaxed' ? 620 : 520),
        nextFragmentWorldY: startWorldY + 230, // Welcoming first glowing crescent arc
        nextWindCurrentWorldY: startWorldY + 1180, // First glowing Wind Rush ribbon ahead
        nextPropWorldY: startWorldY - 220,
        safeCorridorNorm: 0,
        lastTrailPattern: -1,
        weaveCue: {
          active: false,
          startY: 0,
          endY: 0,
          startNorm: 0,
          endNorm: 0,
        },
        lastZoneIndex: getZoneBlend(startMeters).zoneIndex,
        lastReportedScore: score,
        lastReportedLevel: level,
        lastHudSyncTime: 0,
        lastUnlockCheckTime: 0,
        initialRunBestScore:
          accessibilityRef.current.gameMode === 'relaxed'
            ? journeyProgRef.current.bestRelaxedScore
            : journeyProgRef.current.bestScore,
        personalBestBeatenInRun: false,
        persistedRunDistance: 0,
        persistedRunFragments: 0,
        persistedRunWindRushes: 0,
        newlyEarnedThisRun: createEmptyRunNewlyEarned(),
        obstacles: [],
        fragments: [],
        windCurrents: [],
        props: [],
        ...pools,
      };
    },
    [],
  );

  const simRef = useRef<SimulationState>(createSimState(startLevel, startScore));

  // Dynamically adapt logical river viewport on window/orientation resize
  // and smoothly re-clamp boat & entities into the updated river channel.
  useEffect(() => {
    const syncViewport = () => {
      const el = playfieldRef.current;
      const cw = el?.clientWidth || window.innerWidth;
      const ch = el?.clientHeight || Math.max(240, window.innerHeight - 56);
      const prev = viewportRef.current;
      const next = computeLogicalViewport(cw, ch);
      if (prev.width === next.width && prev.height === next.height) return;

      viewportRef.current = next;

      // Release active pointer drag so changed logical width never jerks the boat
      touchRef.current.dragActive = false;
      touchRef.current.dragPointerId = null;
      touchRef.current.hasDragged = false;

      const sim = simRef.current;
      const navMargin = 46;
      const oldSlice = getRiverAt(sim.worldY, prev.width);
      const newSlice = getRiverAt(sim.worldY, next.width);
      const relBoat =
        oldSlice.halfWidth > 0
          ? (sim.boatX - oldSlice.centerX) / oldSlice.halfWidth
          : 0;
      sim.boatX = clamp(
        newSlice.centerX + clamp(relBoat, -0.88, 0.88) * newSlice.halfWidth,
        newSlice.leftBank + navMargin,
        newSlice.rightBank - navMargin,
      );

      // Remap active obstacles, moon fragments & bankside props proportionally to new channel
      for (let i = 0; i < sim.obstacles.length; i++) {
        const obs = sim.obstacles[i];
        const oOld = getRiverAt(obs.worldY, prev.width);
        const oNew = getRiverAt(obs.worldY, next.width);
        const rel =
          oOld.halfWidth > 0 ? (obs.x - oOld.centerX) / oOld.halfWidth : 0;
        const margin = obs.kind === 'reeds' ? obs.width * 0.25 : obs.width * 0.5 + 24;
        obs.x = clamp(
          oNew.centerX + rel * oNew.halfWidth,
          oNew.leftBank + margin,
          oNew.rightBank - margin,
        );
      }

      for (let i = 0; i < sim.fragments.length; i++) {
        const frag = sim.fragments[i];
        const fOld = getRiverAt(frag.worldY, prev.width);
        const fNew = getRiverAt(frag.worldY, next.width);
        const rel =
          fOld.halfWidth > 0 ? (frag.x - fOld.centerX) / fOld.halfWidth : 0;
        frag.x = clamp(
          fNew.centerX + rel * fNew.halfWidth,
          fNew.leftBank + 56,
          fNew.rightBank - 56,
        );
      }

      for (let i = 0; i < sim.windCurrents.length; i++) {
        const wc = sim.windCurrents[i];
        const wOld = getRiverAt(wc.worldY, prev.width);
        const wNew = getRiverAt(wc.worldY, next.width);
        const rel =
          wOld.halfWidth > 0 ? (wc.x - wOld.centerX) / wOld.halfWidth : 0;
        wc.x = clamp(
          wNew.centerX + rel * wNew.halfWidth,
          wNew.leftBank + 74,
          wNew.rightBank - 74,
        );
      }

      for (let i = 0; i < sim.props.length; i++) {
        const p = sim.props[i];
        const pOld = getRiverAt(p.worldY, prev.width);
        const pNew = getRiverAt(p.worldY, next.width);
        const oldBank = p.side < 0 ? pOld.leftBank : pOld.rightBank;
        const newBank = p.side < 0 ? pNew.leftBank : pNew.rightBank;
        p.x = newBank + (p.x - oldBank);
      }

      const sx = next.width / Math.max(1, prev.width);
      const sy = next.height / Math.max(1, prev.height);
      for (let i = 0; i < sim.fireflies.length; i++) {
        sim.fireflies[i].x *= sx;
        sim.fireflies[i].y *= sy;
      }
      for (let i = 0; i < sim.petals.length; i++) {
        sim.petals[i].x *= sx;
        sim.petals[i].y *= sy;
      }
      for (let i = 0; i < sim.mists.length; i++) {
        sim.mists[i].x *= sx;
        sim.mists[i].y *= sy;
      }
      for (let i = 0; i < sim.currentStreaks.length; i++) {
        sim.currentStreaks[i].y *= sy;
      }
    };

    syncViewport();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && playfieldRef.current) {
      ro = new ResizeObserver(syncViewport);
      ro.observe(playfieldRef.current);
    }
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  // --- POOLED PARTICLE SPAWNERS ---
  const spawnWake = (
    sim: SimulationState,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    maxRadius: number,
    life: number,
    alpha: number,
    tint = '248, 243, 234',
    ring = false,
  ) => {
    for (let i = 0; i < sim.wakes.length; i++) {
      const w = sim.wakes[i];
      if (!w.active) {
        w.active = true;
        w.x = x;
        w.y = y;
        w.vx = vx;
        w.vy = vy;
        w.radius = radius;
        w.maxRadius = maxRadius;
        w.age = 0;
        w.life = life;
        w.alpha = alpha;
        w.tint = tint;
        w.ring = ring;
        return;
      }
    }
  };

  const spawnSparkleBurst = (
    sim: SimulationState,
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 95,
  ) => {
    const acc = accessibilityRef.current;
    const effectiveCount = !acc.screenEffects
      ? Math.min(3, Math.max(1, Math.ceil(count * 0.25)))
      : acc.reducedMotion
        ? Math.min(5, Math.max(2, Math.ceil(count * 0.45)))
        : count;
    const effectiveSpeed =
      !acc.screenEffects || acc.reducedMotion ? speed * 0.65 : speed;
    let spawned = 0;
    for (let i = 0; i < sim.sparkles.length && spawned < effectiveCount; i++) {
      const sp = sim.sparkles[i];
      if (!sp.active) {
        const angle =
          (Math.PI * 2 * spawned) / Math.max(1, effectiveCount) +
          Math.random() * 0.5;
        const mag = effectiveSpeed * (0.45 + Math.random() * 0.75);
        sp.active = true;
        sp.x = x + (Math.random() - 0.5) * 10;
        sp.y = y + (Math.random() - 0.5) * 10;
        sp.vx = Math.cos(angle) * mag;
        sp.vy = Math.sin(angle) * mag;
        sp.size = 2.6 + Math.random() * 2.8;
        sp.age = 0;
        sp.life = 0.55 + Math.random() * 0.45;
        sp.color = spawned % 2 === 0 ? color : THEME.softIvory;
        sp.isStar = spawned % 2 === 0;
        spawned++;
      }
    }
  };

  const spawnWakeOrnament = (
    sim: SimulationState,
    kind: WakeOrnamentKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    life: number,
    color: string,
    rgb: string,
  ) => {
    for (let i = 0; i < sim.wakeOrnaments.length; i++) {
      const wo = sim.wakeOrnaments[i];
      if (!wo.active) {
        wo.active = true;
        wo.kind = kind;
        wo.x = x;
        wo.y = y;
        wo.vx = vx;
        wo.vy = vy;
        wo.size = size;
        wo.age = 0;
        wo.life = life;
        wo.phase = Math.random() * Math.PI * 2;
        wo.color = color;
        wo.rgb = rgb;
        return;
      }
    }
  };

  const spawnCallout = (
    sim: SimulationState,
    x: number,
    y: number,
    text: string,
    color: string,
  ) => {
    for (let i = 0; i < sim.callouts.length; i++) {
      const c = sim.callouts[i];
      if (!c.active) {
        c.active = true;
        c.x = x;
        c.y = y;
        c.text = text;
        c.color = color;
        c.age = 0;
        c.life = 1.15;
        return;
      }
    }
  };

  // --- PROCEDURAL RIVER SPAWNING (GUARANTEED NAVIGABLE CORRIDOR) ---
  const populateAhead = useCallback(
    (sim: SimulationState, includeHazards: boolean) => {
      const {width: vw, height: vh} = viewportRef.current;
      const horizonY = sim.worldY + vh + 480;
      const pxPerMeter = getConfig('pixelsPerMeter');

      // 1. Bankside decorative willows, pastel flowers, reeds, shore lights & peaceful water lilies
      while (sim.nextPropWorldY < horizonY) {
        const wy = sim.nextPropWorldY;
        const slice = getRiverAt(wy, vw);
        const zone = getZoneBlend(wy / pxPerMeter);

        const sides: Array<-1 | 1> = [-1, 1];
        for (const side of sides) {
          const bankX = side < 0 ? slice.leftBank : slice.rightBank;

          // Overhanging willow canopy on outer shore
          if (Math.random() < 0.58) {
            sim.props.push({
              id: sim.nextEntityId++,
              kind: 'willow',
              worldY: wy + (Math.random() - 0.5) * 60,
              x: bankX + side * (62 + Math.random() * 88),
              scale: 0.78 + Math.random() * 0.46,
              rotation: Math.random() * Math.PI * 2,
              side,
              phase: Math.random() * Math.PI * 2,
            });
          }

          // Lightweight draping willow bough swaying softly over the bank edge
          if (Math.random() < 0.46) {
            sim.props.push({
              id: sim.nextEntityId++,
              kind: 'willow_bough',
              worldY: wy + (Math.random() - 0.5) * 70,
              x: bankX + side * (16 + Math.random() * 24),
              scale: 0.8 + Math.random() * 0.42,
              rotation: 0,
              side,
              phase: Math.random() * Math.PI * 2,
            });
          }

          // Bankside reed cluster sprite or lightweight swaying reed tuft
          if (Math.random() < 0.52) {
            sim.props.push({
              id: sim.nextEntityId++,
              kind: Math.random() < 0.55 ? 'shore_reed' : 'reed_tuft',
              worldY: wy + (Math.random() - 0.5) * 70,
              x: bankX + side * (14 + Math.random() * 24),
              scale: 0.55 + Math.random() * 0.36,
              rotation: Math.random() * Math.PI * 2,
              side,
              phase: Math.random() * Math.PI * 2,
              variant: Math.floor(Math.random() * 2),
            });
          }

          // Rounded pastel riverbank flower clusters weighted by zone mood
          if (Math.random() < 0.25 + zone.flowerDensity * 0.5) {
            sim.props.push({
              id: sim.nextEntityId++,
              kind: 'flower_cluster',
              worldY: wy + (Math.random() - 0.5) * 80,
              x: bankX + side * (26 + Math.random() * 58),
              scale: 0.75 + Math.random() * 0.45,
              rotation: 0,
              side,
              phase: Math.random() * Math.PI * 2,
              variant: Math.floor(Math.random() * 3),
              tintIndex: Math.floor(Math.random() * 2),
            });
          }

          // Tiny warm ambient riverbank lights nestled among foliage
          if (Math.random() < 0.18 + zone.ambientLightDensity * 0.34) {
            sim.props.push({
              id: sim.nextEntityId++,
              kind: 'shore_light',
              worldY: wy + (Math.random() - 0.5) * 85,
              x: bankX + side * (34 + Math.random() * 76),
              scale: 0.75 + Math.random() * 0.5,
              rotation: 0,
              side,
              phase: Math.random() * Math.PI * 2,
              tintIndex: Math.floor(Math.random() * 2),
            });
          }

          // Peaceful decorative lily pads floating near quieter shorelines
          if (Math.random() < 0.32 + zone.lilyDensity * 0.5) {
            const inwardOffset = 38 + Math.random() * 84;
            sim.props.push({
              id: sim.nextEntityId++,
              kind: 'lily',
              worldY: wy + (Math.random() - 0.5) * 90,
              x: bankX - side * inwardOffset,
              scale: 0.75 + Math.random() * 0.42,
              rotation: Math.random() * Math.PI * 2,
              side,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }

        sim.nextPropWorldY += 155 + Math.random() * 55;
      }

      if (!includeHazards) return;

      // 2. Fair river obstacles with speed-scaled reaction spacing, occasional staggered
      //    left-then-right weaving sequences, and mathematically guaranteed navigable corridor
      const isRelaxed = accessibilityRef.current.gameMode === 'relaxed';
      const spacingScale =
        getConfig('obstacleSpacingScale') * (isRelaxed ? 1.34 : 1.0);
      const minCorridor = Math.max(
        isRelaxed ? 225 : 185,
        getConfig('minCorridorWidthPx') * (isRelaxed ? 1.22 : 1.0),
      );
      const navMargin = 48;
      const baseSpeed = getConfig('baseScrollSpeed') * (isRelaxed ? 0.86 : 1.0);
      const maxSpeed = getConfig('maxScrollSpeed') * (isRelaxed ? 0.8 : 1.0);
      const corridorHalfW = minCorridor * 0.5;

      const pickObstacleKind = (allowDriftwood = true): ObstacleKind => {
        const roll = Math.random();
        if (roll < 0.34) return 'rock';
        if (roll < 0.62) return 'branch';
        if (allowDriftwood && roll < 0.84) return 'driftwood';
        return 'reeds';
      };

      const computeCorridorCenterX = (
        slice: ReturnType<typeof getRiverAt>,
        norm: number,
      ): number => {
        const minCorrCenter = slice.leftBank + navMargin + corridorHalfW;
        const maxCorrCenter = slice.rightBank - navMargin - corridorHalfW;
        const rawCorrCenter =
          slice.centerX +
          norm * Math.max(24, slice.halfWidth - corridorHalfW - navMargin);
        return minCorrCenter <= maxCorrCenter
          ? clamp(rawCorrCenter, minCorrCenter, maxCorrCenter)
          : slice.centerX;
      };

      const tryPlaceObstacle = (
        wy: number,
        slice: ReturnType<typeof getRiverAt>,
        corridorCenterX: number,
        kind: ObstacleKind,
        preferredSide: -1 | 0 | 1,
        placedInWave: Array<{x: number; halfW: number}>,
      ): {x: number; halfW: number} | null => {
        const dims = getObstacleDimensions(kind);
        const halfW = dims.width * 0.5;
        let candidateX = slice.centerX;

        for (let attempt = 0; attempt < 16; attempt++) {
          if (kind === 'reeds') {
            const side: -1 | 1 =
              preferredSide !== 0 && attempt < 8
                ? preferredSide
                : attempt % 2 === 0
                  ? -1
                  : 1;
            candidateX =
              side < 0
                ? slice.leftBank + halfW * 0.6
                : slice.rightBank - halfW * 0.6;
          } else {
            const minX = slice.leftBank + halfW + 28;
            const maxX = slice.rightBank - halfW - 28;
            if (maxX <= minX) break;
            if (preferredSide !== 0 && attempt < 10) {
              const sideSpanMin =
                preferredSide < 0 ? minX : Math.max(minX, corridorCenterX + corridorHalfW + halfW + 8);
              const sideSpanMax =
                preferredSide < 0 ? Math.min(maxX, corridorCenterX - corridorHalfW - halfW - 8) : maxX;
              if (sideSpanMax > sideSpanMin) {
                candidateX =
                  sideSpanMin + Math.random() * (sideSpanMax - sideSpanMin);
              } else {
                candidateX = minX + Math.random() * (maxX - minX);
              }
            } else {
              candidateX = minX + Math.random() * (maxX - minX);
            }
          }

          // Guarantee zero overlap with navigable corridor
          if (Math.abs(candidateX - corridorCenterX) < corridorHalfW + halfW) {
            continue;
          }

          // Guarantee generous spacing from sibling obstacle in same wave
          let overlapsExisting = false;
          for (const p of placedInWave) {
            if (Math.abs(candidateX - p.x) < p.halfW + halfW + 125) {
              overlapsExisting = true;
              break;
            }
          }
          if (overlapsExisting) continue;

          // Guarantee zero overlap with nearby obstacles from recent waves
          for (
            let j = Math.max(0, sim.obstacles.length - 10);
            j < sim.obstacles.length;
            j++
          ) {
            const prevObs = sim.obstacles[j];
            if (
              Math.abs(prevObs.worldY - wy) <
                (prevObs.height + dims.height) * 0.5 + 52 &&
              Math.abs(prevObs.x - candidateX) <
                prevObs.width * 0.5 + halfW + 44
            ) {
              overlapsExisting = true;
              break;
            }
          }

          // Guarantee zero overlap with active Wind Rush currents & leave a clean exit corridor ahead
          if (!overlapsExisting) {
            for (let j = 0; j < sim.windCurrents.length; j++) {
              const wc = sim.windCurrents[j];
              const inWindBand =
                wy >= wc.worldY - wc.length * 0.5 - 95 &&
                wy <= wc.worldY + wc.length * 0.5 + 340;
              if (
                inWindBand &&
                Math.abs(candidateX - wc.x) < halfW + wc.width * 0.5 + 56
              ) {
                overlapsExisting = true;
                break;
              }
            }
          }

          if (!overlapsExisting) {
            sim.obstacles.push({
              id: sim.nextEntityId++,
              kind,
              worldY: wy,
              x: candidateX,
              width: dims.width,
              height: dims.height,
              hitHalfW: dims.hitHalfW,
              hitHalfH: dims.hitHalfH,
              rotation:
                kind === 'rock' || kind === 'reeds'
                  ? (Math.random() - 0.5) * 0.4
                  : (Math.random() - 0.5) * 0.14,
              phase: Math.random() * Math.PI * 2,
              bumped: false,
            });
            return {x: candidateX, halfW};
          }
        }
        return null;
      };

      while (sim.nextObstacleWorldY < horizonY) {
        const wy = sim.nextObstacleWorldY;
        const distM = wy / pxPerMeter;
        const aheadSec = Math.max(0, (wy - sim.worldY) / Math.max(160, baseSpeed));
        const flowProgress = computeFlowProgress(
          sim.runElapsedTime + aheadSec * 0.45,
          distM,
        );
        const cruiseExpected = baseSpeed + (maxSpeed - baseSpeed) * flowProgress;
        const expectedSpeed = Math.max(
          cruiseExpected,
          sim.currentScrollSpeed * 0.94,
        );
        const slice = getRiverAt(wy, vw);

        // Occasional fair staggered 2-beat weaving sequence (left-then-right or right-then-left)
        const weaveChance =
          flowProgress > 0.16
            ? (0.2 + flowProgress * 0.24) * (isRelaxed ? 0.45 : 1.0)
            : 0;
        const spawnStaggeredWeave =
          slice.halfWidth >= 220 && Math.random() < weaveChance;

        if (spawnStaggeredWeave) {
          const firstDir: -1 | 1 =
            sim.safeCorridorNorm >= 0 ? -1 : 1;
          const firstCorridorNorm = clamp(firstDir * (0.42 + Math.random() * 0.12), -0.54, 0.54);
          const secondCorridorNorm = clamp(-firstDir * (0.42 + Math.random() * 0.12), -0.54, 0.54);

          const firstCorrX = computeCorridorCenterX(slice, firstCorridorNorm);
          const placedFirst = tryPlaceObstacle(
            wy,
            slice,
            firstCorrX,
            pickObstacleKind(true),
            (-firstDir as -1 | 1),
            [],
          );

          // Speed-scaled vertical reaction clearance between staggered obstacles
          const staggerGapY = Math.max(
            215,
            expectedSpeed * (0.98 - flowProgress * 0.1) * spacingScale,
          );
          const secondWy = wy + staggerGapY;
          const secondSlice = getRiverAt(secondWy, vw);
          const secondCorrX = computeCorridorCenterX(secondSlice, secondCorridorNorm);
          const placedSecond = tryPlaceObstacle(
            secondWy,
            secondSlice,
            secondCorrX,
            pickObstacleKind(true),
            firstDir,
            [],
          );

          sim.safeCorridorNorm = secondCorridorNorm;
          if (placedFirst && placedSecond) {
            sim.weaveCue = {
              active: true,
              startY: wy - 45,
              endY: secondWy + 55,
              startNorm: firstCorridorNorm,
              endNorm: secondCorridorNorm,
            };
          }

          const recoverySec = (1.36 - flowProgress * 0.26) * spacingScale;
          sim.nextObstacleWorldY =
            secondWy + Math.max(245, expectedSpeed * recoverySec + Math.random() * 45);
          continue;
        }

        // Standard single or wide-river dual wave with smooth corridor continuity
        const deltaCorridor = (Math.random() - 0.5) * 0.62;
        sim.safeCorridorNorm = clamp(
          sim.safeCorridorNorm + deltaCorridor,
          -0.54,
          0.54,
        );
        const corridorCenterX = computeCorridorCenterX(slice, sim.safeCorridorNorm);

        const waveCount =
          !isRelaxed &&
          flowProgress > 0.42 &&
          slice.halfWidth >= 260 &&
          Math.random() < 0.34
            ? 2
            : 1;
        const placedInWave: Array<{x: number; halfW: number}> = [];

        for (let k = 0; k < waveCount; k++) {
          const candidateWy = wy + (k === 1 ? (Math.random() - 0.5) * 48 : 0);
          const waveSlice = k === 0 ? slice : getRiverAt(candidateWy, vw);
          const waveCorrX =
            k === 0
              ? corridorCenterX
              : computeCorridorCenterX(waveSlice, sim.safeCorridorNorm);
          const placed = tryPlaceObstacle(
            candidateWy,
            waveSlice,
            waveCorrX,
            pickObstacleKind(true),
            0,
            placedInWave,
          );
          if (placed) {
            placedInWave.push(placed);
          }
        }

        // Speed-scaled reaction spacing eliminates empty stretches while staying fair
        const beatSec = (1.52 - flowProgress * 0.42) * spacingScale;
        const baseGap = expectedSpeed * beatSec;
        sim.nextObstacleWorldY += Math.max(
          235,
          baseGap + (Math.random() - 0.35) * 58,
        );
      }

      // 3. Frequent, varied Moon Fragment trails: sweeping arcs, S-curve ribbons,
      //    bank-hugging crescents, and obstacle-weaving slaloms
      while (sim.nextFragmentWorldY < horizonY) {
        const arcId = sim.nextArcId++;
        const arcStartY = sim.nextFragmentWorldY;
        const aheadSec = Math.max(0, (arcStartY - sim.worldY) / Math.max(160, baseSpeed));
        const flowProgress = computeFlowProgress(
          sim.runElapsedTime + aheadSec * 0.45,
          arcStartY / pxPerMeter,
        );

        // Pick a lively pattern:
        // 0 = Sweeping River Arc, 1 = S-Curve Ribbon, 2 = Bank-Hugging Crescent, 3 = Slalom Weave
        let pattern = 0;
        const overlapsWeave =
          sim.weaveCue.active &&
          arcStartY <= sim.weaveCue.endY &&
          arcStartY + 340 >= sim.weaveCue.startY;
        if (overlapsWeave) {
          pattern = 3;
        } else {
          const candidates =
            flowProgress < 0.12
              ? [0, 2]
              : flowProgress < 0.35
                ? [0, 1, 2]
                : [0, 1, 2, 3];
          const filtered = candidates.filter((p) => p !== sim.lastTrailPattern);
          const pool = filtered.length > 0 ? filtered : candidates;
          pattern = pool[Math.floor(Math.random() * pool.length)];
        }
        sim.lastTrailPattern = pattern;

        const arcCount =
          pattern === 1 || pattern === 3
            ? 5 + (Math.random() < 0.45 ? 1 : 0)
            : 4 + (Math.random() < 0.55 ? 1 : 0);
        const stepDist = pattern === 3 ? 64 : 62;
        const bankSide: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
        const startNorm = clamp(
          sim.safeCorridorNorm + (Math.random() - 0.5) * 0.34,
          -0.52,
          0.52,
        );
        const endNorm = clamp(
          startNorm + (Math.random() - 0.5) * 0.64,
          -0.52,
          0.52,
        );
        const arcBow = (Math.random() - 0.5) * 0.32;

        for (let i = 0; i < arcCount; i++) {
          const t = arcCount > 1 ? i / (arcCount - 1) : 0.5;
          const wy = arcStartY + i * stepDist;
          const slice = getRiverAt(wy, vw);
          const safeMinX = slice.leftBank + 62;
          const safeMaxX = slice.rightBank - 62;

          let curveNorm = 0;
          if (pattern === 0) {
            // Sweeping river arc
            curveNorm =
              startNorm +
              (endNorm - startNorm) * t +
              Math.sin(t * Math.PI) * arcBow;
          } else if (pattern === 1) {
            // Graceful S-curve ribbon inviting a rhythmic left-right carve
            const sDir = bankSide;
            curveNorm =
              startNorm * 0.35 +
              Math.sin((t - 0.5) * Math.PI * 1.45) * 0.48 * sDir;
          } else if (pattern === 2) {
            // Bank-hugging moonlit crescent arc
            const hugBase = bankSide * 0.52;
            const bowInward = -bankSide * Math.sin(t * Math.PI) * 0.16;
            curveNorm = hugBase + bowInward;
          } else {
            // Obstacle-weaving slalom guiding cleanly through the safe lane
            if (overlapsWeave) {
              const weaveT = clamp(
                (wy - sim.weaveCue.startY) /
                  Math.max(1, sim.weaveCue.endY - sim.weaveCue.startY),
                0,
                1,
              );
              const smoothWeaveT = weaveT * weaveT * (3 - 2 * weaveT);
              curveNorm =
                sim.weaveCue.startNorm +
                (sim.weaveCue.endNorm - sim.weaveCue.startNorm) * smoothWeaveT;
            } else {
              curveNorm =
                startNorm +
                (sim.safeCorridorNorm - startNorm) * t +
                Math.sin(t * Math.PI * 2) * 0.24 * bankSide;
            }
          }

          let fx = clamp(
            slice.centerX +
              clamp(curveNorm, -0.6, 0.6) * Math.max(40, slice.halfWidth - 76),
            safeMinX,
            safeMaxX,
          );

          // Safely route around any nearby obstacle (testing both sides if near bank)
          for (let j = 0; j < sim.obstacles.length; j++) {
            const obs = sim.obstacles[j];
            const vertClearance = obs.height * 0.5 + 48;
            if (Math.abs(obs.worldY - wy) < vertClearance) {
              const dx = fx - obs.x;
              const minSep = obs.width * 0.5 + 54;
              if (Math.abs(dx) < minSep) {
                const preferDir = dx >= 0 ? 1 : -1;
                const candA = clamp(
                  obs.x + preferDir * (minSep + 12),
                  safeMinX,
                  safeMaxX,
                );
                const candB = clamp(
                  obs.x - preferDir * (minSep + 12),
                  safeMinX,
                  safeMaxX,
                );
                if (Math.abs(candA - obs.x) >= minSep - 2) {
                  fx = candA;
                } else if (Math.abs(candB - obs.x) >= minSep - 2) {
                  fx = candB;
                } else {
                  fx = clamp(
                    slice.centerX +
                      sim.safeCorridorNorm * Math.max(24, slice.halfWidth - 95),
                    safeMinX,
                    safeMaxX,
                  );
                }
              }
            }
          }

          sim.fragments.push({
            id: sim.nextEntityId++,
            arcId,
            arcTotal: arcCount,
            worldY: wy,
            x: fx,
            phase: i * 0.55 + Math.random() * 0.4,
            collected: false,
            collectAnim: 0,
          });
        }

        if (overlapsWeave) {
          sim.weaveCue.active = false;
        }

        // Brisker, engaging trail cadence so the river always offers a rewarding line ahead
        const trailGap = 150 + Math.random() * 88 - flowProgress * 18;
        sim.nextFragmentWorldY += arcCount * stepDist + Math.max(125, trailGap);
      }

      // 4. Periodically spawn glowing pastel Wind Rush currents along fair steering lines
      //    (never overlapping obstacles, always leaving a clean navigable exit corridor)
      while (sim.nextWindCurrentWorldY < horizonY) {
        const wy = sim.nextWindCurrentWorldY;
        const slice = getRiverAt(wy, vw);
        const wcWidth = 86;
        const wcLength = 225;
        const safeMinX = slice.leftBank + 86;
        const safeMaxX = slice.rightBank - 86;

        let placedWind = false;
        const preferredOffsets = [
          clamp(sim.safeCorridorNorm * 0.85, -0.45, 0.45),
          0,
          -0.36,
          0.36,
        ];
        for (let attempt = 0; attempt < preferredOffsets.length; attempt++) {
          const norm = preferredOffsets[attempt];
          const wx = clamp(
            slice.centerX + norm * Math.max(36, slice.halfWidth - 96),
            safeMinX,
            safeMaxX,
          );
          let clear = true;
          for (let j = 0; j < sim.obstacles.length; j++) {
            const obs = sim.obstacles[j];
            const inCorridorY =
              obs.worldY >= wy - wcLength * 0.5 - 110 &&
              obs.worldY <= wy + wcLength * 0.5 + 320;
            if (
              inCorridorY &&
              Math.abs(obs.x - wx) < obs.width * 0.5 + wcWidth * 0.5 + 52
            ) {
              clear = false;
              break;
            }
          }
          if (clear) {
            sim.windCurrents.push({
              id: sim.nextEntityId++,
              worldY: wy,
              x: wx,
              width: wcWidth,
              length: wcLength,
              phase: Math.random() * Math.PI * 2,
              activated: false,
              activateAnim: 0,
            });
            placedWind = true;
            break;
          }
        }

        sim.nextWindCurrentWorldY += placedWind
          ? 1520 + Math.random() * 580
          : 440;
      }
    },
    [],
  );

  // Seed scenic title-screen river immediately on first mount
  useEffect(() => {
    populateAhead(simRef.current, false);
  }, [populateAhead]);

  const pumpBannerQueue = useCallback(() => {
    if (bannerActiveRef.current) return;
    const next = bannerQueueRef.current.shift();
    if (!next) return;
    bannerActiveRef.current = true;
    setTopBanner({...next, visible: true});
    const dur = next.durationMs ?? 2900;
    if (zoneBannerTimerRef.current !== null) {
      window.clearTimeout(zoneBannerTimerRef.current);
    }
    zoneBannerTimerRef.current = window.setTimeout(() => {
      setTopBanner((prev) => ({...prev, visible: false}));
      zoneBannerTimerRef.current = window.setTimeout(() => {
        bannerActiveRef.current = false;
        zoneBannerTimerRef.current = null;
        pumpBannerQueue();
      }, 240);
    }, dur);
  }, []);

  const enqueueBanner = useCallback(
    (item: TopBannerItem) => {
      // Avoid flooding the queue with redundant zone banners while rewarding unlocks play
      if (item.accent === 'zone' && bannerQueueRef.current.length >= 2) {
        return;
      }
      bannerQueueRef.current.push(item);
      pumpBannerQueue();
    },
    [pumpBannerQueue],
  );

  /**
   * Commits any newly accrued run deltas (distance, fragments, wind rushes) cleanly
   * into unified JourneyProgression without double-counting, evaluates deduplicated
   * destination/boat/wake/achievement unlocks, and enqueues serene mid-run toasts.
   */
  const syncRunProgression = useCallback(
    (
      sim: SimulationState,
      options: {
        completeJourney?: boolean;
        emitToasts?: boolean;
        finalScore?: number;
      } = {},
    ): JourneyProgression => {
      const {completeJourney = false, emitToasts = true, finalScore} = options;
      const runDist = Math.max(
        0,
        Math.floor(sim.distanceMeters - sim.baseDistanceMeters),
      );
      const deltaDist = Math.max(0, runDist - sim.persistedRunDistance);
      const deltaFrags = Math.max(
        0,
        sim.fragmentsCollected - sim.persistedRunFragments,
      );
      const deltaWinds = Math.max(
        0,
        sim.windRushesThisRun - sim.persistedRunWindRushes,
      );

      const baseProg = journeyProgRef.current;
      const liveLifetimeDistance = baseProg.lifetimeDistance + deltaDist;
      const liveLifetimeFragments = baseProg.lifetimeFragments + deltaFrags;
      const liveLifetimeWindRushes = baseProg.lifetimeWindRushes + deltaWinds;

      const evalRes = evaluateJourneyUnlocks({
        prog: baseProg,
        liveLifetimeDistance,
        liveLifetimeFragments,
        liveLifetimeWindRushes,
        runDistance: runDist,
        runFragments: sim.fragmentsCollected,
        hitCountThisRun: sim.hitCountThisRun,
        journeyCompletedNow: completeJourney,
      });

      const shouldPersist =
        completeJourney ||
        evalRes.changed ||
        deltaDist >= 25 ||
        deltaFrags > 0 ||
        deltaWinds > 0;

      if (!shouldPersist) {
        return baseProg;
      }

      sim.persistedRunDistance += deltaDist;
      sim.persistedRunFragments += deltaFrags;
      sim.persistedRunWindRushes += deltaWinds;

      const scoreNow = finalScore ?? computeRunScore(sim);
      const isRelaxedRun = sim.usedRelaxedMode;
      const updatedProg: JourneyProgression = {
        ...evalRes.nextProg,
        lifetimeDistance: liveLifetimeDistance,
        lifetimeFragments: liveLifetimeFragments,
        lifetimeWindRushes: liveLifetimeWindRushes,
        journeysCompleted:
          evalRes.nextProg.journeysCompleted + (completeJourney ? 1 : 0),
        // Standard Mode records stay strictly separate from Relaxed Mode records!
        bestScore:
          completeJourney && !isRelaxedRun
            ? Math.max(evalRes.nextProg.bestScore, scoreNow)
            : evalRes.nextProg.bestScore,
        bestDistance:
          completeJourney && !isRelaxedRun
            ? Math.max(evalRes.nextProg.bestDistance, runDist)
            : evalRes.nextProg.bestDistance,
        bestFragments: completeJourney
          ? Math.max(evalRes.nextProg.bestFragments, sim.fragmentsCollected)
          : evalRes.nextProg.bestFragments,
        bestStreak: completeJourney
          ? Math.max(evalRes.nextProg.bestStreak, sim.bestStreak)
          : evalRes.nextProg.bestStreak,
        bestRelaxedScore:
          completeJourney && isRelaxedRun
            ? Math.max(evalRes.nextProg.bestRelaxedScore, scoreNow)
            : evalRes.nextProg.bestRelaxedScore,
        bestRelaxedDistance:
          completeJourney && isRelaxedRun
            ? Math.max(evalRes.nextProg.bestRelaxedDistance, runDist)
            : evalRes.nextProg.bestRelaxedDistance,
      };

      journeyProgRef.current = updatedProg;
      saveJourneyProgression(updatedProg);
      setJourneyProg(updatedProg);

      // Record deduplicated newly earned items for the post-run summary
      for (const destId of evalRes.newDestinations) {
        if (!sim.newlyEarnedThisRun.destinations.includes(destId)) {
          sim.newlyEarnedThisRun.destinations.push(destId);
        }
        if (emitToasts) {
          const def = getDestinationById(destId);
          if (def) {
            moonboatAudio.playDiscoveryChime();
            enqueueBanner({
              eyebrow: 'Destination Discovered',
              title: def.name,
              subtitle: def.tagline,
              accent: 'destination',
              destinationId: destId,
              durationMs: 3400,
            });
          }
        }
      }

      for (const boatId of evalRes.newBoats) {
        if (!sim.newlyEarnedThisRun.boats.includes(boatId)) {
          sim.newlyEarnedThisRun.boats.push(boatId);
        }
        if (emitToasts) {
          const def = getBoatDesignById(boatId);
          moonboatAudio.playMilestoneChime(false);
          enqueueBanner({
            eyebrow: 'Boat Available to Unlock',
            title: def.name,
            subtitle: 'Visit Paper Boat Collection on the Title Screen',
            accent: 'cosmetic',
            durationMs: 2900,
          });
        }
      }

      for (const wakeId of evalRes.newWakes) {
        if (!sim.newlyEarnedThisRun.wakes.includes(wakeId)) {
          sim.newlyEarnedThisRun.wakes.push(wakeId);
        }
        if (emitToasts) {
          const def = getWakeEffectById(wakeId);
          moonboatAudio.playMilestoneChime(false);
          enqueueBanner({
            eyebrow: 'Trail Available to Unlock',
            title: def.name,
            subtitle: 'Visit Paper Boat Collection on the Title Screen',
            accent: 'cosmetic',
            durationMs: 2800,
          });
        }
      }

      for (const achId of evalRes.newAchievements) {
        if (!sim.newlyEarnedThisRun.achievements.includes(achId)) {
          sim.newlyEarnedThisRun.achievements.push(achId);
        }
        if (emitToasts) {
          const def = getAchievementById(achId);
          if (def) {
            moonboatAudio.playMilestoneChime(false);
            enqueueBanner({
              eyebrow: 'Achievement Earned',
              title: def.title,
              subtitle: def.description,
              accent: 'achievement',
              achievementId: achId,
              durationMs: 3000,
            });
          }
        }
      }

      return updatedProg;
    },
    [enqueueBanner],
  );

  // --- CENTRALIZED RUN START & RESET ---
  const clearAllUiTimers = useCallback(() => {
    bannerQueueRef.current = [];
    bannerActiveRef.current = false;
    if (zoneBannerTimerRef.current !== null) {
      window.clearTimeout(zoneBannerTimerRef.current);
      zoneBannerTimerRef.current = null;
    }
    if (launchFadeTimerRef.current !== null) {
      window.clearTimeout(launchFadeTimerRef.current);
      launchFadeTimerRef.current = null;
    }
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
    if (newBestChimeTimerRef.current !== null) {
      window.clearTimeout(newBestChimeTimerRef.current);
      newBestChimeTimerRef.current = null;
    }
  }, []);

  const clearTransientInputs = useCallback(() => {
    touchRef.current.dragActive = false;
    touchRef.current.dragPointerId = null;
    touchRef.current.hasDragged = false;
  }, []);

  const startRun = useCallback(
    (level: number, score: number) => {
      // Preserve any mid-run lifetime distance/fragments before restarting cleanly
      if (gameStateRef.current.status === 'PLAYING') {
        syncRunProgression(simRef.current, {
          completeJourney: false,
          emitToasts: false,
        });
      }

      clearAllUiTimers();
      clearTransientInputs();

      const safeLevel = Math.max(1, level);
      levelStartScoreRef.current = score;
      prevLevelRef.current = safeLevel;
      runWonRef.current = false;

      const freshSim = createSimState(safeLevel, score);
      populateAhead(freshSim, true);
      simRef.current = freshSim;

      setIsGameMenuOpen(false);
      setIsSettingsOpen(false);
      setIsHowToPlayOpen(false);
      setIsJournalOpen(false);
      setIsBoatsOpen(false);
      setIsNewBest(false);
      setRunNewlyEarned(createEmptyRunNewlyEarned());
      setRunEndDeltas({distanceAdded: 0, fragmentsAdded: 0});
      setShareFeedback(null);
      setLaunchBadgeText('Drift softly...');

      const startZone = getZoneBlend(freshSim.distanceMeters).currentZone;
      setTopBanner({
        title: startZone.name,
        subtitle: startZone.subtitle,
        accent: 'zone',
        visible: false,
      });

      setHud({
        score,
        distance: Math.floor(freshSim.distanceMeters),
        fragments: 0,
        streak: 0,
        bestStreak: 0,
        streakMultiplier: 1,
        bestStreakMultiplier: 1,
        sparks: freshSim.sparks,
        maxSparks: freshSim.maxSparks,
        zoneName: startZone.name,
        restoreProgress: 0,
        restoreTarget: getConfig('fragmentsForSparkRestore'),
        windRushActive: false,
        windRushStrength: 0,
        runMode: freshSim.usedRelaxedMode ? 'relaxed' : 'standard',
      });

      setGameState({
        status: 'PLAYING',
        level: safeLevel,
        score,
        lives: freshSim.sparks,
      });

      if (audioUnlockedRef.current) {
        moonboatAudio.playJourneyStart();
      }
      if (sdk) {
        sdk.startGame();
      }
    },
    [
      clearAllUiTimers,
      clearTransientInputs,
      createSimState,
      populateAhead,
      sdk,
      syncRunProgression,
    ],
  );

  // Clean return to serene Title Screen (zero leftover obstacles, particles, or 0-spark boat)
  const resetToTitle = useCallback(() => {
    if (gameStateRef.current.status === 'PLAYING') {
      syncRunProgression(simRef.current, {
        completeJourney: false,
        emitToasts: false,
      });
    }

    clearAllUiTimers();
    clearTransientInputs();

    const resumeLevel =
      persistenceEnabled && !runWonRef.current
        ? Math.max(1, gameStateRef.current.level)
        : 1;
    const resumeScore =
      persistenceEnabled && !runWonRef.current
        ? Math.max(0, levelStartScoreRef.current)
        : 0;

    const freshPreview = createSimState(resumeLevel, resumeScore);
    populateAhead(freshPreview, false);
    simRef.current = freshPreview;

    const previewZone = getZoneBlend(freshPreview.distanceMeters).currentZone;
    setIsGameMenuOpen(false);
    setIsSettingsOpen(false);
    setIsHowToPlayOpen(false);
    setIsJournalOpen(false);
    setIsBoatsOpen(false);
    setLaunchBadgeText(null);
    setShareFeedback(null);
    setIsNewBest(false);
    setRunNewlyEarned(createEmptyRunNewlyEarned());
    setRunEndDeltas({distanceAdded: 0, fragmentsAdded: 0});
    setTopBanner({
      title: previewZone.name,
      subtitle: previewZone.subtitle,
      accent: 'zone',
      visible: false,
    });
    setHud({
      score: resumeScore,
      distance: Math.floor(freshPreview.distanceMeters),
      fragments: 0,
      streak: 0,
      bestStreak: 0,
      streakMultiplier: 1,
      bestStreakMultiplier: 1,
      sparks: freshPreview.sparks,
      maxSparks: freshPreview.maxSparks,
      zoneName: previewZone.name,
      restoreProgress: 0,
      restoreTarget: getConfig('fragmentsForSparkRestore'),
      windRushActive: false,
      windRushStrength: 0,
      runMode: accessibilityRef.current.gameMode,
    });
    setGameState({
      status: 'START',
      level: resumeLevel,
      score: resumeScore,
      lives: freshPreview.sparks,
    });
  }, [
    clearAllUiTimers,
    clearTransientInputs,
    createSimState,
    persistenceEnabled,
    populateAhead,
    syncRunProgression,
  ]);

  // START, TRY AGAIN, and onAutoStart
  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  // Fresh run from Zone 1
  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  // --- PLAYGROUND SDK LIFECYCLE REPORTING ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  // Keyboard shortcuts for P (pause) and M (quick audio mute toggle)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === 'p') {
        unlockAudio();
        if (isHowToPlayOpenRef.current) {
          setIsHowToPlayOpen(false);
          moonboatAudio.playUiTap();
        } else if (
          isSettingsOpenRef.current ||
          isBoatsOpenRef.current ||
          isJournalOpenRef.current
        ) {
          return;
        } else if (gameStateRef.current.status === 'PLAYING') {
          setIsGameMenuOpen((prev) => !prev);
          moonboatAudio.playUiTap();
        }
      } else if (key === 'm') {
        unlockAudio();
        const shouldMuteAll = !musicMutedRef.current || !sfxMutedRef.current;
        musicMutedRef.current = shouldMuteAll;
        sfxMutedRef.current = shouldMuteAll;
        moonboatAudio.setMusicMuted(shouldMuteAll);
        moonboatAudio.setSfxMuted(shouldMuteAll);
        gameAudio.setMuted(shouldMuteAll);
        saveAudioPrefs({musicMuted: shouldMuteAll, sfxMuted: shouldMuteAll});
        setMusicMuted(shouldMuteAll);
        setSfxMuted(shouldMuteAll);
        if (!shouldMuteAll) {
          moonboatAudio.playUiTap();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [unlockAudio]);

  // --- DIRECT CANVAS DRAG STEERING (TOUCH + MOUSE) ---
  const toCanvasLogicalX = useCallback(
    (clientX: number, canvas: HTMLCanvasElement): number => {
      const vw = viewportRef.current.width;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return vw * 0.5;
      return ((clientX - rect.left) / rect.width) * vw;
    },
    [],
  );

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      unlockAudio();
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isGameMenuOpenRef.current ||
        isSettingsOpenRef.current ||
        isHowToPlayOpenRef.current ||
        isJournalOpenRef.current ||
        isBoatsOpenRef.current
      ) {
        return;
      }
      // When touch Left/Right button mode is active, keep canvas touch non-conflicting
      // while desktop mouse drag continues working seamlessly.
      if (
        (e.pointerType === 'touch' || e.pointerType === 'pen') &&
        accessibilityRef.current.touchControlMode === 'buttons'
      ) {
        return;
      }
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.isConnected) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore stale pointerId capture errors
        }
      }
      const lx = toCanvasLogicalX(e.clientX, canvas);
      const t = touchRef.current;
      t.dragActive = true;
      t.dragPointerId = e.pointerId;
      t.dragStartX = lx;
      t.dragCurrentX = lx;
      t.boatStartX = simRef.current.boatX;
      t.hasDragged = false;
    },
    [toCanvasLogicalX, unlockAudio],
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const t = touchRef.current;
      if (!t.dragActive || e.pointerId !== t.dragPointerId) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const lx = toCanvasLogicalX(e.clientX, canvas);
      t.dragCurrentX = lx;
      if (!t.hasDragged && Math.abs(lx - t.dragStartX) >= 4) {
        t.hasDragged = true;
      }
    },
    [toCanvasLogicalX],
  );

  const releaseCanvasDrag = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const t = touchRef.current;
      if (e.pointerId !== t.dragPointerId) return;
      const canvas = canvasRef.current;
      if (canvas) {
        try {
          if (canvas.hasPointerCapture(e.pointerId)) {
            canvas.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore capture release errors
        }
      }
      t.dragActive = false;
      t.dragPointerId = null;
      t.hasDragged = false;
    },
    [],
  );

  // --- SIMULATION STEP (FIXED DELTA-TIME) ---
  const update = (rawDt: number) => {
    const dt = Math.min(Math.max(0, rawDt), 0.05);
    const sim = simRef.current;
    const status = gameStateRef.current.status;
    const {width: vw, height: vh, boatAnchorY} = viewportRef.current;

    // Pause active simulation cleanly when a pause/menu overlay is open;
    // keep live river preview flowing on START screen so Boats & Wakes updates live!
    if (
      status === 'PAUSED' ||
      (status === 'PLAYING' &&
        (isGameMenuOpenRef.current ||
          isSettingsOpenRef.current ||
          isHowToPlayOpenRef.current ||
          isJournalOpenRef.current ||
          isBoatsOpenRef.current))
    ) {
      return;
    }

    const acc = accessibilityRef.current;
    const reducedMotion = acc.reducedMotion;
    const ambientMotionScale = reducedMotion ? 0.42 : 1.0;

    sim.time += dt;
    sim.boatBobPhase += dt * (reducedMotion ? 1.1 : 2.5);
    sim.lanternBloom = Math.max(0, sim.lanternBloom - dt * 1.45);
    sim.celebrationRingTimer = Math.max(0, sim.celebrationRingTimer - dt);
    sim.impactNudgeTimer = Math.max(0, sim.impactNudgeTimer - dt);
    sim.bankRippleAlpha = Math.max(0, sim.bankRippleAlpha - dt * 2.1);

    // Ambient particle motion runs gently in both Title Screen preview and active journey
    const updateAmbientPools = (scrollSpd: number, flowCue: number) => {
      const motionBoost = (1 + flowCue * 0.38) * ambientMotionScale;
      for (let i = 0; i < sim.fireflies.length; i++) {
        const ff = sim.fireflies[i];
        ff.x +=
          (ff.vx + Math.sin(sim.time * 1.35 + ff.phase) * 14) *
          ambientMotionScale *
          dt;
        ff.y += (ff.vy * motionBoost + scrollSpd * 0.34 * ambientMotionScale) * dt;
        if (ff.y > vh + 30) {
          ff.y = -24;
          ff.x = Math.random() * vw;
        }
        if (ff.x < -30) ff.x = vw + 24;
        if (ff.x > vw + 30) ff.x = -24;
      }

      for (let i = 0; i < sim.petals.length; i++) {
        const pt = sim.petals[i];
        pt.x +=
          (pt.vx + Math.sin(sim.time * 1.2 + i) * 13) *
          ambientMotionScale *
          dt;
        pt.y += (pt.vy * motionBoost + scrollSpd * 0.52 * ambientMotionScale) * dt;
        pt.rot += pt.vrot * (1 + flowCue * 0.25) * ambientMotionScale * dt;
        if (pt.y > vh + 25) {
          pt.y = -20;
          pt.x = Math.random() * vw;
        }
        if (pt.x < -30) pt.x = vw + 25;
      }

      for (let i = 0; i < sim.mists.length; i++) {
        const m = sim.mists[i];
        m.x += m.vx * ambientMotionScale * dt;
        m.y += scrollSpd * 0.14 * ambientMotionScale * dt;
        if (m.x > vw + m.rx) m.x = -m.rx;
        if (m.y > vh + m.ry) m.y = -m.ry;
      }

      for (let i = 0; i < sim.currentStreaks.length; i++) {
        const cs = sim.currentStreaks[i];
        cs.y += scrollSpd * cs.speedScale * (1.02 + flowCue * 0.14) * dt;
        if (cs.y > vh + 90) {
          cs.y = -85 - Math.random() * 55;
          cs.laneNorm = (Math.random() - 0.5) * 1.48;
          cs.phase = Math.random() * Math.PI * 2;
        }
      }

      for (let i = 0; i < sim.wakes.length; i++) {
        const w = sim.wakes[i];
        if (!w.active) continue;
        w.age += dt;
        w.x += w.vx * dt;
        w.y += (w.vy + scrollSpd) * dt;
        if (w.age >= w.life) w.active = false;
      }

      for (let i = 0; i < sim.wakeOrnaments.length; i++) {
        const wo = sim.wakeOrnaments[i];
        if (!wo.active) continue;
        wo.age += dt;
        const sway =
          wo.kind === 'firefly'
            ? Math.sin(sim.time * 4.5 + wo.phase) * 26
            : wo.kind === 'stardust'
              ? Math.sin(sim.time * 3.0 + wo.phase) * 10
              : 0;
        wo.x += (wo.vx + sway) * dt;
        wo.y += (wo.vy + scrollSpd * (wo.kind === 'wind_rush' ? 1.45 : 0.92)) * dt;
        if (wo.age >= wo.life) wo.active = false;
      }

      for (let i = 0; i < sim.sparkles.length; i++) {
        const sp = sim.sparkles[i];
        if (!sp.active) continue;
        sp.age += dt;
        sp.x += sp.vx * dt;
        sp.y += (sp.vy + scrollSpd * 0.35) * dt;
        sp.vx *= Math.exp(-2.8 * dt);
        sp.vy *= Math.exp(-2.8 * dt);
        if (sp.age >= sp.life) sp.active = false;
      }

      for (let i = 0; i < sim.callouts.length; i++) {
        const c = sim.callouts[i];
        if (!c.active) continue;
        c.age += dt;
        c.y -= 34 * dt;
        if (c.age >= c.life) c.active = false;
      }
    };

    // Animated serene Title Screen & Game Over river drift preview
    if (status !== 'PLAYING') {
      const previewSpeed = status === 'START' ? 96 : 42;
      sim.currentScrollSpeed = previewSpeed;
      sim.speedRatio = status === 'START' ? 0.16 : 0.05;
      sim.worldY += previewSpeed * dt;
      const slice = getRiverAt(sim.worldY, vw);
      const targetX =
        slice.centerX +
        Math.sin(sim.time * 0.55) * Math.min(48, slice.halfWidth * 0.25);
      const prevX = sim.boatX;
      sim.boatX = approach(sim.boatX, targetX, 2.2, dt);
      sim.boatVx = (sim.boatX - prevX) / Math.max(0.001, dt);
      sim.boatTilt = approach(
        sim.boatTilt,
        clamp(sim.boatVx / 320, -0.18, 0.18),
        6,
        dt,
      );

      sim.wakeSpawnTimer += dt;
      if (sim.wakeSpawnTimer >= 0.145) {
        sim.wakeSpawnTimer = 0;
        spawnWake(
          sim,
          sim.boatX,
          boatAnchorY + 42,
          -sim.boatVx * 0.12,
          12,
          7,
          28,
          0.95,
          0.26,
        );
      }

      // Live cosmetic wake preview on Title Screen river!
      const previewWakeId = journeyProgRef.current.selectedWakeId;
      if (previewWakeId !== 'water_wake') {
        sim.wakeOrnamentTimer += dt;
        const pInterval =
          previewWakeId === 'golden_stardust_wake' ? 0.085 : 0.13;
        if (sim.wakeOrnamentTimer >= pInterval) {
          sim.wakeOrnamentTimer = 0;
          const side = Math.random() < 0.5 ? -1 : 1;
          const ox = sim.boatX + side * (8 + Math.random() * 14);
          const oy = boatAnchorY + 38 + Math.random() * 12;
          if (previewWakeId === 'sparkle_wake') {
            spawnWakeOrnament(
              sim,
              'sparkle',
              ox,
              oy,
              side * (10 + Math.random() * 14),
              12,
              2.2 + Math.random() * 1.4,
              0.75,
              Math.random() < 0.55 ? THEME.moonGold : THEME.softIvory,
              '242, 214, 143',
            );
          } else if (previewWakeId === 'firefly_wake') {
            const blush = Math.random() < 0.35;
            spawnWakeOrnament(
              sim,
              'firefly',
              ox,
              oy,
              side * (8 + Math.random() * 14),
              6,
              2.0 + Math.random() * 1.1,
              1.15,
              blush ? THEME.blushPink : THEME.moonGold,
              blush ? '235, 192, 209' : '242, 214, 143',
            );
          } else if (previewWakeId === 'golden_stardust_wake') {
            const blush = Math.random() < 0.4;
            spawnWakeOrnament(
              sim,
              'stardust',
              ox,
              oy,
              side * (12 + Math.random() * 16),
              16,
              2.3 + Math.random() * 1.5,
              0.92,
              blush ? THEME.blushPink : THEME.moonGold,
              blush ? '235, 192, 209' : '242, 214, 143',
            );
          }
        }
      }

      populateAhead(sim, false);
      const cullY = sim.worldY - vh * 0.65;
      if (sim.props.length > 0 && sim.props[0].worldY < cullY) {
        sim.props = sim.props.filter((p) => p.worldY > cullY);
      }
      if (sim.props.length > 220) {
        sim.props.splice(0, sim.props.length - 220);
      }
      const previewZone = getZoneBlend(sim.distanceMeters);
      moonboatAudio.updateContinuous(
        {
          zoneIndex: previewZone.zoneIndex,
          nextZoneIndex: previewZone.nextZoneIndex,
          transitionBlend: previewZone.transitionBlend,
        },
        sim.boatVx,
        getConfig('boatMaxLateralSpeed'),
        previewSpeed,
        getConfig('baseScrollSpeed'),
        getConfig('maxScrollSpeed'),
      );
      updateAmbientPools(previewSpeed, sim.speedRatio);
      return;
    }

    // =========================================================================
    // ACTIVE GAMEPLAY UPDATE
    // =========================================================================
    const pxPerMeter = getConfig('pixelsPerMeter');
    const assistActive = assistOnRef.current;
    const usingTouch = touchRef.current.usingTouch;
    const isRelaxed = acc.gameMode === 'relaxed';
    if (isRelaxed && !sim.usedRelaxedMode) {
      sim.usedRelaxedMode = true;
      sim.initialRunBestScore = journeyProgRef.current.bestRelaxedScore;
    }
    const sens = getSteeringSensitivityMultipliers(acc.steeringSensitivity);

    // 1. Gather horizontal steering from Keyboard + Gamepad + Touch Buttons / Direct Canvas Drag
    const input = inputRef.current;
    let kbSteer = (input.actions.right ? 1 : 0) - (input.actions.left ? 1 : 0);

    // Poll Gamepad smoothly if connected
    let gpSteer = 0;
    try {
      const pads = navigator.getGamepads?.();
      if (pads) {
        for (let i = 0; i < pads.length; i++) {
          const pad = pads[i];
          if (!pad || !pad.connected) continue;
          const axisX = pad.axes[0] ?? 0;
          if (Math.abs(axisX) > 0.15) {
            gpSteer = clamp(axisX, -1, 1);
            break;
          }
          const dpadRight = pad.buttons[15]?.pressed ? 1 : 0;
          const dpadLeft = pad.buttons[14]?.pressed ? 1 : 0;
          if (dpadRight !== dpadLeft) {
            gpSteer = dpadRight - dpadLeft;
            break;
          }
        }
      }
    } catch {
      // Ignore gamepad permissions in restricted frames
    }

    const riverAtBoat = getRiverAt(sim.worldY, vw);
    const navMargin = 46;
    const navLeft = riverAtBoat.leftBank + navMargin;
    const navRight = riverAtBoat.rightBank - navMargin;

    let dragSteer = 0;
    const t = touchRef.current;
    const touchBtnSteer =
      (t.held.steerRight ? 1 : 0) - (t.held.steerLeft ? 1 : 0);
    if (t.dragActive) {
      if (t.hasDragged) {
        const gain = getConfig('dragGainMultiplier') * sens.dragGain;
        const rawTargetX = t.boatStartX + (t.dragCurrentX - t.dragStartX) * gain;
        const clampedTargetX = clamp(rawTargetX, navLeft, navRight);
        // Re-anchor drag origin at banks so reversing direction responds instantly
        if (rawTargetX !== clampedTargetX) {
          t.boatStartX = clampedTargetX;
          t.dragStartX = t.dragCurrentX;
        }
        const err = clampedTargetX - sim.boatX;
        dragSteer = clamp(err / 64, -1, 1);
      } else {
        // Gentle touch-hold left/right fallback
        const offset = t.dragCurrentX - sim.boatX;
        if (Math.abs(offset) > 12) {
          dragSteer = Math.sign(offset) * clamp(Math.abs(offset) / 115, 0.5, 0.95);
        }
      }
    }

    let rawSteer = 0;
    if (kbSteer !== 0) {
      rawSteer = kbSteer;
    } else if (gpSteer !== 0) {
      rawSteer = shapeAxis(
        gpSteer,
        getConfig('touchDeadZone'),
        getConfig('touchSteerExpo'),
      );
    } else if (touchBtnSteer !== 0) {
      rawSteer = touchBtnSteer;
    } else if (t.dragActive) {
      rawSteer = shapeAxis(
        dragSteer,
        getConfig('touchDeadZone'),
        getConfig('touchSteerExpo'),
      );
    }

    // Launch grace beat: serene smooth ease-in, releasing early once player steers after 0.45s
    if (sim.launchTimer > 0) {
      sim.launchElapsed += dt;
      sim.launchTimer = Math.max(0, sim.launchTimer - dt);
      if (sim.launchElapsed >= 0.45 && Math.abs(rawSteer) > 0.15) {
        sim.launchTimer = 0;
      }
      if (sim.launchTimer <= 0) {
        setLaunchBadgeText('Drift!');
        if (launchFadeTimerRef.current !== null) {
          window.clearTimeout(launchFadeTimerRef.current);
        }
        launchFadeTimerRef.current = window.setTimeout(() => {
          setLaunchBadgeText(null);
          launchFadeTimerRef.current = null;
        }, 550);
      }
    }

    // 2. Agile-yet-fluid inertial horizontal steering physics (one unified path)
    const reversingDirection =
      Math.abs(rawSteer) > 0.05 &&
      (rawSteer * sim.boatVx < -18 || rawSteer * sim.steerSmoothed < -0.05);
    const steerRate =
      (Math.abs(rawSteer) < 0.01
        ? getConfig('steerReturnRate')
        : reversingDirection
          ? getConfig('steerRate') * 1.45
          : getConfig('steerRate')) * sens.steerRate;
    sim.steerSmoothed = approach(sim.steerSmoothed, rawSteer, steerRate, dt);

    const maxLatSpeed = getConfig('boatMaxLateralSpeed') * sens.maxSpeed;
    const windSteerCrisp = 1 + sim.windRushStrength * 0.08;
    const latAccel =
      getConfig('boatLateralAccel') *
      sens.accel *
      (reversingDirection ? 1.32 : 1.0) *
      windSteerCrisp;
    const waterDamping = getConfig('boatWaterDamping');

    sim.boatVx += sim.steerSmoothed * latAccel * dt;
    sim.boatVx *= Math.exp(-waterDamping * dt);
    sim.boatVx = clamp(sim.boatVx, -maxLatSpeed, maxLatSpeed);

    // Ergonomic touch-only bank curve cushion (OFF on keyboard/mouse)
    if (usingTouch) {
      const bankAssist = getConfig('touchBankAssistBlend');
      const distFromCenter = sim.boatX - riverAtBoat.centerX;
      const edgeNorm = Math.abs(distFromCenter) / Math.max(1, riverAtBoat.halfWidth);
      if (edgeNorm > 0.72) {
        const inward = -Math.sign(distFromCenter);
        sim.boatVx += inward * maxLatSpeed * bankAssist * (edgeNorm - 0.72) * 3.5 * dt;
      }
    }

    sim.boatX += sim.boatVx * dt;

    // Soft organic riverbank deflection + shoreline ripple shimmer (never hard-locks or harms!)
    if (sim.boatX < navLeft) {
      const penetration = navLeft - sim.boatX;
      sim.boatX = navLeft;
      sim.boatVx = Math.max(sim.boatVx * -0.25, 42 + penetration * 2);
      sim.bankRippleAlpha = 0.85;
      sim.bankRippleSide = -1;
    } else if (sim.boatX > navRight) {
      const penetration = sim.boatX - navRight;
      sim.boatX = navRight;
      sim.boatVx = Math.min(sim.boatVx * -0.25, -42 - penetration * 2);
      sim.bankRippleAlpha = 0.85;
      sim.bankRippleSide = 1;
    } else if (sim.boatX < navLeft + 26) {
      sim.bankRippleAlpha = Math.max(sim.bankRippleAlpha, 0.45);
      sim.bankRippleSide = -1;
    } else if (sim.boatX > navRight - 26) {
      sim.bankRippleAlpha = Math.max(sim.bankRippleAlpha, 0.45);
      sim.bankRippleSide = 1;
    }

    // Subtle banking lean into turns
    const maxTilt = getConfig('boatMaxTiltRad');
    const targetTilt = clamp((sim.boatVx / maxLatSpeed) * maxTilt, -maxTilt, maxTilt);
    sim.boatTilt = approach(sim.boatTilt, targetTilt, 12.5, dt);

    // 3. Smooth Sprint 6 forward river drift speed + temporary Wind Rush boost
    if (sim.launchTimer <= 0) {
      sim.runElapsedTime += dt;
    } else {
      sim.runElapsedTime += dt * 0.25;
    }
    const targetLaunchBlend = sim.launchTimer > 0 ? 0.46 : 1.0;
    sim.launchSpeedBlend = approach(sim.launchSpeedBlend, targetLaunchBlend, 3.8, dt);

    // Smooth Wind Rush envelope (ease-in 0.35s, hold, ease-out 0.65s)
    if (sim.windRushTimer > 0) {
      sim.windRushTimer = Math.max(0, sim.windRushTimer - dt);
      const elapsedWind = sim.windRushDuration - sim.windRushTimer;
      const easeIn = clamp(elapsedWind / 0.35, 0, 1);
      const easeOut = clamp(sim.windRushTimer / 0.65, 0, 1);
      const rawEnv = Math.min(easeIn, easeOut);
      sim.windRushStrength = rawEnv * rawEnv * (3 - 2 * rawEnv);
    } else {
      sim.windRushStrength = approach(sim.windRushStrength, 0, 10, dt);
      if (sim.windRushStrength < 0.004) sim.windRushStrength = 0;
    }
    sim.windLiftOffset = approach(
      sim.windLiftOffset,
      -12 * sim.windRushStrength,
      8.5,
      dt,
    );

    const baseSpeed = getConfig('baseScrollSpeed') * (isRelaxed ? 0.86 : 1.0);
    const maxSpeed = getConfig('maxScrollSpeed') * (isRelaxed ? 0.8 : 1.0);
    const flowProgress = isRelaxed
      ? computeFlowProgress(
          sim.runElapsedTime * 0.56,
          sim.distanceMeters * 0.65,
        )
      : computeFlowProgress(sim.runElapsedTime, sim.distanceMeters);
    // Preserve Sprint 6 cruise speed curve & cap exactly in Standard Mode;
    // Relaxed Mode gently slows progression & cruise ceiling.
    let targetScrollSpeed = baseSpeed + (maxSpeed - baseSpeed) * flowProgress;
    if (assistActive) {
      targetScrollSpeed *= 0.88;
    }
    targetScrollSpeed *= sim.launchSpeedBlend;
    targetScrollSpeed *=
      1 + sim.windRushStrength * (WIND_RUSH_SPEED_MULTIPLIER - 1);

    const scrollSpeed = approach(sim.currentScrollSpeed, targetScrollSpeed, 6.5, dt);
    sim.currentScrollSpeed = scrollSpeed;
    const speedSpan = Math.max(1, maxSpeed - baseSpeed * 0.72);
    sim.speedRatio = clamp((scrollSpeed - baseSpeed * 0.72) / speedSpan, 0, 1);

    sim.worldY += scrollSpeed * dt;
    sim.distanceMeters = sim.worldY / pxPerMeter;

    // 4. Invulnerability countdown
    if (sim.invulnTimer > 0) {
      sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
    }

    // 5. Spawn trailing twin water wake ripples + cosmetic wake ornaments + Wind Rush particles
    sim.wakeSpawnTimer += dt;
    const wakeInterval =
      Math.max(
        0.052,
        0.092 - sim.speedRatio * 0.024 - sim.windRushStrength * 0.02,
      ) * (reducedMotion ? 1.65 : 1.0);
    if (sim.wakeSpawnTimer >= wakeInterval) {
      sim.wakeSpawnTimer = 0;
      const sternY = boatAnchorY + 42 + sim.windLiftOffset;
      const lateralPush = 26 + sim.speedRatio * 10 + sim.windRushStrength * 9;
      const wakeMaxR = 25 + sim.speedRatio * 7 + sim.windRushStrength * 8;
      const wakeAlpha = 0.28 + sim.speedRatio * 0.1 + sim.windRushStrength * 0.12;
      const wakeTint =
        sim.windRushStrength > 0.2
          ? '242, 214, 143'
          : journeyProgRef.current.selectedWakeId === 'golden_stardust_wake'
            ? '242, 214, 143'
            : '248, 243, 234';
      spawnWake(
        sim,
        sim.boatX - 8,
        sternY,
        -lateralPush - sim.boatVx * 0.13,
        14,
        5,
        wakeMaxR,
        0.82,
        wakeAlpha,
        wakeTint,
      );
      spawnWake(
        sim,
        sim.boatX + 8,
        sternY,
        lateralPush - sim.boatVx * 0.13,
        14,
        5,
        wakeMaxR,
        0.82,
        wakeAlpha,
        wakeTint,
      );
    }

    // Cosmetic Wake Effects (Sparkle / Firefly / Golden Stardust)
    const activeWakeId = journeyProgRef.current.selectedWakeId;
    if (activeWakeId !== 'water_wake') {
      sim.wakeOrnamentTimer += dt;
      const ornamentInterval =
        (activeWakeId === 'golden_stardust_wake'
          ? 0.058
          : activeWakeId === 'sparkle_wake'
            ? 0.082
            : 0.11) * (reducedMotion ? 1.8 : 1.0);
      if (sim.wakeOrnamentTimer >= ornamentInterval) {
        sim.wakeOrnamentTimer = 0;
        const side = Math.random() < 0.5 ? -1 : 1;
        const ox = sim.boatX + side * (8 + Math.random() * 14);
        const oy = boatAnchorY + 38 + sim.windLiftOffset + Math.random() * 12;
        if (activeWakeId === 'sparkle_wake') {
          spawnWakeOrnament(
            sim,
            'sparkle',
            ox,
            oy,
            side * (16 + Math.random() * 18) - sim.boatVx * 0.1,
            10,
            2.1 + Math.random() * 1.5,
            0.72,
            Math.random() < 0.55 ? THEME.moonGold : THEME.softIvory,
            '242, 214, 143',
          );
        } else if (activeWakeId === 'firefly_wake') {
          const blush = Math.random() < 0.35;
          spawnWakeOrnament(
            sim,
            'firefly',
            ox,
            oy,
            side * (12 + Math.random() * 18) - sim.boatVx * 0.08,
            4,
            1.9 + Math.random() * 1.2,
            1.05,
            blush ? THEME.blushPink : THEME.moonGold,
            blush ? '235, 192, 209' : '242, 214, 143',
          );
        } else if (activeWakeId === 'golden_stardust_wake') {
          const blush = Math.random() < 0.42;
          spawnWakeOrnament(
            sim,
            'stardust',
            ox,
            oy,
            side * (18 + Math.random() * 20) - sim.boatVx * 0.12,
            16,
            2.2 + Math.random() * 1.5,
            0.88,
            blush ? THEME.blushPink : THEME.moonGold,
            blush ? '235, 192, 209' : '242, 214, 143',
          );
        }
      }
    }

    // Pooled golden/ivory wind particles streaming swiftly past the boat during Wind Rush
    if (sim.windRushStrength > 0.12) {
      sim.windParticleTimer += dt;
      if (sim.windParticleTimer >= 0.048) {
        sim.windParticleTimer = 0;
        const side = Math.random() < 0.5 ? -1 : 1;
        const wx = sim.boatX + side * (16 + Math.random() * 54);
        const wy = boatAnchorY - 46 + Math.random() * 48 + sim.windLiftOffset;
        spawnWakeOrnament(
          sim,
          'wind_rush',
          wx,
          wy,
          side * 12 - sim.boatVx * 0.08,
          75,
          2.6 + Math.random() * 1.4,
          0.52,
          Math.random() < 0.5 ? THEME.moonGold : THEME.powderBlue,
          '242, 214, 143',
        );
      }
    }

    // 6. Populate river ahead & prune entities strictly behind boat (flat memory over long runs)
    populateAhead(sim, true);
    const cullY = sim.worldY - vh * 0.55;
    if (sim.obstacles.length > 0 && sim.obstacles[0].worldY < cullY) {
      sim.obstacles = sim.obstacles.filter((o) => o.worldY > cullY);
    }
    if (sim.obstacles.length > 64) {
      sim.obstacles.splice(0, sim.obstacles.length - 64);
    }
    if (
      sim.fragments.length > 0 &&
      (sim.fragments[0].worldY < cullY ||
        (sim.fragments[0].collected && sim.fragments[0].collectAnim >= 1))
    ) {
      sim.fragments = sim.fragments.filter(
        (f) => f.worldY > cullY && !(f.collected && f.collectAnim >= 1),
      );
      const minActiveArcId = sim.nextArcId - 12;
      for (const key of Object.keys(sim.arcCollectedCounts)) {
        if (Number(key) < minActiveArcId) {
          delete sim.arcCollectedCounts[Number(key)];
        }
      }
    }
    if (sim.fragments.length > 96) {
      sim.fragments.splice(0, sim.fragments.length - 96);
    }
    if (sim.props.length > 0 && sim.props[0].worldY < cullY) {
      sim.props = sim.props.filter((p) => p.worldY > cullY);
    }
    if (sim.props.length > 220) {
      sim.props.splice(0, sim.props.length - 220);
    }
    if (
      sim.windCurrents.length > 0 &&
      (sim.windCurrents[0].worldY < cullY - 180 ||
        (sim.windCurrents[0].activated && sim.windCurrents[0].activateAnim >= 1))
    ) {
      sim.windCurrents = sim.windCurrents.filter(
        (wc) =>
          wc.worldY > cullY - 180 && !(wc.activated && wc.activateAnim >= 1),
      );
    }

    // 6B. Automatic Wind Rush Current Activation (zero new buttons!)
    for (let i = 0; i < sim.windCurrents.length; i++) {
      const wc = sim.windCurrents[i];
      if (wc.activated) {
        wc.activateAnim = Math.min(1, wc.activateAnim + dt * 2.4);
        continue;
      }
      const dy = wc.worldY - sim.worldY;
      if (Math.abs(dy) > wc.length * 0.5 + 34) continue;
      const dx = wc.x - sim.boatX;
      if (Math.abs(dx) <= wc.width * 0.58 + 20) {
        wc.activated = true;
        wc.activateAnim = 0.01;
        sim.windRushDuration = WIND_RUSH_DURATION_SECONDS;
        sim.windRushTimer = WIND_RUSH_DURATION_SECONDS;
        sim.windRushesThisRun += 1;
        sim.lanternBloom = Math.max(sim.lanternBloom, 1.2);
        moonboatAudio.playWindRush();

        const screenY = boatAnchorY - dy;
        spawnSparkleBurst(sim, sim.boatX, boatAnchorY, 14, THEME.powderBlue, 130);
        spawnWake(
          sim,
          sim.boatX,
          screenY,
          0,
          0,
          16,
          86,
          0.78,
          0.52,
          '242, 214, 143',
          true,
        );
        spawnCallout(
          sim,
          sim.boatX,
          boatAnchorY - 56,
          'Wind Rush!',
          THEME.powderBlue,
        );
        syncRunProgression(sim, {completeJourney: false, emitToasts: true});
      }
    }

    // 7. Collect glowing Moon Fragments
    const baseCollectRadius = usingTouch ? 54 : 48;
    const collectRadius =
      baseCollectRadius *
      (assistActive ? 1.28 : 1.0) *
      (isRelaxed ? 1.12 : 1.0);
    const collectRadiusSq = collectRadius * collectRadius;
    const maxMult = getConfig('maxStreakMultiplier');
    const baseFragPts = getConfig('fragmentBasePoints');
    const restoreThreshold = Math.max(1, getConfig('fragmentsForSparkRestore'));

    for (let i = 0; i < sim.fragments.length; i++) {
      const frag = sim.fragments[i];
      if (frag.collected) {
        frag.collectAnim = Math.min(1, frag.collectAnim + dt * 3.4);
        continue;
      }
      const dy = frag.worldY - sim.worldY;
      if (Math.abs(dy) > collectRadius + 30) continue;
      const dx = frag.x - sim.boatX;
      if (dx * dx + dy * dy <= collectRadiusSq) {
        frag.collected = true;
        frag.collectAnim = 0.01;
        sim.fragmentsCollected += 1;
        sim.streak += 1;
        if (sim.streak > sim.bestStreak) {
          sim.bestStreak = sim.streak;
        }
        const nextMult =
          sim.streak >= 8
            ? Math.min(3, maxMult)
            : sim.streak >= 4
              ? Math.min(2, maxMult)
              : 1;
        const leveledStreak = nextMult > sim.streakMultiplier;
        const reachedMaxStreak =
          leveledStreak && nextMult >= Math.min(3, maxMult);
        sim.streakMultiplier = nextMult;
        if (sim.streakMultiplier > sim.bestStreakMultiplier) {
          sim.bestStreakMultiplier = sim.streakMultiplier;
        }

        const earned = baseFragPts * sim.streakMultiplier;
        sim.bonusScore += earned;
        sim.lanternBloom = Math.min(1.2, sim.lanternBloom + 0.55);

        // Track full crescent-arc completion for celebratory shimmer & bonus
        const nextArcCount = (sim.arcCollectedCounts[frag.arcId] ?? 0) + 1;
        sim.arcCollectedCounts[frag.arcId] = nextArcCount;
        const completedArc =
          frag.arcTotal > 0 && nextArcCount === frag.arcTotal;
        if (completedArc) {
          sim.bonusScore += ARC_COMPLETE_BONUS_POINTS;
          delete sim.arcCollectedCounts[frag.arcId];
        }

        const screenY = boatAnchorY - dy;
        spawnSparkleBurst(sim, frag.x, screenY, 10, THEME.moonGold, 105);
        spawnWake(
          sim,
          frag.x,
          screenY,
          0,
          0,
          8,
          44,
          0.65,
          0.42,
          '242, 214, 143',
          true,
        );

        // Soft golden shimmer ring & celebratory sparkle on full arc sweep or 3x streak!
        if (completedArc || reachedMaxStreak) {
          sim.celebrationRingTimer = 1.15;
          sim.lanternBloom = Math.max(sim.lanternBloom, 1.35);
          spawnSparkleBurst(sim, sim.boatX, boatAnchorY, 14, THEME.moonGold, 128);
          spawnWake(
            sim,
            sim.boatX,
            boatAnchorY,
            0,
            0,
            16,
            82,
            0.85,
            0.48,
            '242, 214, 143',
            true,
          );
        }

        // Restore 1 extinguished lantern spark every 10 moon fragments (up to maxSparks)
        sim.fragmentsTowardRestore += 1;
        let restoredSpark = false;
        if (sim.fragmentsTowardRestore >= restoreThreshold) {
          sim.fragmentsTowardRestore = 0;
          if (sim.sparks < sim.maxSparks) {
            restoredSpark = true;
            sim.sparks += 1;
            sim.lanternBloom = 1.45;
            moonboatAudio.playLanternRestored();
            spawnSparkleBurst(sim, sim.boatX, boatAnchorY, 18, THEME.moonGold, 145);
            spawnCallout(
              sim,
              sim.boatX,
              boatAnchorY - 58,
              'Lantern Restored',
              THEME.moonGold,
            );
          }
        }

        if (!restoredSpark) {
          if (completedArc) {
            moonboatAudio.playStreakCelebration(true);
            spawnCallout(
              sim,
              sim.boatX,
              boatAnchorY - 54,
              `Arc Complete · +${ARC_COMPLETE_BONUS_POINTS}`,
              THEME.moonGold,
            );
            spawnCallout(
              sim,
              frag.x,
              screenY - 18,
              `+${earned}`,
              THEME.softIvory,
            );
          } else if (reachedMaxStreak) {
            moonboatAudio.playStreakCelebration(false);
            spawnCallout(
              sim,
              sim.boatX,
              boatAnchorY - 54,
              `+Streak ×${sim.streakMultiplier}`,
              THEME.moonGold,
            );
            spawnCallout(
              sim,
              frag.x,
              screenY - 18,
              `+${earned}`,
              THEME.blushPink,
            );
          } else {
            moonboatAudio.playFragmentCollect(sim.streak, sim.streakMultiplier);
            spawnCallout(
              sim,
              frag.x,
              screenY - 20,
              leveledStreak
                ? `+${earned} · ×${sim.streakMultiplier} Streak`
                : `+${earned}`,
              leveledStreak ? THEME.blushPink : THEME.moonGold,
            );
          }
        } else if (completedArc) {
          spawnCallout(
            sim,
            frag.x,
            screenY - 20,
            `Arc Complete · +${ARC_COMPLETE_BONUS_POINTS}`,
            THEME.moonGold,
          );
        }
      }
    }

    // 8. Check fair obstacle collisions (disabled during launch grace & post-hit shimmer)
    if (sim.launchTimer <= 0 && sim.invulnTimer <= 0) {
      const hitScale =
        (assistActive ? 0.85 : 1.0) * (isRelaxed ? 0.86 : 1.0);
      const boatHalfW = 16 * hitScale;
      const boatHalfH = 38 * hitScale;

      for (let i = 0; i < sim.obstacles.length; i++) {
        const obs = sim.obstacles[i];
        if (obs.bumped) continue;
        const dy = obs.worldY - sim.worldY;
        const maxDy = obs.hitHalfH * hitScale + boatHalfH;
        if (Math.abs(dy) > maxDy) continue;
        const dx = sim.boatX - obs.x;
        const maxDx = obs.hitHalfW * hitScale + boatHalfW;
        if (Math.abs(dx) <= maxDx) {
          // Elliptical corner forgiveness so grazing round rocks feels deeply fair
          const nx = dx / Math.max(1, maxDx);
          const ny = dy / Math.max(1, maxDy);
          if (nx * nx + ny * ny <= 0.94) {
            obs.bumped = true;
            sim.hitCountThisRun += 1;
            sim.sparks = Math.max(0, sim.sparks - 1);
            sim.streak = 0;
            sim.streakMultiplier = 1;
            sim.invulnTimer = getConfig('invulnerabilityDuration');
            sim.impactNudgeTimer = 0.32;

            // Gentle non-jarring lateral deflection away from obstacle center
            const pushDir = dx >= 0 ? 1 : -1;
            sim.boatVx = pushDir * 195;

            moonboatAudio.playObstacleSplash();
            spawnWake(
              sim,
              sim.boatX,
              boatAnchorY,
              0,
              0,
              14,
              76,
              0.75,
              0.55,
              '184, 213, 233',
              true,
            );
            spawnSparkleBurst(sim, sim.boatX, boatAnchorY, 9, THEME.powderBlue, 85);

            if (sim.sparks <= 0) {
              const finalScore = computeRunScore(sim);
              const finalDist = Math.floor(sim.distanceMeters);
              const runDistAdded = Math.max(
                0,
                Math.floor(sim.distanceMeters - sim.baseDistanceMeters),
              );
              const finalFrags = sim.fragmentsCollected;
              const finalBestStreak = sim.bestStreak;
              const prevBestScore = sim.usedRelaxedMode
                ? journeyProgRef.current.bestRelaxedScore
                : journeyProgRef.current.bestScore;
              const beaten = finalScore > prevBestScore && finalScore > 0;

              // Commit final run deltas, increment journeysCompleted, and evaluate all final unlocks
              syncRunProgression(sim, {
                completeJourney: true,
                emitToasts: false,
                finalScore,
              });

              setRunEndDeltas({
                distanceAdded: runDistAdded,
                fragmentsAdded: finalFrags,
              });
              setRunNewlyEarned({
                destinations: [...sim.newlyEarnedThisRun.destinations],
                boats: [...sim.newlyEarnedThisRun.boats],
                wakes: [...sim.newlyEarnedThisRun.wakes],
                achievements: [...sim.newlyEarnedThisRun.achievements],
              });
              setIsNewBest(beaten);
              setLaunchBadgeText(null);
              setShareFeedback(null);

              if (beaten) {
                if (newBestChimeTimerRef.current !== null) {
                  window.clearTimeout(newBestChimeTimerRef.current);
                }
                newBestChimeTimerRef.current = window.setTimeout(() => {
                  moonboatAudio.playMilestoneChime(true);
                  newBestChimeTimerRef.current = null;
                }, 540);
              }

              const finalZone = getZoneBlend(sim.distanceMeters).currentZone;
              setHud({
                score: finalScore,
                distance: finalDist,
                fragments: finalFrags,
                streak: 0,
                bestStreak: finalBestStreak,
                streakMultiplier: 1,
                bestStreakMultiplier: sim.bestStreakMultiplier,
                sparks: 0,
                maxSparks: sim.maxSparks,
                zoneName: finalZone.name,
                restoreProgress: sim.fragmentsTowardRestore,
                restoreTarget: restoreThreshold,
                windRushActive: false,
                windRushStrength: 0,
                runMode: sim.usedRelaxedMode ? 'relaxed' : 'standard',
              });

              setGameState((prev) => ({
                ...prev,
                status: 'GAME_OVER',
                score: finalScore,
                lives: 0,
              }));
              return;
            } else {
              spawnCallout(
                sim,
                sim.boatX,
                boatAnchorY - 48,
                `Spark Dimmed (${sim.sparks}/${sim.maxSparks})`,
                THEME.blushPink,
              );
            }
            break;
          }
        }
      }
    }

    // 9. Zone progression & poetic banner transition + continuous zone audio evolution
    const zoneBlend = getZoneBlend(sim.distanceMeters);
    moonboatAudio.updateContinuous(
      {
        zoneIndex: zoneBlend.zoneIndex,
        nextZoneIndex: zoneBlend.nextZoneIndex,
        transitionBlend: zoneBlend.transitionBlend,
      },
      sim.boatVx,
      maxLatSpeed,
      scrollSpeed,
      baseSpeed,
      maxSpeed,
    );
    if (zoneBlend.zoneIndex !== sim.lastZoneIndex) {
      sim.lastZoneIndex = zoneBlend.zoneIndex;
      moonboatAudio.playZoneTransition(zoneBlend.zoneIndex);
      enqueueBanner({
        title: zoneBlend.currentZone.name,
        subtitle: zoneBlend.currentZone.subtitle,
        accent: 'zone',
        durationMs: 2800,
      });
    }

    // 9B. Live Journey Progression evaluation (Destinations, Boats/Wakes, Achievements, Personal Best)
    const totalScore = computeRunScore(sim);
    if (sim.time - sim.lastUnlockCheckTime >= 0.35) {
      sim.lastUnlockCheckTime = sim.time;
      syncRunProgression(sim, {completeJourney: false, emitToasts: true});
    }

    if (
      !sim.personalBestBeatenInRun &&
      sim.initialRunBestScore > 0 &&
      totalScore > sim.initialRunBestScore
    ) {
      sim.personalBestBeatenInRun = true;
      moonboatAudio.playMilestoneChime(true);
      enqueueBanner({
        eyebrow: sim.usedRelaxedMode ? 'Relaxed Journey' : 'Shining Journey',
        title: sim.usedRelaxedMode ? 'New Relaxed Best' : 'New Personal Best',
        subtitle: `Surpassed ${sim.initialRunBestScore.toLocaleString()} pts`,
        accent: 'best',
        durationMs: 3000,
      });
    }

    // 10. Sync reactive HUD & Playground SDK score/level cleanly (~10 Hz or on key change)
    const currentLevel = getLevelForDistance(sim.distanceMeters);

    if (
      sim.time - sim.lastHudSyncTime >= 0.1 ||
      currentLevel !== sim.lastReportedLevel ||
      totalScore - sim.lastReportedScore >= 10
    ) {
      sim.lastHudSyncTime = sim.time;
      setHud({
        score: totalScore,
        distance: Math.floor(sim.distanceMeters),
        fragments: sim.fragmentsCollected,
        streak: sim.streak,
        bestStreak: sim.bestStreak,
        streakMultiplier: sim.streakMultiplier,
        bestStreakMultiplier: sim.bestStreakMultiplier,
        sparks: sim.sparks,
        maxSparks: sim.maxSparks,
        zoneName: zoneBlend.currentZone.name,
        restoreProgress: sim.fragmentsTowardRestore,
        restoreTarget: restoreThreshold,
        windRushActive: sim.windRushStrength > 0.08,
        windRushStrength: sim.windRushStrength,
        runMode: sim.usedRelaxedMode ? 'relaxed' : 'standard',
      });

      if (
        totalScore !== sim.lastReportedScore ||
        currentLevel !== sim.lastReportedLevel
      ) {
        sim.lastReportedScore = totalScore;
        sim.lastReportedLevel = currentLevel;
        setGameState((prev) => {
          if (prev.status !== 'PLAYING') return prev;
          return {
            ...prev,
            score: totalScore,
            level: currentLevel,
            lives: sim.sparks,
          };
        });
      }
    }

    updateAmbientPools(scrollSpeed, sim.speedRatio);
  };

  // --- CANVAS RENDERER ---
  const draw = (ctx: CanvasRenderingContext2D) => {
    const {width: vw, height: vh, boatAnchorY} = viewportRef.current;
    prepareCanvas(ctx, vw, vh);
    ctx.clearRect(0, 0, vw, vh);

    const sim = simRef.current;
    const zone = getZoneBlend(sim.distanceMeters);

    renderMoonlitRiver({
      ctx,
      width: vw,
      height: vh,
      time: sim.time,
      worldY: sim.worldY,
      boatAnchorY,
      speedRatio: sim.speedRatio,
      zone,
      boat: {
        x: sim.boatX,
        y: boatAnchorY,
        vx: sim.boatVx,
        tilt: sim.boatTilt,
        bobPhase: sim.boatBobPhase,
        sparks: sim.sparks,
        maxSparks: sim.maxSparks,
        streakMultiplier: sim.streakMultiplier,
        invulnTimer: sim.invulnTimer,
        lanternBloom: sim.lanternBloom,
        bankRippleAlpha: sim.bankRippleAlpha,
        bankRippleSide: sim.bankRippleSide,
        boatDesignId: journeyProgRef.current.selectedBoatId,
        wakeEffectId: journeyProgRef.current.selectedWakeId,
        celebrationRingTimer: sim.celebrationRingTimer,
        speedRatio: sim.speedRatio,
        windRushStrength: sim.windRushStrength,
        windLiftOffset: sim.windLiftOffset,
      },
      obstacles: sim.obstacles,
      fragments: sim.fragments,
      windCurrents: sim.windCurrents,
      props: sim.props,
      wakes: sim.wakes,
      wakeOrnaments: sim.wakeOrnaments,
      sparkles: sim.sparkles,
      fireflies: sim.fireflies,
      petals: sim.petals,
      mists: sim.mists,
      currentStreaks: sim.currentStreaks,
      callouts: sim.callouts,
      discoveredDestinations: journeyProgRef.current.discoveredDestinations,
      assets,
      reducedMotion: accessibilityRef.current.reducedMotion,
      screenEffects: accessibilityRef.current.screenEffects,
      impactNudgeTimer: sim.impactNudgeTimer,
      highContrastUi: accessibilityRef.current.highContrastUi,
    });
  };

  // --- REF-CACHED GAME LOOP (Strictly 1 rAF loop with guaranteed cleanup) ---
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  const resetToTitleRef = useRef(resetToTitle);
  const closeBoatsWithClearRef = useRef<() => void>(() => {});
  updateRef.current = update;
  drawRef.current = draw;
  resetToTitleRef.current = resetToTitle;
  closeBoatsWithClearRef.current = () => {
    const cleared = clearUnseenByPrefixes(journeyProgRef.current, [
      'boat',
      'wake',
    ]);
    if (cleared !== journeyProgRef.current) {
      journeyProgRef.current = cleared;
      saveJourneyProgression(cleared);
      setJourneyProg(cleared);
    }
    setIsBoatsOpen(false);
    moonboatAudio.playUiTap();
  };

  useEffect(() => {
    let active = true;
    let raf = 0;
    const loop = (time: number) => {
      if (!active) return;

      // --- GLOBAL ESCAPE / BACK HANDLER ---
      if (inputRef.current) {
        const cancelPressed = inputRef.current.actions.cancel;
        if (cancelPressed && !lastCancelRef.current) {
          if (isHowToPlayOpenRef.current) {
            setIsHowToPlayOpen(false);
            moonboatAudio.playUiTap();
          } else if (isSettingsOpenRef.current) {
            setIsSettingsOpen(false);
            moonboatAudio.playUiTap();
          } else if (isBoatsOpenRef.current) {
            closeBoatsWithClearRef.current();
          } else if (isJournalOpenRef.current) {
            setIsJournalOpen(false);
            moonboatAudio.playUiTap();
          } else if (isGameMenuOpenRef.current) {
            setIsGameMenuOpen(false);
            moonboatAudio.playUiTap();
          } else {
            const currentStatus = gameStateRef.current.status;
            if (currentStatus === 'PLAYING') {
              setIsGameMenuOpen(true);
              moonboatAudio.playUiTap();
            } else if (currentStatus === 'PAUSED') {
              setGameState((prev) => ({...prev, status: 'PLAYING'}));
              moonboatAudio.playUiTap();
            } else if (currentStatus === 'START') {
              exitChat({}).catch(() => {});
            } else if (
              ['GAME_OVER', 'VICTORY', 'LEVEL_COMPLETE'].includes(currentStatus)
            ) {
              resetToTitleRef.current();
              moonboatAudio.playUiTap();
            }
          }
        }
        lastCancelRef.current = cancelPressed;
      }

      stepperRef.current?.(time, (dt) => updateRef.current(dt));

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawRef.current(ctx);

      if (active) {
        raf = requestAnimationFrame(loop);
      }
    };

    raf = requestAnimationFrame(loop);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, []);

  const isPausedOverlay =
    isGameMenuOpen ||
    isSettingsOpen ||
    isHowToPlayOpen ||
    gameState.status === 'PAUSED';
  const baseMusicVolume = getConfig('defaultMusicVolume');
  // Blend bgm_moonlit_river gently underneath the 69 BPM lullaby engine,
  // smoothly ducking on Pause & Game Over instead of abruptly cutting off.
  const effectiveBgmVolume =
    baseMusicVolume *
    (isPausedOverlay ? 0.14 : gameState.status === 'GAME_OVER' ? 0.2 : 0.34);

  const handleStartJourneyClick = () => {
    unlockAudio();
    initGame();
  };

  const handleResetGameClick = () => {
    unlockAudio();
    resetGame();
  };

  const handleReturnHome = () => {
    unlockAudio();
    moonboatAudio.playUiTap();
    resetToTitle();
  };

  const handleRestartJourney = () => {
    unlockAudio();
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    if (persistenceEnabled) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  };

  const handleToggleMusic = () => {
    unlockAudio();
    const nextMuted = !musicMutedRef.current;
    musicMutedRef.current = nextMuted;
    moonboatAudio.setMusicMuted(nextMuted);
    setMusicMuted(nextMuted);
    moonboatAudio.playUiTap();
  };

  const handleToggleSfx = () => {
    unlockAudio();
    const nextMuted = !sfxMutedRef.current;
    sfxMutedRef.current = nextMuted;
    moonboatAudio.setSfxMuted(nextMuted);
    gameAudio.setMuted(nextMuted);
    setSfxMuted(nextMuted);
    if (!nextMuted) {
      moonboatAudio.playUiTap();
    }
  };

  const handleToggleAssist = () => {
    unlockAudio();
    moonboatAudio.playUiTap();
    setAssistOn((prev) => !prev);
  };

  const handleUpdateAccessibility = (patch: Partial<AccessibilityPrefs>) => {
    unlockAudio();
    moonboatAudio.playUiTap();
    setAccessibility((prev) => {
      const next = {...prev, ...patch};
      accessibilityRef.current = next;
      saveAccessibilityPrefs(next);
      return next;
    });
  };

  const handleQuickToggleAllAudio = () => {
    unlockAudio();
    const shouldMuteAll = !musicMutedRef.current || !sfxMutedRef.current;
    musicMutedRef.current = shouldMuteAll;
    sfxMutedRef.current = shouldMuteAll;
    moonboatAudio.setMusicMuted(shouldMuteAll);
    moonboatAudio.setSfxMuted(shouldMuteAll);
    gameAudio.setMuted(shouldMuteAll);
    saveAudioPrefs({musicMuted: shouldMuteAll, sfxMuted: shouldMuteAll});
    setMusicMuted(shouldMuteAll);
    setSfxMuted(shouldMuteAll);
    if (!shouldMuteAll) {
      moonboatAudio.playUiTap();
    }
  };

  const handleOpenJournal = () => {
    unlockAudio();
    moonboatAudio.playUiTap();
    const cleared = clearUnseenByPrefixes(journeyProgRef.current, ['dest', 'ach']);
    if (cleared !== journeyProgRef.current) {
      journeyProgRef.current = cleared;
      saveJourneyProgression(cleared);
      setJourneyProg(cleared);
    }
    setIsBoatsOpen(false);
    setIsGameMenuOpen(false);
    setIsJournalOpen(true);
  };

  const handleOpenBoats = () => {
    unlockAudio();
    moonboatAudio.playUiTap();
    setIsJournalOpen(false);
    setIsGameMenuOpen(false);
    setIsBoatsOpen(true);
  };

  const handleCloseBoats = () => {
    unlockAudio();
    moonboatAudio.playUiTap();
    const cleared = clearUnseenByPrefixes(journeyProgRef.current, [
      'boat',
      'wake',
    ]);
    if (cleared !== journeyProgRef.current) {
      journeyProgRef.current = cleared;
      saveJourneyProgression(cleared);
      setJourneyProg(cleared);
    }
    setIsBoatsOpen(false);
  };

  const handleUnlockBoatDesign = (boatId: BoatDesignId): boolean => {
    unlockAudio();
    const claimed = claimCosmeticBoat(journeyProgRef.current, boatId);
    if (!claimed) return false;
    moonboatAudio.playMilestoneChime(false);
    journeyProgRef.current = claimed;
    saveJourneyProgression(claimed);
    setJourneyProg(claimed);
    return true;
  };

  const handleSelectBoatDesign = (boatId: BoatDesignId) => {
    unlockAudio();
    if (!journeyProgRef.current.unlockedBoats.includes(boatId)) return;
    moonboatAudio.playUiTap();
    const cleared = clearUnseenKey(journeyProgRef.current, `boat:${boatId}`);
    const next: JourneyProgression = {
      ...cleared,
      selectedBoatId: boatId,
    };
    journeyProgRef.current = next;
    saveJourneyProgression(next);
    setJourneyProg(next);
  };

  const handleUnlockWakeEffect = (wakeId: WakeEffectId): boolean => {
    unlockAudio();
    const claimed = claimCosmeticWake(journeyProgRef.current, wakeId);
    if (!claimed) return false;
    moonboatAudio.playMilestoneChime(false);
    journeyProgRef.current = claimed;
    saveJourneyProgression(claimed);
    setJourneyProg(claimed);
    return true;
  };

  const handleSelectWakeEffect = (wakeId: WakeEffectId) => {
    unlockAudio();
    if (!journeyProgRef.current.unlockedWakes.includes(wakeId)) return;
    moonboatAudio.playUiTap();
    const cleared = clearUnseenKey(journeyProgRef.current, `wake:${wakeId}`);
    const next: JourneyProgression = {
      ...cleared,
      selectedWakeId: wakeId,
    };
    journeyProgRef.current = next;
    saveJourneyProgression(next);
    setJourneyProg(next);
  };

  const handleShareResult = async () => {
    unlockAudio();
    moonboatAudio.playUiTap();
    const summaryText = `MOONBOAT — Score: ${hud.score.toLocaleString()} · Distance: ${hud.distance}m · Moon Fragments: ${hud.fragments} ✨ "Drift where the moonlight goes."`;

    const showFeedback = (msg: string) => {
      setShareFeedback(msg);
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
      shareTimerRef.current = window.setTimeout(() => {
        setShareFeedback(null);
        shareTimerRef.current = null;
      }, 2400);
    };

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'MOONBOAT',
          text: summaryText,
        });
        showFeedback('Result shared!');
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      // Fall through cleanly to clipboard fallback when Web Share is blocked in iframes.
    }

    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(summaryText);
        showFeedback('Result copied!');
        return;
      }
    } catch {
      // Fall through to legacy off-screen textarea copy fallback.
    }

    let textarea: HTMLTextAreaElement | null = null;
    try {
      textarea = document.createElement('textarea');
      textarea.value = summaryText;
      textarea.setAttribute('readonly', '');
      textarea.setAttribute('aria-hidden', 'true');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      showFeedback(ok ? 'Result copied!' : 'Copy unavailable');
    } catch {
      showFeedback('Copy unavailable');
    } finally {
      if (textarea && textarea.parentNode) {
        textarea.parentNode.removeChild(textarea);
      }
    }
  };

  const allAudioMuted = musicMuted && sfxMuted;
  const activeBoatDesign = getBoatDesignById(journeyProg.selectedBoatId);
  const activeWakeEffect = getWakeEffectById(journeyProg.selectedWakeId);
  const journalHasNew = hasUnseenJournalItems(journeyProg);
  const boatsHasNew = hasUnseenCosmeticItems(journeyProg);
  const nextDestProg = getNextDestinationProgress(journeyProg);
  const nextCosmeticProg = getNextCosmeticProgress(journeyProg);
  const hasAnyRunReward =
    runNewlyEarned.destinations.length > 0 ||
    runNewlyEarned.boats.length > 0 ||
    runNewlyEarned.wakes.length > 0 ||
    runNewlyEarned.achievements.length > 0;
  const sparkSlots = Array.from({length: hud.maxSparks}, (_, i) => i < hud.sparks);
  const nearRestore =
    hud.sparks < hud.maxSparks &&
    hud.restoreTarget - hud.restoreProgress <= 2;
  const hc = accessibility.highContrastUi;
  const reduced = accessibility.reducedMotion;
  const isRelaxedActive =
    gameState.status === 'PLAYING' || gameState.status === 'GAME_OVER'
      ? hud.runMode === 'relaxed'
      : accessibility.gameMode === 'relaxed';

  return (
    <div
      data-moonboat-root="true"
      data-reduced-motion={reduced ? 'true' : 'false'}
      data-high-contrast={hc ? 'true' : 'false'}
      data-ui-text-size={accessibility.uiTextSize}
      className="fixed inset-0 w-screen h-[100dvh] overflow-hidden overscroll-none touch-none select-none flex flex-col bg-[#292746] text-[#F8F3EA]"
      style={{fontFamily: THEME.sansFont, overscrollBehavior: 'none'}}>
      {/* Loading Screen */}
      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#292746] text-[#F8F3EA] gap-3">
          <div
            className="text-3xl tracking-[0.2em] text-[#F2D68F]"
            style={{fontFamily: THEME.serifFont}}>
            MOONBOAT
          </div>
          <div className="text-xs text-[#B8A9D9] tracking-wide">
            Preparing the moonlit river...
          </div>
        </div>
      )}

      {/* Ambient Lullaby Soundtrack (mounted strictly after user gesture for zero autoplay warnings) */}
      {audioUnlocked && (
        <BackgroundMusic
          url={BACKGROUND_MUSIC_URL}
          isPlaying={audioUnlocked}
          isMuted={musicMuted}
          volume={effectiveBgmVolume}
        />
      )}

      {/* DEDICATED MINIMAL TRANSLUCENT TOP HUD BAR (Zero canvas overlap, fits 360px+, >=44px tap targets) */}
      <header
        className={`w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1 shrink-0 backdrop-blur-sm z-10 ${
          hc
            ? 'bg-[#1D1B36]/96 border-b-2 border-[#F2D68F]/70'
            : 'bg-[#292746]/90 border-b border-[#B8A9D9]/25'
        }`}>
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 min-w-0">
          {/* Distance & Score */}
          <div
            className={`flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 rounded-full text-[0.68rem] sm:text-xs whitespace-nowrap ${
              hc
                ? 'bg-[#2C2752] border-2 border-[#F2D68F]/75'
                : 'bg-[#3A355E]/85 border border-[#B8A9D9]/30'
            }`}>
            <span className="text-[#F2D68F] font-bold">
              {hud.score.toLocaleString()}
            </span>
            <span className="text-[#B8A9D9]/65">·</span>
            <span className="text-[#B8D5E9] font-semibold">
              {hud.distance}m
            </span>
            <span className="max-[500px]:hidden text-[#B8A9D9]/65">·</span>
            <span className="max-[500px]:hidden text-[#EBC0D1] font-medium">
              {hud.zoneName}
            </span>
          </div>

          {/* Moon Fragments & Active Streak Multiplier */}
          <div
            className={`flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full border text-[0.68rem] sm:text-xs whitespace-nowrap transition-colors ${
              hud.streakMultiplier >= 3
                ? hc
                  ? 'bg-[#463A6B] border-2 border-[#F2D68F]'
                  : 'bg-[#4B3F6B]/90 border-[#F2D68F]/65 shadow-[0_0_10px_rgba(242,214,143,0.22)]'
                : hc
                  ? 'bg-[#2C2752] border-2 border-[#F2D68F]/65'
                  : 'bg-[#3A355E]/85 border-[#F2D68F]/30'
            }`}>
            <img
              src={ASSETS_MANIFEST.moon_fragment}
              alt=""
              className="w-3.5 h-3.5 object-contain shrink-0"
            />
            <span className="font-bold text-[#F8F3EA]">{hud.fragments}</span>
            {hud.streakMultiplier > 1 && (
              <span
                className={`px-1 py-0 rounded-full font-bold text-[0.65rem] ${
                  hud.streakMultiplier >= 3
                    ? 'bg-[#F2D68F]/30 text-[#F2D68F]'
                    : 'bg-[#EBC0D1]/25 text-[#EBC0D1]'
                }`}>
                ×{hud.streakMultiplier}
              </span>
            )}
            {hud.sparks < hud.maxSparks && (
              <span
                className={`max-[440px]:hidden text-[0.65rem] ${
                  nearRestore ? 'text-[#F2D68F] font-bold' : 'text-[#B8A9D9]'
                }`}>
                ({hud.restoreProgress}/{hud.restoreTarget})
              </span>
            )}
          </div>

          {/* Three Lantern Sparks — Distinct Lit vs. Hollow-Dashed Dimmed Shapes (Never Color Alone) */}
          <div
            className={`flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full whitespace-nowrap ${
              hc
                ? 'bg-[#2C2752] border-2 border-[#F4D3BE]/80'
                : 'bg-[#3A355E]/85 border border-[#F4D3BE]/30'
            }`}
            role="status"
            aria-label={`${hud.sparks} of ${hud.maxSparks} lantern sparks remaining`}
            title={`${hud.sparks} of ${hud.maxSparks} lantern sparks remaining`}>
            {sparkSlots.map((lit, idx) =>
              lit ? (
                <span
                  key={idx}
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#F2D68F]/20 border border-[#F2D68F]/75">
                  <img
                    src={ASSETS_MANIFEST.lantern_spark_icon}
                    alt=""
                    className="w-3 h-3.5 object-contain drop-shadow-[0_0_4px_rgba(242,214,143,0.85)]"
                  />
                </span>
              ) : (
                <span
                  key={idx}
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-dashed border-[#B8A9D9]/65 bg-[#1D1B36]/55 text-[9px] leading-none font-bold text-[#B8A9D9]/80">
                  ×
                </span>
              ),
            )}
            {hc && (
              <span className="text-[0.65rem] font-extrabold text-[#F8F3EA] ml-0.5">
                {hud.sparks}/{hud.maxSparks}
              </span>
            )}
          </div>

          {/* Subtle Relaxed Mode Badge when active */}
          {isRelaxedActive && (
            <div
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[0.625rem] font-bold uppercase tracking-wider whitespace-nowrap ${
                hc
                  ? 'bg-[#334A5E] text-[#F8F3EA] border-2 border-[#B8D5E9]'
                  : 'bg-[#526D79]/75 text-[#F8F3EA] border border-[#B8D5E9]/45'
              }`}>
              <span>Relaxed</span>
            </div>
          )}
        </div>

        {/* Unobtrusive Audio Toggle + Pause / Menu Control (>=44px touch targets) */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={handleQuickToggleAllAudio}
            aria-label={allAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
            title={allAudioMuted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            className={`shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#F8F3EA] transition-colors cursor-pointer ${
              hc
                ? 'bg-[#2E2954] hover:bg-[#423B72] border-2 border-[#F8F3EA]/75'
                : 'bg-[#3B3660]/85 hover:bg-[#49436F] border border-[#B8A9D9]/35'
            }`}>
            {allAudioMuted ? (
              <VolumeX size={16} className="text-[#B8A9D9]" />
            ) : (
              <Volume2 size={16} className="text-[#F2D68F]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              unlockAudio();
              moonboatAudio.playUiTap();
              if (gameState.status === 'START') {
                setIsSettingsOpen(true);
              } else {
                setIsGameMenuOpen(true);
              }
            }}
            aria-label={
              gameState.status === 'START' ? 'Open Settings' : 'Pause Journey'
            }
            className={`shrink-0 min-w-[44px] min-h-[44px] px-2.5 sm:px-3 rounded-full text-[#F8F3EA] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              hc
                ? 'bg-[#2E2954] hover:bg-[#423B72] border-2 border-[#F2D68F]/85'
                : 'bg-[#3B3660]/90 hover:bg-[#49436F] border border-[#B8A9D9]/45'
            }`}>
            {gameState.status === 'START' ? (
              <Settings size={15} />
            ) : (
              <Pause size={15} />
            )}
            <span className="max-[420px]:hidden">
              {gameState.status === 'START' ? 'Settings' : 'Pause'}
            </span>
          </button>
        </div>
      </header>

      {/* PLAYABLE WATERCOLOR RIVER CANVAS (Fills 100% of playfield in both portrait & landscape) */}
      <div
        ref={playfieldRef}
        className="flex-1 w-full min-h-0 flex items-center justify-center relative overflow-hidden bg-[#292746]">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={releaseCanvasDrag}
          onPointerCancel={releaseCanvasDrag}
          onLostPointerCapture={releaseCanvasDrag}
          onContextMenu={(e) => e.preventDefault()}
          style={{WebkitTouchCallout: 'none'}}
          className="w-full h-full block touch-none select-none cursor-grab active:cursor-grabbing"
        />

        {/* Optional Accessible Left / Right Touch Steering Buttons (only when enabled on touch!) */}
        {showTouchControls &&
          accessibility.touchControlMode === 'buttons' &&
          gameState.status === 'PLAYING' &&
          !anyOverlayOpen && (
            <div className="absolute inset-0 z-30 pointer-events-none">
              <HoldButton
                touch={touchRef}
                name="steerLeft"
                ariaLabel="Steer Left"
                style={{bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))'}}
                className={`absolute left-8 w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full backdrop-blur-sm flex items-center justify-center text-2xl font-bold shadow-lg ${
                  hc
                    ? 'bg-[#252147]/95 border-2 border-[#F2D68F] text-[#F8F3EA] opacity-90'
                    : 'bg-[#292746]/62 border-2 border-[#F2D68F]/70 text-[#F8F3EA] opacity-65'
                }`}>
                <span aria-hidden="true">◀</span>
              </HoldButton>

              <HoldButton
                touch={touchRef}
                name="steerRight"
                ariaLabel="Steer Right"
                style={{bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))'}}
                className={`absolute right-8 w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full backdrop-blur-sm flex items-center justify-center text-2xl font-bold shadow-lg ${
                  hc
                    ? 'bg-[#252147]/95 border-2 border-[#F2D68F] text-[#F8F3EA] opacity-90'
                    : 'bg-[#292746]/62 border-2 border-[#F2D68F]/70 text-[#F8F3EA] opacity-65'
                }`}>
                <span aria-hidden="true">▶</span>
              </HoldButton>
            </div>
          )}

        {/* Serene Launch Gap Pill (standalone pointer-events-none badge) */}
        {gameState.status === 'PLAYING' &&
          !anyOverlayOpen &&
          launchBadgeText && (
            <div className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center">
              <div
                className="px-5 py-2 rounded-full bg-[#292746]/84 border border-[#F2D68F]/55 text-[#F8F3EA] text-base sm:text-lg tracking-wider shadow-lg backdrop-blur-sm"
                style={{fontFamily: THEME.serifFont}}>
                {launchBadgeText}
              </div>
            </div>
          )}

        {/* Understated translucent WIND RUSH indicator near top-center (non-blocking) */}
        {gameState.status === 'PLAYING' &&
          !anyOverlayOpen &&
          hud.windRushActive && (
            <div
              role="status"
              style={{opacity: Math.min(1, hud.windRushStrength * 1.25)}}
              className={`absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none px-3.5 py-1 rounded-full backdrop-blur-sm flex items-center gap-1.5 transition-all ${
                hc
                  ? 'bg-[#1D1B36]/95 border-2 border-[#B8D5E9]'
                  : 'bg-[#292746]/76 border border-[#B8D5E9]/60 shadow-[0_0_18px_rgba(184,213,233,0.3)]'
              } ${topBanner.visible ? 'top-[76px]' : 'top-3'}`}>
              <span className="text-[#F2D68F]">
                <WindSwirlIcon size={14} />
              </span>
              <span className="text-xs font-bold tracking-[0.2em] text-[#B8D5E9] uppercase">
                Wind Rush
              </span>
            </div>
          )}

        {/* Queued Serene Zone / Discovery / Achievement / Unlock Toast (non-blocking top-center) */}
        {gameState.status === 'PLAYING' &&
          !anyOverlayOpen &&
          topBanner.visible && (
            <div
              role="status"
              aria-live="polite"
              style={
                reduced
                  ? undefined
                  : {animation: 'moonboatToastIn 300ms ease-out both'}
              }
              className={`absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-4 py-1.5 rounded-full shadow-lg backdrop-blur-md border max-w-[92%] flex items-center gap-2.5 ${
                hc
                  ? 'bg-[#1D1B36]/96 border-2 border-[#F2D68F]'
                  : topBanner.accent === 'best' ||
                      topBanner.accent === 'destination'
                    ? 'bg-[#362E59]/90 border-[#F2D68F]/70 shadow-[0_0_20px_rgba(242,214,143,0.28)]'
                    : topBanner.accent === 'achievement' ||
                        topBanner.accent === 'cosmetic'
                      ? 'bg-[#2E2A52]/90 border-[#EBC0D1]/65 shadow-[0_0_16px_rgba(235,192,209,0.24)]'
                      : 'bg-[#292746]/82 border-[#B8A9D9]/45'
              }`}>
              {topBanner.destinationId && (
                <span className="shrink-0">
                  <DestinationIcon id={topBanner.destinationId} size={26} />
                </span>
              )}
              {topBanner.achievementId && (
                <span className="shrink-0">
                  <AchievementIcon id={topBanner.achievementId} size={24} />
                </span>
              )}
              <div className="min-w-0 text-center">
                {topBanner.eyebrow && (
                  <div className="text-[0.6rem] uppercase tracking-[0.18em] text-[#B8D5E9] font-semibold leading-tight">
                    {topBanner.eyebrow}
                  </div>
                )}
                <div
                  className="text-base sm:text-lg font-semibold tracking-wider text-[#F2D68F] leading-tight truncate"
                  style={{fontFamily: THEME.serifFont}}>
                  {topBanner.title}
                </div>
                <div className="text-[0.65rem] sm:text-xs text-[#EBC0D1] leading-tight truncate">
                  {topBanner.subtitle}
                </div>
              </div>
            </div>
          )}
      </div>

      {/* ===================================================================== */}
      {/* START / TITLE OVERLAY (Translucent over live river, 800x360 safe)    */}
      {/* ===================================================================== */}
      {gameState.status === 'START' &&
        !autoStartPending &&
        assetsReady &&
        !anyOverlayOpen && (
          <MenuOverlay tone="neutral" zIndex={40}>
            <div
              style={
                reduced
                  ? undefined
                  : {animation: 'moonboatFadeUp 420ms ease-out both'}
              }
              className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center backdrop-blur-md rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-[0_16px_48px_rgba(20,18,40,0.65)] ${
                hc
                  ? 'bg-[#1D1B36]/96 border-2 border-[#F2D68F]/85'
                  : 'bg-[#292746]/82 border border-[#B8A9D9]/45'
              }`}>
              <div className="flex flex-col items-center text-center gap-1">
                <img
                  src={ASSETS_MANIFEST.moon_fragment}
                  alt=""
                  className="w-10 h-10 [@media(max-height:450px)]:hidden object-contain drop-shadow-[0_0_14px_rgba(242,214,143,0.72)]"
                />
                <h1
                  className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl leading-tight font-bold tracking-[0.22em] text-[#F2D68F] drop-shadow-[0_2px_10px_rgba(242,214,143,0.28)]"
                  style={{fontFamily: THEME.serifFont}}>
                  MOONBOAT
                </h1>
                <p
                  className="text-sm sm:text-base [@media(max-height:450px)]:text-xs italic text-[#EBC0D1] line-clamp-2"
                  style={{fontFamily: THEME.serifFont}}>
                  Drift where the moonlight goes.
                </p>
                {accessibility.gameMode === 'relaxed' && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#526D79]/85 border border-[#B8D5E9]/65 text-[0.68rem] font-bold uppercase tracking-wider text-[#F8F3EA] [@media(max-height:450px)]:hidden">
                    Relaxed Mode Active
                  </span>
                )}
              </div>

              {/* Primary CTA always above secondary actions */}
              <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleStartJourneyClick}
                  autoFocus
                  data-testid="start-button"
                  className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-full bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm transition-all shadow-[0_6px_22px_rgba(242,214,143,0.3)] flex items-center justify-center gap-2 cursor-pointer">
                  <Play size={18} />
                  <span>Start Journey</span>
                </button>

                {/* Serene 3-action row: Moon Journal · Boats · Settings (wraps gracefully on 360px + Large text) */}
                <div className="w-full flex flex-wrap items-stretch gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={handleOpenJournal}
                    className={`relative flex-[1.35] min-w-[104px] min-h-[48px] px-2 py-2 rounded-full font-semibold text-xs transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                      hc
                        ? 'bg-[#312B5B] hover:bg-[#433B78] text-[#F8F3EA] border-2 border-[#B8A9D9]'
                        : 'bg-[#3B3660]/90 hover:bg-[#49436F] text-[#F8F3EA] border border-[#B8A9D9]/45'
                    }`}>
                    <JournalBookIcon size={14} />
                    <span>Moon Journal</span>
                    {journalHasNew && (
                      <span
                        aria-label="New journal entries"
                        className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[#F2D68F] shadow-[0_0_8px_rgba(242,214,143,0.95)]"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenBoats}
                    className={`relative flex-1 min-w-[74px] min-h-[48px] px-2 py-2 rounded-full font-semibold text-xs transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                      hc
                        ? 'bg-[#312B5B] hover:bg-[#433B78] text-[#F8F3EA] border-2 border-[#F2D68F]'
                        : 'bg-[#3B3660]/90 hover:bg-[#49436F] text-[#F8F3EA] border border-[#B8A9D9]/45'
                    }`}>
                    <BoatNavIcon size={14} />
                    <span>Boats</span>
                    {boatsHasNew && (
                      <span
                        aria-label="New boats or trails available"
                        className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[#F2D68F] shadow-[0_0_8px_rgba(242,214,143,0.95)]"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      moonboatAudio.playUiTap();
                      setIsSettingsOpen(true);
                    }}
                    className={`flex-1 min-w-[82px] min-h-[48px] px-2 py-2 rounded-full font-semibold text-xs transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                      hc
                        ? 'bg-[#312B5B] hover:bg-[#433B78] text-[#F8F3EA] border-2 border-[#B8A9D9]'
                        : 'bg-[#3B3660]/90 hover:bg-[#49436F] text-[#F8F3EA] border border-[#B8A9D9]/45'
                    }`}>
                    <Settings size={14} />
                    <span>Settings</span>
                  </button>
                </div>
              </div>

              {(journeyProg.bestScore > 0 ||
                journeyProg.bestRelaxedScore > 0 ||
                journeyProg.lifetimeDistance > 0) && (
                <div
                  className={`inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 px-3 py-1 rounded-full text-xs text-[#B8D5E9] [@media(max-height:450px)]:hidden ${
                    hc
                      ? 'bg-[#2C2752] border-2 border-[#F2D68F]/70'
                      : 'bg-[#363158]/80 border border-[#F2D68F]/30'
                  }`}>
                  <span className="inline-flex items-center gap-1">
                    <Trophy size={12} className="text-[#F2D68F] shrink-0" />
                    <span>
                      {accessibility.gameMode === 'relaxed'
                        ? 'Relaxed Best:'
                        : 'Standard Best:'}{' '}
                      <span className="font-bold text-[#F2D68F]">
                        {(accessibility.gameMode === 'relaxed'
                          ? journeyProg.bestRelaxedScore
                          : journeyProg.bestScore
                        ).toLocaleString()}
                      </span>
                    </span>
                  </span>
                  <span className="text-[#B8A9D9]/60">·</span>
                  <span>
                    {journeyProg.lifetimeDistance.toLocaleString()}m drifted
                  </span>
                  <span className="text-[#B8A9D9]/60">·</span>
                  <span className="text-[#F2D68F]">
                    ☽ {journeyProg.lifetimeFragments.toLocaleString()}
                  </span>
                </div>
              )}

              <p className="text-xs text-[#B8A9D9] text-center leading-4 min-h-[1rem] overflow-hidden [@media(max-height:450px)]:hidden">
                {isMobile
                  ? accessibility.touchControlMode === 'buttons'
                    ? 'Tap Left / Right corner buttons to steer.'
                    : 'Drag left or right on the water to steer.'
                  : 'Drag to steer · A / D or Arrows'}
              </p>
            </div>
          </MenuOverlay>
        )}

      {/* ===================================================================== */}
      {/* MOON JOURNAL SCRAPBOOK & REDESIGNED PAPER BOAT SHOP BOUTIQUE          */}
      {/* ===================================================================== */}
      {isJournalOpen && (
        <MoonJournalModal
          progression={journeyProg}
          accessibility={accessibility}
          onClose={() => {
            unlockAudio();
            moonboatAudio.playUiTap();
            setIsJournalOpen(false);
          }}
          onOpenBoats={handleOpenBoats}
        />
      )}

      {isBoatsOpen && (
        <BoatShopModal
          progression={journeyProg}
          accessibility={accessibility}
          assets={assets}
          onUnlockBoat={handleUnlockBoatDesign}
          onEquipBoat={handleSelectBoatDesign}
          onUnlockWake={handleUnlockWakeEffect}
          onEquipWake={handleSelectWakeEffect}
          onClose={handleCloseBoats}
        />
      )}

      {/* ===================================================================== */}
      {/* SETTINGS & ACCESSIBILITY OVERLAY (Live effect, persisted cleanly)     */}
      {/* ===================================================================== */}
      {isSettingsOpen && (
        <SettingsModal
          accessibility={accessibility}
          musicMuted={musicMuted}
          sfxMuted={sfxMuted}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onUpdateAccessibility={handleUpdateAccessibility}
          onOpenHowToPlay={() => {
            unlockAudio();
            moonboatAudio.playUiTap();
            setIsHowToPlayOpen(true);
          }}
          onClose={() => {
            unlockAudio();
            moonboatAudio.playUiTap();
            setIsSettingsOpen(false);
          }}
          contextLabel={
            gameState.status === 'START'
              ? 'Settings'
              : 'Settings & Accessibility'
          }
        />
      )}

      {/* ===================================================================== */}
      {/* PAUSE OVERLAY (Compact 2-col grid, <= 4 total rows, 800x360 safe)     */}
      {/* ===================================================================== */}
      {(isGameMenuOpen || gameState.status === 'PAUSED') &&
        !isSettingsOpen &&
        !isHowToPlayOpen && (
          <MenuOverlay tone="neutral" zIndex={50}>
            <div
              style={
                reduced
                  ? undefined
                  : {animation: 'moonboatFadeUp 260ms ease-out both'}
              }
              className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center backdrop-blur-md rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl ${
                hc
                  ? 'bg-[#1D1B36]/96 border-2 border-[#F2D68F]/85'
                  : 'bg-[#292746]/92 border border-[#B8A9D9]/45'
              }`}>
              <h2
                className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl leading-tight font-bold tracking-wider text-[#F2D68F] text-center"
                style={{fontFamily: THEME.serifFont}}>
                Paused
              </h2>

              {/* ONLY primary Resume button is full-width */}
              <button
                type="button"
                autoFocus
                onClick={() => {
                  unlockAudio();
                  moonboatAudio.playUiTap();
                  setIsGameMenuOpen(false);
                  if (gameState.status === 'PAUSED') {
                    setGameState((prev) => ({...prev, status: 'PLAYING'}));
                  }
                }}
                className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-full bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer">
                <Play size={18} />
                <span>Resume</span>
              </button>

              {/* Compact active craft & mode indicator (hidden on short landscape) */}
              <div
                className={`w-full rounded-xl px-3 py-1.5 flex items-center justify-between text-xs [@media(max-height:450px)]:hidden ${
                  hc
                    ? 'bg-[#29254A] border-2 border-[#B8A9D9]/70 text-[#F8F3EA]'
                    : 'bg-[#363158]/75 border border-[#B8A9D9]/25 text-[#B8A9D9]'
                }`}>
                <span className="truncate">
                  <span className="text-[#F2D68F] font-semibold">
                    {activeBoatDesign.name}
                  </span>{' '}
                  ·{' '}
                  <span className="text-[#B8D5E9]">{activeWakeEffect.name}</span>
                </span>
                <span className="shrink-0 ml-2 font-semibold text-[#EBC0D1]">
                  {accessibility.gameMode === 'relaxed' ? 'Relaxed' : 'Standard'}
                </span>
              </div>

              {/* ALL secondary buttons in compact 2-column grid (<= 4 total rows including Resume) */}
              <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleMusic}
                  aria-pressed={!musicMuted}
                  className={`min-h-[48px] px-3 py-2 rounded-xl font-semibold text-sm [@media(max-height:450px)]:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    musicMuted
                      ? hc
                        ? 'bg-[#1D1A36] hover:bg-[#312B5B] text-[#E3DBF5] border-2 border-[#B8A9D9]/75'
                        : 'bg-[#2E2A4D] hover:bg-[#3B3660] text-[#B8A9D9] border border-[#B8A9D9]/35'
                      : hc
                        ? 'bg-[#36305E] hover:bg-[#463F77] text-[#F8F3EA] border-2 border-[#F2D68F]'
                        : 'bg-[#3B3660] hover:bg-[#49436F] text-[#F8F3EA] border border-[#F2D68F]/50'
                  }`}>
                  {musicMuted ? (
                    <VolumeX size={16} className="text-[#B8A9D9]" />
                  ) : (
                    <Volume2 size={16} className="text-[#F2D68F]" />
                  )}
                  <span>Music: {musicMuted ? 'Off' : 'On'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleSfx}
                  aria-pressed={!sfxMuted}
                  className={`min-h-[48px] px-3 py-2 rounded-xl font-semibold text-sm [@media(max-height:450px)]:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    sfxMuted
                      ? hc
                        ? 'bg-[#1D1A36] hover:bg-[#312B5B] text-[#E3DBF5] border-2 border-[#B8A9D9]/75'
                        : 'bg-[#2E2A4D] hover:bg-[#3B3660] text-[#B8A9D9] border border-[#B8A9D9]/35'
                      : hc
                        ? 'bg-[#324262] hover:bg-[#41557B] text-[#F8F3EA] border-2 border-[#B8D5E9]'
                        : 'bg-[#3B3660] hover:bg-[#49436F] text-[#F8F3EA] border border-[#B8D5E9]/50'
                  }`}>
                  {sfxMuted ? (
                    <VolumeX size={16} className="text-[#B8A9D9]" />
                  ) : (
                    <Volume2 size={16} className="text-[#B8D5E9]" />
                  )}
                  <span>SFX: {sfxMuted ? 'Off' : 'On'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    moonboatAudio.playUiTap();
                    setIsSettingsOpen(true);
                  }}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-[#F8F3EA] font-semibold text-sm [@media(max-height:450px)]:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    hc
                      ? 'bg-[#312B5B] hover:bg-[#433B78] border-2 border-[#B8A9D9]'
                      : 'bg-[#3B3660] hover:bg-[#49436F] border border-[#B8A9D9]/45'
                  }`}>
                  <Settings size={15} />
                  <span>Accessibility</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleAssist}
                  aria-pressed={assistOn}
                  className={`min-h-[48px] px-3 py-2 rounded-xl font-semibold text-sm [@media(max-height:450px)]:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    assistOn
                      ? hc
                        ? 'bg-[#3E5A69] border-2 border-[#B8D5E9] text-[#F8F3EA]'
                        : 'bg-[#526D79] border border-[#B8D5E9]/70 text-[#F8F3EA]'
                      : hc
                        ? 'bg-[#312B5B] hover:bg-[#433B78] border-2 border-[#B8A9D9] text-[#F8F3EA]'
                        : 'bg-[#3B3660] hover:bg-[#49436F] border border-[#B8A9D9]/45 text-[#F8F3EA]'
                  }`}>
                  <Sparkles size={15} />
                  <span>Assist: {assistOn ? 'On' : 'Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestartJourney}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-[#F2D68F] font-semibold text-sm [@media(max-height:450px)]:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    hc
                      ? 'bg-[#312B5B] hover:bg-[#433B78] border-2 border-[#F2D68F]'
                      : 'bg-[#3B3660] hover:bg-[#49436F] border border-[#F2D68F]/45'
                  }`}>
                  <RotateCw size={15} />
                  <span>Restart Journey</span>
                </button>

                <button
                  type="button"
                  onClick={handleReturnHome}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-[#EBC0D1] font-semibold text-sm [@media(max-height:450px)]:text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    hc
                      ? 'bg-[#312B5B] hover:bg-[#433B78] border-2 border-[#EBC0D1]'
                      : 'bg-[#3B3660] hover:bg-[#49436F] border border-[#EBC0D1]/45'
                  }`}>
                  <Home size={15} />
                  <span>Return to Title</span>
                </button>
              </div>
            </div>
          </MenuOverlay>
        )}

      {/* ===================================================================== */}
      {/* HOW TO PLAY OVERLAY (Stacks cleanly above Game Menu with solid card) */}
      {/* ===================================================================== */}
      {isHowToPlayOpen && (
        <MenuOverlay tone="neutral" zIndex={60}>
          <div
            className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl ${
              hc
                ? 'bg-[#1D1B36] border-2 border-[#F2D68F]'
                : 'bg-[#292746] border-2 border-[#F2D68F]/45'
            }`}>
            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl leading-tight font-bold tracking-wider text-[#F2D68F] text-center"
              style={{fontFamily: THEME.serifFont}}>
              How to Play
            </h2>

            <div
              className={`w-full space-y-2 text-xs sm:text-sm text-[#F8F3EA] rounded-xl p-3 ${
                hc
                  ? 'bg-[#29254A] border-2 border-[#B8A9D9]/75'
                  : 'bg-[#363158] border border-[#B8A9D9]/30'
              }`}>
              <p>
                <span className="font-bold text-[#F2D68F]">Steer Gently:</span>{' '}
                Drag left or right anywhere across the water (or use{' '}
                <span className="text-[#B8D5E9] font-semibold">
                  A / D / Arrow keys
                </span>
                ) to guide your paper boat smoothly down the river.
              </p>
              <p>
                <span className="font-bold text-[#F2D68F]">
                  Moon Fragments:
                </span>{' '}
                Follow glowing crescent arcs to build a consecutive streak up to{' '}
                <span className="text-[#EBC0D1] font-semibold">×3 points</span>.
                Every{' '}
                <span className="text-[#F2D68F] font-semibold">
                  {getConfig('fragmentsForSparkRestore')} fragments
                </span>{' '}
                restores a dimmed lantern spark.
              </p>
              <p>
                <span className="font-bold text-[#F2D68F]">
                  Lantern Sparks:
                </span>{' '}
                Avoid river rocks, branches, driftwood logs, and reed tufts
                marked by pale water foam. You begin with 3 warm lantern sparks.
              </p>
              <p>
                <span className="font-bold text-[#F2D68F]">
                  Scoring &amp; Arcs:
                </span>{' '}
                Every meter adds 1 point, moon fragments award 15–45 points with
                streaks, and sweeping a complete crescent arc adds a{' '}
                <span className="text-[#F2D68F] font-semibold">
                  +{ARC_COMPLETE_BONUS_POINTS} bonus
                </span>
                .
              </p>
              <p>
                <span className="font-bold text-[#B8D5E9]">Wind Rush:</span>{' '}
                Steer into glowing pastel wind currents along the river for a
                gentle forward speed surge.
              </p>
              <p className="text-[#B8D5E9]">
                Every meter and moon fragment stays in your Moon Journal—discover
                4 magical destinations, earn 7 illustrated badges, and unlock
                cosmetic paper boats and water wakes.
              </p>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                unlockAudio();
                moonboatAudio.playUiTap();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-full bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-bold text-base [@media(max-height:450px)]:text-sm transition-all cursor-pointer">
              Close
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ===================================================================== */}
      {/* GAME OVER OVERLAY ("Your journey has paused.")                        */}
      {/* ===================================================================== */}
      {gameState.status === 'GAME_OVER' && !anyOverlayOpen && (
          <MenuOverlay tone="neutral" zIndex={45}>
            <div
              style={
                reduced
                  ? undefined
                  : {animation: 'moonboatFadeUp 360ms ease-out both'}
              }
              className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center backdrop-blur-md rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-[0_18px_48px_rgba(20,18,40,0.7)] ${
                hc
                  ? 'bg-[#1D1B36]/96 border-2 border-[#F2D68F]/85'
                  : 'bg-[#292746]/92 border border-[#B8A9D9]/45'
              }`}>
              <div className="flex flex-col items-center text-center gap-1">
                <h2
                  className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl leading-tight font-bold text-[#F2D68F]"
                  style={{fontFamily: THEME.serifFont}}>
                  Your journey has paused.
                </h2>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {hud.runMode === 'relaxed' && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#526D79]/85 border border-[#B8D5E9]/65 text-[0.68rem] font-bold uppercase tracking-wider text-[#F8F3EA]">
                      Relaxed Mode
                    </span>
                  )}
                  {isNewBest && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#F2D68F]/25 to-[#F4D3BE]/25 border border-[#F2D68F]/65 text-[#F2D68F] text-xs font-bold shadow-[0_0_14px_rgba(242,214,143,0.3)]">
                      <Sparkles size={12} />
                      {hud.runMode === 'relaxed'
                        ? 'New Relaxed Best'
                        : 'New Personal Best'}
                    </span>
                  )}
                </div>
              </div>

              {/* Luminous Run Summary */}
              <div
                className={`w-full grid grid-cols-2 min-[400px]:grid-cols-4 gap-1.5 text-center rounded-xl p-2 [@media(max-height:450px)]:p-1.5 ${
                  hc
                    ? 'bg-[#29254A] border-2 border-[#B8A9D9]/75'
                    : 'bg-[#363158]/85 border border-[#B8A9D9]/30'
                }`}>
                <div className="min-w-0">
                  <div className="text-[0.6rem] sm:text-[0.65rem] uppercase tracking-wide text-[#B8A9D9] truncate">
                    Score
                  </div>
                  <div className="text-base sm:text-lg [@media(max-height:450px)]:text-sm font-bold text-[#F2D68F]">
                    {hud.score.toLocaleString()}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[0.6rem] sm:text-[0.65rem] uppercase tracking-wide text-[#B8A9D9] truncate">
                    Distance
                  </div>
                  <div className="text-base sm:text-lg [@media(max-height:450px)]:text-sm font-bold text-[#B8D5E9]">
                    {hud.distance}m
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[0.6rem] sm:text-[0.65rem] uppercase tracking-wide text-[#B8A9D9] truncate">
                    Fragments
                  </div>
                  <div className="text-base sm:text-lg [@media(max-height:450px)]:text-sm font-bold text-[#EBC0D1]">
                    {hud.fragments}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[0.6rem] sm:text-[0.65rem] uppercase tracking-wide text-[#B8A9D9] truncate">
                    Streak
                  </div>
                  <div className="text-base sm:text-lg [@media(max-height:450px)]:text-sm font-bold text-[#F4D3BE]">
                    {hud.bestStreak > 0
                      ? hud.bestStreakMultiplier > 1
                        ? `${hud.bestStreak} (×${hud.bestStreakMultiplier})`
                        : `${hud.bestStreak}`
                      : '—'}
                  </div>
                </div>
              </div>

              {/* Lifetime Journey Additions + Next Destination Progress */}
              <div
                className={`w-full rounded-xl p-2.5 flex flex-col gap-1.5 [@media(max-height:450px)]:hidden ${
                  hc
                    ? 'bg-[#29254A] border-2 border-[#B8A9D9]/70'
                    : 'bg-[#342F56]/80 border border-[#B8A9D9]/30'
                }`}>
                <div className="grid grid-cols-2 gap-2 text-[0.7rem]">
                  <div className="rounded-lg bg-[#2A264A]/80 px-2 py-1 border border-[#F2D68F]/35">
                    <div className="text-[0.6rem] uppercase tracking-wider text-[#B8A9D9]">
                      Moon Fragments
                    </div>
                    <div className="font-bold text-[#F2D68F]">
                      +{runEndDeltas.fragmentsAdded}{' '}
                      <span className="text-[#F8F3EA]/85 font-normal">
                        → {journeyProg.lifetimeFragments.toLocaleString()} total
                      </span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#2A264A]/80 px-2 py-1 border border-[#B8D5E9]/35">
                    <div className="text-[0.6rem] uppercase tracking-wider text-[#B8A9D9]">
                      Lifetime Journey
                    </div>
                    <div className="font-bold text-[#B8D5E9]">
                      +{runEndDeltas.distanceAdded}m{' '}
                      <span className="text-[#F8F3EA]/85 font-normal">
                        → {journeyProg.lifetimeDistance.toLocaleString()}m
                      </span>
                    </div>
                  </div>
                </div>

                {/* Next Destination Discovery Bar */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-[0.7rem]">
                    <span className="text-[#F8F3EA] font-semibold truncate">
                      {nextDestProg.allDiscovered
                        ? 'All 4 Destinations Discovered ✨'
                        : `Next Destination: ${nextDestProg.nextName}`}
                    </span>
                    {!nextDestProg.allDiscovered && (
                      <span className="text-[#B8D5E9] shrink-0">
                        {nextDestProg.remaining.toLocaleString()}m left
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#221F3B] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B8D5E9] to-[#F2D68F]"
                      style={{width: `${Math.round(nextDestProg.ratio * 100)}%`}}
                    />
                  </div>
                  {!nextCosmeticProg.allUnlocked && (
                    <div className="text-[0.65rem] text-[#EBC0D1] flex items-center justify-between">
                      <span className="truncate">
                        Next {nextCosmeticProg.kind === 'boat' ? 'Boat' : 'Trail'}:{' '}
                        <span className="text-[#F2D68F] font-semibold">
                          {nextCosmeticProg.name}
                        </span>
                      </span>
                      <span className="shrink-0 ml-2">
                        {nextCosmeticProg.current}/{nextCosmeticProg.target} ☽
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Separate Standard vs. Relaxed Personal Best */}
              <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs text-[#B8A9D9] text-center">
                <span className="inline-flex items-center gap-1">
                  <Trophy size={12} className="text-[#F2D68F] shrink-0" />
                  <span>
                    {hud.runMode === 'relaxed'
                      ? 'Relaxed Best:'
                      : 'Standard Best:'}{' '}
                    <span className="font-bold text-[#F8F3EA]">
                      {(hud.runMode === 'relaxed'
                        ? journeyProg.bestRelaxedScore
                        : journeyProg.bestScore
                      ).toLocaleString()}
                    </span>{' '}
                    ·{' '}
                    {(hud.runMode === 'relaxed'
                      ? journeyProg.bestRelaxedDistance
                      : journeyProg.bestDistance
                    ).toLocaleString()}
                    m
                  </span>
                </span>
                {hud.runMode === 'relaxed' && journeyProg.bestScore > 0 && (
                  <span className="text-[0.7rem] text-[#EBC0D1]">
                    (Standard Best: {journeyProg.bestScore.toLocaleString()})
                  </span>
                )}
              </div>

              {/* Newly Discovered Destinations, Available Boats/Trails & Achievements (Zero-delay!) */}
              {hasAnyRunReward && (
                <div
                  className={`w-full flex flex-col items-center gap-1 rounded-xl px-2.5 py-2 [@media(max-height:450px)]:hidden ${
                    hc
                      ? 'bg-[#29254A] border-2 border-[#F2D68F]'
                      : 'bg-[#38315C]/80 border border-[#F2D68F]/40'
                  }`}>
                  <div className="text-[0.65rem] uppercase tracking-[0.16em] text-[#F2D68F] font-semibold">
                    Earned This Journey
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {runNewlyEarned.destinations.map((id) => {
                      const d = getDestinationById(id);
                      if (!d) return null;
                      return (
                        <span
                          key={`d-${id}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#49436F] border border-[#F2D68F]/55 text-[0.7rem] text-[#F2D68F] font-semibold">
                          <DestinationIcon id={id} size={14} />
                          <span>{d.name}</span>
                        </span>
                      );
                    })}
                    {runNewlyEarned.boats.map((id) => {
                      const b = getBoatDesignById(id);
                      return (
                        <span
                          key={`b-${id}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#49436F] border border-[#EBC0D1]/55 text-[0.68rem] text-[#F8F3EA] font-medium">
                          <Sparkles size={10} className="text-[#EBC0D1]" />
                          <span>Available: {b.name}</span>
                        </span>
                      );
                    })}
                    {runNewlyEarned.wakes.map((id) => {
                      const w = getWakeEffectById(id);
                      return (
                        <span
                          key={`w-${id}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#49436F] border border-[#B8D5E9]/55 text-[0.68rem] text-[#B8D5E9] font-medium">
                          <Sparkles size={10} className="text-[#B8D5E9]" />
                          <span>Available: {w.name}</span>
                        </span>
                      );
                    })}
                    {runNewlyEarned.achievements.map((id) => {
                      const a = getAchievementById(id);
                      if (!a) return null;
                      return (
                        <span
                          key={`a-${id}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#49436F] border border-[#F4D3BE]/55 text-[0.7rem] text-[#F8F3EA] font-medium">
                          <AchievementIcon id={id} size={14} />
                          <span>{a.title}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action buttons: Primary Play Again (immediate, zero delay) + Share & Home */}
              <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleStartJourneyClick}
                  autoFocus
                  data-testid="start-button"
                  className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-full bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm transition-all shadow-[0_6px_20px_rgba(242,214,143,0.28)] flex items-center justify-center gap-2 cursor-pointer">
                  <RotateCw size={18} />
                  <span>Play Again</span>
                </button>

                <div className="w-full grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleShareResult}
                    className={`w-full min-h-[48px] px-3 py-2 rounded-full font-semibold text-sm [@media(max-height:450px)]:text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      shareFeedback
                        ? hc
                          ? 'bg-[#3E5A69] border-2 border-[#B8D5E9] text-[#F8F3EA]'
                          : 'bg-[#526D79] border border-[#B8D5E9]/70 text-[#F8F3EA]'
                        : hc
                          ? 'bg-[#312B5B] hover:bg-[#433B78] text-[#F2D68F] border-2 border-[#F2D68F]'
                          : 'bg-[#3B3660]/90 hover:bg-[#49436F] text-[#F2D68F] border border-[#F2D68F]/40'
                    }`}>
                    {shareFeedback ? <CheckIcon size={15} /> : <ShareIcon size={14} />}
                    <span className="truncate">
                      {shareFeedback ?? 'Share Result'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReturnHome}
                    className={`w-full min-h-[48px] px-3 py-2 rounded-full text-[#F8F3EA] font-semibold text-sm [@media(max-height:450px)]:text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      hc
                        ? 'bg-[#312B5B] hover:bg-[#433B78] border-2 border-[#B8A9D9]'
                        : 'bg-[#3B3660]/90 hover:bg-[#49436F] border border-[#B8A9D9]/40'
                    }`}>
                    <Home size={15} />
                    <span>Home</span>
                  </button>
                </div>
              </div>
            </div>
          </MenuOverlay>
        )}

      {/* Fallback Victory overlay (kept for SDK lifecycle completeness) */}
      {gameState.status === 'VICTORY' &&
        !isGameMenuOpen &&
        !isHowToPlayOpen && (
          <MenuOverlay tone="victory" zIndex={45}>
            <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#292746] border-2 border-[#F2D68F]/50 rounded-2xl p-5 gap-3 shadow-2xl">
              <h2
                className="text-3xl font-bold text-[#F2D68F]"
                style={{fontFamily: THEME.serifFont}}>
                Dawn Reached
              </h2>
              <p className="text-sm text-[#F8F3EA]">Final Score: {hud.score}</p>
              <button
                type="button"
                onClick={handleResetGameClick}
                autoFocus
                data-testid="start-button"
                className="w-full min-h-[48px] px-4 py-2.5 rounded-full bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] text-[#292746] font-bold text-base flex items-center justify-center gap-2 cursor-pointer">
                <RotateCw size={18} />
                <span>Play Again</span>
              </button>
            </div>
          </MenuOverlay>
        )}
    </div>
  );
}
