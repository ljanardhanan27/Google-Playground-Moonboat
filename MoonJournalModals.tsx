// tslint:disable
/* eslint-disable */
import {Sparkles, Trophy, X} from 'lucide-react';
import React, {useId, useLayoutEffect, useRef} from 'react';
import {AccessibilityPrefs} from './accessibility';
import {
  ACHIEVEMENTS,
  AchievementId,
  BoatDesignDef,
  DESTINATIONS,
  DestinationId,
  THEME,
  WakeEffectDef,
} from './constants';
import {
  getCosmeticSummary,
  getNextCosmeticProgress,
  getNextDestinationProgress,
  JourneyProgression,
} from './journeyProgression';
import {useOverlayFocusNavigation} from './utils/helper';

/** Delicate bespoke inline SVG storybook icons for all 4 river destinations. */
export function DestinationIcon({
  id,
  size = 28,
}: {
  id: DestinationId;
  size?: number;
}) {
  switch (id) {
    case 'first_light':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M5 22 Q16 18 27 22" stroke="#F4D3BE" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M9 22 A7 7 0 0 1 23 22" fill="#F2D68F" fillOpacity="0.85" />
          <path d="M16 7 V11 M8.5 11.5 L11 14 M23.5 11.5 L21 14" stroke="#F4D3BE" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M8 26 Q16 24 24 26" stroke="#B8D5E9" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    case 'firefly_garden':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M16 25 C10 25 6 21.5 6 18 C6 15.5 10 13.5 14.5 14 L16 18 L19.5 14.5 C23.5 15.2 26 17 26 19.5 C26 22.8 21.5 25 16 25 Z"
            fill="#526D79"
            stroke="#B8D5E9"
            strokeWidth="1.3"
          />
          <circle cx="16" cy="17.5" r="2.8" fill="#EBC0D1" />
          <circle cx="10" cy="10" r="2.1" fill="#F2D68F" />
          <circle cx="22.5" cy="9" r="1.7" fill="#F8F3EA" />
          <circle cx="24" cy="14" r="1.3" fill="#F2D68F" opacity="0.85" />
        </svg>
      );
    case 'starlight_cove':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M7 18 L13 11 L20 14 L26 8"
            stroke="#B8D5E9"
            strokeWidth="1.3"
            strokeDasharray="2 2"
            strokeLinecap="round"
          />
          <circle cx="7" cy="18" r="2" fill="#F8F3EA" />
          <circle cx="13" cy="11" r="2.4" fill="#F2D68F" />
          <circle cx="20" cy="14" r="1.9" fill="#B8D5E9" />
          <circle cx="26" cy="8" r="2.2" fill="#F8F3EA" />
          <path d="M6 24 Q16 21 26 24" stroke="#B8A9D9" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'moonlit_falls':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M11 7 C11 13 10.5 18 10.5 23 M16 6 C16 13 16 18 16 24 M21 7 C21 13 21.5 18 21.5 23"
            stroke="#B8D5E9"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.85"
          />
          <ellipse cx="16" cy="24.5" rx="9.5" ry="3" stroke="#EBC0D1" strokeWidth="1.4" fill="#B8A9D9" fillOpacity="0.25" />
          <circle cx="23.5" cy="9" r="2.2" fill="#F2D68F" opacity="0.85" />
        </svg>
      );
  }
}

