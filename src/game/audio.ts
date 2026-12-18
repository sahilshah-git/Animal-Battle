import type { Faction } from './types';

/**
 * Procedural Web Audio API sound generator for Sheep vs Cow
 * Completely offline, zero external audio asset dependencies.
 */

class SoundSystem {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private lastFightSoundAt: number = 0;
  private lastDeathSoundAt: number = 0;

  constructor() {
    // Initialized lazily on first user interaction to comply with browser autoplay policies
  }

  private initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : 0.45;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain) {
      this.masterGain.gain.value = muted ? 0 : 0.45;
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /** Synthesizes a procedural Cow "Moo" or Sheep "Baa" vocalization */
  private playAnimalVoice(
    faction: Faction,
    mode: 'launch' | 'fight' | 'death' | 'evolve'
  ) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (faction === 'COW') {
      // Deep resonant moo / bull bellow
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.Q.value = 3.2;

      const duration = mode === 'fight' ? 0.14 : mode === 'death' ? 0.34 : mode === 'evolve' ? 0.42 : 0.24;
      const baseFreq = mode === 'fight' ? 115 : mode === 'death' ? 140 : mode === 'evolve' ? 110 : 128;
      const peakFreq = mode === 'death' ? 72 : mode === 'evolve' ? 175 : mode === 'fight' ? 145 : 162;
      const endFreq = mode === 'death' ? 58 : mode === 'evolve' ? 155 : 108;

      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.linearRampToValueAtTime(peakFreq, now + duration * 0.4);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

      filter.frequency.setValueAtTime(mode === 'death' ? 420 : 520, now);
      filter.frequency.linearRampToValueAtTime(mode === 'evolve' ? 920 : 680, now + duration * 0.35);
      filter.frequency.exponentialRampToValueAtTime(240, now + duration);

      const vol = mode === 'fight' ? 0.16 : mode === 'death' ? 0.22 : 0.26;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } else {
      // Bright bleating sheep "Baa" with fast tremolo vibrato
      osc.type = 'triangle';
      filter.type = 'bandpass';
      filter.Q.value = 2.0;

      const duration = mode === 'fight' ? 0.13 : mode === 'death' ? 0.30 : mode === 'evolve' ? 0.38 : 0.22;
      const baseFreq = mode === 'fight' ? 350 : mode === 'death' ? 370 : mode === 'evolve' ? 390 : 320;
      const peakFreq = mode === 'death' ? 240 : mode === 'evolve' ? 490 : 390;
      const endFreq = mode === 'death' ? 155 : mode === 'evolve' ? 440 : 295;

      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.linearRampToValueAtTime(peakFreq, now + duration * 0.3);
      osc.frequency.exponentialRampToValueAtTime(Math.max(110, endFreq), now + duration);

      filter.frequency.setValueAtTime(950, now);
      filter.frequency.linearRampToValueAtTime(1250, now + duration * 0.4);

      // Tremolo LFO for classic sheep bleat flutter
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = mode === 'death' ? 18 : 26;
      lfoGain.gain.value = 0.08;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);

      const vol = mode === 'fight' ? 0.18 : mode === 'death' ? 0.22 : 0.25;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + duration + 0.02);
      osc.stop(now + duration + 0.02);
    }
  }

  /** Quick deploy whoosh + animal launch voice (Moo / Baa) */
  public playSpawn(isPlayer: boolean = true, faction?: Faction) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isPlayer ? 'sine' : 'triangle';
    const startFreq = isPlayer ? 420 : 260;
    const endFreq = isPlayer ? 740 : 180;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.12);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.15);

    if (faction) {
      this.playAnimalVoice(faction, 'launch');
    }
  }

  /** Animal combat clash + cow/sheep battle cry (throttled to avoid audio clipping) */
  public playAnimalFight(faction: Faction, intensity: number = 1.0) {
    this.playClash(intensity);
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const nowMs = performance.now();
    if (nowMs - this.lastFightSoundAt < 140) return;
    this.lastFightSoundAt = nowMs;
    this.playAnimalVoice(faction, 'fight');
  }

  /** Animal defeat cry when a cow or sheep dies (throttled) */
  public playAnimalDeath(faction: Faction) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const nowMs = performance.now();
    if (nowMs - this.lastDeathSoundAt < 110) return;
    this.lastDeathSoundAt = nowMs;
    this.playAnimalVoice(faction, 'death');
  }

  /** Punchy physical collision / clash */
  public playClash(intensity: number = 1.0) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    // Sub thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120 + intensity * 20, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);

    gain.gain.setValueAtTime(Math.min(0.6, 0.25 * intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.15);

    // Noise click for bone/horn crack
    const bufferSize = this.ctx.sampleRate * 0.05;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(Math.min(0.4, 0.15 * intensity), now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);

    noise.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now);
  }

  /** Chain lightning electric zap */
  public playLightning() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(400, now + 0.22);
    filter.Q.value = 6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(now);
  }

  /** Golden celestial radiant chime */
  public playGoldenAura() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C major radiant chord

    freqs.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);

      gain.gain.setValueAtTime(0, now + idx * 0.04);
      gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.04 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now + idx * 0.04);
      osc.stop(now + 0.65);
    });
  }

  /** Evolution fanfare cutscene + heroic cow/sheep cry */
  public playEvolution(faction?: Faction) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    if (faction) {
      this.playAnimalVoice(faction, 'evolve');
    }

    const now = this.ctx.currentTime;
    const notes = [392.00, 523.25, 659.25, 783.99, 1046.50]; // G4, C5, E5, G5, C6
    notes.forEach((note, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, now + i * 0.08);

      gain.gain.setValueAtTime(0.3, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.08 + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.4);
    });
  }

  /** Victory fanfare */
  public playVictory() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0.0, d: 0.15 },
      { f: 523.25, t: 0.16, d: 0.15 },
      { f: 523.25, t: 0.32, d: 0.15 },
      { f: 659.25, t: 0.48, d: 0.35 },
      { f: 783.99, t: 0.85, d: 0.55 },
    ];

    melody.forEach(({ f, t, d }) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + t);

      gain.gain.setValueAtTime(0.35, now + t);
      gain.gain.exponentialRampToValueAtTime(0.01, now + t + d);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now + t);
      osc.stop(now + t + d + 0.05);
    });
  }

  /** Defeat chime */
  public playDefeat() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const tones = [440, 392, 349, 311];
    tones.forEach((tone, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(tone, now + idx * 0.22);

      gain.gain.setValueAtTime(0.25, now + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.22 + 0.3);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 0.35);
    });
  }
}

export const sound = new SoundSystem();
