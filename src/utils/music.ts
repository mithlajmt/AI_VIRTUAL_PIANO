export type ScaleId = 'pentatonic' | 'major' | 'dorian' | 'blues';
export type SynthPreset = 'grand' | 'cyber' | 'rhodes' | 'chiptune';

export interface ScaleNote {
  name: string;
  freq: number;
}

export interface ScaleDefinition {
  id: ScaleId;
  label: string;
  tagline: string;
  notes: ScaleNote[];
}

export const SCALES: Record<ScaleId, ScaleDefinition> = {
  pentatonic: {
    id: 'pentatonic',
    label: 'C Pentatonic',
    tagline: 'Zero wrong notes',
    notes: [
      { name: 'C4', freq: 261.63 },
      { name: 'D4', freq: 293.66 },
      { name: 'E4', freq: 329.63 },
      { name: 'G4', freq: 392.00 },
      { name: 'A4', freq: 440.00 },
      { name: 'C5', freq: 523.25 },
      { name: 'D5', freq: 587.33 },
      { name: 'E5', freq: 659.25 },
      { name: 'G5', freq: 783.99 },
      { name: 'A5', freq: 880.00 },
    ],
  },
  major: {
    id: 'major',
    label: 'C Major',
    tagline: 'Classic 10-key',
    notes: [
      { name: 'C4', freq: 261.63 },
      { name: 'D4', freq: 293.66 },
      { name: 'E4', freq: 329.63 },
      { name: 'F4', freq: 349.23 },
      { name: 'G4', freq: 392.00 },
      { name: 'A4', freq: 440.00 },
      { name: 'B4', freq: 493.88 },
      { name: 'C5', freq: 523.25 },
      { name: 'D5', freq: 587.33 },
      { name: 'E5', freq: 659.25 },
    ],
  },
  dorian: {
    id: 'dorian',
    label: 'Cyber Dorian',
    tagline: 'Sci-fi synthwave',
    notes: [
      { name: 'D4', freq: 293.66 },
      { name: 'E4', freq: 329.63 },
      { name: 'F4', freq: 349.23 },
      { name: 'G4', freq: 392.00 },
      { name: 'A4', freq: 440.00 },
      { name: 'B4', freq: 493.88 },
      { name: 'C5', freq: 523.25 },
      { name: 'D5', freq: 587.33 },
      { name: 'E5', freq: 659.25 },
      { name: 'F5', freq: 698.46 },
    ],
  },
  blues: {
    id: 'blues',
    label: 'A Minor Blues',
    tagline: 'Groovy & soulful',
    notes: [
      { name: 'A3', freq: 220.00 },
      { name: 'C4', freq: 261.63 },
      { name: 'D4', freq: 293.66 },
      { name: 'Eb4', freq: 311.13 },
      { name: 'E4', freq: 329.63 },
      { name: 'G4', freq: 392.00 },
      { name: 'A4', freq: 440.00 },
      { name: 'C5', freq: 523.25 },
      { name: 'D5', freq: 587.33 },
      { name: 'E5', freq: 659.25 },
    ],
  },
};

export interface PresetDefinition {
  id: SynthPreset;
  label: string;
  badge: string;
}

export const SYNTH_PRESETS: PresetDefinition[] = [
  { id: 'grand', label: 'Grand Synth', badge: 'Warm' },
  { id: 'cyber', label: 'Cyber Lead', badge: '80s' },
  { id: 'rhodes', label: 'Electric Bell', badge: 'Dreamy' },
  { id: 'chiptune', label: '8-Bit Arcade', badge: 'Retro' },
];

export const KEYBOARD_HINTS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'];

export interface SongStep {
  keyIndex: number; // 0..9 in C Major
  beatDelay: number; // ms until next note
}

export interface SongChallenge {
  id: string;
  title: string;
  artist: string;
  recommendedScale: ScaleId;
  steps: SongStep[];
}

