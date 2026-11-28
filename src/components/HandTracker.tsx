import { useCallback, useEffect, useRef } from 'react';
import { useWebcam } from '../hooks/useWebcam';
import { useHandTracking } from '../hooks/useHandTracking';
import { useFaceTracking } from '../hooks/useFaceTracking';
import { synth } from '../utils/audio';
import { KEYBOARD_HINTS, SCALES, SONGS, type ScaleId, type SynthPreset } from '../utils/music';
import {
  drawSpectrumRibbon,
  HAND_BONE_CONNECTIONS,
  KEY_COLORS,
  ROAST_PROFILES,
  spawnNoteBurst,
  type FloatingLabel,
  type Particle,
  type Ripple,
  type RoastProfile,
} from '../utils/canvasEffects';

interface FingerState {
  y: number;
  lastTapTime: number;
  history: { x: number; y: number }[];
  lastKeyIndex: number;
}

export interface HandTrackerStats {
  fps: number;
  handsCount: number;
  lastNote: string;
  lastFreq: number;
  score: number;
  combo: number;
  songProgress: number;
  songCompletedCount: number;
}

interface HandTrackerProps {
  scale: ScaleId;
  preset: SynthPreset;
  songId: string | null;
  showSkeleton: boolean;
  showRoasts: boolean;
  isDemoPlaying: boolean;
  onStatsChange: (stats: HandTrackerStats) => void;
  onWebcamStateChange: (state: { ready: boolean; error: string | null }) => void;
}

const FINGERTIP_INDICES = [4, 8, 12, 16, 20];
const FINGER_NAMES = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
const BLACK_KEY_AFTER = [true, true, false, true, true, true, false, true, true, false];

