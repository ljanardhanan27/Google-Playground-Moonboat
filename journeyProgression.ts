import {
  ACHIEVEMENTS,
  AchievementId,
  BOAT_DESIGNS,
  BoatDesignDef,
  BoatDesignId,
  DESTINATIONS,
  DestinationId,
  getBoatDesignById,
  getWakeEffectById,
  JOURNEY_STORAGE_KEY,
  PERSONAL_BEST_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  STEADY_HANDS_DISTANCE_METERS,
  WAKE_EFFECTS,
  WakeEffectDef,
  WakeEffectId,
} from './constants';

export type ShopItemState = 'LOCKED' | 'AVAILABLE' | 'UNLOCKED' | 'EQUIPPED';

export interface JourneyProgression {
  lifetimeDistance: number;
  lifetimeFragments: number;
  bestDistance: number;
  bestScore: number;
  bestFragments: number;
  bestStreak: number;
  /** Separate personal best records for optional Relaxed Mode (never mixed with Standard). */
  bestRelaxedScore: number;
  bestRelaxedDistance: number;
  journeysCompleted: number;
  lifetimeWindRushes: number;
  unlockedBoats: BoatDesignId[];
  selectedBoatId: BoatDesignId;
  unlockedWakes: WakeEffectId[];
  selectedWakeId: WakeEffectId;
  discoveredDestinations: DestinationId[];
  completedAchievements: AchievementId[];
  /** Prefixed unseen keys: 'boat:<id>', 'wake:<id>', 'dest:<id>', 'ach:<id>' */
  unseenUnlocks: string[];
  /** Deduplication ledger for threshold-met cosmetics already announced as AVAILABLE. */
  notifiedAvailableCosmetics: string[];
}

export interface RunNewlyEarned {
  destinations: DestinationId[];
  boats: BoatDesignId[];
  wakes: WakeEffectId[];
  achievements: AchievementId[];
}

export function createEmptyRunNewlyEarned(): RunNewlyEarned {
  return {
    destinations: [],
    boats: [],
    wakes: [],
    achievements: [],
  };
}

const VALID_BOAT_IDS = new Set<string>(BOAT_DESIGNS.map((b) => b.id));
const VALID_WAKE_IDS = new Set<string>(WAKE_EFFECTS.map((w) => w.id));
const VALID_DEST_IDS = new Set<string>(DESTINATIONS.map((d) => d.id));
const VALID_ACH_IDS = new Set<string>(ACHIEVEMENTS.map((a) => a.id));

const LEGACY_TINT_TO_BOAT: Record<string, BoatDesignId> = {
  ivory_classic: 'original_boat',
  mist_lavender: 'lavender_dream',
  blush_petal: 'blush_petal',
  moonlit_gold: 'golden_voyage',
  powder_sky: 'starlight',
};

function safeNonNegInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : fallback;
}

function dedupe<T>(items: readonly T[]): T[] {
  return Array.from(new Set(items));
}

export function createDefaultJourneyProgression(): JourneyProgression {
  return {
    lifetimeDistance: 0,
    lifetimeFragments: 0,
    bestDistance: 0,
    bestScore: 0,
    bestFragments: 0,
    bestStreak: 0,
    bestRelaxedScore: 0,
    bestRelaxedDistance: 0,
    journeysCompleted: 0,
    lifetimeWindRushes: 0,
    unlockedBoats: ['original_boat'],
    selectedBoatId: 'original_boat',
    unlockedWakes: ['water_wake'],
    selectedWakeId: 'water_wake',
    discoveredDestinations: [],
    completedAchievements: [],
    unseenUnlocks: [],
    notifiedAvailableCosmetics: ['boat:original_boat', 'wake:water_wake'],
  };
}

/**
 * Ensures every saved boat, wake, destination, and achievement is deduplicated
 * and preserved cleanly without wiping previously unlocked items, while letting
 * newly threshold-met cosmetics start in the AVAILABLE state to unlock in the Shop.
 */
