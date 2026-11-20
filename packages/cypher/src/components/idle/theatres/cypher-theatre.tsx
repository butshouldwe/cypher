// TODO(token): allow #e2b93b, #7fd1c0 — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef } from 'react';
import { seededRandom, readToken, useTheatreCanvas } from './use-theatre-canvas';

export interface PulsarState {
  /** Expanding beat rings: radius in px, born at a beat. */
  rings: { r: number }[];
  /** Seconds until the next beat drops. */
  untilBeat: number;
  /** Beat envelope 0..1, decays after each hit — drives the waveform. */
  envelope: number;
  sweep: number;
  random: () => number;
}

const BEAT_SECONDS = 60 / 52;

export const makePulsar = (seed = 52): PulsarState => ({
  rings: [],
  untilBeat: 0.4,
  envelope: 0,
  sweep: 0,
  random: seededRandom(seed),
});

/*
 * Pure and exported: a 52bpm pulse. Every beat emits a ring and slams the
 * envelope to 1; rings expand and are culled past the stage radius; the
 * sweep arm turns slowly like a scope.
 */
export function stepPulsar(state: PulsarState, size: { w: number; h: number }, dt: number): void {
  const maxR = Math.hypot(size.w, size.h) * 0.6;
  state.untilBeat -= dt;
  if (state.untilBeat <= 0) {
    state.untilBeat += BEAT_SECONDS;
    state.rings.push({ r: 0 });
    state.envelope = 1;
  }
  state.envelope = Math.max(0, state.envelope - dt * 1.6);
  for (const ring of state.rings) ring.r += (90 + ring.r * 0.35) * dt;
  state.rings = state.rings.filter((ring) => ring.r < maxR);
  state.sweep += dt * 0.22;
}

/*
 * cypher full theatre: "the question as a beat" — the stage goes dark and
 * the pulse keeps time. Beat rings radiate from the low stage mark, a scope
 * sweep turns, and a baseline waveform breathes with the envelope.
 */
export function CypherTheatre() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<PulsarState>(makePulsar());

  useTheatreCanvas(canvasRef, (ctx, size, dt) => {
    const accent = readToken(canvasRef.current, '--cy-accent', '#e2b93b');
    const signal = readToken(canvasRef.current, '--cy-chart-series-1', '#7fd1c0');
    stepPulsar(stateRef.current, size, dt);
    ctx.clearRect(0, 0, size.w, size.h);
    const cx = size.w / 2;
    const cy = size.h * 0.62;
    const maxR = Math.hypot(size.w, size.h) * 0.6;

    for (const ring of stateRef.current.rings) {
      const fade = 1 - ring.r / maxR;
      ctx.strokeStyle = accent;
      ctx.globalAlpha = fade * fade * 0.5;
      ctx.lineWidth = 1.5 + fade;
      ctx.beginPath();
      ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // the scope sweep: a faint arm with a dimmer trailing wedge
    const sweep = stateRef.current.sweep;
    ctx.strokeStyle = signal;
    for (let trail = 0; trail < 5; trail++) {
      const angle = sweep - trail * 0.05;
      ctx.globalAlpha = 0.16 * (1 - trail / 5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
      ctx.stroke();
    }

    // the beat mark: a small hot core that hits with the envelope
    const envelope = stateRef.current.envelope;
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.35 + envelope * 0.65;
    ctx.beginPath();
    ctx.arc(cx, cy, 3 + envelope * 4, 0, Math.PI * 2);
    ctx.fill();

    // baseline waveform along the stage floor, amplitude rides the envelope
    const baseY = size.h * 0.86;
    ctx.strokeStyle = signal;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = 0; x <= size.w; x += 6) {
      const t = x / size.w;
      const amp = (4 + envelope * 18) * Math.sin(t * Math.PI);
      const y = baseY + Math.sin(t * 34 + sweep * 8) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  return (
    <div className="absolute inset-0">
      {/* house lights down: the scored bout dims to a listening room */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 80%, transparent)' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