export const HandTracker = ({
  scale,
  preset,
  songId,
  showSkeleton,
  showRoasts,
  isDemoPlaying,
  onStatsChange,
  onWebcamStateChange,
}: HandTrackerProps) => {
  const { videoRef, stream, error: webcamError, isLoading: webcamLoading } = useWebcam();
  const { isModelLoaded, detectHands, error: modelError } = useHandTracking();
  const { isFaceModelLoaded, detectFaces } = useFaceTracking();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const fingerStatesRef = useRef<Record<string, FingerState>>({});
  const ripplesRef = useRef<Ripple[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const labelsRef = useRef<FloatingLabel[]>([]);
  const pressedKeysRef = useRef<Map<number, number>>(new Map());
  const faceRoastMapRef = useRef<Record<number, { profile: RoastProfile; assignedAt: number; index: number }>>({});
  const lastFaceSeenRef = useRef(0);

  const songStepRef = useRef(0);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const songCompletedRef = useRef(0);
  const lastNoteRef = useRef({ name: '--', freq: 0 });
  const handsCountRef = useRef(0);
  const fpsRef = useRef(0);

  const configRef = useRef({
    scale,
    preset,
    songId,
    showSkeleton,
    showRoasts,
    isDemoPlaying,
  });

  useEffect(() => {
    configRef.current = {
      scale,
      preset,
      songId,
      showSkeleton,
      showRoasts,
      isDemoPlaying,
    };
    synth.setScale(scale);
    synth.setPreset(preset);
  }, [scale, preset, songId, showSkeleton, showRoasts, isDemoPlaying]);

  // Reset song progress when song changes
  useEffect(() => {
    songStepRef.current = 0;
    comboRef.current = 0;
    onStatsChange({
      fps: fpsRef.current,
      handsCount: handsCountRef.current,
      lastNote: lastNoteRef.current.name,
      lastFreq: lastNoteRef.current.freq,
      score: scoreRef.current,
      combo: 0,
      songProgress: 0,
      songCompletedCount: songCompletedRef.current,
    });
  }, [songId, onStatsChange]);

  useEffect(() => {
    onWebcamStateChange({ ready: Boolean(stream), error: webcamError });
  }, [stream, webcamError, onWebcamStateChange]);

  const emitStats = useCallback(() => {
    const activeSong = SONGS.find((s) => s.id === configRef.current.songId);
    const progress = activeSong ? songStepRef.current / activeSong.steps.length : 0;
    onStatsChange({
      fps: fpsRef.current,
      handsCount: handsCountRef.current,
      lastNote: lastNoteRef.current.name,
      lastFreq: lastNoteRef.current.freq,
      score: scoreRef.current,
      combo: comboRef.current,
      songProgress: progress,
      songCompletedCount: songCompletedRef.current,
    });
  }, [onStatsChange]);

  const triggerKey = useCallback(
    (keyIndex: number, velocity = 1, fromDemo = false) => {
      if (keyIndex < 0 || keyIndex >= 10) return;
      const canvas = canvasRef.current;
      const width = canvas ? canvas.width : window.innerWidth;
      const height = canvas ? canvas.height : window.innerHeight;
      const keyWidth = width / 10;
      const pianoHeight = Math.min(280, height * 0.39);

      const note = synth.playNote(keyIndex, velocity);
      lastNoteRef.current = { name: note.name, freq: note.freq };
      pressedKeysRef.current.set(keyIndex, performance.now() + 170);

      const activeSong = SONGS.find((s) => s.id === configRef.current.songId);
      let isTargetHit = false;

      if (activeSong && !fromDemo) {
        const expected = activeSong.steps[songStepRef.current]?.keyIndex;
        if (keyIndex === expected) {
          isTargetHit = true;
          comboRef.current += 1;
          const multiplier = Math.min(4, 1 + Math.floor(comboRef.current / 5));
          scoreRef.current += 100 * multiplier;
          songStepRef.current += 1;
          if (songStepRef.current >= activeSong.steps.length) {
            songStepRef.current = 0;
            songCompletedRef.current += 1;
            scoreRef.current += 500;
            labelsRef.current.push({
              x: width / 2,
              y: pianoHeight + 95,
              text: 'SONG COMPLETE! +500',
              subtext: `${activeSong.title} Mastered`,
              color: '#fde047',
              alpha: 1.4,
              vy: 0.7,
            });
          }
        } else {
          comboRef.current = 0;
        }
      }

      spawnNoteBurst(
        particlesRef.current,
        ripplesRef.current,
        labelsRef.current,
        keyIndex * keyWidth + keyWidth / 2,
        pianoHeight * 0.65,
        KEY_COLORS[keyIndex],
        note.name,
        note.freq,
        isTargetHit
      );

      emitStats();
    },
    [emitStats]
  );

  // Keyboard play support (A S D F G H J K L ;)
  useEffect(() => {
    const keyMap: Record<string, number> = {
      a: 0,
      s: 1,
      d: 2,
      f: 3,
      g: 4,
      h: 5,
      j: 6,
      k: 7,
      l: 8,
      ';': 9,
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (document.querySelector('dialog[open]')) return;
      const idx = keyMap[e.key.toLowerCase()];
      if (idx !== undefined) {
        void synth.init();
        triggerKey(idx, 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [triggerKey]);

  // Autonomous booth demo mode
  useEffect(() => {
    if (!isDemoPlaying) return;
    let cancelled = false;
    let timerId: number | undefined;
    const demoSong = SONGS.find((s) => s.id === songId) ?? SONGS[2]; // default Cosmic Arpeggio
    let stepIdx = 0;

    const playNext = () => {
      if (cancelled) return;
      const step = demoSong.steps[stepIdx % demoSong.steps.length];
      void synth.init();
      triggerKey(step.keyIndex, 0.9, true);
      stepIdx = (stepIdx + 1) % demoSong.steps.length;
      timerId = window.setTimeout(playNext, step.beatDelay);
    };

    timerId = window.setTimeout(playNext, 180);
    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [isDemoPlaying, songId, triggerKey]);

  // Main 60fps CV + Audio Visualizer + Particle Loop
  useEffect(() => {
    let animationFrameId: number;
    let lastVideoTime = -1;
    let frameCount = 0;
    let lastFpsSample = performance.now();

    const renderLoop = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const video = videoRef.current;

        if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
          canvas.width = window.innerWidth;
          canvas.height = window.innerHeight;
        }

        if (ctx) {
          const now = performance.now();
          frameCount += 1;
          if (now - lastFpsSample >= 450) {
            fpsRef.current = Math.round((frameCount * 1000) / (now - lastFpsSample));
            frameCount = 0;
            lastFpsSample = now;
            emitStats();
          }

          ctx.clearRect(0, 0, canvas.width, canvas.height);

          const numKeys = 10;
          const pianoHeight = Math.min(280, canvas.height * 0.39);
          const pianoY = 0;
          const keyWidth = canvas.width / numKeys;
          const { scale: activeScale, songId: activeSongId, showSkeleton: drawSkeleton, showRoasts: drawRoasts } =
            configRef.current;
          const scaleNotes = SCALES[activeScale].notes;
          const activeSong = SONGS.find((s) => s.id === activeSongId);
          const targetKeyIndex = activeSong ? activeSong.steps[songStepRef.current]?.keyIndex ?? -1 : -1;

          // Prune expired pressed keys
          for (const [k, until] of pressedKeysRef.current.entries()) {
            if (now > until) pressedKeysRef.current.delete(k);
          }

          const currentFrameKeys = new Set<number>();
          const allHandsLandmarks: { points: { x: number; y: number }[]; handIndex: number }[] = [];

          // 1. Hand Tracking
          if (video && isModelLoaded && video.readyState >= 2) {
            if (lastVideoTime !== video.currentTime) {
              lastVideoTime = video.currentTime;
              const results = detectHands(video, now);
              handsCountRef.current = results?.landmarks?.length ?? 0;

              if (results?.landmarks) {
                results.landmarks.forEach((handLandmarks, handIndex) => {
                  // Mirror X in JS so coordinates align naturally with mirrored <video> & left-to-right piano
                  const projected = handLandmarks.map((lm) => ({
                    x: (1 - lm.x) * canvas.width,
                    y: lm.y * canvas.height,
                  }));
                  allHandsLandmarks.push({ points: projected, handIndex });

                  FINGERTIP_INDICES.forEach((landmarkIndex, i) => {
                    const pt = projected[landmarkIndex];
                    if (!pt) return;
                    const fingerId = `hand${handIndex}-${FINGER_NAMES[i]}`;

                    if (!fingerStatesRef.current[fingerId]) {
                      fingerStatesRef.current[fingerId] = {
                        y: pt.y,
                        lastTapTime: 0,
                        history: [],
                        lastKeyIndex: -1,
                      };
                    }

                    const state = fingerStatesRef.current[fingerId];
                    state.history.push({ x: pt.x, y: pt.y });
                    if (state.history.length > 10) state.history.shift();

                    const isInside = pt.y <= pianoHeight;
                    const velocityY = pt.y - state.y;

                    if (isInside) {
                      const keyIndex = Math.floor(pt.x / keyWidth);
                      if (keyIndex >= 0 && keyIndex < numKeys) {
                        currentFrameKeys.add(keyIndex);
                        const enteredNewKey = keyIndex !== state.lastKeyIndex;
                        const isPressingUp = velocityY < -3;

                        if ((enteredNewKey || isPressingUp) && now - state.lastTapTime > 140) {
                          const velocity = Math.min(1.2, 0.7 + Math.abs(velocityY) * 0.04);
                          triggerKey(keyIndex, velocity);
                          state.lastTapTime = now;
                        }
                        state.lastKeyIndex = keyIndex;
                      }
                    } else {
                      state.lastKeyIndex = -1;
                    }
                    state.y = pt.y;
                  });
                });
              } else {
                Object.values(fingerStatesRef.current).forEach((state) => {
                  if (state.history.length > 0) state.history.shift();
                });
              }
            } else {
              Object.values(fingerStatesRef.current).forEach((state) => {
                if (state.history.length > 0) state.history.shift();
              });
            }
          }

          // 2. Live Audio Spectrum Ribbon below piano
          drawSpectrumRibbon(ctx, synth.getSpectrumData(), canvas.width, pianoHeight + 6);

          // 3. Draw 10 Neon Glass Piano Keys
          for (let i = 0; i < numKeys; i++) {
            const keyX = i * keyWidth;
            const isHovered = currentFrameKeys.has(i);
            const isPressed = pressedKeysRef.current.has(i);
            const isTarget = i === targetKeyIndex;
            const keyColor = KEY_COLORS[i];
            const pressOffset = isPressed ? 10 : 0;

            ctx.beginPath();
            ctx.roundRect(keyX + 3, pianoY, keyWidth - 6, pianoHeight - 10 + pressOffset, [0, 0, 16, 16]);

            const grad = ctx.createLinearGradient(0, pianoY, 0, pianoY + pianoHeight);
            if (isPressed) {
              grad.addColorStop(0, `${keyColor}66`);
              grad.addColorStop(1, `${keyColor}cc`);
            } else if (isTarget) {
              const pulse = 0.25 + 0.15 * Math.sin(now * 0.009);
              grad.addColorStop(0, `rgba(250, 204, 21, ${pulse})`);
              grad.addColorStop(1, `rgba(34, 211, 238, ${pulse + 0.15})`);
            } else {
              grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
              grad.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
            }
            ctx.fillStyle = grad;

            if (isPressed) {
              ctx.shadowColor = keyColor;
              ctx.shadowBlur = 28;
            } else if (isTarget) {
              ctx.shadowColor = '#fde047';
              ctx.shadowBlur = 22;
            } else {
              ctx.shadowColor = 'transparent';
              ctx.shadowBlur = 0;
            }
            ctx.fill();

            ctx.strokeStyle = isPressed
              ? keyColor
              : isTarget
                ? '#fde047'
                : isHovered
                  ? `${keyColor}aa`
                  : 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = isPressed || isTarget ? 2.2 : 1;
            ctx.stroke();

            if (isHovered && !isPressed) {
              ctx.fillStyle = `${keyColor}22`;
              ctx.fill();
            }

            ctx.shadowBlur = 0;
            ctx.shadowColor = 'transparent';

            // Top neon accent strip on each key
            ctx.fillStyle = isPressed || isTarget ? keyColor : `${keyColor}66`;
            ctx.fillRect(keyX + 10, pianoY + 4, keyWidth - 20, 3);

            // Key Note Name & Keyboard Shortcut Hint
            const noteLabel = scaleNotes[i]?.name ?? '';
            const keyCenter = keyX + keyWidth / 2;
            const bottomY = pianoHeight - 26 + pressOffset;

            ctx.textAlign = 'center';
            ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
            ctx.fillStyle = isPressed ? '#ffffff' : isTarget ? '#fef08a' : 'rgba(241, 245, 249, 0.9)';
            ctx.fillText(noteLabel, keyCenter, bottomY);

            ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
            ctx.fillStyle = isPressed ? 'rgba(255,255,255,0.9)' : 'rgba(148, 163, 184, 0.75)';
            ctx.fillText(`[${KEYBOARD_HINTS[i]}]`, keyCenter, bottomY + 14);

            // Guided target indicator badge
            if (isTarget) {
              const bob = Math.sin(now * 0.008) * 4;
              ctx.fillStyle = '#fde047';
              ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif';
              ctx.fillText('▼ TAP', keyCenter, pianoHeight - 48 + bob);
            }
          }

          // 4. Decorative Glass Dark Keys
          const blackKeyWidth = keyWidth * 0.52;
          const blackKeyHeight = pianoHeight * 0.52;
          for (let i = 0; i < numKeys; i++) {
            if (BLACK_KEY_AFTER[i]) {
              const blackKeyX = (i + 1) * keyWidth - blackKeyWidth / 2;
              ctx.beginPath();
              ctx.roundRect(blackKeyX, pianoY, blackKeyWidth, blackKeyHeight, [0, 0, 10, 10]);

              const grad = ctx.createLinearGradient(0, pianoY, 0, pianoY + blackKeyHeight);
              grad.addColorStop(0, 'rgba(2, 6, 23, 0.92)');
              grad.addColorStop(1, 'rgba(15, 23, 42, 0.78)');
              ctx.fillStyle = grad;
              ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
              ctx.shadowBlur = 12;
              ctx.shadowOffsetY = 4;
              ctx.fill();

              ctx.shadowBlur = 0;
              ctx.shadowOffsetY = 0;
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          // 5. Draw 21-Point Cybernetic Hand Skeletons + Trails
          allHandsLandmarks.forEach(({ points, handIndex }) => {
            const handColor = handIndex === 0 ? '#22d3ee' : '#e879f9';

            if (drawSkeleton) {
              ctx.strokeStyle = `${handColor}88`;
              ctx.lineWidth = 2.5;
              ctx.shadowColor = handColor;
              ctx.shadowBlur = 10;
              ctx.beginPath();
              for (const [startIdx, endIdx] of HAND_BONE_CONNECTIONS) {
                const a = points[startIdx];
                const b = points[endIdx];
                if (a && b) {
                  ctx.moveTo(a.x, a.y);
                  ctx.lineTo(b.x, b.y);
                }
              }
              ctx.stroke();
              ctx.shadowBlur = 0;

              // Joint dots
              points.forEach((pt, idx) => {
                if (FINGERTIP_INDICES.includes(idx)) return;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
                ctx.fill();
              });
            }

            // Fingertip trails & glowing orbs
            FINGERTIP_INDICES.forEach((tipIdx, i) => {
              const pt = points[tipIdx];
              if (!pt) return;
              const fingerId = `hand${handIndex}-${FINGER_NAMES[i]}`;
              const state = fingerStatesRef.current[fingerId];

              if (state && state.history.length > 1) {
                ctx.beginPath();
                ctx.moveTo(state.history[0].x, state.history[0].y);
                for (let j = 1; j < state.history.length; j++) {
                  ctx.lineTo(state.history[j].x, state.history[j].y);
                }
                ctx.strokeStyle = `${handColor}99`;
                ctx.lineWidth = 6;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.shadowColor = handColor;
                ctx.shadowBlur = 16;
                ctx.stroke();
                ctx.shadowBlur = 0;
              }

              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
              ctx.fillStyle = '#ffffff';
              ctx.shadowColor = handColor;
              ctx.shadowBlur = 18;
              ctx.fill();

              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
              ctx.strokeStyle = handColor;
              ctx.lineWidth = 1.5;
              ctx.stroke();
              ctx.shadowBlur = 0;
            });
          });

          // 6. Ripples
          for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
            const rip = ripplesRef.current[i];
            ctx.beginPath();
            ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
            ctx.strokeStyle = rip.color;
            ctx.globalAlpha = rip.alpha * 0.7;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.globalAlpha = 1;

            rip.radius += (rip.maxRadius - rip.radius) * 0.14;
            rip.alpha -= 0.04;
            if (rip.alpha <= 0) ripplesRef.current.splice(i, 1);
          }

          // 7. Physics Particles
          for (let i = particlesRef.current.length - 1; i >= 0; i--) {
            const p = particlesRef.current[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.12;
            p.alpha -= p.decay;

            if (p.alpha <= 0) {
              particlesRef.current.splice(i, 1);
              continue;
            }
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }
          ctx.globalAlpha = 1;

          // 8. Floating Note Badges
          for (let i = labelsRef.current.length - 1; i >= 0; i--) {
            const lbl = labelsRef.current[i];
            lbl.y += lbl.vy;
            lbl.alpha -= 0.022;
            if (lbl.alpha <= 0) {
              labelsRef.current.splice(i, 1);
              continue;
            }
            ctx.globalAlpha = Math.min(1, lbl.alpha);
            ctx.textAlign = 'center';
            ctx.font = '800 20px ui-sans-serif, system-ui, sans-serif';
            ctx.fillStyle = lbl.color;
            ctx.shadowColor = 'rgba(0,0,0,0.85)';
            ctx.shadowBlur = 8;
            ctx.fillText(lbl.text, lbl.x, lbl.y);

            ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText(lbl.subtext, lbl.x, lbl.y + 15);
            ctx.shadowBlur = 0;
          }
          ctx.globalAlpha = 1;

          // 9. Face Detection + Kerala-Friendly Expo Roast HUD Brackets
          if (drawRoasts && video && isFaceModelLoaded && video.readyState >= 2) {
            const faceResults = detectFaces(video, now);
            const detections = faceResults?.detections ?? [];

            if (detections.length > 0) {
              lastFaceSeenRef.current = now;
            } else if (now - lastFaceSeenRef.current > 1500) {
              faceRoastMapRef.current = {};
            }

            detections.forEach((detection, idx) => {
              const existing = faceRoastMapRef.current[idx];
              if (!existing || now - existing.assignedAt > 6000) {
                let nextIdx = Math.floor(Math.random() * ROAST_PROFILES.length);
                if (existing && ROAST_PROFILES.length > 1 && nextIdx === existing.index) {
                  nextIdx = (nextIdx + 1) % ROAST_PROFILES.length;
                }
                faceRoastMapRef.current[idx] = {
                  profile: ROAST_PROFILES[nextIdx],
                  assignedAt: now,
                  index: nextIdx,
                };
              }
              const roast = faceRoastMapRef.current[idx].profile;
              const bbox = detection.boundingBox;

              if (bbox && video.videoWidth > 0 && video.videoHeight > 0) {
                const normX = bbox.originX / video.videoWidth;
                const normY = bbox.originY / video.videoHeight;
                const normW = bbox.width / video.videoWidth;
                const normH = bbox.height / video.videoHeight;

                // Mirror bbox horizontally to match mirrored <video>
                const faceX = (1 - normX - normW) * canvas.width;
                const faceY = normY * canvas.height;
                const faceW = normW * canvas.width;
                const faceH = normH * canvas.height;

                // Draw sleek corner targeting brackets
                const corner = Math.min(26, faceW * 0.22);
                ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                // Top-left
                ctx.moveTo(faceX, faceY + corner);
                ctx.lineTo(faceX, faceY);
                ctx.lineTo(faceX + corner, faceY);
                // Top-right
                ctx.moveTo(faceX + faceW - corner, faceY);
                ctx.lineTo(faceX + faceW, faceY);
                ctx.lineTo(faceX + faceW, faceY + corner);
                // Bottom-left
                ctx.moveTo(faceX, faceY + faceH - corner);
                ctx.lineTo(faceX, faceY + faceH);
                ctx.lineTo(faceX + corner, faceY + faceH);
                // Bottom-right
                ctx.moveTo(faceX + faceW - corner, faceY + faceH);
                ctx.lineTo(faceX + faceW, faceY + faceH);
                ctx.lineTo(faceX + faceW, faceY + faceH - corner);
                ctx.stroke();

                // Crisp pill badge above face
                const centerX = faceX + faceW / 2;
                const pillY = Math.max(pianoHeight + 24, faceY - 18);
                ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
                const nameW = ctx.measureText(roast.name).width;
                ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
                const subW = ctx.measureText(roast.subtitle).width;
                const pillW = Math.max(210, Math.max(nameW, subW) + 32);

                ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
                ctx.beginPath();
                ctx.roundRect(centerX - pillW / 2, pillY - 22, pillW, 42, 10);
                ctx.fill();
                ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
                ctx.lineWidth = 1;
                ctx.stroke();

                ctx.textAlign = 'center';
                ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
                ctx.fillStyle = '#fb7185';
                ctx.fillText(roast.name, centerX, pillY - 3);

                ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
                ctx.fillStyle = '#fda4af';
                ctx.fillText(roast.subtitle, centerX, pillY + 12);
              }
            });
          }
        }
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    animationFrameId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isModelLoaded, isFaceModelLoaded, detectHands, detectFaces, videoRef, triggerKey, emitStats]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const pianoHeight = Math.min(280, rect.height * 0.39);
    if (y <= pianoHeight) {
      const keyIndex = Math.floor((x / rect.width) * 10);
      void synth.init();
      triggerKey(keyIndex, 1.05);
    }
  };

  const isInitializing = !webcamError && (!stream || !isModelLoaded);

  return (
    <>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 opacity-55"
      />

      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        className="absolute inset-0 w-full h-full cursor-pointer"
      />

      {isInitializing && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md z-30 pointer-events-none">
          <progress aria-label="Loading AI hand tracking engine" className="expo-spinner mb-6" />
          <p className="text-emerald-300 font-semibold text-lg tracking-[0.22em] uppercase">
            {webcamLoading ? 'Connecting Camera Sensor...' : 'Booting MediaPipe Neural Engine...'}
          </p>
          <p className="text-slate-400 text-xs mt-2 tracking-wider">
            21-Point Hand Landmarker · WebAssembly GPU Pipeline
          </p>
        </div>
      )}

      {(webcamError || modelError) && (
        <div
          role="status"
          className="absolute top-[42%] left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full bg-amber-950/85 border border-amber-400/40 text-amber-200 text-xs sm:text-sm backdrop-blur-md shadow-lg text-center max-w-md pointer-events-none"
        >
          {webcamError
            ? 'Camera unavailable — click keys or press A–; on your keyboard to play!'
            : `Vision model error: ${modelError} (Keyboard & click play active)`}
        </div>
      )}
    </>
  );
};
