/**
 * moonboatAudio.ts — Original Web Audio API ambient lullaby engine,
 * subtle environmental soundscape, and scale-harmonized acoustic SFX for Moonboat.
 *
 * Design goals:
 * - Serene ~69 BPM nocturnal lullaby (felt piano, celesta/music-box, harp plucks,
 *   warm evolving ambient pads, lush soft reverb) with zero percussion, zero vocals,
 *   zero harsh bass, and generous breathing space between phrases.
 * - Seamless zone transitions across Duskwater, Firefly Bend, Starlight Reach,
 *   and Dawn Mist via continuous harmonic/timbral/filter evolution (never restarting).
 * - Understated living river soundscape (flowing water reactive to steering,
 *   organic nocturnal breeze swells, rare distant twilight chimes).
 * - Strict browser autoplay safety: AudioContext is created/resumed ONLY after
 *   intentional user interaction, with smooth de-clicked gain ramps.
 */

export type AudioMode = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface ZoneAudioState {
  zoneIndex: number;
  nextZoneIndex: number;
  transitionBlend: number;
}

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

interface ZoneVoiceProfile {
  /** Base lowpass filter warmth for the music bus (Hz). */
  filterHz: number;
  /** Reverb send brightness/wetness multiplier (0..1). */
  reverbWet: number;
  /** Probability weights for upper celesta & harp ornaments. */
  celestaChance: number;
  harpChance: number;
  chimeRate: number;
  breezeGain: number;
  /** Pad chord frequencies (warm root + 5th + color tone, Hz). */
  padFreqs: readonly [number, number, number];
  /** Felt piano chord voicings per bar (4 bars in phrase). */
  barChords: readonly (readonly number[])[];
  /** Melodic scale pool (harmonically locked to parent D-major / B-minor collection). */
  melodyPool: readonly number[];
}

// D major / B minor parent collection frequencies (A4 = 440 Hz)
// Every zone shares this consonant diatonic family so mid-phrase transitions
// across zones are always harmonically seamless and never jar or restart.
const N = {
  D3: 146.83,
  E3: 164.81,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  Cs4: 277.18,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  Cs6: 1108.73,
  D6: 1174.66,
  E6: 1318.51,
  Fs6: 1479.98,
  A6: 1760.0,
} as const;

const ZONE_PROFILES: readonly ZoneVoiceProfile[] = [
  // 0: Duskwater — warm lavender twilight (Dmaj9 -> Bm9 -> Gmaj7 -> A6)
  {
    filterHz: 2150,
    reverbWet: 0.42,
    celestaChance: 0.36,
    harpChance: 0.52,
    chimeRate: 0.55,
    breezeGain: 0.022,
    padFreqs: [N.D3, N.A3, N.E4],
    barChords: [
      [N.D3, N.A3, N.Fs4, N.E4],
      [N.B3 * 0.5, N.Fs3, N.D4, N.A4],
      [N.G3, N.D4, N.Fs4, N.B4],
      [N.A3, N.E4, N.Fs4, N.Cs5],
    ],
    melodyPool: [N.D5, N.E5, N.Fs5, N.A5, N.B5, N.A4, N.Fs4],
  },
  // 1: Firefly Bend — airy water-lilies & firefly sparkle (Gmaj9 -> Em9 -> Dmaj9 -> Aadd9)
  {
    filterHz: 2850,
    reverbWet: 0.48,
    celestaChance: 0.68,
    harpChance: 0.66,
    chimeRate: 0.92,
    breezeGain: 0.024,
    padFreqs: [N.G3, N.D4, N.A4],
    barChords: [
      [N.G3, N.D4, N.Fs4, N.A4],
      [N.E3, N.B3, N.Fs4, N.G4],
      [N.D3, N.A3, N.E4, N.Fs4],
      [N.A3, N.E4, N.B4, N.Cs5],
    ],
    melodyPool: [N.G5, N.Fs5, N.E5, N.D5, N.B5, N.A5, N.D6],
  },
  // 2: Starlight Reach — deep spacious indigo reflections (Bm9 -> Gmaj7#11 -> F#m7 -> Dmaj9)
  {
    filterHz: 2450,
    reverbWet: 0.56,
    celestaChance: 0.58,
    harpChance: 0.44,
    chimeRate: 0.85,
    breezeGain: 0.018,
    padFreqs: [N.B3 * 0.5, N.Fs3, N.Cs4],
    barChords: [
      [N.B3 * 0.5, N.Fs3, N.Cs4, N.D4],
      [N.G3, N.D4, N.Fs4, N.Cs5],
      [N.Fs3, N.Cs4, N.E4, N.A4],
      [N.D3, N.A3, N.E4, N.Fs4],
    ],
    melodyPool: [N.Fs5, N.A5, N.B5, N.Cs6, N.D6, N.E5, N.D5],
  },
  // 3: Dawn Mist — luminous peach sunrise warmth (Aadd9 -> Dmaj9 -> Gmaj9 -> Dmaj7)
  {
    filterHz: 3100,
    reverbWet: 0.5,
    celestaChance: 0.52,
    harpChance: 0.74,
    chimeRate: 0.68,
    breezeGain: 0.028,
    padFreqs: [N.A3, N.E4, N.B4],
    barChords: [
      [N.A3, N.E4, N.B4, N.Cs5],
      [N.D3, N.A3, N.E4, N.Fs4],
      [N.G3, N.D4, N.A4, N.B4],
      [N.D3, N.A3, N.Fs4, N.Cs5],
    ],
    melodyPool: [N.E5, N.Fs5, N.A5, N.B5, N.D6, N.E6, N.A4],
  },
];

// Gentle ascending D-major pentatonic / lydian scale for Moon Fragment collection streaks
const FRAGMENT_STREAK_SCALE: readonly number[] = [
  N.D5,
  N.E5,
  N.Fs5,
  N.A5,
  N.B5,
  N.D6,
  N.E6,
  N.Fs6,
  N.A6,
];

// 69 BPM -> quarter note = 0.869565s, eighth-note step = 0.43478s
const BPM = 69;
const EIGHTH_SEC = 60 / BPM / 2;
const LOOKAHEAD_SEC = 0.24;
const SCHEDULER_INTERVAL_MS = 95;

