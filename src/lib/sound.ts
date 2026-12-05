// Web Audio procedural sound engine for OS interactions and realistic fire/lighter FX.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.65;
  private enabled = true;

  // Continuous burn loop nodes
  private burnMaster: GainNode | null = null;
  private torchGain: GainNode | null = null;
  private roarGain: GainNode | null = null;
  private roarFilter: BiquadFilterNode | null = null;
  private sizzleGain: GainNode | null = null;
  private burnSources: AudioNode[] = [];
  private crackleTimer: number | null = null;
  private burnIntensity = 0;
  private activelyScorching = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Blend white and brown noise for organic flame body + crackle texture
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = white * 0.55 + lastOut * 1.4;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  setConfig(volumePct: number, enabled: boolean) {
    this.volume = Math.max(0, Math.min(1, volumePct / 100));
    this.enabled = enabled;
    if (this.burnMaster && this.ctx) {
      this.burnMaster.gain.setTargetAtTime(
        this.enabled ? Math.max(0.06, this.volume) : 0,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  vibrate(ms: number | number[] = 10) {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore on unsupported platforms
      }
    }
  }

  playTap() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.03);
    gain.gain.setValueAtTime(0.07 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playToggle(on: boolean) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(on ? 420 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 680 : 320, now + 0.055);
    gain.gain.setValueAtTime(0.08 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
    this.vibrate(8);
  }

  playUnlock() {
    this.vibrate([10, 20, 14]);
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.0001, now + i * 0.045);
      gain.gain.linearRampToValueAtTime(0.07 * this.volume, now + i * 0.045 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.24);
    });
  }

  playLock() {
    this.vibrate(12);
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.06);
    gain.gain.setValueAtTime(0.11 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playAppOpen() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.08);
    gain.gain.setValueAtTime(0.05 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playDismiss() {
    this.vibrate(7);
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.075);
    gain.gain.setValueAtTime(0.055 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playChime() {
    this.vibrate([12, 30, 12]);
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.09 * this.volume, now + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.36);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.38);
    });
  }

  playShutter() {
    this.vibrate([12, 25, 10]);
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.055].forEach((offset, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = idx === 0 ? 2800 : 1900;
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18 * this.volume, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.045);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now + offset);
      src.stop(now + offset + 0.05);
    });
  }

  playBoot() {
    if (!this.enabled) return;
    if (typeof window !== "undefined") {
      try {
        const audio = new Audio("/sounds/boot.mp3");
        audio.volume = Math.min(1, this.volume * 0.5);
        void audio.play().catch(() => {});
      } catch {
        // Autoplay may be blocked before first interaction
      }
    }
  }

  playLighterFlick() {
    this.vibrate([15, 25, 20]);
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Metallic Zippo cap clink
    [980, 2450].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.09);
      g.gain.setValueAtTime((idx === 0 ? 0.09 : 0.06) * this.volume, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    });

    // 2. Flint wheel scratch (short high-frequency scrape)
    const flint = ctx.createBufferSource();
    flint.buffer = this.getNoiseBuffer(ctx);
    const flintFilter = ctx.createBiquadFilter();
    flintFilter.type = "bandpass";
    flintFilter.frequency.setValueAtTime(4200, now + 0.05);
    flintFilter.Q.value = 3.2;
    const flintGain = ctx.createGain();
    flintGain.gain.setValueAtTime(0.24 * this.volume, now + 0.055);
    flintGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    flint.connect(flintFilter).connect(flintGain).connect(ctx.destination);
    flint.start(now + 0.05);
    flint.stop(now + 0.12);

    // 3. Butane ignition "whoomph"
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.getNoiseBuffer(ctx);
    const whooshFilter = ctx.createBiquadFilter();
    whooshFilter.type = "lowpass";
    whooshFilter.frequency.setValueAtTime(1600, now + 0.09);
    whooshFilter.frequency.exponentialRampToValueAtTime(340, now + 0.34);
    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(0.001, now + 0.08);
    whooshGain.gain.linearRampToValueAtTime(0.32 * this.volume, now + 0.13);
    whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    whoosh.connect(whooshFilter).connect(whooshGain).connect(ctx.destination);
    whoosh.start(now + 0.08);
    whoosh.stop(now + 0.38);
  }

  playLighterClose() {
    this.vibrate(14);
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [680, 1780].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.055);
      g.gain.setValueAtTime(0.08 * this.volume, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    });
  }

  startBurnLoop() {
    if (this.burnMaster) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = this.getNoiseBuffer(ctx);

    const master = ctx.createGain();
    master.gain.setValueAtTime(this.enabled ? Math.max(0.06, this.volume) : 0, now);
    master.connect(ctx.destination);
    this.burnMaster = master;

    // Layer A: Lighter butane flame hiss (bandpass + slow flutter LFO)
    const torchSrc = ctx.createBufferSource();
    torchSrc.buffer = noise;
    torchSrc.loop = true;
    const torchFilter = ctx.createBiquadFilter();
    torchFilter.type = "bandpass";
    torchFilter.frequency.value = 680;
    torchFilter.Q.value = 0.9;
    const torchGain = ctx.createGain();
    torchGain.gain.value = 0.055;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 11.5;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(torchGain.gain);
    torchSrc.connect(torchFilter).connect(torchGain).connect(master);
    torchSrc.start(now);
    lfo.start(now);
    this.torchGain = torchGain;

    // Layer B: Low roaring fire bed (scales up with active flames)
    const roarSrc = ctx.createBufferSource();
    roarSrc.buffer = noise;
    roarSrc.loop = true;
    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = "lowpass";
    roarFilter.frequency.value = 280;
    const roarGain = ctx.createGain();
    roarGain.gain.value = 0.015;
    roarSrc.connect(roarFilter).connect(roarGain).connect(master);
    roarSrc.start(now);
    this.roarFilter = roarFilter;
    this.roarGain = roarGain;

    // Layer C: Sizzle layer when flame contacts surface
    const sizzleSrc = ctx.createBufferSource();
    sizzleSrc.buffer = noise;
    sizzleSrc.loop = true;
    const sizzleFilter = ctx.createBiquadFilter();
    sizzleFilter.type = "highpass";
    sizzleFilter.frequency.value = 3400;
    const sizzleGain = ctx.createGain();
    sizzleGain.gain.value = 0.001;
    sizzleSrc.connect(sizzleFilter).connect(sizzleGain).connect(master);
    sizzleSrc.start(now);
    this.sizzleGain = sizzleGain;

    this.burnSources = [torchSrc, lfo, roarSrc, sizzleSrc];

    // Layer D: Live crackle & pop impulse scheduler
    if (this.crackleTimer === null) {
      this.crackleTimer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || !this.burnMaster) return;
        const level = this.burnIntensity + (this.activelyScorching ? 0.42 : 0);
        if (level < 0.06) return;
        const burstCount = Math.random() < Math.min(0.95, 0.25 + level * 0.7) ? (level > 0.5 ? 2 : 1) : 0;
        for (let i = 0; i < burstCount; i++) {
          this.spawnCracklePop(level);
        }
      }, 65);
    }
  }

  private spawnCracklePop(level: number) {
    const ctx = this.ctx;
    const master = this.burnMaster;
    if (!ctx || !master) return;
    const now = ctx.currentTime + Math.random() * 0.05;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const isDeepPop = Math.random() < 0.22;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = isDeepPop ? 420 + Math.random() * 380 : 1800 + Math.random() * 3200;
    filter.Q.value = isDeepPop ? 2.5 : 4.2;

    const gain = ctx.createGain();
    const peak = (isDeepPop ? 0.24 : 0.19) * Math.min(1.2, 0.35 + level * 0.85);
    const dur = isDeepPop ? 0.055 : 0.018 + Math.random() * 0.025;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter).connect(gain).connect(master);
    src.start(now, Math.random() * 1.2, dur + 0.01);
    src.stop(now + dur + 0.015);
  }

  updateBurnIntensity(intensity: number, scorching: boolean) {
    this.burnIntensity = Math.max(0, Math.min(1, intensity));
    this.activelyScorching = scorching;
    if (!this.ctx || !this.torchGain || !this.roarGain || !this.roarFilter || !this.sizzleGain) return;
    const now = this.ctx.currentTime;
    const combined = Math.min(1, this.burnIntensity + (scorching ? 0.35 : 0));
    this.torchGain.gain.setTargetAtTime(0.045 + combined * 0.08, now, 0.08);
    this.roarGain.gain.setTargetAtTime(0.015 + combined * 0.26, now, 0.1);
    this.roarFilter.frequency.setTargetAtTime(260 + combined * 520, now, 0.1);
    this.sizzleGain.gain.setTargetAtTime(scorching ? 0.065 : combined * 0.02, now, 0.06);
  }

  stopBurnLoop() {
    if (this.crackleTimer !== null) {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    this.burnSources.forEach((node) => {
      try {
        if ("stop" in node && typeof (node as AudioScheduledSourceNode).stop === "function") {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    this.burnSources = [];
    try {
      this.burnMaster?.disconnect();
    } catch {
      // Ignore
    }
    this.burnMaster = null;
    this.torchGain = null;
    this.roarGain = null;
    this.roarFilter = null;
    this.sizzleGain = null;
    this.burnIntensity = 0;
    this.activelyScorching = false;
  }

  playExtinguish() {
    this.vibrate([18, 20]);
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(4800, now + 0.38);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.44);
  }
}

export const soundEngine = new SoundEngine();