function normalizeProgression(raw: JourneyProgression): JourneyProgression {
  const unlockedBoats = new Set<BoatDesignId>(['original_boat']);
  for (const id of raw.unlockedBoats) {
    if (VALID_BOAT_IDS.has(id)) unlockedBoats.add(id);
  }

  const unlockedWakes = new Set<WakeEffectId>(['water_wake']);
  for (const id of raw.unlockedWakes) {
    if (VALID_WAKE_IDS.has(id)) unlockedWakes.add(id);
  }

  const discoveredDestinations = new Set<DestinationId>();
  for (const id of raw.discoveredDestinations) {
    if (VALID_DEST_IDS.has(id)) discoveredDestinations.add(id);
  }
  for (const d of DESTINATIONS) {
    if (raw.lifetimeDistance >= d.requiredDistance) {
      discoveredDestinations.add(d.id);
    }
  }

  const completedAchievements = new Set<AchievementId>();
  for (const id of raw.completedAchievements) {
    if (VALID_ACH_IDS.has(id)) completedAchievements.add(id);
  }
  if (raw.journeysCompleted >= 1) completedAchievements.add('first_drift');
  if (raw.lifetimeFragments >= 25) completedAchievements.add('little_collector');
  if (raw.bestFragments >= 15) completedAchievements.add('moon_chaser');
  if (Math.max(raw.bestDistance, raw.bestRelaxedDistance) >= 1000) {
    completedAchievements.add('long_journey');
  }
  if (raw.lifetimeWindRushes >= 5) completedAchievements.add('wind_rider');
  if (discoveredDestinations.size >= DESTINATIONS.length) {
    completedAchievements.add('dream_explorer');
  }

  const selectedBoatId: BoatDesignId = unlockedBoats.has(raw.selectedBoatId)
    ? raw.selectedBoatId
    : 'original_boat';
  const selectedWakeId: WakeEffectId = unlockedWakes.has(raw.selectedWakeId)
    ? raw.selectedWakeId
    : 'water_wake';

  const unseenUnlocks = dedupe(
    raw.unseenUnlocks.filter((k) => typeof k === 'string' && k.length > 0),
  );

  const notified = new Set<string>(
    raw.notifiedAvailableCosmetics.filter(
      (k) => typeof k === 'string' && k.length > 0,
    ),
  );
  unlockedBoats.forEach((id) => notified.add(`boat:${id}`));
  unlockedWakes.forEach((id) => notified.add(`wake:${id}`));

  return {
    lifetimeDistance: Math.max(
      raw.lifetimeDistance,
      raw.bestDistance,
      raw.bestRelaxedDistance,
    ),
    lifetimeFragments: Math.max(raw.lifetimeFragments, raw.bestFragments),
    bestDistance: raw.bestDistance,
    bestScore: raw.bestScore,
    bestFragments: raw.bestFragments,
    bestStreak: raw.bestStreak,
    bestRelaxedScore: raw.bestRelaxedScore,
    bestRelaxedDistance: raw.bestRelaxedDistance,
    journeysCompleted: raw.journeysCompleted,
    lifetimeWindRushes: raw.lifetimeWindRushes,
    unlockedBoats: BOAT_DESIGNS.map((b) => b.id).filter((id) =>
      unlockedBoats.has(id),
    ),
    selectedBoatId,
    unlockedWakes: WAKE_EFFECTS.map((w) => w.id).filter((id) =>
      unlockedWakes.has(id),
    ),
    selectedWakeId,
    discoveredDestinations: DESTINATIONS.map((d) => d.id).filter((id) =>
      discoveredDestinations.has(id),
    ),
    completedAchievements: ACHIEVEMENTS.map((a) => a.id).filter((id) =>
      completedAchievements.has(id),
    ),
    unseenUnlocks,
    notifiedAvailableCosmetics: Array.from(notified),
  };
}

