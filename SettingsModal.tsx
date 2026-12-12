// tslint:disable
/* eslint-disable */
import {HelpCircle, Volume2, VolumeX, X} from 'lucide-react';
import React, {useId, useLayoutEffect, useRef} from 'react';
import {
  AccessibilityPrefs,
  GameMode,
  SteeringSensitivity,
  TouchControlMode,
  UiTextSize,
} from './accessibility';
import {THEME} from './constants';
import {useOverlayFocusNavigation} from './utils/helper';

export interface SettingsModalProps {
  accessibility: AccessibilityPrefs;
  musicMuted: boolean;
  sfxMuted: boolean;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onUpdateAccessibility: (patch: Partial<AccessibilityPrefs>) => void;
  onOpenHowToPlay: () => void;
  onClose: () => void;
  contextLabel?: string;
}

function ToggleRow({
  label,
  description,
  checked,
  onLabel = 'On',
  offLabel = 'Off',
  highContrast,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onLabel?: string;
  offLabel?: string;
  highContrast: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2.5 ${
        highContrast
          ? 'bg-[#29254A] border-2 border-[#B8A9D9]/70'
          : 'bg-[#342F58]/78 border border-[#B8A9D9]/28'
      }`}>
      <div className="min-w-0 flex-1">
        <div className="text-xs sm:text-sm font-bold text-[#F8F3EA]">
          {label}
        </div>
        <div
          className={`text-[0.7rem] leading-snug ${
            highContrast ? 'text-[#E3DBF5]' : 'text-[#B8A9D9]'
          }`}>
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={`${label}: ${checked ? onLabel : offLabel}`}
        onClick={onToggle}
        className={`shrink-0 min-w-[74px] min-h-[44px] px-3 rounded-full text-xs font-extrabold tracking-wide transition-colors cursor-pointer ${
          checked
            ? 'bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] text-[#292746] border border-[#F8F3EA]'
            : highContrast
              ? 'bg-[#1D1A36] text-[#F8F3EA] border-2 border-[#B8A9D9]'
              : 'bg-[#262344] text-[#B8A9D9] border border-[#B8A9D9]/45 hover:text-[#F8F3EA]'
        }`}>
        {checked ? onLabel : offLabel}
      </button>
    </div>
  );
}

function SegmentedRow<T extends string>({
  label,
  description,
  value,
  options,
  highContrast,
  onChange,
}: {
  label: string;
  description: string;
  value: T;
  options: ReadonlyArray<{value: T; label: string}>;
  highContrast: boolean;
  onChange: (next: T) => void;
}) {
  const groupId = useId();
  return (
    <div
      className={`rounded-xl px-3 py-2 flex flex-col gap-1.5 ${
        highContrast
          ? 'bg-[#29254A] border-2 border-[#B8A9D9]/70'
          : 'bg-[#342F58]/78 border border-[#B8A9D9]/28'
      }`}>
      <div>
        <div
          id={groupId}
          className="text-xs sm:text-sm font-bold text-[#F8F3EA]">
          {label}
        </div>
        <div
          className={`text-[0.7rem] leading-snug ${
            highContrast ? 'text-[#E3DBF5]' : 'text-[#B8A9D9]'
          }`}>
          {description}
        </div>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={groupId}
        className={`grid gap-1.5 ${
          options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
        }`}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.value)}
              className={`min-h-[44px] px-2 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] text-[#292746] shadow-sm'
                  : highContrast
                    ? 'bg-[#1D1A36] text-[#F8F3EA] border-2 border-[#B8A9D9]/70 hover:bg-[#36315D]'
                    : 'bg-[#262344]/90 text-[#D7CEEE] border border-[#B8A9D9]/35 hover:bg-[#3A3560]'
              }`}>
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SettingsModal({
  accessibility,
  musicMuted,
  sfxMuted,
  onToggleMusic,
  onToggleSfx,
  onUpdateAccessibility,
  onOpenHowToPlay,
  onClose,
  contextLabel = 'Settings & Accessibility',
}: SettingsModalProps) {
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
      className="fixed inset-0 z-[58] bg-[#1A1833]/72 backdrop-blur-[3px] overflow-y-auto touch-auto">
      <div className="min-h-full flex flex-col items-center p-2 sm:p-4">
        <div
          style={reduced ? undefined : {animation: 'moonboatFadeUp 240ms ease-out both'}}
          className={`m-auto w-full max-w-xl max-h-[calc(100dvh-16px)] overflow-y-auto overflow-x-hidden flex flex-col rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-[0_22px_58px_rgba(16,14,34,0.82)] ${
            hc
              ? 'bg-[#1D1B36]/98 border-2 border-[#F2D68F]/85'
              : 'bg-[#292746]/95 border border-[#B8A9D9]/50'
          }`}>
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#B8A9D9]/25">
            <div className="min-w-0">
              <div className="text-[0.625rem] uppercase tracking-[0.2em] text-[#B8D5E9] font-semibold">
                Preferences · Saved Automatically
              </div>
              <h2
                id={titleId}
                className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl leading-tight font-bold tracking-wider text-[#F2D68F]"
                style={{fontFamily: THEME.serifFont}}>
                {contextLabel}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Settings"
              className={`shrink-0 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                hc
                  ? 'bg-[#36315D] hover:bg-[#49436F] text-[#F8F3EA] border-2 border-[#F8F3EA]/75'
                  : 'bg-[#3B3660] hover:bg-[#49436F] border border-[#B8A9D9]/45 text-[#F8F3EA]'
              }`}>
              <X size={18} />
            </button>
          </div>

          {/* AUDIO SECTION */}
          <section aria-label="Audio Settings" className="flex flex-col gap-2">
            <div className="text-[0.7rem] uppercase tracking-[0.18em] text-[#F2D68F] font-extrabold">
              Audio
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleMusic}
                aria-pressed={!musicMuted}
                className={`min-h-[46px] px-3 py-2 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  musicMuted
                    ? hc
                      ? 'bg-[#1D1A36] text-[#E3DBF5] border-2 border-[#B8A9D9]/70'
                      : 'bg-[#262344] text-[#B8A9D9] border-[#B8A9D9]/35'
                    : hc
                      ? 'bg-[#383163] text-[#F8F3EA] border-2 border-[#F2D68F]'
                      : 'bg-[#3B3660] text-[#F8F3EA] border-[#F2D68F]/55'
                }`}>
                {musicMuted ? (
                  <VolumeX size={16} className="text-[#B8A9D9] shrink-0" />
                ) : (
                  <Volume2 size={16} className="text-[#F2D68F] shrink-0" />
                )}
                <span>Music: {musicMuted ? 'Off' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleSfx}
                aria-pressed={!sfxMuted}
                className={`min-h-[46px] px-3 py-2 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  sfxMuted
                    ? hc
                      ? 'bg-[#1D1A36] text-[#E3DBF5] border-2 border-[#B8A9D9]/70'
                      : 'bg-[#262344] text-[#B8A9D9] border-[#B8A9D9]/35'
                    : hc
                      ? 'bg-[#344464] text-[#F8F3EA] border-2 border-[#B8D5E9]'
                      : 'bg-[#3B3660] text-[#F8F3EA] border-[#B8D5E9]/55'
                }`}>
                {sfxMuted ? (
                  <VolumeX size={16} className="text-[#B8A9D9] shrink-0" />
                ) : (
                  <Volume2 size={16} className="text-[#B8D5E9] shrink-0" />
                )}
                <span>SFX: {sfxMuted ? 'Off' : 'On'}</span>
              </button>
            </div>
          </section>

          {/* ACCESSIBILITY SECTION */}
          <section
            aria-label="Accessibility Settings"
            className="flex flex-col gap-2 pt-1 border-t border-[#B8A9D9]/25">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[0.7rem] uppercase tracking-[0.18em] text-[#F2D68F] font-extrabold">
                Accessibility
              </div>
              <span className="text-[0.68rem] text-[#B8D5E9]">
                Applies live · Zero progress lost
              </span>
            </div>

            {/* 1. Visual Motion */}
            <ToggleRow
              label="Reduced Motion"
              description="Calms parallax drift, ambient petals/fireflies, shimmer, and menu transitions."
              checked={accessibility.reducedMotion}
              highContrast={hc}
              onToggle={() =>
                onUpdateAccessibility({
                  reducedMotion: !accessibility.reducedMotion,
                })
              }
            />

            <ToggleRow
              label="Screen Effects"
              description="Optional impact nudge, celebration rings, and sparkle bursts."
              checked={accessibility.screenEffects}
              highContrast={hc}
              onToggle={() =>
                onUpdateAccessibility({
                  screenEffects: !accessibility.screenEffects,
                })
              }
            />

            {/* 2. Visual Clarity */}
            <SegmentedRow<UiTextSize>
              label="UI Text Size"
              description="Scales text cleanly across HUD, menus, Shop, and Moon Journal."
              value={accessibility.uiTextSize}
              highContrast={hc}
              options={[
                {value: 'small', label: 'Small'},
                {value: 'medium', label: 'Medium'},
                {value: 'large', label: 'Large'},
              ]}
              onChange={(uiTextSize) => onUpdateAccessibility({uiTextSize})}
            />

            <ToggleRow
              label="High-Contrast UI"
              description="Stronger panel opacity, crisp borders, and bold labels while preserving river art."
              checked={accessibility.highContrastUi}
              highContrast={hc}
              onToggle={() =>
                onUpdateAccessibility({
                  highContrastUi: !accessibility.highContrastUi,
                })
              }
            />

            {/* 3. Controls & Sensitivity */}
            <SegmentedRow<TouchControlMode>
              label="Mobile Touch Controls"
              description="Drag anywhere across the river (default) or use corner Left / Right buttons."
              value={accessibility.touchControlMode}
              highContrast={hc}
              options={[
                {value: 'drag', label: 'Drag to Steer'},
                {value: 'buttons', label: 'Left / Right Buttons'},
              ]}
              onChange={(touchControlMode) =>
                onUpdateAccessibility({touchControlMode})
              }
            />

            <SegmentedRow<SteeringSensitivity>
              label="Steering Sensitivity"
              description="Adjusts horizontal steering response across keyboard, mouse, drag, and touch."
              value={accessibility.steeringSensitivity}
              highContrast={hc}
              options={[
                {value: 'low', label: 'Low'},
                {value: 'normal', label: 'Normal'},
                {value: 'high', label: 'High'},
              ]}
              onChange={(steeringSensitivity) =>
                onUpdateAccessibility({steeringSensitivity})
              }
            />

            {/* 4. Gameplay Accessibility — Relaxed Mode */}
            <SegmentedRow<GameMode>
              label="Game Mode"
              description="Relaxed Mode offers a gentler pace, wider obstacle spacing, and separate personal bests."
              value={accessibility.gameMode}
              highContrast={hc}
              options={[
                {value: 'standard', label: 'Standard'},
                {value: 'relaxed', label: 'Relaxed Mode'},
              ]}
              onChange={(gameMode) => onUpdateAccessibility({gameMode})}
            />
          </section>

          {/* Footer Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenHowToPlay}
              className={`min-h-[46px] px-4 py-2 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                hc
                  ? 'bg-[#36315D] hover:bg-[#49436F] text-[#F8F3EA] border-2 border-[#B8D5E9]'
                  : 'bg-[#3B3660] hover:bg-[#49436F] text-[#F8F3EA] border border-[#B8A9D9]/45'
              }`}>
              <HelpCircle size={15} aria-hidden="true" />
              <span>How to Play</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 py-2 rounded-full bg-gradient-to-r from-[#F2D68F] to-[#F4D3BE] hover:from-[#F8E2A6] hover:to-[#F8E0CE] text-[#292746] font-extrabold text-sm transition-all cursor-pointer">
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
