// tslint:disable
/* eslint-disable */
import {ArrowLeft, Sparkles} from 'lucide-react';
import React, {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {AccessibilityPrefs} from './accessibility';
import {
  ASSETS_MANIFEST,
  BOAT_DESIGNS,
  BoatDesignDef,
  BoatDesignId,
  THEME,
  WAKE_EFFECTS,
  WakeEffectDef,
  WakeEffectId,
} from './constants';
import {
  getAvailableCosmeticsCount,
  getBoatItemState,
  getWakeItemState,
  JourneyProgression,
  ShopItemState,
} from './journeyProgression';
import {
  PaperBoatPreviewSwatch,
  WakePreviewSwatch,
} from './MoonJournalModals';
import {renderShopPreviewFrame} from './riverRenderer';
import {prepareCanvas, useOverlayFocusNavigation} from './utils/helper';

function LockIcon({size = 12}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function CheckBadgeIcon({size = 12}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function OpenCircleIcon({size = 11}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
    </svg>
  );
}

function StateBadge({
  state,
  highContrast,
}: {
  state: ShopItemState;
  highContrast: boolean;
}) {
  if (state === 'EQUIPPED') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.65rem] font-extrabold uppercase tracking-wider shrink-0 ${
          highContrast
            ? 'bg-[#F2D68F] text-[#1A1833] border border-[#F8F3EA]'
            : 'bg-[#F2D68F]/25 text-[#F2D68F] border border-[#F2D68F]/65'
        }`}>
        <CheckBadgeIcon size={10} />
        <span>Equipped</span>
      </span>
    );
  }
  if (state === 'AVAILABLE') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.65rem] font-extrabold uppercase tracking-wider shrink-0 ${
          highContrast
            ? 'bg-[#F4D3BE] text-[#1A1833] border border-[#F8F3EA]'
            : 'bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] text-[#292746]'
        }`}>
        <Sparkles size={10} aria-hidden="true" />
        <span>Available</span>
      </span>
    );
  }
  if (state === 'UNLOCKED') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.65rem] font-bold uppercase tracking-wider shrink-0 ${
          highContrast
            ? 'bg-[#3C4F66] text-[#F8F3EA] border border-[#B8D5E9]'
            : 'bg-[#B8D5E9]/20 text-[#B8D5E9] border border-[#B8D5E9]/45'
        }`}>
        <OpenCircleIcon size={9} />
        <span>Unlocked</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.65rem] font-bold uppercase tracking-wider shrink-0 ${
        highContrast
          ? 'bg-[#252242] text-[#F8F3EA] border border-[#EBC0D1]/80'
          : 'bg-[#292746]/85 text-[#EBC0D1] border border-[#EBC0D1]/40'
      }`}>
      <LockIcon size={10} />
      <span>Locked</span>
    </span>
  );
}

export interface BoatShopModalProps {
  progression: JourneyProgression;
  accessibility: AccessibilityPrefs;
  assets: Record<string, HTMLImageElement | null>;
  onUnlockBoat: (id: BoatDesignId) => boolean;
  onEquipBoat: (id: BoatDesignId) => void;
  onUnlockWake: (id: WakeEffectId) => boolean;
  onEquipWake: (id: WakeEffectId) => void;
  onClose: () => void;
}

