import {ACCESSIBILITY_PREFS_STORAGE_KEY} from './constants';

export type UiTextSize = 'small' | 'medium' | 'large';
export type TouchControlMode = 'drag' | 'buttons';
export type SteeringSensitivity = 'low' | 'normal' | 'high';
export type GameMode = 'standard' | 'relaxed';

export interface AccessibilityPrefs {
  reducedMotion: boolean;
  screenEffects: boolean;
  uiTextSize: UiTextSize;
  highContrastUi: boolean;
  touchControlMode: TouchControlMode;
  steeringSensitivity: SteeringSensitivity;
  gameMode: GameMode;
}

const VALID_TEXT_SIZES = new Set<UiTextSize>(['small', 'medium', 'large']);
const VALID_TOUCH_MODES = new Set<TouchControlMode>(['drag', 'buttons']);
const VALID_SENSITIVITIES = new Set<SteeringSensitivity>([
  'low',
  'normal',
  'high',
]);
const VALID_GAME_MODES = new Set<GameMode>(['standard', 'relaxed']);

function detectSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function createDefaultAccessibilityPrefs(): AccessibilityPrefs {
  return {
    reducedMotion: detectSystemReducedMotion(),
    screenEffects: true,
    uiTextSize: 'medium',
    highContrastUi: false,
    touchControlMode: 'drag',
    steeringSensitivity: 'normal',
    gameMode: 'standard',
  };
}

export function loadAccessibilityPrefs(): AccessibilityPrefs {
  const defaults = createDefaultAccessibilityPrefs();
  if (typeof window === 'undefined') return defaults;

  try {
    const raw = window.localStorage.getItem(ACCESSIBILITY_PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPrefs>;
    return {
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : defaults.reducedMotion,
      screenEffects:
        typeof parsed.screenEffects === 'boolean'
          ? parsed.screenEffects
          : defaults.screenEffects,
      uiTextSize:
        typeof parsed.uiTextSize === 'string' &&
        VALID_TEXT_SIZES.has(parsed.uiTextSize as UiTextSize)
          ? (parsed.uiTextSize as UiTextSize)
          : defaults.uiTextSize,
      highContrastUi:
        typeof parsed.highContrastUi === 'boolean'
          ? parsed.highContrastUi
          : defaults.highContrastUi,
      touchControlMode:
        typeof parsed.touchControlMode === 'string' &&
        VALID_TOUCH_MODES.has(parsed.touchControlMode as TouchControlMode)
          ? (parsed.touchControlMode as TouchControlMode)
          : defaults.touchControlMode,
      steeringSensitivity:
        typeof parsed.steeringSensitivity === 'string' &&
        VALID_SENSITIVITIES.has(
          parsed.steeringSensitivity as SteeringSensitivity,
        )
          ? (parsed.steeringSensitivity as SteeringSensitivity)
          : defaults.steeringSensitivity,
      gameMode:
        typeof parsed.gameMode === 'string' &&
        VALID_GAME_MODES.has(parsed.gameMode as GameMode)
          ? (parsed.gameMode as GameMode)
          : defaults.gameMode,
    };
  } catch {
    return defaults;
  }
}

export function saveAccessibilityPrefs(prefs: AccessibilityPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ACCESSIBILITY_PREFS_STORAGE_KEY,
      JSON.stringify(prefs),
    );
  } catch {
    // Ignore storage failures in sandboxed contexts.
  }
}

export interface SteeringTuningMultipliers {
  accel: number;
  maxSpeed: number;
  dragGain: number;
  steerRate: number;
}

export function getSteeringSensitivityMultipliers(
  sensitivity: SteeringSensitivity,
): SteeringTuningMultipliers {
  switch (sensitivity) {
    case 'low':
      return {accel: 0.72, maxSpeed: 0.78, dragGain: 0.76, steerRate: 0.82};
    case 'high':
      return {accel: 1.28, maxSpeed: 1.18, dragGain: 1.28, steerRate: 1.22};
    case 'normal':
    default:
      return {accel: 1.0, maxSpeed: 1.0, dragGain: 1.0, steerRate: 1.0};
  }
}

export function getRootFontSizePx(size: UiTextSize): string {
  switch (size) {
    case 'small':
      return '14.5px';
    case 'large':
      return '18px';
    case 'medium':
    default:
      return '16px';
  }
}