/** Delicate bespoke inline SVG storybook badges for all 7 Moonboat achievements. */
export function AchievementIcon({
  id,
  size = 26,
}: {
  id: AchievementId;
  size?: number;
}) {
  switch (id) {
    case 'first_drift':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M6 19 L16 9 L26 19 L21 22 H11 Z" fill="#F8F3EA" stroke="#B8D5E9" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M16 9 V22" stroke="#EBC0D1" strokeWidth="1.3" />
          <path d="M5 25 Q11 23 16 25 T27 25" stroke="#B8D5E9" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'little_collector':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M19 8 A8.5 8.5 0 1 0 24.5 21.5 A6.6 6.6 0 1 1 19 8 Z"
            fill="#F2D68F"
          />
          <circle cx="22.5" cy="11.5" r="1.6" fill="#F8F3EA" />
          <circle cx="25.5" cy="16" r="1.2" fill="#EBC0D1" />
        </svg>
      );
    case 'moon_chaser':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M7 22 Q16 8 25 22" stroke="#F4D3BE" strokeWidth="1.3" strokeDasharray="2 2.5" strokeLinecap="round" />
          <circle cx="9.5" cy="18.5" r="2.4" fill="#F2D68F" />
          <circle cx="16" cy="12" r="3.1" fill="#F8F3EA" />
          <circle cx="22.5" cy="18.5" r="2.4" fill="#EBC0D1" />
        </svg>
      );
    case 'long_journey':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M10 26 C18 22 10 18 16 14 C22 10 14 7 20 5"
            stroke="#B8D5E9"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="20.5" cy="5.5" r="2.2" fill="#F2D68F" />
          <circle cx="10" cy="26" r="1.8" fill="#EBC0D1" />
        </svg>
      );
    case 'steady_hands':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M16 6 C19.5 11.5 22 14.5 22 18.5 A6 6 0 1 1 10 18.5 C10 14.5 12.5 11.5 16 6 Z"
            fill="#F2D68F"
            fillOpacity="0.9"
          />
          <path
            d="M16 12 C18 15 19 16.8 19 19 A3 3 0 1 1 13 19 C13 16.8 14 15 16 12 Z"
            fill="#F8F3EA"
          />
        </svg>
      );
    case 'wind_rider':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M5 13 H20 A3.2 3.2 0 1 0 17.5 8.5" stroke="#B8D5E9" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M7 18.5 H24 A2.8 2.8 0 1 1 21.8 23" stroke="#F2D68F" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M9 24 H17" stroke="#F8F3EA" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
        </svg>
      );
    case 'dream_explorer':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="9.5" stroke="#B8A9D9" strokeWidth="1.5" />
          <path d="M16 7.5 L18.4 13.6 L24.5 16 L18.4 18.4 L16 24.5 L13.6 18.4 L7.5 16 L13.6 13.6 Z" fill="#EBC0D1" />
          <circle cx="16" cy="16" r="2.2" fill="#F8F3EA" />
        </svg>
      );
  }
}

/** Mini handmade paper boat preview swatch for collection cards. */
export function PaperBoatPreviewSwatch({boat}: {boat: BoatDesignDef}) {
  return (
    <svg width={44} height={28} viewBox="0 0 44 28" fill="none" aria-hidden="true">
      <path
        d="M3 16 L22 5 L41 16 L32 23 H12 Z"
        fill={boat.swatchPrimary}
        stroke="#292746"
        strokeOpacity="0.28"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M22 5 L15 23 H29 Z" fill={boat.swatchAccent} fillOpacity="0.58" />
      <circle cx="22" cy="15.5" r="3.4" fill={boat.swatchLantern} />
      {boat.hasStarlightSpecks && (
        <>
          <circle cx="13" cy="15" r="1.1" fill="#F8F3EA" />
          <circle cx="31" cy="14.5" r="1.1" fill="#F8F3EA" />
        </>
      )}
    </svg>
  );
}

