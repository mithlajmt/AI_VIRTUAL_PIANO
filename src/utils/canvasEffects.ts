export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
}

export interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  subtext: string;
  color: string;
  alpha: number;
  vy: number;
}

export const KEY_COLORS = [
  '#34d399', // emerald
  '#2dd4bf', // teal
  '#22d3ee', // cyan
  '#38bdf8', // sky
  '#60a5fa', // blue
  '#818cf8', // indigo
  '#a78bfa', // violet
  '#e879f9', // fuchsia
  '#f472b6', // pink
  '#fb7185', // rose
];

export const HAND_BONE_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export interface RoastProfile {
  name: string;
  subtitle: string;
}

export const ROAST_PROFILES: RoastProfile[] = [
  { name: 'Alin Jose Perera (Guitarist Version)', subtitle: 'UNPLUGGED AT ENGINEERING EXPO' },
  { name: 'Hanan Sha (Made in China)', subtitle: 'VIRAL STAGE MODE · AUTO-TUNE: MAX' },
  { name: 'Sushin Shyam (Meesho Edition)', subtitle: 'BGM: 100% · TALENT: LOADING...' },
  { name: 'KTU Supply Mozart', subtitle: 'BACKLOGS: MANY · STILL DROPPING BEATS' },
  { name: 'Pazhampori Beethoven', subtitle: 'POWERED BY CHAAYA & VIBES' },
  { name: 'Aluva Manappuram Alan Walker', subtitle: 'FADED AFTER MORNING LAB VIVA' },
  { name: 'Aavesham Ranga on Keys', subtitle: 'EDA MONE · FULL ON ENERGY' },
  { name: 'Chaaya Kada Yanni', subtitle: 'WORLD TOUR AT 4 PM CANTEEN' },
  { name: 'Chenda Melam Meets MIDI', subtitle: 'THRISSUR POORAM TECH UPGRADE' },
  { name: 'Last-Bench Hans Zimmer', subtitle: 'ATTENDANCE: 12% · AURA: 1000%' },
  { name: 'Parotta & Beef Chopin', subtitle: 'CERTIFIED HOSTEL VIRTUOSO' },
  { name: 'Kochi Metro DJ Bach', subtitle: 'NEXT STATION: PROJECT VIVA' },
  { name: 'B.Tech Tchaikovsky', subtitle: 'RECORD SUBMISSION TOMORROW · CHILLING' },
  { name: 'Kottayam Kunjachan of Synth', subtitle: 'MASS ENTRY · ZERO WRONG NOTES' },
];

export function spawnNoteBurst(
  particles: Particle[],
  ripples: Ripple[],
  labels: FloatingLabel[],
  x: number,
  y: number,
  color: string,
  noteName: string,
  freq: number,
  isTargetHit = false
) {
  const count = isTargetHit ? 26 : 14;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = (isTargetHit ? 3.5 : 2.0) + Math.random() * 5.2;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      size: (isTargetHit ? 3.5 : 2.2) + Math.random() * 3.5,
      color: isTargetHit && i % 2 === 0 ? '#fde047' : color,
      alpha: 1,
      decay: 0.022 + Math.random() * 0.018,
    });
  }

  ripples.push({
    x,
    y,
    radius: 14,
    maxRadius: isTargetHit ? 165 : 115,
    alpha: 0.95,
    color: isTargetHit ? '#fde047' : color,
  });

  labels.push({
    x,
    y: y + 18,
    text: noteName,
    subtext: `${Math.round(freq)} Hz`,
    color: isTargetHit ? '#fde047' : color,
    alpha: 1,
    vy: 1.35,
  });
}

export function drawSpectrumRibbon(
  ctx: CanvasRenderingContext2D,
  spectrum: Uint8Array | null,
  width: number,
  topY: number
) {
  const barCount = 48;
  const barSlot = width / barCount;
  const maxBarH = 68;

  for (let i = 0; i < barCount; i++) {
    // Mirror from center outwards for a balanced stage visualizer look
    const distFromCenter = Math.abs(i - (barCount - 1) / 2) / ((barCount - 1) / 2);
    const binIdx = spectrum ? Math.min(spectrum.length - 1, Math.floor(distFromCenter * (spectrum.length * 0.65))) : 0;
    const magnitude = spectrum ? spectrum[binIdx] / 255 : 0;
    const h = Math.max(4, magnitude * maxBarH);
    const x = i * barSlot + barSlot * 0.2;
    const w = Math.max(3, barSlot * 0.6);

    const color = KEY_COLORS[Math.floor((i / barCount) * KEY_COLORS.length)];
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22 + magnitude * 0.68;
    ctx.beginPath();
    ctx.roundRect(x, topY, w, h, 4);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