/**
 * Loads unified JourneyProgression from localStorage, migrating any Sprint 4/5/7
 * saves cleanly without ever losing previously unlocked boats, wakes, or records.
 */
export function loadJourneyProgression(): JourneyProgression {
  const base = createDefaultJourneyProgression();
  if (typeof window === 'undefined') return base;

  try {
    const rawV2 = window.localStorage.getItem(JOURNEY_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<JourneyProgression>;
      return normalizeProgression({
        lifetimeDistance: safeNonNegInt(parsed.lifetimeDistance, 0),
        lifetimeFragments: safeNonNegInt(parsed.lifetimeFragments, 0),
        bestDistance: safeNonNegInt(parsed.bestDistance, 0),
        bestScore: safeNonNegInt(parsed.bestScore, 0),
        bestFragments: safeNonNegInt(parsed.bestFragments, 0),
        bestStreak: safeNonNegInt(parsed.bestStreak, 0),
        bestRelaxedScore: safeNonNegInt(parsed.bestRelaxedScore, 0),
        bestRelaxedDistance: safeNonNegInt(parsed.bestRelaxedDistance, 0),
        journeysCompleted: safeNonNegInt(parsed.journeysCompleted, 0),
        lifetimeWindRushes: safeNonNegInt(parsed.lifetimeWindRushes, 0),
        unlockedBoats: Array.isArray(parsed.unlockedBoats)
          ? (parsed.unlockedBoats as BoatDesignId[])
          : ['original_boat'],
        selectedBoatId:
          typeof parsed.selectedBoatId === 'string' &&
          VALID_BOAT_IDS.has(parsed.selectedBoatId)
            ? (parsed.selectedBoatId as BoatDesignId)
            : 'original_boat',
        unlockedWakes: Array.isArray(parsed.unlockedWakes)
          ? (parsed.unlockedWakes as WakeEffectId[])
          : ['water_wake'],
        selectedWakeId:
          typeof parsed.selectedWakeId === 'string' &&
          VALID_WAKE_IDS.has(parsed.selectedWakeId)
            ? (parsed.selectedWakeId as WakeEffectId)
            : 'water_wake',
        discoveredDestinations: Array.isArray(parsed.discoveredDestinations)
          ? (parsed.discoveredDestinations as DestinationId[])
          : [],
        completedAchievements: Array.isArray(parsed.completedAchievements)
          ? (parsed.completedAchievements as AchievementId[])
          : [],
        unseenUnlocks: Array.isArray(parsed.unseenUnlocks)
          ? (parsed.unseenUnlocks as string[])
          : [],
        notifiedAvailableCosmetics: Array.isArray(
          parsed.notifiedAvailableCosmetics,
        )
          ? (parsed.notifiedAvailableCosmetics as string[])
          : [],
      });
    }

    // Migrate legacy Sprint 4/5 localStorage keys cleanly on first v2 load
    const migrated = createDefaultJourneyProgression();
    const rawBest = window.localStorage.getItem(PERSONAL_BEST_STORAGE_KEY);
    if (rawBest) {
      const pb = JSON.parse(rawBest) as {
        bestScore?: number;
        bestDistance?: number;
        bestFragments?: number;
        bestStreak?: number;
      };
      migrated.bestScore = safeNonNegInt(pb.bestScore, 0);
      migrated.bestDistance = safeNonNegInt(pb.bestDistance, 0);
      migrated.bestFragments = safeNonNegInt(pb.bestFragments, 0);
      migrated.bestStreak = safeNonNegInt(pb.bestStreak, 0);
      migrated.lifetimeDistance = migrated.bestDistance;
      migrated.lifetimeFragments = migrated.bestFragments;
      if (migrated.bestScore > 0 || migrated.bestDistance > 0) {
        migrated.journeysCompleted = 1;
      }
    }

    const rawLegacyProg = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (rawLegacyProg) {
      const lp = JSON.parse(rawLegacyProg) as {
        unlockedMilestones?: string[];
        selectedBoatTint?: string;
      };
      const milestoneCount = Array.isArray(lp.unlockedMilestones)
        ? lp.unlockedMilestones.length
        : 0;
      const legacyBoatOrder: Array<{req: number; id: BoatDesignId}> = [
        {req: 0, id: 'original_boat'},
        {req: 1, id: 'blush_petal'},
        {req: 2, id: 'lavender_dream'},
        {req: 3, id: 'starlight'},
        {req: 5, id: 'golden_voyage'},
      ];
      for (const entry of legacyBoatOrder) {
        if (milestoneCount >= entry.req) {
          migrated.unlockedBoats.push(entry.id);
        }
      }
      if (typeof lp.selectedBoatTint === 'string') {
        const mapped = LEGACY_TINT_TO_BOAT[lp.selectedBoatTint];
        if (mapped) {
          migrated.unlockedBoats.push(mapped);
          migrated.selectedBoatId = mapped;
        }
      }
    }

    const normalized = normalizeProgression(migrated);
    saveJourneyProgression(normalized);
    return normalized;
  } catch {
    return base;
  }
}