/** Mini cosmetic wake trail preview swatch for collection cards. */
export function WakePreviewSwatch({wake}: {wake: WakeEffectDef}) {
  return (
    <svg width={40} height={26} viewBox="0 0 40 26" fill="none" aria-hidden="true">
      <path
        d="M17 5 Q11 14 6 22 M23 5 Q29 14 34 22"
        stroke={wake.swatchSecondary}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M19 5 Q14 14 10 21 M21 5 Q26 14 30 21"
        stroke={wake.swatchPrimary}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {wake.id === 'sparkle_wake' && (
        <>
          <circle cx="13" cy="16" r="1.7" fill="#F2D68F" />
          <circle cx="27" cy="13" r="1.5" fill="#F8F3EA" />
          <circle cx="20" cy="20" r="1.4" fill="#F2D68F" />
        </>
      )}
      {wake.id === 'firefly_wake' && (
        <>
          <circle cx="11" cy="15" r="2.2" fill="#F2D68F" fillOpacity="0.9" />
          <circle cx="28" cy="17" r="2.0" fill="#EBC0D1" fillOpacity="0.9" />
          <circle cx="20" cy="19" r="1.8" fill="#F8F3EA" fillOpacity="0.85" />
        </>
      )}
      {wake.id === 'golden_stardust_wake' && (
        <>
          <circle cx="14" cy="13" r="1.5" fill="#F2D68F" />
          <circle cx="26" cy="15" r="1.6" fill="#F4D3BE" />
          <circle cx="18" cy="19" r="1.5" fill="#F2D68F" />
          <circle cx="23" cy="22" r="1.2" fill="#EBC0D1" />
        </>
      )}
    </svg>
  );
}

function getAchievementProgressLabel(
  id: AchievementId,
  prog: JourneyProgression,
): string | null {
  switch (id) {
    case 'first_drift':
      return `${Math.min(1, prog.journeysCompleted)} / 1`;
    case 'little_collector':
      return `${Math.min(25, prog.lifetimeFragments)} / 25`;
    case 'moon_chaser':
      return `Best: ${Math.min(15, prog.bestFragments)} / 15`;
    case 'long_journey':
      return `Best: ${Math.min(
        1000,
        Math.max(prog.bestDistance, prog.bestRelaxedDistance),
      ).toLocaleString()} / 1,000m`;
    case 'steady_hands':
      return null;
    case 'wind_rider':
      return `${Math.min(5, prog.lifetimeWindRushes)} / 5`;
    case 'dream_explorer':
      return `${prog.discoveredDestinations.length} / ${DESTINATIONS.length}`;
  }
}

export interface MoonJournalModalProps {
  progression: JourneyProgression;
  accessibility: AccessibilityPrefs;
  onClose: () => void;
  onOpenBoats: () => void;
}