export const SONGS: SongChallenge[] = [
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    artist: 'Beethoven',
    recommendedScale: 'major',
    // E E F G G F E D C C D E E D D
    steps: [
      { keyIndex: 2, beatDelay: 420 },
      { keyIndex: 2, beatDelay: 420 },
      { keyIndex: 3, beatDelay: 420 },
      { keyIndex: 4, beatDelay: 420 },
      { keyIndex: 4, beatDelay: 420 },
      { keyIndex: 3, beatDelay: 420 },
      { keyIndex: 2, beatDelay: 420 },
      { keyIndex: 1, beatDelay: 420 },
      { keyIndex: 0, beatDelay: 420 },
      { keyIndex: 0, beatDelay: 420 },
      { keyIndex: 1, beatDelay: 420 },
      { keyIndex: 2, beatDelay: 420 },
      { keyIndex: 2, beatDelay: 620 },
      { keyIndex: 1, beatDelay: 250 },
      { keyIndex: 1, beatDelay: 700 },
    ],
  },
  {
    id: 'twinkle',
    title: 'Twinkle Star',
    artist: 'Classic',
    recommendedScale: 'major',
    // C C G G A A G - F F E E D D C
    steps: [
      { keyIndex: 0, beatDelay: 420 },
      { keyIndex: 0, beatDelay: 420 },
      { keyIndex: 4, beatDelay: 420 },
      { keyIndex: 4, beatDelay: 420 },
      { keyIndex: 5, beatDelay: 420 },
      { keyIndex: 5, beatDelay: 420 },
      { keyIndex: 4, beatDelay: 720 },
      { keyIndex: 3, beatDelay: 420 },
      { keyIndex: 3, beatDelay: 420 },
      { keyIndex: 2, beatDelay: 420 },
      { keyIndex: 2, beatDelay: 420 },
      { keyIndex: 1, beatDelay: 420 },
      { keyIndex: 1, beatDelay: 420 },
      { keyIndex: 0, beatDelay: 750 },
    ],
  },
  {
    id: 'cosmic-arp',
    title: 'Cosmic Arpeggio',
    artist: 'Expo Original',
    recommendedScale: 'pentatonic',
    steps: [
      { keyIndex: 0, beatDelay: 280 },
      { keyIndex: 2, beatDelay: 280 },
      { keyIndex: 4, beatDelay: 280 },
      { keyIndex: 5, beatDelay: 280 },
      { keyIndex: 7, beatDelay: 280 },
      { keyIndex: 9, beatDelay: 450 },
      { keyIndex: 7, beatDelay: 280 },
      { keyIndex: 5, beatDelay: 280 },
      { keyIndex: 4, beatDelay: 280 },
      { keyIndex: 2, beatDelay: 280 },
      { keyIndex: 3, beatDelay: 280 },
      { keyIndex: 5, beatDelay: 280 },
      { keyIndex: 8, beatDelay: 550 },
    ],
  },
  {
    id: 'tetris',
    title: 'Korobeiniki (Tetris)',
    artist: 'Folk / Arcade',
    recommendedScale: 'major',
    // E5 B4 C5 D5 C5 B4 A4 A4 C5 E5 D5 C5 B4
    steps: [
      { keyIndex: 9, beatDelay: 420 },
      { keyIndex: 6, beatDelay: 260 },
      { keyIndex: 7, beatDelay: 260 },
      { keyIndex: 8, beatDelay: 420 },
      { keyIndex: 7, beatDelay: 260 },
      { keyIndex: 6, beatDelay: 260 },
      { keyIndex: 5, beatDelay: 420 },
      { keyIndex: 5, beatDelay: 260 },
      { keyIndex: 7, beatDelay: 260 },
      { keyIndex: 9, beatDelay: 420 },
      { keyIndex: 8, beatDelay: 260 },
      { keyIndex: 7, beatDelay: 260 },
      { keyIndex: 6, beatDelay: 620 },
    ],
  },
];