export function saveJourneyProgression(prog: JourneyProgression): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(prog));
    // Mirror Standard personal best key so legacy consumers remain compatible
    window.localStorage.setItem(
      PERSONAL_BEST_STORAGE_KEY,
      JSON.stringify({
        bestScore: prog.bestScore,
        bestDistance: prog.bestDistance,
        bestFragments: prog.bestFragments,
        bestStreak: prog.bestStreak,
      }),
    );
  } catch {
    // Ignore storage quota or sandbox restrictions safely.
  }
}

export function getBoatItemState(
  prog: JourneyProgression,
  boat: BoatDesignDef,
): ShopItemState {
  if (prog.selectedBoatId === boat.id && prog.unlockedBoats.includes(boat.id)) {
    return 'EQUIPPED';
  }
  if (prog.unlockedBoats.includes(boat.id)) {
    return 'UNLOCKED';
  }
  if (prog.lifetimeFragments >= boat.requiredFragments) {
    return 'AVAILABLE';
  }
  return 'LOCKED';
}

export function getWakeItemState(
  prog: JourneyProgression,
  wake: WakeEffectDef,
): ShopItemState {
  if (prog.selectedWakeId === wake.id && prog.unlockedWakes.includes(wake.id)) {
    return 'EQUIPPED';
  }
  if (prog.unlockedWakes.includes(wake.id)) {
    return 'UNLOCKED';
  }
  if (prog.lifetimeFragments >= wake.requiredFragments) {
    return 'AVAILABLE';
  }
  return 'LOCKED';
}

export function getAvailableCosmeticsCount(prog: JourneyProgression): {
  boats: number;
  wakes: number;
  total: number;
} {
  let boats = 0;
  for (const b of BOAT_DESIGNS) {
    if (getBoatItemState(prog, b) === 'AVAILABLE') boats++;
  }
  let wakes = 0;
  for (const w of WAKE_EFFECTS) {
    if (getWakeItemState(prog, w) === 'AVAILABLE') wakes++;
  }
  return {boats, wakes, total: boats + wakes};
}

/**
 * Claims an AVAILABLE boat into unlockedBoats without deducting lifetimeFragments.
 * Returns null if already unlocked or threshold is not yet met.
 */
export function claimCosmeticBoat(
  prog: JourneyProgression,
  boatId: BoatDesignId,
): JourneyProgression | null {
  const def = BOAT_DESIGNS.find((b) => b.id === boatId);
  if (!def) return null;
  if (prog.unlockedBoats.includes(boatId)) return null;
  if (prog.lifetimeFragments < def.requiredFragments) return null;

  const boatSet = new Set<BoatDesignId>(prog.unlockedBoats);
  boatSet.add(boatId);
  const notified = new Set<string>(prog.notifiedAvailableCosmetics);
  notified.add(`boat:${boatId}`);

  return {
    ...prog,
    unlockedBoats: BOAT_DESIGNS.map((b) => b.id).filter((id) => boatSet.has(id)),
    unseenUnlocks: prog.unseenUnlocks.filter((k) => k !== `boat:${boatId}`),
    notifiedAvailableCosmetics: Array.from(notified),
  };
}