// Sparse, tender 32-eighth-note (4-bar) melodic contour patterns.
// `null` = intentional silence / breathing space!
// Notice bar 4 (indices 24..31) is mostly open space so the lullaby breathes.
const MELODY_PHRASES: readonly (readonly (number | null)[])[] = [
  [
    // Bar 1 (call)
    2, null, null, 3, null, 2, null, null,
    // Bar 2 (gentle arc)
    1, null, 2, null, 0, null, null, null,
    // Bar 3 (warm lift)
    3, null, null, 4, null, 3, null, 2,
    // Bar 4 (open breathing space)
    null, null, 0, null, null, null, null, null,
  ],
  [
    // Bar 1
    3, null, null, 2, null, 1, null, null,
    // Bar 2
    2, null, null, 4, null, 3, null, null,
    // Bar 3
    2, null, 1, null, 0, null, null, null,
    // Bar 4 (quiet space)
    null, null, null, null, 2, null, null, null,
  ],
  [
    // Bar 1 (extra sparse meditative phrase)
    null, null, 2, null, null, null, 3, null,
    // Bar 2
    null, null, 1, null, null, null, null, null,
    // Bar 3
    4, null, null, 3, null, null, 2, null,
    // Bar 4 (total hush)
    null, null, null, null, null, null, null, null,
  ],
  [
    // Bar 1 (tender ornamented cadence)
    0, null, 2, null, 3, null, null, 2,
    // Bar 2
    1, null, null, 2, null, null, null, null,
    // Bar 3
    3, null, 4, null, 5, null, 3, null,
    // Bar 4 (soft resolution)
    2, null, null, null, null, null, null, null,
  ],
];

const clamp = (v: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, v));

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function safeTime(ctx: AudioContext, offset = 0): number {
  const base = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
  return Math.max(0, base + (Number.isFinite(offset) ? offset : 0));
}

class MoonboatAudioEngine {
  private ctx: AudioContext | null = null;
  private unlocked = false;
  private initialized = false;

  // Bus nodes
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private reverbSendMusic: GainNode | null = null;
  private reverbSendSfx: GainNode | null = null;

  // Continuous ambient river water nodes
  private noiseBuffer: AudioBuffer | null = null;
  private waterSource: AudioBufferSourceNode | null = null;
  private waterDeepFilter: BiquadFilterNode | null = null;
  private waterSurfaceFilter: BiquadFilterNode | null = null;
  private waterSurfaceGain: GainNode | null = null;
  private waterBaseGain: GainNode | null = null;
  private waterLfo: OscillatorNode | null = null;

  // Continuous warm evolving pad voices (3 voices -> root, fifth, color)
  private padOscs: Array<{
    primary: OscillatorNode;
    warm: OscillatorNode;
    gain: GainNode;
  }> = [];
  private padFilter: BiquadFilterNode | null = null;
  private padLfo: OscillatorNode | null = null;
  private padMasterGain: GainNode | null = null;

  // Scheduler state
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0; // 0..31 within 4-bar phrase
  private phraseIndex = 0;
  private nextBreezeTime = 0;
  private nextChimeTime = 0;

  // Reactive control state
  private musicMuted = false;
  private sfxMuted = false;
  private platformMuted = false;
  private musicVolume = 0.35;
  private sfxVolume = 0.45;
  private mode: AudioMode = 'TITLE';
  private zoneState: ZoneAudioState = {
    zoneIndex: 0,
    nextZoneIndex: 1,
    transitionBlend: 0,
  };
  private lastParamSyncMs = 0;
  private currentSteerEnergy = 0;
  private currentFlowRatio = 0.4;

  // Visibility & platform mute listeners
  private listenersAttached = false;

  constructor() {
    this.attachEnvironmentListeners();
  }

  private attachEnvironmentListeners(): void {
    if (this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = true;

    window.addEventListener('playground-mute', (e: Event) => {
      const customEvent = e as CustomEvent<{muted?: boolean}>;
      if (typeof customEvent.detail?.muted === 'boolean') {
        this.platformMuted = customEvent.detail.muted;
        this.applyMixGains(0.08);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx || this.ctx.state === 'closed') return;
      if (document.hidden) {
        this.stopScheduler();
        if (this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      } else if (this.unlocked) {
        if (this.ctx.state === 'suspended') {
          void this.ctx
            .resume()
            .then(() => {
              if (!this.ctx || this.ctx.state === 'closed') return;
              this.resetSchedulerClock();
              this.startScheduler();
              this.applyMixGains(0.35);
            })
            .catch(() => {});
        } else if (this.ctx.state === 'running') {
          this.resetSchedulerClock();
          this.startScheduler();
        }
      }
    });
  }

  // --- Public Configuration & Lifecycle --------------------------------------

  /**
   * Unlocks and initializes Web Audio strictly after an intentional user gesture.
   * Safe to call repeatedly from click, pointerdown, touchstart, or keydown handlers.
   */
  public unlock(): boolean {
    if (typeof window === 'undefined') return false;

    if (this.ctx && this.ctx.state === 'closed') {
      this.stopScheduler();
      this.ctx = null;
      this.initialized = false;
      this.padOscs = [];
    }

    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as WindowWithWebkitAudio).webkitAudioContext;
      if (!AudioCtor) return false;
      try {
        this.ctx = new AudioCtor();
      } catch {
        return false;
      }
    }

    if (!this.initialized && this.ctx) {
      try {
        this.buildAudioGraph(this.ctx);
        this.initialized = true;
      } catch {
        this.ctx = null;
        this.initialized = false;
        return false;
      }
    }

    this.unlocked = true;

    if (this.ctx.state === 'suspended') {
      void this.ctx
        .resume()
        .then(() => {
          if (!this.ctx || this.ctx.state === 'closed') return;
          this.kickstartSilentBuffer();
          this.resetSchedulerClock();
          this.startScheduler();
          this.applyMixGains(0.65);
        })
        .catch(() => {});
    } else if (this.ctx.state === 'running') {
      this.startScheduler();
      this.applyMixGains(0.45);
    }

    return true;
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public setVolumes(musicVol: number, sfxVol: number): void {
    if (Number.isFinite(musicVol)) this.musicVolume = clamp(musicVol, 0, 1);
    if (Number.isFinite(sfxVol)) this.sfxVolume = clamp(sfxVol, 0, 1);
    this.applyMixGains(0.12);
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.applyMixGains(0.16);
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    this.applyMixGains(0.1);
  }

  public setMode(mode: AudioMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.applyMixGains(mode === 'PAUSED' ? 0.18 : 0.35);
    this.applyZoneTone(0.4);
  }

  /**
   * Called gently from the simulation update loop to keep zone harmony/filter
   * warmth and subtle river water flow smoothly synchronized without allocating.
   */
  public updateContinuous(
    zone: ZoneAudioState,
    boatVx: number,
    maxBoatVx: number,
    scrollSpeed: number,
    baseScrollSpeed: number,
    maxScrollSpeed: number,
  ): void {
    this.zoneState = zone;
    const steerNorm = clamp(Math.abs(boatVx) / Math.max(1, maxBoatVx), 0, 1);
    const flowNorm = clamp(
      (scrollSpeed - baseScrollSpeed) /
        Math.max(1, maxScrollSpeed - baseScrollSpeed),
      0,
      1,
    );
    this.currentSteerEnergy = steerNorm;
    this.currentFlowRatio = flowNorm;

    if (!this.ctx || !this.initialized || !this.unlocked) return;

    const nowMs = performance.now();
    if (nowMs - this.lastParamSyncMs < 85) return;
    this.lastParamSyncMs = nowMs;

    this.applyZoneTone(0.45);
    this.applyWaterDynamics(0.22);
  }

  // --- Audio Graph Construction ----------------------------------------------

  private kickstartSilentBuffer(): void {
    if (!this.ctx) return;
    try {
      const buf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // Ignore iOS Safari silent buffer kickstart errors
    }
  }

  private buildAudioGraph(ctx: AudioContext): void {
    const now = safeTime(ctx);

    // Master bus with gentle transparent limiter so layered notes never clip
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, now);
    compressor.knee.setValueAtTime(18, now);
    compressor.ratio.setValueAtTime(3.2, now);
    compressor.attack.setValueAtTime(0.012, now);
    compressor.release.setValueAtTime(0.24, now);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now); // Smooth ramp-in on unlock
    compressor.connect(master);
    master.connect(ctx.destination);
    this.masterGain = master;