export function BoatShopModal({
  progression,
  accessibility,
  assets,
  onUnlockBoat,
  onEquipBoat,
  onUnlockWake,
  onEquipWake,
  onClose,
}: BoatShopModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const titleId = useId();

  useOverlayFocusNavigation(containerRef, true);

  // Restore focus to opener button cleanly on unmount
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

  const [activeTab, setActiveTab] = useState<'boats' | 'trails'>('boats');
  const [inspectedBoatId, setInspectedBoatId] = useState<BoatDesignId>(
    progression.selectedBoatId,
  );
  const [inspectedWakeId, setInspectedWakeId] = useState<WakeEffectId>(
    progression.selectedWakeId,
  );
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);
  const unlockPulseRef = useRef(0);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Determine live preview pair:
  // - BOATS tab: inspected boat + currently equipped trail
  // - TRAILS tab: currently equipped boat + inspected trail
  const previewBoatId: BoatDesignId =
    activeTab === 'boats' ? inspectedBoatId : progression.selectedBoatId;
  const previewWakeId: WakeEffectId =
    activeTab === 'trails' ? inspectedWakeId : progression.selectedWakeId;

  const inspectedBoat: BoatDesignDef =
    BOAT_DESIGNS.find((b) => b.id === inspectedBoatId) ?? BOAT_DESIGNS[0];
  const inspectedWake: WakeEffectDef =
    WAKE_EFFECTS.find((w) => w.id === inspectedWakeId) ?? WAKE_EFFECTS[0];

  const inspectedState: ShopItemState =
    activeTab === 'boats'
      ? getBoatItemState(progression, inspectedBoat)
      : getWakeItemState(progression, inspectedWake);

  const inspectedName =
    activeTab === 'boats' ? inspectedBoat.name : inspectedWake.name;
  const inspectedDesc =
    activeTab === 'boats'
      ? inspectedBoat.description
      : inspectedWake.description;
  const inspectedReq =
    activeTab === 'boats'
      ? inspectedBoat.requiredFragments
      : inspectedWake.requiredFragments;
  const remainingFragments = Math.max(
    0,
    inspectedReq - progression.lifetimeFragments,
  );
  const progressPct =
    inspectedReq > 0
      ? Math.min(
          100,
          Math.round((progression.lifetimeFragments / inspectedReq) * 100),
        )
      : 100;

  // Store live preview parameters in a ref for a single lightweight 60 FPS canvas loop
  const previewConfigRef = useRef({
    boatDesignId: previewBoatId,
    wakeEffectId: previewWakeId,
    assets,
    reducedMotion: accessibility.reducedMotion,
    screenEffects: accessibility.screenEffects,
    isLocked: inspectedState === 'LOCKED',
  });
  previewConfigRef.current = {
    boatDesignId: previewBoatId,
    wakeEffectId: previewWakeId,
    assets,
    reducedMotion: accessibility.reducedMotion,
    screenEffects: accessibility.screenEffects,
    isLocked: inspectedState === 'LOCKED',
  };

  useEffect(() => {
    let active = true;
    let raf = 0;
    let lastMs = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (!active) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastMs) / 1000));
      lastMs = now;
      elapsed += dt;
      if (unlockPulseRef.current > 0) {
        unlockPulseRef.current = Math.max(0, unlockPulseRef.current - dt * 1.15);
      }

      const canvas = previewCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const w = 360;
        const h = 216;
        prepareCanvas(ctx, w, h);
        const cfg = previewConfigRef.current;
        renderShopPreviewFrame({
          ctx,
          width: w,
          height: h,
          time: elapsed,
          boatDesignId: cfg.boatDesignId,
          wakeEffectId: cfg.wakeEffectId,
          assets: cfg.assets,
          reducedMotion: cfg.reducedMotion,
          screenEffects: cfg.screenEffects,
          unlockPulse: unlockPulseRef.current,
          isLocked: cfg.isLocked,
        });
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, []);

  const triggerUnlockCelebration = (itemName: string) => {
    unlockPulseRef.current = 1.0;
    setUnlockNotice(`${itemName} unlocked! Ready to equip.`);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setUnlockNotice(null);
      noticeTimerRef.current = null;
    }, 2800);
  };

  const handlePrimaryAction = () => {
    if (activeTab === 'boats') {
      if (inspectedState === 'AVAILABLE') {
        if (onUnlockBoat(inspectedBoat.id)) {
          triggerUnlockCelebration(inspectedBoat.name);
        }
      } else if (inspectedState === 'UNLOCKED') {
        onEquipBoat(inspectedBoat.id);
      }
    } else {
      if (inspectedState === 'AVAILABLE') {
        if (onUnlockWake(inspectedWake.id)) {
          triggerUnlockCelebration(inspectedWake.name);
        }
      } else if (inspectedState === 'UNLOCKED') {
        onEquipWake(inspectedWake.id);
      }
    }
  };

  const availCounts = getAvailableCosmeticsCount(progression);
  const hc = accessibility.highContrastUi;
  const reduced = accessibility.reducedMotion;
  const isLargeText = accessibility.uiTextSize === 'large';

  const panelClass = hc
    ? 'bg-[#1D1B36]/98 border-2 border-[#F2D68F]/80'
    : 'bg-[#292746]/94 border border-[#B8A9D9]/45';
  const subCardClass = hc
    ? 'bg-[#2A264A] border-2 border-[#B8A9D9]/65'
    : 'bg-[#342F58]/72 border border-[#B8A9D9]/28';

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
          style={reduced ? undefined : {animation: 'moonboatFadeUp 260ms ease-out both'}}
          className={`m-auto w-full max-w-3xl max-h-[calc(100dvh-16px)] overflow-y-auto overflow-x-hidden flex flex-col rounded-2xl p-3.5 sm:p-5 [@media(max-height:450px)]:p-2.5 gap-3 [@media(max-height:450px)]:gap-2 shadow-[0_22px_60px_rgba(16,14,34,0.82)] ${panelClass}`}>
          {/* =============================================================== */}
          {/* TOP BAR: Back · Paper Boat Collection · Lifetime Moon Fragments */}
          {/* =============================================================== */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#B8A9D9]/25">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back to Title Screen"
                className={`shrink-0 min-h-[44px] px-3 rounded-full font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer ${
                  hc
                    ? 'bg-[#36315D] hover:bg-[#49436F] text-[#F8F3EA] border-2 border-[#F8F3EA]/70'
                    : 'bg-[#3B3660]/90 hover:bg-[#49436F] text-[#F8F3EA] border border-[#B8A9D9]/45'
                }`}>
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Back</span>
              </button>

              <div className="min-w-0">
                <div className="text-[0.625rem] uppercase tracking-[0.2em] text-[#EBC0D1] font-semibold leading-tight [@media(max-height:450px)]:hidden">
                  Moonlit Boutique
                </div>
                <h2
                  id={titleId}
                  className="text-xl sm:text-2xl [@media(max-height:450px)]:text-lg leading-tight font-bold tracking-wider text-[#F2D68F] truncate"
                  style={{fontFamily: THEME.serifFont}}>
                  Paper Boat Collection
                </h2>
              </div>
            </div>

            {/* Prominent Lifetime Moon Fragments Counter (Non-Spendable Threshold Model) */}
            <div
              className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full whitespace-nowrap ${
                hc
                  ? 'bg-[#2E2952] border-2 border-[#F2D68F] text-[#F8F3EA]'
                  : 'bg-gradient-to-r from-[#3A3462] to-[#463D6E] border border-[#F2D68F]/55 text-[#F8F3EA] shadow-[0_0_16px_rgba(242,214,143,0.16)]'
              }`}
              title="Lifetime moon fragments earned across all journeys (never spent)">
              <img
                src={ASSETS_MANIFEST.moon_fragment}
                alt=""
                className="w-4 h-4 object-contain shrink-0"
              />
              <span className="text-xs sm:text-sm font-extrabold text-[#F2D68F]">
                {progression.lifetimeFragments.toLocaleString()}
              </span>
              <span className="text-[0.7rem] sm:text-xs text-[#F8F3EA]/90 font-semibold max-[380px]:hidden">
                Moon Fragments
              </span>
            </div>
          </div>

          {/* Restrained Brief Unlock Confirmation Banner inside the Shop */}
          {unlockNotice && (
            <div
              role="status"
              aria-live="polite"
              className="w-full rounded-xl px-3 py-2 bg-gradient-to-r from-[#F2D68F]/22 via-[#F4D3BE]/18 to-[#EBC0D1]/20 border border-[#F2D68F]/70 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-[#F2D68F]">
              <Sparkles size={15} aria-hidden="true" />
              <span>UNLOCKED — {unlockNotice}</span>
            </div>
          )}

          {/* =============================================================== */}
          {/* ACCESSIBLE CATEGORY TABS: BOATS · TRAILS                        */}
          {/* =============================================================== */}
          <div
            role="tablist"
            aria-label="Collection Categories"
            className="w-full grid grid-cols-2 gap-2 p-1 rounded-full bg-[#221F3E]/85 border border-[#B8A9D9]/30">
            <button
              type="button"
              role="tab"
              id="shop-tab-boats"
              aria-selected={activeTab === 'boats'}
              aria-controls="shop-panel-items"
              onClick={() => setActiveTab('boats')}
              className={`relative min-h-[44px] rounded-full px-3 py-1.5 text-xs sm:text-sm font-bold tracking-[0.14em] uppercase transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'boats'
                  ? hc
                    ? 'bg-[#F2D68F] text-[#1A1833] shadow-sm'
                    : 'bg-gradient-to-r from-[#4B4377] to-[#594E87] text-[#F2D68F] border border-[#F2D68F]/55 shadow-[0_2px_12px_rgba(242,214,143,0.18)]'
                  : 'text-[#B8A9D9] hover:text-[#F8F3EA]'
              }`}>
              <span>Boats</span>
              <span className="text-[0.68rem] opacity-85 font-semibold">
                ({progression.unlockedBoats.length}/{BOAT_DESIGNS.length})
              </span>
              {availCounts.boats > 0 && (
                <span
                  aria-label={`${availCounts.boats} boat ready to unlock`}
                  className="w-2 h-2 rounded-full bg-[#F2D68F] shadow-[0_0_8px_rgba(242,214,143,0.95)]"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              id="shop-tab-trails"
              aria-selected={activeTab === 'trails'}
              aria-controls="shop-panel-items"
              onClick={() => setActiveTab('trails')}
              className={`relative min-h-[44px] rounded-full px-3 py-1.5 text-xs sm:text-sm font-bold tracking-[0.14em] uppercase transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'trails'
                  ? hc
                    ? 'bg-[#B8D5E9] text-[#1A1833] shadow-sm'
                    : 'bg-gradient-to-r from-[#454D78] to-[#536089] text-[#B8D5E9] border border-[#B8D5E9]/55 shadow-[0_2px_12px_rgba(184,213,233,0.18)]'
                  : 'text-[#B8A9D9] hover:text-[#F8F3EA]'
              }`}>
              <span>Trails</span>
              <span className="text-[0.68rem] opacity-85 font-semibold">
                ({progression.unlockedWakes.length}/{WAKE_EFFECTS.length})
              </span>
              {availCounts.wakes > 0 && (
                <span
                  aria-label={`${availCounts.wakes} trail ready to unlock`}
                  className="w-2 h-2 rounded-full bg-[#F2D68F] shadow-[0_0_8px_rgba(242,214,143,0.95)]"
                />
              )}
            </button>
          </div>

          {/* =============================================================== */}
          {/* RESPONSIVE BODY: Desktop Split Stage + Cards · Mobile Stacked   */}
          {/* =============================================================== */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
            {/* LEFT / TOP: LIVE MOONLIT-WATER FOCAL PREVIEW STAGE */}
            <div
              className={`md:col-span-5 rounded-2xl p-3 flex flex-col gap-2.5 ${subCardClass}`}>
              {/* Live 2D Canvas Preview using exact paper_boat & wake renderer */}
              <div className="relative w-full aspect-[5/3] max-h-[195px] [@media(max-height:450px)]:max-h-[132px] rounded-xl overflow-hidden border border-[#B8A9D9]/35 bg-[#262344] shadow-inner">
                <canvas
                  ref={previewCanvasRef}
                  width={360}
                  height={216}
                  aria-label={`Live moonlit river preview of ${inspectedName}`}
                  className="w-full h-full block"
                />
                <div className="absolute top-2 left-2 pointer-events-none px-2 py-0.5 rounded-full bg-[#242140]/80 border border-[#B8A9D9]/35 text-[0.625rem] uppercase tracking-[0.14em] text-[#B8D5E9] font-semibold">
                  Live Preview
                </div>
                <div className="absolute top-2 right-2 pointer-events-none">
                  <StateBadge state={inspectedState} highContrast={hc} />
                </div>
              </div>

              {/* Inspected Item Title, Poetic Description & Requirement */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <h3
                    className="text-xl sm:text-2xl font-bold text-[#F2D68F] leading-tight"
                    style={{fontFamily: THEME.serifFont}}>
                    {inspectedName}
                  </h3>
                </div>
                <p
                  className={`text-xs leading-relaxed ${
                    hc ? 'text-[#F8F3EA]' : 'text-[#E5DEF2]'
                  }`}>
                  {inspectedDesc}
                </p>

                {/* Readable Fragment Requirement & Progress when Locked */}
                {inspectedState === 'LOCKED' && (
                  <div className="mt-1 rounded-xl bg-[#24213F]/90 border border-[#EBC0D1]/35 p-2 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-[#EBC0D1]">
                        <LockIcon size={11} />
                        <span>Requires {inspectedReq} fragments</span>
                      </span>
                      <span className="text-[#B8D5E9] font-semibold">
                        {remainingFragments} more needed
                      </span>
                    </div>
                    <div
                      className="w-full h-2 rounded-full bg-[#191630] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={progression.lifetimeFragments}
                      aria-valuemin={0}
                      aria-valuemax={inspectedReq}
                      aria-label={`${progression.lifetimeFragments} of ${inspectedReq} lifetime fragments`}>
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#EBC0D1] to-[#F2D68F]"
                        style={{width: `${progressPct}%`}}
                      />
                    </div>
                    <div className="text-[0.68rem] text-[#B8A9D9]">
                      Lifetime fragments accumulate across journeys and are never spent.
                    </div>
                  </div>
                )}

                {inspectedState === 'AVAILABLE' && (
                  <div className="mt-1 text-xs text-[#F2D68F] font-semibold">
                    Milestone reached ({inspectedReq} lifetime fragments) — unlock to add to your collection!
                  </div>
                )}
              </div>

              {/* SINGLE CLEAR PRIMARY ACTION BUTTON FOR INSPECTED ITEM */}
              {inspectedState === 'AVAILABLE' && (
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="w-full min-h-[48px] px-4 py-2 rounded-full bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-extrabold text-sm tracking-wide shadow-[0_6px_20px_rgba(242,214,143,0.3)] flex items-center justify-center gap-2 transition-all cursor-pointer">
                  <Sparkles size={16} aria-hidden="true" />
                  <span>Unlock {inspectedName}</span>
                </button>
              )}

              {inspectedState === 'UNLOCKED' && (
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="w-full min-h-[48px] px-4 py-2 rounded-full bg-gradient-to-r from-[#B8D5E9] to-[#F2D68F] hover:from-[#CBE3F3] hover:to-[#F8E2A6] text-[#292746] font-extrabold text-sm tracking-wide shadow-[0_6px_18px_rgba(184,213,233,0.26)] flex items-center justify-center gap-2 transition-all cursor-pointer">
                  <CheckBadgeIcon size={15} />
                  <span>Equip {inspectedName}</span>
                </button>
              )}

              {inspectedState === 'EQUIPPED' && (
                <div
                  className={`w-full min-h-[46px] px-4 py-2 rounded-full font-bold text-sm flex items-center justify-center gap-2 ${
                    hc
                      ? 'bg-[#36305E] border-2 border-[#F2D68F] text-[#F2D68F]'
                      : 'bg-[#3F3869]/85 border border-[#F2D68F]/55 text-[#F2D68F]'
                  }`}>
                  <CheckBadgeIcon size={15} />
                  <span>Currently Equipped</span>
                </div>
              )}

              {inspectedState === 'LOCKED' && (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="w-full min-h-[46px] px-4 py-2 rounded-full bg-[#24213F]/85 border border-[#B8A9D9]/30 text-[#B8A9D9] font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-not-allowed">
                  <LockIcon size={13} />
                  <span>Locked · {remainingFragments} more fragments needed</span>
                </button>
              )}
            </div>

            {/* RIGHT / BOTTOM: CLEAN COLLECTION GRID (4 EXPLICIT ACCESSIBLE STATES) */}
            <div
              id="shop-panel-items"
              role="tabpanel"
              aria-labelledby={
                activeTab === 'boats' ? 'shop-tab-boats' : 'shop-tab-trails'
              }
              className={`md:col-span-7 grid gap-2 ${
                isLargeText
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 min-[420px]:grid-cols-2'
              }`}>
              {activeTab === 'boats'
                ? BOAT_DESIGNS.map((boat) => {
                    const state = getBoatItemState(progression, boat);
                    const isInspected = inspectedBoatId === boat.id;
                    const need = Math.max(
                      0,
                      boat.requiredFragments - progression.lifetimeFragments,
                    );
                    const pct =
                      boat.requiredFragments > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (progression.lifetimeFragments /
                                boat.requiredFragments) *
                                100,
                            ),
                          )
                        : 100;

                    return (
                      <div
                        key={boat.id}
                        className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-all ${
                          isInspected
                            ? hc
                              ? 'bg-[#3B3468] border-2 border-[#F2D68F] shadow-[0_0_0_2px_rgba(242,214,143,0.45)]'
                              : 'bg-[#433B6E]/95 border-[#F2D68F] shadow-[0_0_16px_rgba(242,214,143,0.22)]'
                            : state === 'AVAILABLE'
                              ? 'bg-[#3A3361]/90 border-[#F4D3BE]/60 hover:border-[#F2D68F]'
                              : state === 'LOCKED'
                                ? hc
                                  ? 'bg-[#252242] border-[#B8A9D9]/55 hover:border-[#F8F3EA]/70'
                                  : 'bg-[#2D294D]/75 border-[#B8A9D9]/25 hover:border-[#B8A9D9]/45'
                                : hc
                                  ? 'bg-[#302B54] border-[#B8A9D9]/65 hover:border-[#F2D68F]/80'
                                  : 'bg-[#353059]/85 border-[#B8A9D9]/32 hover:border-[#B8A9D9]/60'
                        }`}>
                        {/* Inspect Trigger (Always clickable — including Locked items!) */}
                        <button
                          type="button"
                          onClick={() => setInspectedBoatId(boat.id)}
                          aria-pressed={isInspected}
                          className="w-full text-left flex items-center gap-2.5 cursor-pointer rounded-lg">
                          <div className="w-12 h-10 rounded-lg bg-[#23203E]/90 border border-[#B8A9D9]/28 flex items-center justify-center shrink-0">
                            <PaperBoatPreviewSwatch boat={boat} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-bold text-[#F8F3EA] truncate">
                              {boat.name}
                            </div>
                            <div className="mt-1">
                              <StateBadge state={state} highContrast={hc} />
                            </div>
                          </div>
                        </button>

                        {/* Single clear footer status OR single action button (never competing buttons) */}
                        {state === 'LOCKED' && (
                          <div className="flex flex-col gap-1 pt-0.5">
                            <div className="w-full h-1.5 rounded-full bg-[#1C1933] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#EBC0D1] to-[#F2D68F]"
                                style={{width: `${pct}%`}}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[0.68rem] text-[#B8D5E9]">
                              <span>Requires {boat.requiredFragments} ☽</span>
                              <span className="font-semibold text-[#EBC0D1]">
                                {need} more
                              </span>
                            </div>
                          </div>
                        )}

                        {state === 'AVAILABLE' && (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedBoatId(boat.id);
                              if (onUnlockBoat(boat.id)) {
                                triggerUnlockCelebration(boat.name);
                              }
                            }}
                            className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                            <Sparkles size={13} aria-hidden="true" />
                            <span>Unlock</span>
                          </button>
                        )}

                        {state === 'UNLOCKED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedBoatId(boat.id);
                              onEquipBoat(boat.id);
                            }}
                            className={`w-full min-h-[44px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                              hc
                                ? 'bg-[#3D4E66] hover:bg-[#4B617E] text-[#F8F3EA] border border-[#B8D5E9]'
                                : 'bg-[#463F73] hover:bg-[#554D88] text-[#F8F3EA] border border-[#B8D5E9]/45'
                            }`}>
                            <span>Equip</span>
                          </button>
                        )}

                        {state === 'EQUIPPED' && (
                          <div className="w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-[#24213F]/75 border border-[#F2D68F]/40 text-[0.72rem] font-bold text-[#F2D68F] flex items-center justify-center gap-1">
                            <CheckBadgeIcon size={12} />
                            <span>Active on River</span>
                          </div>
                        )}
                      </div>
                    );
                  })
                : WAKE_EFFECTS.map((wake) => {
                    const state = getWakeItemState(progression, wake);
                    const isInspected = inspectedWakeId === wake.id;
                    const need = Math.max(
                      0,
                      wake.requiredFragments - progression.lifetimeFragments,
                    );
                    const pct =
                      wake.requiredFragments > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (progression.lifetimeFragments /
                                wake.requiredFragments) *
                                100,
                            ),
                          )
                        : 100;

                    return (
                      <div
                        key={wake.id}
                        className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-all ${
                          isInspected
                            ? hc
                              ? 'bg-[#364168] border-2 border-[#B8D5E9] shadow-[0_0_0_2px_rgba(184,213,233,0.45)]'
                              : 'bg-[#3D4270]/95 border-[#B8D5E9] shadow-[0_0_16px_rgba(184,213,233,0.22)]'
                            : state === 'AVAILABLE'
                              ? 'bg-[#3A3361]/90 border-[#F4D3BE]/60 hover:border-[#F2D68F]'
                              : state === 'LOCKED'
                                ? hc
                                  ? 'bg-[#252242] border-[#B8A9D9]/55 hover:border-[#F8F3EA]/70'
                                  : 'bg-[#2D294D]/75 border-[#B8A9D9]/25 hover:border-[#B8A9D9]/45'
                                : hc
                                  ? 'bg-[#302B54] border-[#B8A9D9]/65 hover:border-[#B8D5E9]/85'
                                  : 'bg-[#353059]/85 border-[#B8A9D9]/32 hover:border-[#B8D5E9]/60'
                        }`}>
                        <button
                          type="button"
                          onClick={() => setInspectedWakeId(wake.id)}
                          aria-pressed={isInspected}
                          className="w-full text-left flex items-center gap-2.5 cursor-pointer rounded-lg">
                          <div className="w-12 h-10 rounded-lg bg-[#23203E]/90 border border-[#B8A9D9]/28 flex items-center justify-center shrink-0">
                            <WakePreviewSwatch wake={wake} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-bold text-[#F8F3EA] truncate">
                              {wake.name}
                            </div>
                            <div className="mt-1">
                              <StateBadge state={state} highContrast={hc} />
                            </div>
                          </div>
                        </button>

                        {state === 'LOCKED' && (
                          <div className="flex flex-col gap-1 pt-0.5">
                            <div className="w-full h-1.5 rounded-full bg-[#1C1933] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#B8D5E9] to-[#F2D68F]"
                                style={{width: `${pct}%`}}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[0.68rem] text-[#B8D5E9]">
                              <span>Requires {wake.requiredFragments} ☽</span>
                              <span className="font-semibold text-[#EBC0D1]">
                                {need} more
                              </span>
                            </div>
                          </div>
                        )}

                        {state === 'AVAILABLE' && (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedWakeId(wake.id);
                              if (onUnlockWake(wake.id)) {
                                triggerUnlockCelebration(wake.name);
                              }
                            }}
                            className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                            <Sparkles size={13} aria-hidden="true" />
                            <span>Unlock</span>
                          </button>
                        )}

                        {state === 'UNLOCKED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedWakeId(wake.id);
                              onEquipWake(wake.id);
                            }}
                            className={`w-full min-h-[44px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                              hc
                                ? 'bg-[#3D4E66] hover:bg-[#4B617E] text-[#F8F3EA] border border-[#B8D5E9]'
                                : 'bg-[#463F73] hover:bg-[#554D88] text-[#F8F3EA] border border-[#B8D5E9]/45'
                            }`}>
                            <span>Equip</span>
                          </button>
                        )}

                        {state === 'EQUIPPED' && (
                          <div className="w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-[#24213F]/75 border border-[#B8D5E9]/45 text-[0.72rem] font-bold text-[#B8D5E9] flex items-center justify-center gap-1">
                            <CheckBadgeIcon size={12} />
                            <span>Active on River</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