/**
 * Claims an AVAILABLE trail/wake into unlockedWakes without deducting lifetimeFragments.
 * Returns null if already unlocked or threshold is not yet met.
 */
export function claimCosmeticWake(
  prog: JourneyProgression,
  wakeId: WakeEffectId,
): JourneyProgression | null {
  const def = WAKE_EFFECTS.find((w) => w.id === wakeId);
  if (!def) return null;
  if (prog.unlockedWakes.includes(wakeId)) return null;
  if (prog.lifetimeFragments < def.requiredFragments) return null;

  const wakeSet = new Set<WakeEffectId>(prog.unlockedWakes);
  wakeSet.add(wakeId);
  const notified = new Set<string>(prog.notifiedAvailableCosmetics);
  notified.add(`wake:${wakeId}`);

  return {
    ...prog,
    unlockedWakes: WAKE_EFFECTS.map((w) => w.id).filter((id) => wakeSet.has(id)),
    unseenUnlocks: prog.unseenUnlocks.filter((k) => k !== `wake:${wakeId}`),
    notifiedAvailableCosmetics: Array.from(notified),
  };
}

export interface ProgressEvaluationInput {
  prog: JourneyProgression;
  liveLifetimeDistance: number;
  liveLifetimeFragments: number;
  liveLifetimeWindRushes: number;
  runDistance: number;
  runFragments: number;
  hitCountThisRun: number;
  journeyCompletedNow?: boolean;
}

export interface ProgressEvaluationResult {
  nextProg: JourneyProgression;
  newDestinations: DestinationId[];
  /** Newly AVAILABLE boats (threshold just met; player unlocks cleanly in the Shop). */
  newBoats: BoatDesignId[];
  /** Newly AVAILABLE wakes/trails (threshold just met; player unlocks cleanly in the Shop). */
  newWakes: WakeEffectId[];
  newAchievements: AchievementId[];
  changed: boolean;
}

/**
 * Evaluates all destinations, newly AVAILABLE cosmetic boats/wakes, and 7 achievements
 * with strict deduplication so no notification or reward is ever triggered twice.
 */