    // Warm synthesized stereo hall reverb + soft echo tail
    const reverbInput = ctx.createGain();
    reverbInput.gain.setValueAtTime(1.0, now);

    const convolver = ctx.createConvolver();
    convolver.buffer = this.createWarmHallImpulse(ctx, 2.35);

    const reverbTone = ctx.createBiquadFilter();
    reverbTone.type = 'lowpass';
    reverbTone.frequency.setValueAtTime(2400, now);

    const reverbOut = ctx.createGain();
    reverbOut.gain.setValueAtTime(0.55, now);

    // Subtle serene dotted-eighth echo feeding gently into the hall reverb
    const echoDelay = ctx.createDelay(1.0);
    echoDelay.delayTime.setValueAtTime(EIGHTH_SEC * 1.5, now);
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(1650, now);
    const echoFeedback = ctx.createGain();
    echoFeedback.gain.setValueAtTime(0.24, now);
    const echoWet = ctx.createGain();
    echoWet.gain.setValueAtTime(0.22, now);

    reverbInput.connect(convolver);
    convolver.connect(reverbTone);
    reverbTone.connect(reverbOut);
    reverbOut.connect(compressor);

    reverbInput.connect(echoDelay);
    echoDelay.connect(echoFilter);
    echoFilter.connect(echoFeedback);
    echoFeedback.connect(echoDelay);
    echoFilter.connect(echoWet);
    echoWet.connect(convolver);

    // Music bus (lullaby instruments + evolving pad)
    const musicBus = ctx.createGain();
    musicBus.gain.setValueAtTime(0.0001, now);

    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.Q.setValueAtTime(0.55, now);
    musicFilter.frequency.setValueAtTime(ZONE_PROFILES[0].filterHz, now);

    const reverbSendMusic = ctx.createGain();
    reverbSendMusic.gain.setValueAtTime(ZONE_PROFILES[0].reverbWet, now);

    musicFilter.connect(musicBus);
    musicBus.connect(compressor);
    musicBus.connect(reverbSendMusic);
    reverbSendMusic.connect(reverbInput);

    this.musicBus = musicBus;
    this.musicFilter = musicFilter;
    this.reverbSendMusic = reverbSendMusic;

    // SFX bus (refined scale-tuned bells, splashes, chimes, UI plucks)
    const sfxBus = ctx.createGain();
    sfxBus.gain.setValueAtTime(0.0001, now);

    const reverbSendSfx = ctx.createGain();
    reverbSendSfx.gain.setValueAtTime(0.32, now);

    sfxBus.connect(compressor);
    sfxBus.connect(reverbSendSfx);
    reverbSendSfx.connect(reverbInput);

    this.sfxBus = sfxBus;
    this.reverbSendSfx = reverbSendSfx;

    // Ambience bus (flowing river water + nocturnal breeze)
    const ambienceBus = ctx.createGain();
    ambienceBus.gain.setValueAtTime(0.0001, now);
    const ambienceReverbSend = ctx.createGain();
    ambienceReverbSend.gain.setValueAtTime(0.16, now);

    ambienceBus.connect(compressor);
    ambienceBus.connect(ambienceReverbSend);
    ambienceReverbSend.connect(reverbInput);
    this.ambienceBus = ambienceBus;

    // Pre-generate smooth looping pink/brown-weighted noise buffer once
    this.noiseBuffer = this.createSoftNoiseBuffer(ctx, 4.0);

    // Start continuous warm ambient pad & flowing river water bed
    this.startEvolvingPad(ctx, musicFilter);
    this.startRiverWaterBed(ctx, ambienceBus);