export function MoonJournalModal({
  progression,
  accessibility,
  onClose,
  onOpenBoats,
}: MoonJournalModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlayFocusNavigation(containerRef, true);

  useLayoutEffect(() => {
    const previousActive =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null;
    return () => {
      if (previousActive && previousActive.isConnected) {
        previousActive.focus();
      }
    };
  }, []);

  const nextDest = getNextDestinationProgress(progression);
  const nextCosmetic = getNextCosmeticProgress(progression);
  const cosmeticSummary = getCosmeticSummary(progression);
  const discoveredSet = new Set(progression.discoveredDestinations);
  const completedSet = new Set(progression.completedAchievements);
  const hc = accessibility.highContrastUi;
  const reduced = accessibility.reducedMotion;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-overlay-container=""
      data-playground-modal="true"
      className="fixed inset-0 z-[55] bg-[#1A1833]/72 backdrop-blur-[3px] overflow-y-auto touch-auto">
      <div className="min-h-full flex flex-col items-center p-2 sm:p-4">
        <div
          style={reduced ? undefined : {animation: 'moonboatFadeUp 280ms ease-out both'}}
          className={`m-auto w-full max-w-2xl max-h-[calc(100dvh-16px)] overflow-y-auto overflow-x-hidden flex flex-col rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-[0_20px_54px_rgba(18,16,38,0.75)] ${
            hc
              ? 'bg-[#1D1B36]/98 border-2 border-[#F2D68F]/85'
              : 'bg-[#292746]/95 border border-[#B8A9D9]/50'
          }`}>
          {/* Scrapbook Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[0.625rem] uppercase tracking-[0.2em] text-[#B8D5E9] font-semibold">
                Traveler&apos;s Keepsake
              </div>
              <h2
                id={titleId}
                className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl leading-tight font-bold tracking-wider text-[#F2D68F]"
                style={{fontFamily: THEME.serifFont}}>
                Moon Journal
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Moon Journal"
              className={`shrink-0 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                hc
                  ? 'bg-[#36315D] hover:bg-[#49436F] text-[#F8F3EA] border-2 border-[#F8F3EA]/75'
                  : 'bg-[#3B3660] hover:bg-[#49436F] border border-[#B8A9D9]/45 text-[#F8F3EA]'
              }`}>
              <X size={18} />
            </button>
          </div>

          {/* 1. Journey Summary Stats (Standard & Relaxed Records Kept Separate & Labeled!) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div
              className={`rounded-xl p-2 ${
                hc
                  ? 'bg-[#29254A] border-2 border-[#B8A9D9]/75'
                  : 'bg-[#363158]/85 border border-[#B8A9D9]/35'
              }`}>
              <div className="text-[0.65rem] uppercase tracking-wider text-[#B8A9D9]">
                Lifetime
              </div>
              <div className="text-sm sm:text-base font-bold text-[#B8D5E9]">
                {progression.lifetimeDistance.toLocaleString()}m
              </div>
              <div className="text-[0.65rem] text-[#B8A9D9]">
                {progression.journeysCompleted.toLocaleString()} journeys
              </div>
            </div>
            <div
              className={`rounded-xl p-2 ${
                hc
                  ? 'bg-[#29254A] border-2 border-[#F2D68F]/75'
                  : 'bg-[#363158]/85 border border-[#F2D68F]/35'
              }`}>
              <div className="text-[0.65rem] uppercase tracking-wider text-[#B8A9D9]">
                Fragments
              </div>
              <div className="text-sm sm:text-base font-bold text-[#F2D68F]">
                {progression.lifetimeFragments.toLocaleString()}
              </div>
              <div className="text-[0.65rem] text-[#B8A9D9]">
                lifetime total
              </div>
            </div>
            <div
              className={`rounded-xl p-2 ${
                hc
                  ? 'bg-[#29254A] border-2 border-[#EBC0D1]/80'
                  : 'bg-[#363158]/85 border border-[#EBC0D1]/35'
              }`}>
              <div className="text-[0.65rem] uppercase tracking-wider text-[#EBC0D1] font-semibold">
                Standard Best
              </div>
              <div className="text-sm sm:text-base font-bold text-[#F2D68F]">
                {progression.bestScore.toLocaleString()} pts
              </div>
              <div className="text-[0.65rem] text-[#B8D5E9] leading-tight">
                {progression.bestDistance.toLocaleString()}m
              </div>
            </div>
            <div
              className={`rounded-xl p-2 ${
                hc
                  ? 'bg-[#29254A] border-2 border-[#B8D5E9]/80'
                  : 'bg-[#363158]/85 border border-[#B8D5E9]/35'
              }`}>
              <div className="text-[0.65rem] uppercase tracking-wider text-[#B8D5E9] font-semibold">
                Relaxed Best
              </div>
              <div className="text-sm sm:text-base font-bold text-[#F4D3BE]">
                {progression.bestRelaxedScore > 0
                  ? `${progression.bestRelaxedScore.toLocaleString()} pts`
                  : '—'}
              </div>
              <div className="text-[0.65rem] text-[#B8A9D9] leading-tight">
                {progression.bestRelaxedDistance > 0
                  ? `${progression.bestRelaxedDistance.toLocaleString()}m`
                  : 'No runs yet'}
              </div>
            </div>
          </div>

          {/* 2. Next Destination & Next Cosmetic Progress Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#342F56]/80 border border-[#B8D5E9]/30 p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#F8F3EA] truncate">
                  {nextDest.allDiscovered
                    ? 'All Destinations Discovered ✨'
                    : `Next: ${nextDest.nextName}`}
                </span>
                {!nextDest.allDiscovered && (
                  <span className="text-[0.7rem] text-[#B8D5E9] shrink-0">
                    {nextDest.remaining.toLocaleString()}m left
                  </span>
                )}
              </div>
              <div className="w-full h-2 rounded-full bg-[#24213F] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#B8D5E9] to-[#F2D68F]"
                  style={{width: `${Math.round(nextDest.ratio * 100)}%`}}
                />
              </div>
              <div className="text-[0.68rem] text-[#B8A9D9]">
                {nextDest.current.toLocaleString()}m /{' '}
                {nextDest.target.toLocaleString()}m lifetime
              </div>
            </div>

            <div className="rounded-xl bg-[#342F56]/80 border border-[#F2D68F]/30 p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#F8F3EA] truncate">
                  {nextCosmetic.allUnlocked
                    ? 'All Boats & Trails Unlocked ✨'
                    : nextCosmetic.readyToClaim
                      ? `Ready in Shop: ${nextCosmetic.name}`
                      : `Next ${nextCosmetic.kind === 'boat' ? 'Boat' : 'Trail'}: ${nextCosmetic.name}`}
                </span>
                {!nextCosmetic.allUnlocked && (
                  <span className="text-[0.7rem] text-[#F2D68F] shrink-0">
                    {nextCosmetic.readyToClaim
                      ? 'Available'
                      : `${nextCosmetic.remaining} left`}
                  </span>
                )}
              </div>
              <div className="w-full h-2 rounded-full bg-[#24213F] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#EBC0D1] to-[#F2D68F]"
                  style={{width: `${Math.round(nextCosmetic.ratio * 100)}%`}}
                />
              </div>
              <div className="text-[0.68rem] text-[#B8A9D9]">
                {nextCosmetic.current.toLocaleString()} / {nextCosmetic.target}{' '}
                fragments
              </div>
            </div>
          </div>

          {/* 3. Destinations Discovered */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <h3
                className="text-base sm:text-lg font-bold text-[#F2D68F] tracking-wide"
                style={{fontFamily: THEME.serifFont}}>
                River Destinations
              </h3>
              <span className="text-[0.7rem] text-[#B8A9D9]">
                {progression.discoveredDestinations.length} /{' '}
                {DESTINATIONS.length} discovered
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DESTINATIONS.map((dest) => {
                const discovered = discoveredSet.has(dest.id);
                const remaining = Math.max(
                  0,
                  dest.requiredDistance - progression.lifetimeDistance,
                );
                return (
                  <div
                    key={dest.id}
                    className={`rounded-xl border p-2.5 flex items-center gap-2.5 ${
                      discovered
                        ? 'bg-[#38325D]/90 border-[#F2D68F]/45'
                        : 'bg-[#2E2A4D]/75 border-[#B8A9D9]/25'
                    }`}>
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        discovered
                          ? 'bg-[#292746]/85 border-[#F2D68F]/35'
                          : 'bg-[#24213F]/80 border-[#B8A9D9]/20 grayscale opacity-60'
                      }`}>
                      <DestinationIcon id={dest.id} size={28} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs sm:text-sm font-bold text-[#F8F3EA] truncate">
                          {dest.name}
                        </span>
                        {discovered ? (
                          <span className="text-[0.65rem] px-1.5 py-0.5 rounded-full bg-[#F2D68F]/20 text-[#F2D68F] font-semibold shrink-0">
                            Discovered
                          </span>
                        ) : (
                          <span className="text-[0.65rem] text-[#B8D5E9] shrink-0">
                            Locked · {dest.requiredDistance.toLocaleString()}m
                          </span>
                        )}
                      </div>
                      <p className="text-[0.68rem] text-[#B8A9D9] leading-snug mt-0.5">
                        {discovered
                          ? dest.tagline
                          : `${remaining.toLocaleString()}m remaining to discover`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Paper Boat Collection Boutique Quick Access */}
          <div
            className={`rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 ${
              hc
                ? 'bg-[#29254A] border-2 border-[#EBC0D1]/80'
                : 'bg-[#363158]/85 border border-[#EBC0D1]/35'
            }`}>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-bold text-[#F8F3EA] flex flex-wrap items-center gap-1.5">
                <span>Paper Boat Collection</span>
                {cosmeticSummary.availableCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#F2D68F] text-[#292746] text-[0.625rem] font-extrabold uppercase">
                    {cosmeticSummary.availableCount} Available
                  </span>
                )}
              </div>
              <div className="text-[0.7rem] text-[#B8A9D9] truncate">
                {cosmeticSummary.boatsUnlocked}/{cosmeticSummary.boatsTotal}{' '}
                Boats · {cosmeticSummary.wakesUnlocked}/
                {cosmeticSummary.wakesTotal} Trails ·{' '}
                <span className="text-[#F2D68F]">
                  {cosmeticSummary.selectedBoatName}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenBoats}
              className={`shrink-0 min-h-[44px] px-3.5 py-1.5 rounded-full text-[#F2D68F] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                hc
                  ? 'bg-[#36305E] hover:bg-[#49436F] border-2 border-[#F2D68F]'
                  : 'bg-[#49436F] hover:bg-[#575082] border border-[#F2D68F]/50'
              }`}>
              <Sparkles size={13} aria-hidden="true" />
              <span>Open Collection</span>
            </button>
          </div>

          {/* 5. Achievements (All 7 Illustrated Badges) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <h3
                className="text-base sm:text-lg font-bold text-[#F2D68F] tracking-wide flex items-center gap-1.5"
                style={{fontFamily: THEME.serifFont}}>
                <Trophy size={15} className="text-[#F2D68F]" aria-hidden="true" />
                <span>Achievements</span>
              </h3>
              <span className="text-[0.7rem] text-[#B8A9D9]">
                {progression.completedAchievements.length} / {ACHIEVEMENTS.length}{' '}
                earned
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ACHIEVEMENTS.map((ach) => {
                const earned = completedSet.has(ach.id);
                const progLabel = earned
                  ? null
                  : getAchievementProgressLabel(ach.id, progression);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-2 flex items-center gap-2.5 ${
                      earned
                        ? 'bg-[#3A3360]/90 border-[#F2D68F]/45 shadow-[0_0_12px_rgba(242,214,143,0.12)]'
                        : 'bg-[#2E2A4D]/70 border-[#B8A9D9]/25'
                    }`}>
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                        earned
                          ? 'bg-[#292746]/90 border-[#F2D68F]/50'
                          : 'bg-[#24213F]/80 border-[#B8A9D9]/20 grayscale opacity-55'
                      }`}>
                      <AchievementIcon id={ach.id} size={22} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[#F8F3EA] truncate">
                          {ach.title}
                        </span>
                        {earned ? (
                          <span className="text-[0.625rem] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#F2D68F]/25 text-[#F2D68F] font-bold shrink-0">
                            Earned
                          </span>
                        ) : progLabel ? (
                          <span className="text-[0.65rem] text-[#B8D5E9] shrink-0">
                            {progLabel}
                          </span>
                        ) : (
                          <span className="text-[0.65rem] text-[#B8A9D9] shrink-0">
                            Locked
                          </span>
                        )}
                      </div>
                      <div className="text-[0.68rem] text-[#B8A9D9] leading-snug">
                        {ach.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Close Footer CTA */}
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] px-4 py-2 rounded-full bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-bold text-sm sm:text-base transition-all cursor-pointer">
            Close Journal
          </button>
        </div>
      </div>
    </div>
  );
}