export function evaluateJourneyUnlocks(
  input: ProgressEvaluationInput,
): ProgressEvaluationResult {
  const {
    prog,
    liveLifetimeDistance,
    liveLifetimeFragments,
    liveLifetimeWindRushes,
    runDistance,
    runFragments,
    hitCountThisRun,
    journeyCompletedNow = false,
  } = input;

  const newDestinations: DestinationId[] = [];
  const newBoats: BoatDesignId[] = [];
  const newWakes: WakeEffectId[] = [];
  const newAchievements: AchievementId[] = [];

  const destSet = new Set<DestinationId>(prog.discoveredDestinations);
  for (const dest of DESTINATIONS) {
    if (!destSet.has(dest.id) && liveLifetimeDistance >= dest.requiredDistance) {
      destSet.add(dest.id);
      newDestinations.push(dest.id);
    }
  }

  const unlockedBoatSet = new Set<BoatDesignId>(prog.unlockedBoats);
  const notifiedSet = new Set<string>(prog.notifiedAvailableCosmetics);
  for (const boat of BOAT_DESIGNS) {
    const key = `boat:${boat.id}`;
    if (
      !unlockedBoatSet.has(boat.id) &&
      !notifiedSet.has(key) &&
      liveLifetimeFragments >= boat.requiredFragments
    ) {
      notifiedSet.add(key);
      newBoats.push(boat.id);
    }
  }

  const unlockedWakeSet = new Set<WakeEffectId>(prog.unlockedWakes);
  for (const wake of WAKE_EFFECTS) {
    const key = `wake:${wake.id}`;
    if (
      !unlockedWakeSet.has(wake.id) &&
      !notifiedSet.has(key) &&
      liveLifetimeFragments >= wake.requiredFragments
    ) {
      notifiedSet.add(key);
      newWakes.push(wake.id);
    }
  }

  const achSet = new Set<AchievementId>(prog.completedAchievements);
  const checkAch = (id: AchievementId, condition: boolean) => {
    if (!achSet.has(id) && condition) {
      achSet.add(id);
      newAchievements.push(id);
    }
  };

  const effectiveJourneys =
    prog.journeysCompleted + (journeyCompletedNow ? 1 : 0);
  checkAch('first_drift', effectiveJourneys >= 1);
  checkAch('little_collector', liveLifetimeFragments >= 25);
  checkAch('moon_chaser', runFragments >= 15);
  checkAch('long_journey', runDistance >= 1000);
  checkAch(
    'steady_hands',
    runDistance >= STEADY_HANDS_DISTANCE_METERS && hitCountThisRun === 0,
  );
  checkAch('wind_rider', liveLifetimeWindRushes >= 5);
  checkAch('dream_explorer', destSet.size >= DESTINATIONS.length);

  const changed =
    newDestinations.length > 0 ||
    newBoats.length > 0 ||
    newWakes.length > 0 ||
    newAchievements.length > 0;

  if (!changed) {
    return {
      nextProg: prog,
      newDestinations,
      newBoats,
      newWakes,
      newAchievements,
      changed: false,
    };
  }

  const unseen = new Set<string>(prog.unseenUnlocks);
  newDestinations.forEach((id) => unseen.add(`dest:${id}`));
  newBoats.forEach((id) => unseen.add(`boat:${id}`));
  newWakes.forEach((id) => unseen.add(`wake:${id}`));
  newAchievements.forEach((id) => unseen.add(`ach:${id}`));

  const nextProg: JourneyProgression = {
    ...prog,
    discoveredDestinations: DESTINATIONS.map((d) => d.id).filter((id) =>
      destSet.has(id),
    ),
    completedAchievements: ACHIEVEMENTS.map((a) => a.id).filter((id) =>
      achSet.has(id),
    ),
    unseenUnlocks: Array.from(unseen),
    notifiedAvailableCosmetics: Array.from(notifiedSet),
  };

  return {
    nextProg,
    newDestinations,
    newBoats,
    newWakes,
    newAchievements,
    changed: true,
  };
}

export interface NextDestinationProgress {
  nextName: string | null;
  current: number;
  target: number;
  remaining: number;
  ratio: number;
  allDiscovered: boolean;
}

export function getNextDestinationProgress(
  prog: JourneyProgression,
): NextDestinationProgress {
  const discovered = new Set(prog.discoveredDestinations);
  const next = DESTINATIONS.find((d) => !discovered.has(d.id));
  if (!next) {
    return {
      nextName: null,
      current: prog.lifetimeDistance,
      target: DESTINATIONS[DESTINATIONS.length - 1].requiredDistance,
      remaining: 0,
      ratio: 1,
      allDiscovered: true,
    };
  }
  const prevTarget =
    DESTINATIONS.filter((d) => d.requiredDistance < next.requiredDistance).pop()
      ?.requiredDistance ?? 0;
  const span = Math.max(1, next.requiredDistance - prevTarget);
  const ratio = Math.min(
    1,
    Math.max(0, (prog.lifetimeDistance - prevTarget) / span),
  );
  return {
    nextName: next.name,
    current: prog.lifetimeDistance,
    target: next.requiredDistance,
    remaining: Math.max(0, next.requiredDistance - prog.lifetimeDistance),
    ratio,
    allDiscovered: false,
  };
}

export interface NextCosmeticProgress {
  kind: 'boat' | 'wake' | null;
  name: string | null;
  current: number;
  target: number;
  remaining: number;
  ratio: number;
  allUnlocked: boolean;
  readyToClaim: boolean;
}

