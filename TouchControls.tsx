import React, {useEffect, useRef, useState} from 'react';

export interface TouchState {
  /** Direct drag steering state on the river canvas. */
  dragActive: boolean;
  dragPointerId: number | null;
  dragStartX: number;
  dragCurrentX: number;
  boatStartX: number;
  hasDragged: boolean;
  /** Held state for optional accessible Left / Right touch steering buttons. */
  held: Record<string, boolean>;
  taps: Record<string, number>;
  usingTouch: boolean;
}

const isCoarsePointer = (): boolean =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ?? false);

export const createTouchState = (
  usingTouch = isCoarsePointer(),
): TouchState => ({
  dragActive: false,
  dragPointerId: null,
  dragStartX: 0,
  dragCurrentX: 0,
  boatStartX: 0,
  hasDragged: false,
  held: {},
  taps: {},
  usingTouch,
});

/**
 * Tracks active pointer mode (touch/pen vs mouse/keyboard) without ever
 * hard-disabling keyboard controls or shifting modal CTA layouts.
 */
export function useTouchMode(
  touch: React.MutableRefObject<TouchState>,
): boolean {
  const [showTouchControls, setShowTouchControls] = useState(isCoarsePointer);

  useEffect(() => {
    touch.current.usingTouch = isCoarsePointer();
    let deferredTouch: boolean | null = null;
    let flushTimer = 0;

    const clearDeferred = () => {
      deferredTouch = null;
      if (flushTimer) {
        window.clearTimeout(flushTimer);
        flushTimer = 0;
      }
    };

    const clearActiveTouches = () => {
      touch.current.dragActive = false;
      touch.current.dragPointerId = null;
      touch.current.hasDragged = false;
      touch.current.held = {};
      touch.current.taps = {};
    };

    const onPointerDown = (e: PointerEvent) => {
      const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
      touch.current.usingTouch = isTouch;
      if (!isTouch) clearActiveTouches();
      const inModal = (e.target as Element | null)?.closest?.(
        '[data-playground-modal="true"], [data-overlay-container], dialog, [role="dialog"]',
      );
      if (inModal) {
        if (flushTimer) {
          window.clearTimeout(flushTimer);
          flushTimer = 0;
        }
        deferredTouch = isTouch;
        return;
      }
      clearDeferred();
      setShowTouchControls(isTouch);
    };

    const flushNow = () => {
      if (deferredTouch === null) return;
      const next = deferredTouch;
      clearDeferred();
      if (!next) clearActiveTouches();
      setShowTouchControls(next);
    };

    const scheduleFallbackFlush = () => {
      if (deferredTouch === null) return;
      if (flushTimer) window.clearTimeout(flushTimer);
      flushTimer = window.setTimeout(flushNow, 120);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.isComposing ||
        e.keyCode === 229 ||
        el?.isContentEditable ||
        el?.closest?.('input, textarea, select')
      ) {
        return;
      }
      if (
        e.key === 'Unidentified' ||
        e.key.startsWith('AudioVolume') ||
        e.key.startsWith('Media')
      ) {
        return;
      }
      clearDeferred();
      touch.current.usingTouch = false;
      clearActiveTouches();
      setShowTouchControls(false);
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('click', flushNow, false);
    window.addEventListener('pointerup', scheduleFallbackFlush, true);
    window.addEventListener('pointercancel', scheduleFallbackFlush, true);
    window.addEventListener('blur', flushNow);
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      clearDeferred();
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('click', flushNow, false);
      window.removeEventListener('pointerup', scheduleFallbackFlush, true);
      window.removeEventListener('pointercancel', scheduleFallbackFlush, true);
      window.removeEventListener('blur', flushNow);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [touch]);

  return showTouchControls;
}

const showPressed = (el: HTMLElement, pressed: boolean) => {
  el.style.opacity = pressed ? '0.92' : '';
};

/**
 * Multi-touch safe HoldButton for optional accessible Left / Right touch steering.
 * Tracks its own pointerId, uses guarded pointer capture, releases cleanly on
 * pointerup / pointercancel / lostpointercapture, and cleans up on unmount.
 */
export function HoldButton({
  touch,
  name,
  ariaLabel,
  className = '',
  style,
  children,
}: {
  touch: React.MutableRefObject<TouchState>;
  name: string;
  ariaLabel: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  const pointerId = useRef<number | null>(null);

  useEffect(
    () => () => {
      touch.current.held[name] = false;
    },
    [touch, name],
  );

  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    touch.current.held[name] = false;
    showPressed(e.currentTarget, false);
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={`touch-none select-none pointer-events-auto ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerId.current = e.pointerId;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore stale pointerId capture errors
          }
        }
        touch.current.held[name] = true;
        touch.current.taps[name] = (touch.current.taps[name] ?? 0) + 1;
        showPressed(e.currentTarget, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}>
      {children}
    </button>
  );
}

/**
 * Resets transient touch/drag/held state on game phase changes, menu opens,
 * blur, or tab visibility loss so steering never latches stuck.
 */
export function useTouchReset(
  touch: React.MutableRefObject<TouchState>,
  resetKey?: unknown,
  showTouchControls?: boolean,
  isGameMenuOpen?: boolean,
) {
  useEffect(() => {
    touch.current = createTouchState(touch.current.usingTouch);
  }, [touch, resetKey, isGameMenuOpen]);

  useEffect(() => {
    if (showTouchControls === false) {
      touch.current.dragActive = false;
      touch.current.dragPointerId = null;
      touch.current.hasDragged = false;
      touch.current.held = {};
      touch.current.taps = {};
    }
  }, [touch, showTouchControls]);

  useEffect(() => {
    const reset = () => {
      touch.current = createTouchState(touch.current.usingTouch);
    };
    const onVisibility = () => {
      if (document.hidden) reset();
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [touch]);
}

/** Dead-zone + power response curve for smooth analog steering in [-1, 1]. */
export function shapeAxis(raw: number, deadZone = 0.08, expo = 1.45): number {
  const a = Math.abs(raw);
  if (a <= deadZone) return 0;
  return (
    Math.sign(raw) *
    Math.pow(Math.min(1, (a - deadZone) / (1 - deadZone)), expo)
  );
}

/** Frame-rate independent exponential smoothing toward target. */
export function approach(
  current: number,
  target: number,
  rate: number,
  dt: number,
): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}
