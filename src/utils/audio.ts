import { SCALES, type ScaleId, type ScaleNote, type SynthPreset } from './music';

/**
 * Multi-voice Web Audio synthesizer with master compressor, lowpass warmth,
 * and a real-time AnalyserNode for canvas spectrum visualization.
 */
export class PianoSynth {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private spectrumBuffer: Uint8Array<ArrayBuffer> | null = null;

  private currentScale: ScaleId = 'pentatonic';
  private currentPreset: SynthPreset = 'grand';
  private muted = false;

  public async init() {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();

      this.compressor = this.audioCtx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.audioCtx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.audioCtx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.audioCtx.currentTime);

      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.85, this.audioCtx.currentTime);

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.spectrumBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }
  }

  public setScale(scale: ScaleId) {
    this.currentScale = scale;
  }

  public setPreset(preset: SynthPreset) {
    this.currentPreset = preset;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.audioCtx.currentTime, 0.02);
    }
  }

  public getNoteInfo(index: number): ScaleNote {
    const notes = SCALES[this.currentScale].notes;
    return notes[((index % notes.length) + notes.length) % notes.length];
  }

  public getSpectrumData(): Uint8Array | null {
    if (!this.analyser || !this.spectrumBuffer) return null;
    this.analyser.getByteFrequencyData(this.spectrumBuffer);
    return this.spectrumBuffer;
  }

  public playNote(index: number, velocity = 1): ScaleNote {
    const note = this.getNoteInfo(index);
    if (!this.audioCtx || !this.compressor) {
      // Lazily initialize on first note if user clicked canvas directly
      void this.init();
      return note;
    }

    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }

    const now = this.audioCtx.currentTime;
    const clampedVel = Math.max(0.35, Math.min(1.2, velocity));

    switch (this.currentPreset) {
      case 'grand':
        this.triggerGrandSynth(note.freq, now, clampedVel);
        break;
      case 'cyber':
        this.triggerCyberLead(note.freq, now, clampedVel);
        break;
      case 'rhodes':
        this.triggerRhodesBell(note.freq, now, clampedVel);
        break;
      case 'chiptune':
        this.triggerChiptune(note.freq, now, clampedVel);
        break;
    }

    return note;
  }

  private triggerGrandSynth(freq: number, now: number, vel: number) {
    if (!this.audioCtx || !this.compressor) return;
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 6, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.8), now + 0.9);

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.36 * vel, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    const osc1 = this.audioCtx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = this.audioCtx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const subGain = this.audioCtx.createGain();
    subGain.gain.setValueAtTime(0.22, now);

    osc1.connect(filter);
    osc2.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(this.compressor);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.3);
    osc2.stop(now + 1.3);
  }

  private triggerCyberLead(freq: number, now: number, vel: number) {
    if (!this.audioCtx || !this.compressor) return;
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(4.5, now);
    filter.frequency.setValueAtTime(freq * 8, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.6);

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24 * vel, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    const oscA = this.audioCtx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, now);
    oscA.detune.setValueAtTime(-9, now);

    const oscB = this.audioCtx.createOscillator();
    oscB.type = 'sawtooth';
    oscB.frequency.setValueAtTime(freq, now);
    oscB.detune.setValueAtTime(9, now);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    env.connect(this.compressor);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 1.0);
    oscB.stop(now + 1.0);
  }

  private triggerRhodesBell(freq: number, now: number, vel: number) {
    if (!this.audioCtx || !this.compressor) return;
    const carrier = this.audioCtx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);

    const mod = this.audioCtx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 3, now);

    const modGain = this.audioCtx.createGain();
    modGain.gain.setValueAtTime(freq * 1.4, now);
    modGain.gain.exponentialRampToValueAtTime(1, now + 0.35);

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.4 * vel, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, now + 1.45);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);
    env.connect(this.compressor);

    mod.start(now);
    carrier.start(now);
    mod.stop(now + 1.5);
    carrier.stop(now + 1.5);
  }

  private triggerChiptune(freq: number, now: number, vel: number) {
    if (!this.audioCtx || !this.compressor) return;
    const osc = this.audioCtx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.setValueAtTime(freq * 1.005, now + 0.05);

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.2 * vel, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(env);
    env.connect(this.compressor);

    osc.start(now);
    osc.stop(now + 0.48);
  }
}

export const synth = new PianoSynth();