export function getNextCosmeticProgress(
  prog: JourneyProgression,
): NextCosmeticProgress {
  const pending: Array<{
    kind: 'boat' | 'wake';
    name: string;
    target: number;
    available: boolean;
  }> = [];

  for (const b of BOAT_DESIGNS) {
    const st = getBoatItemState(prog, b);
    if (st === 'LOCKED' || st === 'AVAILABLE') {
      pending.push({
        kind: 'boat',
        name: b.name,
        target: b.requiredFragments,
        available: st === 'AVAILABLE',
      });
    }
  }

  for (const w of WAKE_EFFECTS) {
    const st = getWakeItemState(prog, w);
    if (st === 'LOCKED' || st === 'AVAILABLE') {
      pending.push({
        kind: 'wake',
        name: w.name,
        target: w.requiredFragments,
        available: st === 'AVAILABLE',
      });
    }
  }

  pending.sort((a, b) => a.target - b.target);
  const next = pending[0];
  if (!next) {
    return {
      kind: null,
      name: null,
      current: prog.lifetimeFragments,
      target: 220,
      remaining: 0,
      ratio: 1,
      allUnlocked: true,
      readyToClaim: false,
    };
  }

  return {
    kind: next.kind,
    name: next.name,
    current: prog.lifetimeFragments,
    target: next.target,
    remaining: Math.max(0, next.target - prog.lifetimeFragments),
    ratio: Math.min(
      1,
      Math.max(0, prog.lifetimeFragments / Math.max(1, next.target)),
    ),
    allUnlocked: false,
    readyToClaim: next.available,
  };
}

export function hasUnseenJournalItems(prog: JourneyProgression): boolean {
  return prog.unseenUnlocks.some(
    (k) => k.startsWith('dest:') || k.startsWith('ach:'),
  );
}

export function hasUnseenCosmeticItems(prog: JourneyProgression): boolean {
  return (
    getAvailableCosmeticsCount(prog).total > 0 ||
    prog.unseenUnlocks.some(
      (k) => k.startsWith('boat:') || k.startsWith('wake:'),
    )
  );
}

export function isItemUnseen(
  prog: JourneyProgression,
  prefix: 'boat' | 'wake' | 'dest' | 'ach',
  id: string,
): boolean {
  return prog.unseenUnlocks.includes(`${prefix}:${id}`);
}

export function clearUnseenByPrefixes(
  prog: JourneyProgression,
  prefixes: ReadonlyArray<'boat' | 'wake' | 'dest' | 'ach'>,
): JourneyProgression {
  const nextUnseen = prog.unseenUnlocks.filter(
    (k) => !prefixes.some((p) => k.startsWith(`${p}:`)),
  );
  if (nextUnseen.length === prog.unseenUnlocks.length) return prog;
  return {...prog, unseenUnlocks: nextUnseen};
}

export function clearUnseenKey(
  prog: JourneyProgression,
  key: string,
): JourneyProgression {
  if (!prog.unseenUnlocks.includes(key)) return prog;
  return {
    ...prog,
    unseenUnlocks: prog.unseenUnlocks.filter((k) => k !== key),
  };
}

export function getCosmeticSummary(prog: JourneyProgression): {
  selectedBoatName: string;
  selectedWakeName: string;
  boatsUnlocked: number;
  boatsTotal: number;
  wakesUnlocked: number;
  wakesTotal: number;
  availableCount: number;
} {
  return {
    selectedBoatName: getBoatDesignById(prog.selectedBoatId).name,
    selectedWakeName: getWakeEffectById(prog.selectedWakeId).name,
    boatsUnlocked: prog.unlockedBoats.length,
    boatsTotal: BOAT_DESIGNS.length,
    wakesUnlocked: prog.unlockedWakes.length,
    wakesTotal: WAKE_EFFECTS.length,
    availableCount: getAvailableCosmeticsCount(prog).total,
  };
}
