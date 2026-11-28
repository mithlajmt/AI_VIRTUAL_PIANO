import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  Eye,
  Flame,
  Hand,
  Info,
  Music,
  Play,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { HandTracker, type HandTrackerStats } from './components/HandTracker';
import { synth } from './utils/audio';
import { SCALES, SONGS, SYNTH_PRESETS, type ScaleId, type SynthPreset } from './utils/music';

const INITIAL_STATS: HandTrackerStats = {
  fps: 0,
  handsCount: 0,
  lastNote: '--',
  lastFreq: 0,
  score: 0,
  combo: 0,
  songProgress: 0,
  songCompletedCount: 0,
};

function App() {
  const [started, setStarted] = useState(false);
  const [scale, setScale] = useState<ScaleId>('pentatonic');
  const [preset, setPreset] = useState<SynthPreset>('grand');
  const [songId, setSongId] = useState<string | null>('ode-to-joy');
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showRoasts, setShowRoasts] = useState(true);
  const [showTelemetry, setShowTelemetry] = useState(true);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [stats, setStats] = useState<HandTrackerStats>(INITIAL_STATS);
  const [webcamReady, setWebcamReady] = useState(false);

  const infoDialogRef = useRef<HTMLDialogElement>(null);

  // Light-dismiss fallback for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = infoDialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleStart = () => {
    void synth.init();
    setStarted(true);
  };

  const handleSongSelect = (nextSongId: string) => {
    const value = nextSongId === 'free' ? null : nextSongId;
    setSongId(value);
    if (value) {
      const song = SONGS.find((s) => s.id === value);
      if (song) setScale(song.recommendedScale);
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    synth.setMuted(next);
  };

  const handleWebcamStateChange = useCallback((state: { ready: boolean; error: string | null }) => {
    setWebcamReady(state.ready);
  }, []);

  const activeSong = SONGS.find((s) => s.id === songId);

  return (
    <main className="relative min-h-screen w-screen bg-slate-950 overflow-hidden select-none text-slate-100">
      {!started ? (
        <section className="relative min-h-screen w-full flex flex-col items-center justify-center px-6 py-12">
          {/* Atmospheric Neon Stage Background */}
          <div className="absolute inset-0 expo-grid pointer-events-none" />
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[420px] rounded-full blur-3xl pointer-events-none opacity-35"
            style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.45), rgba(52,211,153,0.2), transparent 70%)' }}
          />
          <div
            className="absolute bottom-0 left-1/4 w-[420px] h-[300px] rounded-full blur-3xl pointer-events-none opacity-25"
            style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.45), transparent 70%)' }}
          />

          <div className="relative z-10 max-w-4xl w-full flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-950/70 border border-emerald-400/30 text-emerald-300 text-xs font-semibold tracking-[0.22em] uppercase mb-6 shadow-[0_0_24px_rgba(52,211,153,0.2)]">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              Engineering Expo Live Demo · CV + DSP Synth
            </div>

            <h1 className="text-5xl sm:text-7xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-cyan-300 to-fuchsia-400 drop-shadow-[0_0_32px_rgba(34,211,238,0.25)]">
              AI Finger Piano
            </h1>

            <p className="mt-4 text-slate-300 text-base sm:text-xl max-w-2xl leading-relaxed">
              Play music in mid-air with zero hardware keys. Real-time{' '}
              <span className="text-cyan-300 font-semibold">21-point neural hand tracking</span> drives a multi-voice{' '}
              <span className="text-emerald-300 font-semibold">Web Audio synthesizer</span> and live spectrum visualizer.
            </p>

            {/* Preview Neon Piano Strip */}
            <div
              aria-hidden="true"
              className="expo-float mt-8 mb-8 grid grid-cols-10 gap-1.5 w-full max-w-xl p-2 rounded-2xl bg-slate-900/75 border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
            >
              {['#34d399', '#2dd4bf', '#22d3ee', '#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#e879f9', '#f472b6', '#fb7185'].map(
                (color, idx) => (
                  <div
                    key={color}
                    className="h-16 rounded-b-xl rounded-t-sm border border-white/15 flex items-end justify-center pb-1.5 text-[10px] font-mono text-slate-300/80"
                    style={{
                      background: `linear-gradient(180deg, ${color}22 0%, ${color}55 100%)`,
                      boxShadow: idx === 2 || idx === 5 ? `0 0 18px ${color}66` : undefined,
                    }}
                  >
                    {SCALES.pentatonic.notes[idx].name}
                  </div>
                )
              )}
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full mb-9 text-left">
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-md">
                <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm mb-1.5">
                  <Hand className="w-4 h-4" aria-hidden="true" />
                  1. Show Both Hands
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  MediaPipe locks onto 21 landmarks per hand at 60 FPS and renders a cybernetic skeleton.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-md">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm mb-1.5">
                  <Waves className="w-4 h-4" aria-hidden="true" />
                  2. Tap Air Keys
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Tap or glide across the 10 neon glass keys to fire synth voices, particles, and FFT waves.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-md">
                <div className="flex items-center gap-2 text-fuchsia-300 font-bold text-sm mb-1.5">
                  <Flame className="w-4 h-4" aria-hidden="true" />
                  3. Beat the Challenge
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Follow glowing target notes in Song Mode to build combos, or switch to Pentatonic freestyle.
                </p>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-extrabold text-lg tracking-wide shadow-[0_0_40px_rgba(34,211,238,0.45)] hover:brightness-110 active:scale-[0.98] transition"
              >
                <Play className="w-5 h-5 fill-slate-950" aria-hidden="true" />
                Launch AI Piano
              </button>

              <button
                type="button"
                onClick={() => infoDialogRef.current?.showModal()}
                className="inline-flex items-center gap-2 px-5 py-4 rounded-2xl bg-slate-900/80 border border-white/15 text-slate-200 font-semibold text-sm hover:bg-slate-800/80 transition"
              >
                <Cpu className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                Architecture &amp; Controls
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <HandTracker
            scale={scale}
            preset={preset}
            songId={songId}
            showSkeleton={showSkeleton}
            showRoasts={showRoasts}
            isDemoPlaying={isDemoPlaying}
            onStatsChange={setStats}
            onWebcamStateChange={handleWebcamStateChange}
          />

          {/* Hand Positioning Guide Frame */}
          {webcamReady && (
            <div className="absolute inset-0 pointer-events-none flex items-end justify-center pb-28">
              <div className="w-[74vw] h-[36vh] border border-dashed border-emerald-400/20 rounded-3xl flex items-end justify-center pb-3">
                <span className="px-4 py-1 rounded-full bg-slate-950/60 border border-emerald-400/20 text-emerald-300/80 text-[11px] font-mono tracking-[0.25em] uppercase">
                  Raise fingertips into the neon keys above
                </span>
              </div>
            </div>
          )}

          {/* Live Engineering Telemetry & Song Score HUD */}
          {showTelemetry && (
            <aside
              aria-label="Live telemetry and score"
              className="absolute bottom-24 left-4 right-4 z-20 pointer-events-none flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-950/75 border border-white/15 backdrop-blur-xl shadow-lg font-mono text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  {stats.fps} FPS
                </span>
                <span className="text-slate-600">|</span>
                <span className="inline-flex items-center gap-1.5 text-cyan-300">
                  <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                  {stats.handsCount} {stats.handsCount === 1 ? 'HAND' : 'HANDS'}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-fuchsia-300">
                  {stats.lastNote} {stats.lastFreq > 0 ? `(${Math.round(stats.lastFreq)} Hz)` : ''}
                </span>
              </div>

              {activeSong && (
                <div className="flex items-center gap-4 px-4 py-2 rounded-2xl bg-slate-950/80 border border-amber-400/35 backdrop-blur-xl shadow-lg">
                  <div className="text-xs">
                    <span className="text-slate-400 uppercase tracking-wider mr-2">Challenge:</span>
                    <span className="font-bold text-amber-300">{activeSong.title}</span>
                  </div>
                  <div className="w-24 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-150"
                      style={{ width: `${Math.round(stats.songProgress * 100)}%` }}
                    />
                  </div>
                  <div className="font-mono text-xs flex items-center gap-2">
                    <span className="text-emerald-300 font-bold">SCORE {stats.score}</span>
                    {stats.combo > 1 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 font-bold">
                        {stats.combo}x COMBO
                      </span>
                    )}
                  </div>
                </div>
              )}
            </aside>
          )}

          {/* Bottom Floating Expo Control Dock */}
          <header className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-slate-950/80 border border-white/15 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
            {/* Synth Presets */}
            <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Synth sound preset">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 px-1.5 hidden md:inline">
                Synth:
              </span>
              {SYNTH_PRESETS.map((p) => {
                const active = preset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPreset(p.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                      active
                        ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.4)]'
                        : 'bg-slate-900/90 text-slate-300 border border-white/10 hover:bg-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Scale & Song Selectors */}
            <div className="flex items-center gap-2 flex-wrap">
              <label className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-900/90 border border-white/10 rounded-xl px-2.5 py-1.5">
                <Music className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                <span className="sr-only">Musical Scale</span>
                <select
                  value={scale}
                  onChange={(e) => setScale(e.target.value as ScaleId)}
                  className="bg-transparent text-xs font-semibold text-slate-100 focus:outline-none cursor-pointer"
                >
                  {Object.values(SCALES).map((s) => (
                    <option key={s.id} value={s.id} className="bg-slate-900 text-slate-100">
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-900/90 border border-white/10 rounded-xl px-2.5 py-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                <span className="sr-only">Song Challenge</span>
                <select
                  value={songId ?? 'free'}
                  onChange={(e) => handleSongSelect(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-100 focus:outline-none cursor-pointer"
                >
                  <option value="free" className="bg-slate-900 text-slate-100">
                    Free Play Mode
                  </option>
                  {SONGS.map((song) => (
                    <option key={song.id} value={song.id} className="bg-slate-900 text-slate-100">
                      Song: {song.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Visual & Audio Toggles */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                aria-pressed={isDemoPlaying}
                onClick={() => {
                  void synth.init();
                  setIsDemoPlaying((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  isDemoPlaying
                    ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                    : 'bg-slate-900/90 border-white/10 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {isDemoPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-amber-200" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Auto-Demo
              </button>

              <button
                type="button"
                aria-pressed={showSkeleton}
                onClick={() => setShowSkeleton((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  showSkeleton
                    ? 'bg-cyan-400/20 border-cyan-300/50 text-cyan-200'
                    : 'bg-slate-900/90 border-white/10 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                Skeleton
              </button>

              <button
                type="button"
                aria-pressed={showRoasts}
                onClick={() => setShowRoasts((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  showRoasts
                    ? 'bg-rose-400/20 border-rose-300/50 text-rose-200'
                    : 'bg-slate-900/90 border-white/10 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                Roast Cam
              </button>

              <button
                type="button"
                aria-pressed={showTelemetry}
                onClick={() => setShowTelemetry((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  showTelemetry
                    ? 'bg-emerald-400/20 border-emerald-300/50 text-emerald-200'
                    : 'bg-slate-900/90 border-white/10 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                HUD
              </button>

              <button
                type="button"
                aria-pressed={isMuted}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                onClick={handleToggleMute}
                className={`inline-flex items-center justify-center p-2 rounded-xl border transition ${
                  isMuted
                    ? 'bg-rose-500/25 border-rose-400/50 text-rose-200'
                    : 'bg-slate-900/90 border-white/10 text-slate-200 hover:bg-slate-800'
                }`}
              >
                {isMuted ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
              </button>

              <button
                type="button"
                aria-label="Open engineering architecture and controls"
                onClick={() => infoDialogRef.current?.showModal()}
                className="inline-flex items-center justify-center p-2 rounded-xl bg-slate-900/90 border border-white/10 text-cyan-300 hover:bg-slate-800 transition"
              >
                <Info className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>
        </>
      )}

      {/* Native <dialog> Engineering Architecture & Controls Modal */}
      <dialog
        ref={infoDialogRef}
        closedby="any"
        aria-labelledby="arch-dialog-title"
        className="m-auto max-w-xl w-[92vw] rounded-3xl bg-slate-900 border border-cyan-400/30 text-slate-100 p-6 shadow-[0_25px_80px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-300 mb-1">
              Engineering Pipeline
            </p>
            <h1 id="arch-dialog-title" className="text-2xl font-extrabold text-white">
              How AI Finger Piano Works
            </h1>
          </div>
          <form method="dialog">
            <button
              type="submit"
              autoFocus
              aria-label="Close architecture modal"
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10">
            <h2 className="font-bold text-cyan-300 text-xs uppercase tracking-wider mb-1">
              1. Computer Vision (MediaPipe WASM + WebGL GPU)
            </h2>
            <p className="text-xs text-slate-300">
              Runs 21-point 3D hand landmarking for up to 2 hands plus BlazeFace detection locally in the browser at 60
              FPS—zero cloud round-trips.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10">
            <h2 className="font-bold text-emerald-300 text-xs uppercase tracking-wider mb-1">
              2. Velocity &amp; Glissando Triggering
            </h2>
            <p className="text-xs text-slate-300">
              Each fingertip tracks vertical velocity (Y-axis impulse) and key-boundary transitions with a 140ms
              per-finger debounce so both tapping and sweeping glissandos feel instantaneous.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10">
            <h2 className="font-bold text-fuchsia-300 text-xs uppercase tracking-wider mb-1">
              3. Web Audio DSP Synthesizer &amp; FFT Spectrum
            </h2>
            <p className="text-xs text-slate-300">
              Synthesizes 4 timbres (additive Grand Synth, detuned Cyber Lead, FM Electric Bell, 8-Bit Square) routed
              through a dynamic compressor and 128-bin FFT AnalyserNode.
            </p>
          </div>
          <p className="text-xs text-slate-400 pt-1">
            <strong className="text-slate-200">Pro Tip:</strong> You can also click/tap any key directly or use keyboard
            keys <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">A</kbd> through{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">;</kbd>.
          </p>
        </div>

        <form method="dialog" className="mt-5 flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-bold text-sm hover:brightness-110 transition"
          >
            Back to Stage
          </button>
        </form>
      </dialog>
    </main>
  );
}

export default App;