    // Schedule initial lullaby, breeze, and twilight chimes cleanly
    this.resetSchedulerClock();
    this.applyMixGains(0.65);
    this.applyZoneTone(0.5);
  }

  /** Creates a soft, warm stereo hall impulse response (no metallic ring). */
  private createWarmHallImpulse(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Soft early bloom + smooth exponential tail
        const env = Math.min(1, i / (sampleRate * 0.035)) * Math.pow(1 - t, 2.75);
        const white = Math.random() * 2 - 1;
        // Single-pole lowpass smoothing inside impulse for velvety warmth
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env * 0.65;
      }
    }
    return impulse;
  }

  /** Creates a 4-second seamless pink/brown-tinted noise buffer for water & breeze. */
  private createSoftNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        b3 = 0.85 * b3 + white * 0.09;
        data[i] = clamp((b0 + b1 + b2 + b3) * 0.45, -1, 1);
      }
      // Crossfade last 2048 samples seamlessly into start so loop has zero click
      const fade = Math.min(2048, Math.floor(length * 0.1));
      for (let i = 0; i < fade; i++) {
        const w = i / fade;
        const endIdx = length - fade + i;
        data[endIdx] = data[endIdx] * (1 - w) + data[i] * w;
      }
    }
    return buffer;
  }

  /** Starts 3 warm evolving ambient pad voices that glide smoothly across zones. */
  private startEvolvingPad(ctx: AudioContext, dest: AudioNode): void {
    const now = safeTime(ctx);
    const padMaster = ctx.createGain();
    padMaster.gain.setValueAtTime(0.11, now);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(640, now);
    padFilter.Q.setValueAtTime(0.6, now);

    // Ultra-slow breathing LFO (14-second cycle) modulating pad warmth
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.072, now);
    lfoGain.gain.setValueAtTime(160, now);
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start(now);

    padFilter.connect(padMaster);
    padMaster.connect(dest);

    this.padFilter = padFilter;
    this.padLfo = lfo;
    this.padMasterGain = padMaster;

    const initialFreqs = ZONE_PROFILES[0].padFreqs;
    const voiceGains = [0.42, 0.34, 0.24];
    this.padOscs = initialFreqs.map((freq, idx) => {
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(voiceGains[idx], now);

      const primary = ctx.createOscillator();
      primary.type = 'sine';
      primary.frequency.setValueAtTime(freq, now);

      const warm = ctx.createOscillator();
      warm.type = 'triangle';
      warm.frequency.setValueAtTime(freq, now);
      warm.detune.setValueAtTime(idx % 2 === 0 ? 4.5 : -4.5, now);

      const warmTrim = ctx.createGain();
      warmTrim.gain.setValueAtTime(0.28, now);

      primary.connect(voiceGain);
      warm.connect(warmTrim);
      warmTrim.connect(voiceGain);
      voiceGain.connect(padFilter);

      primary.start(now);
      warm.start(now);

      return {primary, warm, gain: voiceGain};
    });
  }

  /** Starts subtle dual-band flowing river water bed responsive to boat steering. */
  private startRiverWaterBed(ctx: AudioContext, dest: AudioNode): void {
    if (!this.noiseBuffer) return;
    const now = safeTime(ctx);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    // Layer 1: deep mellow river current murmur (no harsh highs)
    const deepFilter = ctx.createBiquadFilter();
    deepFilter.type = 'bandpass';
    deepFilter.frequency.setValueAtTime(255, now);
    deepFilter.Q.setValueAtTime(0.85, now);

    const deepGain = ctx.createGain();
    deepGain.gain.setValueAtTime(0.068, now);

    // Slow organic eddy LFO subtly moving river current frequency
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.13, now);
    lfoDepth.gain.setValueAtTime(48, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(deepFilter.frequency);
    lfo.start(now);

    // Layer 2: silky surface water movement modulated by boat steering & speed
    const surfaceFilter = ctx.createBiquadFilter();
    surfaceFilter.type = 'bandpass';
    surfaceFilter.frequency.setValueAtTime(680, now);
    surfaceFilter.Q.setValueAtTime(1.15, now);

    const surfaceGain = ctx.createGain();
    surfaceGain.gain.setValueAtTime(0.022, now);

    // Gentle high-cut safety filter so water NEVER sounds hissy or fatiguing
    const safetyLowpass = ctx.createBiquadFilter();
    safetyLowpass.type = 'lowpass';
    safetyLowpass.frequency.setValueAtTime(1500, now);

    src.connect(deepFilter);
    deepFilter.connect(deepGain);
    deepGain.connect(safetyLowpass);

    src.connect(surfaceFilter);
    surfaceFilter.connect(surfaceGain);
    surfaceGain.connect(safetyLowpass);

    safetyLowpass.connect(dest);
    src.start(now);

    this.waterSource = src;
    this.waterDeepFilter = deepFilter;
    this.waterSurfaceFilter = surfaceFilter;
    this.waterSurfaceGain = surfaceGain;
    this.waterBaseGain = deepGain;
    this.waterLfo = lfo;
  }

  // --- Continuous Mix, Ducking & Zone Blending -------------------------------

  private applyMixGains(timeConstant: number): void {
    if (!this.ctx || !this.initialized || this.ctx.state === 'closed') return;
    const now = safeTime(this.ctx);
    const tc = Math.max(0.02, timeConstant);

    const effectiveMaster = this.platformMuted ? 0 : 1;
    this.masterGain?.gain.setTargetAtTime(effectiveMaster, now, tc);

    // Smooth mode ducking (pause ducks gently; game over softens gracefully)
    const musicDuck =
      this.mode === 'PAUSED'
        ? 0.34
        : this.mode === 'GAME_OVER'
          ? 0.52
          : this.mode === 'TITLE'
            ? 0.88
            : 1.0;

    const targetMusic =
      this.musicMuted || this.platformMuted
        ? 0
        : this.musicVolume * 0.92 * musicDuck;
    this.musicBus?.gain.setTargetAtTime(targetMusic, now, tc);

    const targetSfx =
      this.sfxMuted || this.platformMuted ? 0 : this.sfxVolume * 0.95;
    this.sfxBus?.gain.setTargetAtTime(targetSfx, now, Math.min(tc, 0.08));

    // Environmental river water & breeze follow SFX mute (or music if SFX is muted?
    // Keeping ambience strictly tied to !sfxMuted ensures Music Off leaves serene water
    // while SFX Off leaves pure music, and Both Off guarantees 100% silence!)
    const ambienceDuck =
      this.mode === 'PAUSED'
        ? 0.25
        : this.mode === 'TITLE'
          ? 0.62
          : this.mode === 'GAME_OVER'
            ? 0.45
            : 1.0;
    const targetAmbience =
      this.sfxMuted || this.platformMuted
        ? 0
        : clamp(0.45 + this.sfxVolume * 0.55, 0, 1) * ambienceDuck;
    this.ambienceBus?.gain.setTargetAtTime(targetAmbience, now, tc);
  }

  private getBlendedProfile(): {
    filterHz: number;
    reverbWet: number;
    celestaChance: number;
    harpChance: number;
    chimeRate: number;
    breezeGain: number;
    padFreqs: [number, number, number];
    activeProfile: ZoneVoiceProfile;
  } {
    const a = ZONE_PROFILES[this.zoneState.zoneIndex % ZONE_PROFILES.length];
    const b =
      ZONE_PROFILES[this.zoneState.nextZoneIndex % ZONE_PROFILES.length];
    const t = clamp(this.zoneState.transitionBlend, 0, 1);

    return {
      filterHz: lerp(a.filterHz, b.filterHz, t),
      reverbWet: lerp(a.reverbWet, b.reverbWet, t),
      celestaChance: lerp(a.celestaChance, b.celestaChance, t),
      harpChance: lerp(a.harpChance, b.harpChance, t),
      chimeRate: lerp(a.chimeRate, b.chimeRate, t),
      breezeGain: lerp(a.breezeGain, b.breezeGain, t),
      padFreqs: [
        lerp(a.padFreqs[0], b.padFreqs[0], t),
        lerp(a.padFreqs[1], b.padFreqs[1], t),
        lerp(a.padFreqs[2], b.padFreqs[2], t),
      ],
      activeProfile: t > 0.55 ? b : a,
    };
  }

  private applyZoneTone(timeConstant: number): void {
    if (!this.ctx || !this.initialized || this.ctx.state === 'closed') return;
    const now = safeTime(this.ctx);
    const tc = Math.max(0.05, timeConstant);
    const blended = this.getBlendedProfile();

    // Pause menu gently muffles the lullaby for cozy depth
    const pauseWarmthScale = this.mode === 'PAUSED' ? 0.52 : 1.0;
    this.musicFilter?.frequency.setTargetAtTime(
      blended.filterHz * pauseWarmthScale,
      now,
      tc,
    );
    this.reverbSendMusic?.gain.setTargetAtTime(blended.reverbWet, now, tc);

    // Smoothly glide warm pad harmonics across zones (never jumps or retriggers!)
    for (let i = 0; i < this.padOscs.length; i++) {
      const targetFreq = blended.padFreqs[i];
      if (Number.isFinite(targetFreq) && targetFreq > 20) {
        this.padOscs[i].primary.frequency.setTargetAtTime(targetFreq, now, 1.8);
        this.padOscs[i].warm.frequency.setTargetAtTime(targetFreq, now, 1.8);
      }
    }

    // Gently shift warm pad filter warmth alongside the active zone
    if (this.padFilter) {
      const padCutoff = clamp(blended.filterHz * 0.3, 460, 960);
      this.padFilter.frequency.setTargetAtTime(padCutoff, now, tc);
    }

    // Slight pad warmth lift in Dawn Mist & Starlight Reach
    if (this.padMasterGain) {
      const padTarget = this.mode === 'PAUSED' ? 0.08 : 0.115;
      this.padMasterGain.gain.setTargetAtTime(padTarget, now, tc);
    }

    // Keep SFX reverb shimmer harmonized with the zone's spaciousness
    if (this.reverbSendSfx) {
      this.reverbSendSfx.gain.setTargetAtTime(
        clamp(blended.reverbWet * 0.72, 0.24, 0.44),
        now,
        tc,
      );
    }
  }

  private applyWaterDynamics(timeConstant: number): void {
    if (!this.ctx || !this.initialized || this.ctx.state === 'closed') return;
    const now = safeTime(this.ctx);
    const steer = this.mode === 'PLAYING' ? this.currentSteerEnergy : 0;
    const flow = this.mode === 'PLAYING' ? this.currentFlowRatio : 0.15;

    // Steering gently sweeps the soft liquid surface ripple without ever becoming harsh
    const deepFreq = 235 + flow * 55;
    const surfaceFreq = 620 + flow * 180 + steer * 340;
    const surfaceGain = 0.018 + flow * 0.012 + steer * 0.032;
    const baseGain = 0.058 + flow * 0.018;

    this.waterDeepFilter?.frequency.setTargetAtTime(
      deepFreq,
      now,
      timeConstant,
    );
    this.waterSurfaceFilter?.frequency.setTargetAtTime(
      surfaceFreq,
      now,
      timeConstant,
    );
    this.waterSurfaceGain?.gain.setTargetAtTime(
      surfaceGain,
      now,
      timeConstant,
    );
    this.waterBaseGain?.gain.setTargetAtTime(baseGain, now, timeConstant);
  }

  /** Cleanly stops continuous nodes if explicitly torn down. */
  public dispose(): void {
    this.stopScheduler();
    try {
      this.waterSource?.stop();
      this.waterLfo?.stop();
      this.padLfo?.stop();
      this.padOscs.forEach((v) => {
        v.primary.stop();
        v.warm.stop();
      });
    } catch {
      // Ignore nodes already stopped
    }
    this.waterSource = null;
    this.waterLfo = null;
    this.padLfo = null;
    this.padOscs = [];
    this.masterGain = null;
    this.musicBus = null;
    this.musicFilter = null;
    this.sfxBus = null;
    this.ambienceBus = null;
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.initialized = false;
    this.unlocked = false;
  }

  // --- Lookahead Lullaby & Environmental Scheduler ---------------------------

  private resetSchedulerClock(): void {
    if (!this.ctx) return;
    const now = safeTime(this.ctx);
    this.nextStepTime = now + 0.12;
    if (this.nextBreezeTime < now) {
      this.nextBreezeTime = now + 4.5 + Math.random() * 4.5;
    }
    if (this.nextChimeTime < now) {
      this.nextChimeTime = now + 6.0 + Math.random() * 6.5;
    }
  }

  private startScheduler(): void {
    if (this.schedulerId !== null || typeof window === 'undefined') return;
    this.schedulerId = window.setInterval(() => {
      this.tickScheduler();
    }, SCHEDULER_INTERVAL_MS);
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private tickScheduler(): void {
    if (!this.ctx || this.ctx.state !== 'running' || !this.initialized) return;
    try {
      const now = safeTime(this.ctx);

      // Prevent catch-up note bursts if the browser tab lagged briefly
      if (this.nextStepTime < now - 0.5) {
        this.nextStepTime = now + 0.08;
      }

      while (this.nextStepTime < now + LOOKAHEAD_SEC) {
        this.scheduleLullabyStep(
          this.nextStepTime,
          this.stepIndex,
          this.phraseIndex,
        );
        this.nextStepTime += EIGHTH_SEC;
        this.stepIndex += 1;
        if (this.stepIndex >= 32) {
          this.stepIndex = 0;
          this.phraseIndex = (this.phraseIndex + 1) % MELODY_PHRASES.length;
        }
      }

      // Organic nocturnal breeze swells (sparse, 8-16s apart)
      if (now >= this.nextBreezeTime) {
        this.scheduleNocturnalBreeze(now + 0.05);
        this.nextBreezeTime = now + 8.5 + Math.random() * 8.0;
      }

      // Rare distant magical twilight chimes (9-19s apart)
      if (now >= this.nextChimeTime) {
        const blended = this.getBlendedProfile();
        if (Math.random() < blended.chimeRate) {
          this.scheduleDistantTwilightChime(now + 0.1);
        }
        this.nextChimeTime = now + 9.0 + Math.random() * 10.5;
      }
    } catch {
      // Ignore transient Web Audio scheduling errors when device audio resets
    }
  }

  private scheduleLullabyStep(
    at: number,
    step: number,
    phraseIdx: number,
  ): void {
    if (this.musicMuted || this.platformMuted || !this.musicFilter) return;

    const blended = this.getBlendedProfile();
    const profile = blended.activeProfile;
    const bar = Math.floor(step / 8); // 0..3
    const beatInBar = step % 8; // 0..7 eighth-note slots
    const chord = profile.barChords[bar % profile.barChords.length];
    const phrase = MELODY_PHRASES[phraseIdx % MELODY_PHRASES.length];

    // 1. Warm Felt Piano rolled chord on beat 1 of each bar (skipped softly on sparse bar 4 sometimes)
    if (beatInBar === 0) {
      const skipBar4 = bar === 3 && phraseIdx === 2;
      if (!skipBar4) {
        // Gentle rolled arpeggio feel (45ms stagger between fingers)
        chord.forEach((freq, idx) => {
          const velocity = idx === 0 ? 0.145 : idx === 1 ? 0.11 : 0.088;
          this.playFeltPianoNote(at + idx * 0.048, freq, 3.1, velocity);
        });
      }
    }

    // 2. Soft Felt Piano inner-voice pulse on beat 3 (eighth slot 4) for gentle forward drift
    if (beatInBar === 4 && bar < 3 && Math.random() < 0.72) {
      const innerFreq = chord[1 + (phraseIdx % 2)] ?? chord[1];
      this.playFeltPianoNote(at, innerFreq, 2.0, 0.068);
    }

    // 3. Delicate Harp-like Plucks weaving quietly between chords
    if ((beatInBar === 2 || beatInBar === 5) && Math.random() < blended.harpChance) {
      const harpNote =
        chord[(beatInBar === 2 ? 2 : 3) % chord.length] *
        (beatInBar === 5 ? 2 : 1);
      this.playHarpPluck(at + 0.012, harpNote, 1.85, 0.064);
    }

    // 4. Tender Lullaby Melody (felt piano upper register or celesta/music-box)
    const melodyDegree = phrase[step];
    if (melodyDegree !== null) {
      const pool = profile.melodyPool;
      // Subtle tasteful ornament variation on alternate repeats
      const variedIndex =
        (melodyDegree + (phraseIdx === 3 && step % 6 === 0 ? 1 : 0)) %
        pool.length;
      const melodyFreq = pool[variedIndex];

      // Choose intimate felt piano or pearly celesta/music-box depending on zone mood
      if (Math.random() < blended.celestaChance) {
        this.playCelestaNote(at, melodyFreq, 2.1, 0.072);
        // Occasional hushed felt piano shadow an octave below
        if (Math.random() < 0.35) {
          this.playFeltPianoNote(at + 0.018, melodyFreq * 0.5, 2.4, 0.055);
        }
      } else {
        this.playFeltPianoNote(at, melodyFreq, 2.6, 0.095);
        // Occasional sparkling celesta echo half-beat later
        if (Math.random() < blended.celestaChance * 0.45) {
          this.playCelestaNote(at + EIGHTH_SEC, melodyFreq * 2, 1.5, 0.036);
        }
      }
    }
  }

  // --- Acoustic-Feeling Instrument Synthesizers ------------------------------

  /** Soft low-passed felt piano tone with gentle hammer bloom. */
  private playFeltPianoNote(
    at: number,
    freq: number,
    dur: number,
    gain: number,
    dest?: AudioNode,
  ): void {
    const ctx = this.ctx;
    const out = dest ?? this.musicFilter;
    if (!ctx || !out || !Number.isFinite(freq) || freq <= 20) return;

    const start = Math.max(safeTime(ctx), at);
    const safeGain = Math.max(0.0005, gain);

    // Per-note warm felt filter closing gently over decay
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.5, start);
    filter.frequency.setValueAtTime(Math.min(2600, freq * 3.4), start);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(240, freq * 1.15),
      start + dur * 0.85,
    );

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(safeGain, start + 0.032); // Soft felt attack
    env.gain.exponentialRampToValueAtTime(safeGain * 0.32, start + dur * 0.42);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    const fund = ctx.createOscillator();
    fund.type = 'triangle';
    fund.frequency.setValueAtTime(freq, start);

    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(freq, start);
    body.detune.setValueAtTime(1.8, start);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, start);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, start);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.5);

    fund.connect(filter);
    body.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(env);
    env.connect(out);

    const stopAt = start + dur + 0.05;
    fund.start(start);
    body.start(start);
    overtone.start(start);
    fund.stop(stopAt);
    body.stop(stopAt);
    overtone.stop(stopAt);

    fund.onended = () => {
      try {
        fund.disconnect();
        body.disconnect();
        overtone.disconnect();
        overtoneGain.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  /** Delicate crystalline celesta / music-box note. */
  private playCelestaNote(
    at: number,
    freq: number,
    dur: number,
    gain: number,
    dest?: AudioNode,
  ): void {
    const ctx = this.ctx;
    const out = dest ?? this.musicFilter;
    if (!ctx || !out || !Number.isFinite(freq) || freq <= 20) return;

    const start = Math.max(safeTime(ctx), at);
    const safeGain = Math.max(0.0005, gain);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(safeGain, start + 0.011);
    env.gain.exponentialRampToValueAtTime(safeGain * 0.25, start + dur * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);

    // Subtle music-box chime partial (2x + tiny 3x tine shimmer)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, start);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.16, start);
    g2.gain.exponentialRampToValueAtTime(0.0008, start + dur * 0.45);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, start);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.045, start);
    g3.gain.exponentialRampToValueAtTime(0.0008, start + dur * 0.22);

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    osc3.connect(g3);
    g3.connect(env);
    env.connect(out);

    const stopAt = start + dur + 0.05;
    osc1.start(start);
    osc2.start(start);
    osc3.start(start);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);

    osc1.onended = () => {
      try {
        osc1.disconnect();
        osc2.disconnect();
        osc3.disconnect();
        g2.disconnect();
        g3.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  /** Silky harp-like plucked string with gentle brightness decay. */
  private playHarpPluck(
    at: number,
    freq: number,
    dur: number,
    gain: number,
    dest?: AudioNode,
  ): void {
    const ctx = this.ctx;
    const out = dest ?? this.musicFilter;
    if (!ctx || !out || !Number.isFinite(freq) || freq <= 20) return;

    const start = Math.max(safeTime(ctx), at);
    const safeGain = Math.max(0.0005, gain);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.1, start);
    filter.frequency.setValueAtTime(Math.min(3400, freq * 3.8), start);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(260, freq * 1.1),
      start + Math.min(0.65, dur * 0.55),
    );

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(safeGain, start + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, start);
    sub.detune.setValueAtTime(-2.2, start);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(env);
    env.connect(out);

    const stopAt = start + dur + 0.04;
    osc.start(start);
    sub.start(start);
    osc.stop(stopAt);
    sub.stop(stopAt);

    osc.onended = () => {
      try {
        osc.disconnect();
        sub.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  /** Soft nocturnal breeze swell drifting organically through willow trees. */
  private scheduleNocturnalBreeze(at: number): void {
    const ctx = this.ctx;
    if (
      !ctx ||
      !this.noiseBuffer ||
      !this.ambienceBus ||
      this.sfxMuted ||
      this.platformMuted
    ) {
      return;
    }

    const start = Math.max(safeTime(ctx), at);
    const dur = 3.8 + Math.random() * 1.8;
    const blended = this.getBlendedProfile();
    const peak = Math.max(0.004, blended.breezeGain);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.6, start);
    filter.frequency.setValueAtTime(300, start);
    filter.frequency.exponentialRampToValueAtTime(620, start + dur * 0.48);
    filter.frequency.exponentialRampToValueAtTime(260, start + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.ambienceBus);

    src.start(start, Math.random() * 2.0);
    src.stop(start + dur + 0.05);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  /** Rare distant magical twilight chime floating softly in the background. */
  private scheduleDistantTwilightChime(at: number): void {
    if (this.musicMuted || this.platformMuted || !this.musicFilter) return;
    const chimes = [N.D6, N.E6, N.Fs6, N.A6, N.B5];
    const first = chimes[Math.floor(Math.random() * chimes.length)];
    this.playCelestaNote(at, first, 2.6, 0.028);
    if (Math.random() < 0.45) {
      const second = chimes[Math.floor(Math.random() * chimes.length)];
      this.playCelestaNote(at + 0.38, second, 2.3, 0.02);
    }
  }

  // --- Refined Gameplay & UI Sound Effects -----------------------------------

  private prepareSfx(
    allowUnlock = false,
  ): {ctx: AudioContext; out: GainNode; now: number} | null {
    if (!this.unlocked) {
      if (!allowUnlock) return null;
      this.unlock();
    }
    if (
      !this.ctx ||
      this.ctx.state === 'closed' ||
      !this.sfxBus ||
      this.sfxMuted ||
      this.platformMuted
    ) {
      return null;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return {ctx: this.ctx, out: this.sfxBus, now: safeTime(this.ctx)};
  }

  /**
   * Moon Fragment Collect: Delicate resonant bell/celesta chime pitched
   * harmoniously to the soundtrack scale, subtly ascending with collection streak.
   */
  public playFragmentCollect(streak = 1, multiplier = 1): void {
    const s = this.prepareSfx();
    if (!s) return;

    const idx = clamp(Math.max(0, streak - 1), 0, FRAGMENT_STREAK_SCALE.length - 1);
    const freq = FRAGMENT_STREAK_SCALE[idx];
    const vary = 1 + (Math.random() * 2 - 1) * 0.004;

    this.playCelestaNote(s.now, freq * vary, 1.35, 0.22, s.out);
    this.playHarpPluck(s.now + 0.01, freq * 0.5 * vary, 0.85, 0.11, s.out);

    // Subtle luminous harmonic fifth bloom when on a 2x or 3x streak
    if (multiplier >= 2) {
      this.playCelestaNote(s.now + 0.065, freq * 1.5 * vary, 1.15, 0.095, s.out);
    }
    if (multiplier >= 3) {
      this.playCelestaNote(s.now + 0.12, freq * 2.0 * vary, 1.05, 0.06, s.out);
    }
  }

  /**
   * Obstacle Collision: Soft, organic water splash and muted ripple thud
   * (never a harsh crash, buzz, or punishing alarm).
   */
  public playObstacleSplash(): void {
    const s = this.prepareSfx();
    if (!s) return;
    const {ctx, out, now} = s;

    // 1. Muted wooden-hull water bump thud (warm low sine sweep)
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(162, now);
    thudOsc.frequency.exponentialRampToValueAtTime(64, now + 0.22);

    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    thudOsc.connect(thudGain);
    thudGain.connect(out);
    thudOsc.start(now);
    thudOsc.stop(now + 0.28);
    thudOsc.onended = () => {
      try {
        thudOsc.disconnect();
        thudGain.disconnect();
      } catch {
        // Already disconnected
      }
    };

    // 2. Soft organic liquid splash wash (filtered pink noise)
    if (this.noiseBuffer) {
      const splashSrc = ctx.createBufferSource();
      splashSrc.buffer = this.noiseBuffer;

      const splashFilter = ctx.createBiquadFilter();
      splashFilter.type = 'bandpass';
      splashFilter.Q.setValueAtTime(1.1, now);
      splashFilter.frequency.setValueAtTime(980, now);
      splashFilter.frequency.exponentialRampToValueAtTime(290, now + 0.34);

      const splashGain = ctx.createGain();
      splashGain.gain.setValueAtTime(0.0001, now);
      splashGain.gain.linearRampToValueAtTime(0.22, now + 0.025);
      splashGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      splashSrc.connect(splashFilter);
      splashFilter.connect(splashGain);
      splashGain.connect(out);
      splashSrc.start(now, Math.random() * 1.5);
      splashSrc.stop(now + 0.42);
      splashSrc.onended = () => {
        try {
          splashSrc.disconnect();
          splashFilter.disconnect();
          splashGain.disconnect();
        } catch {
          // Already disconnected
        }
      };
    }

    // 3. Two tiny water droplet blips rising softly after the ripple
    const droplets = [
      {delay: 0.075, f0: 440, f1: 720, gain: 0.055},
      {delay: 0.145, f0: 560, f1: 880, gain: 0.04},
    ];
    droplets.forEach((d) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(d.f0, now + d.delay);
      osc.frequency.exponentialRampToValueAtTime(d.f1, now + d.delay + 0.07);
      g.gain.setValueAtTime(0.0001, now + d.delay);
      g.gain.linearRampToValueAtTime(d.gain, now + d.delay + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + d.delay + 0.095);
      osc.connect(g);
      g.connect(out);
      osc.start(now + d.delay);
      osc.stop(now + d.delay + 0.11);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // Already disconnected
        }
      };
    });
  }

  /**
   * Lantern Spark Restored: Gentle, warm luminous ascending arpeggio shimmer.
   */
  public playLanternRestored(): void {
    const s = this.prepareSfx();
    if (!s) return;

    const notes = [N.D5, N.Fs5, N.A5, N.Cs6, N.D6, N.Fs6];
    notes.forEach((freq, i) => {
      const at = s.now + i * 0.078;
      this.playCelestaNote(at, freq, 1.85, 0.16 - i * 0.012, s.out);
      if (i < 4) {
        this.playHarpPluck(at + 0.015, freq * 0.5, 1.4, 0.095, s.out);
      }
    });
  }

  /**
   * Journey Start: Subtle, welcoming warm swell and soft water glide tone.
   */
  public playJourneyStart(): void {
    const s = this.prepareSfx();
    if (!s) return;
    const {ctx, out, now} = s;

    // Gentle welcoming Dmaj9 rolled harp + felt chord
    const chord = [N.D4, N.A4, N.E5, N.Fs5];
    chord.forEach((freq, i) => {
      this.playHarpPluck(now + i * 0.075, freq, 1.9, 0.12, out);
    });
    this.playCelestaNote(now + 0.28, N.A5, 2.0, 0.09, out);

    // Whisper-soft water glide wash as the paper boat sets off
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.4, now);
      filter.frequency.setValueAtTime(360, now);
      filter.frequency.exponentialRampToValueAtTime(840, now + 0.45);
      filter.frequency.exponentialRampToValueAtTime(340, now + 1.05);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.085, now + 0.25);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

      src.connect(filter);
      filter.connect(env);
      env.connect(out);
      src.start(now);
      src.stop(now + 1.15);
      src.onended = () => {
        try {
          src.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch {
          // Already disconnected
        }
      };
    }
  }

  /**
   * Journey End ("Your journey has paused."): Gentle, peaceful resolving lullaby cadence.
   */
  public playJourneyEnd(): void {
    const s = this.prepareSfx();
    if (!s) return;
    const {out, now} = s;

    // Warm supporting tonic felt chord
    this.playFeltPianoNote(now, N.D3, 3.2, 0.14, out);
    this.playFeltPianoNote(now + 0.06, N.A3, 3.0, 0.12, out);

    // Peaceful descending lullaby cadence resolving home to D
    const cadence = [
      {at: 0.0, freq: N.A4, dur: 1.8, gain: 0.14},
      {at: 0.34, freq: N.Fs4, dur: 1.9, gain: 0.13},
      {at: 0.68, freq: N.E4, dur: 2.0, gain: 0.12},
      {at: 1.05, freq: N.D4, dur: 2.8, gain: 0.14},
    ];
    cadence.forEach((n) => {
      this.playFeltPianoNote(now + n.at, n.freq, n.dur, n.gain, out);
    });
    // Final distant celesta star-note resting warmly on the tonic
    this.playCelestaNote(now + 1.12, N.D5, 2.6, 0.095, out);
    this.playCelestaNote(now + 1.24, N.Fs5, 2.4, 0.065, out);
  }

  /**
   * Seamless Zone Arrival Shimmer: Ultra-gentle 3-note open chime coloring the new zone.
   */
  public playZoneTransition(zoneIndex: number): void {
    const s = this.prepareSfx();
    if (!s) return;
    const profile = ZONE_PROFILES[zoneIndex % ZONE_PROFILES.length];
    const chord = profile.barChords[0];
    const shimmer = [chord[1] * 2, chord[2] * 2, chord[3] * 2];
    shimmer.forEach((freq, i) => {
      this.playCelestaNote(s.now + i * 0.14, freq, 2.2, 0.075 - i * 0.01, s.out);
    });
  }

  /**
   * Streak / Arc Completion Celebration: Delicate luminous harmonic chime
   * when sweeping a full crescent arc or reaching the ×3 streak tier.
   */
  public playStreakCelebration(isArcComplete = false): void {
    const s = this.prepareSfx();
    if (!s) return;
    const notes = isArcComplete
      ? [N.Fs5, N.A5, N.D6, N.Fs6]
      : [N.A5, N.Cs6, N.E6];
    notes.forEach((freq, i) => {
      const at = s.now + i * 0.068;
      this.playCelestaNote(at, freq, 1.55, 0.145 - i * 0.015, s.out);
      if (i === 0 || i === 2) {
        this.playHarpPluck(at + 0.01, freq * 0.5, 1.2, 0.085, s.out);
      }
    });
  }

  /**
   * Milestone / New Personal Best Shimmer: Soft poetic rising cadence that
   * celebrates an achievement without ever breaking the tranquil lullaby mood.
   */
  public playMilestoneChime(isPersonalBest = false): void {
    const s = this.prepareSfx();
    if (!s) return;
    const notes = isPersonalBest
      ? [N.D5, N.Fs5, N.A5, N.D6, N.E6, N.Fs6]
      : [N.D5, N.A5, N.B5, N.D6];
    notes.forEach((freq, i) => {
      const at = s.now + i * 0.085;
      this.playCelestaNote(at, freq, 1.9, 0.135 - i * 0.01, s.out);
      if (i < 3) {
        this.playHarpPluck(at + 0.015, freq * 0.5, 1.4, 0.08, s.out);
      }
    });
  }

  /**
   * Wind Rush Activation: Soft rising magical wind chime + airy pastel breeze whoosh
   * harmonized cleanly to the D-major nocturnal scale (respecting SFX mute).
   */
  public playWindRush(): void {
    const s = this.prepareSfx();
    if (!s) return;
    const {ctx, out, now} = s;

    // 1. Silky rising pastel breeze sweep
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.85, now);
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1180, now + 0.55);
      filter.frequency.exponentialRampToValueAtTime(480, now + 1.35);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.145, now + 0.24);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

      src.connect(filter);
      filter.connect(env);
      env.connect(out);
      src.start(now, Math.random() * 1.5);
      src.stop(now + 1.46);
      src.onended = () => {
        try {
          src.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch {
          // Already disconnected
        }
      };
    }

    // 2. Luminous ascending celesta & harp wind chime ripple
    const windNotes = [N.A4, N.D5, N.E5, N.Fs5, N.A5, N.D6];
    windNotes.forEach((freq, i) => {
      const at = now + i * 0.062;
      this.playCelestaNote(at, freq, 1.35, 0.12 - i * 0.009, out);
      if (i % 2 === 0) {
        this.playHarpPluck(at + 0.015, freq * 0.5, 1.15, 0.075, out);
      }
    });
  }

  /**
   * Destination Discovery Chime: Serene, resonant harmonic chord celebrating
   * a newly discovered river destination without breaking tranquility.
   */
  public playDiscoveryChime(): void {
    const s = this.prepareSfx();
    if (!s) return;
    const {out, now} = s;
    const chord = [N.D5, N.Fs5, N.A5, N.B5, N.D6, N.Fs6];
    chord.forEach((freq, i) => {
      const at = now + i * 0.092;
      this.playCelestaNote(at, freq, 2.25, 0.13 - i * 0.01, out);
      if (i < 4) {
        this.playHarpPluck(at + 0.015, freq * 0.5, 1.65, 0.08, out);
      }
    });
  }

  /**
   * UI Button Feedback: Soft, delicate musical pluck / whisper-quiet tap.
   */
  public playUiTap(): void {
    const s = this.prepareSfx(true);
    if (!s) return;
    const pool = [N.Fs5, N.A5, N.E5];
    const base = pool[Math.floor(Math.random() * pool.length)];
    const vary = 1 + (Math.random() * 2 - 1) * 0.012;
    this.playHarpPluck(s.now, base * vary, 0.24, 0.12, s.out);
  }
}

export const moonboatAudio = new MoonboatAudioEngine();
