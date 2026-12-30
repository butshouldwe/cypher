// TODO(token): allow #2352c8 — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface AudioPlayerProps extends ComponentPropsWithoutRef<'audio'> {
  src: string;
  title?: string;
  /** WebVTT captions/transcript track. */
  captions?: { src: string; label: string; srcLang: string };
}

/**
 * Audio under ledger chrome: play/seek/time plus a real waveform —
 * decoded on first play when the source allows it, a quiet rule when not.
 */
export const AudioPlayer = forwardRef<HTMLAudioElement, AudioPlayerProps>(
  (
    {
      src,
      title = 'Audio',
      captions,
      className,
      onPlay,
      onPause,
      onTimeUpdate,
      onLoadedMetadata,
      ...props
    },
    ref,
  ) => {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(0);

    useEffect(() => {
      let cancelled = false;
      const canvas = canvasRef.current;
      const audio = audioRef.current;
      if (!audio || !canvas || !src || typeof AudioContext === 'undefined') return undefined;
      const controller = new AbortController();
      let audioContext: AudioContext | null = null;
      const closeContext = () => {
        void audioContext?.close();
        audioContext = null;
      };
      const drawWaveform = async () => {
        try {
          // Construction can throw (e.g. exhausted browser context quota) — keep it inside
          // the guarded block so the component still takes its quiet waveform fallback.
          const context = new AudioContext();
          audioContext = context;
          const response = await fetch(src, { signal: controller.signal });
          if (cancelled) return;
          const encoded = await response.arrayBuffer();
          if (cancelled) return;
          const buffer = await context.decodeAudioData(encoded);
          if (cancelled) return;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          const { width, height } = canvas;
          const channel = buffer.getChannelData(0);
          const buckets = 120;
          const step = Math.floor(channel.length / buckets);
          ctx.clearRect(0, 0, width, height);
          ctx.fillStyle = getComputedStyle(canvas).getPropertyValue('--cy-accent') || '#2352c8';
          for (let i = 0; i < buckets; i++) {
            let peak = 0;
            for (let j = 0; j < step; j += 32)
              peak = Math.max(peak, Math.abs(channel[i * step + j] ?? 0));
            const barHeight = Math.max(2, peak * height);
            ctx.fillRect(
              (i / buckets) * width,
              (height - barHeight) / 2,
              width / buckets - 1.5,
              barHeight,
            );
          }
        } catch {
          /* CORS or decode failure — the seek rule carries the interaction */
        } finally {
          closeContext();
        }
      };
      // Autoplay can start before the effect attaches. Pausing and resuming
      // must not fetch the same source again.
      if (audio.paused) audio.addEventListener('play', drawWaveform, { once: true });
      else void drawWaveform();
      return () => {
        audio.removeEventListener('play', drawWaveform);
        cancelled = true;
        controller.abort();
        closeContext();
      };
    }, [src]);

    return (
      <div
        className={cn(
          'flex w-full items-center gap-3 rounded-surface border border-line bg-paper-raised px-3.5 py-3 shadow-card',
          className,
        )}
      >
        <audio
          ref={(node) => {
            audioRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          src={src}
          aria-label={title}
          {...props}
          onPlay={(event) => {
            setPlaying(true);
            onPlay?.(event);
          }}
          onPause={(event) => {
            setPlaying(false);
            onPause?.(event);
          }}
          onTimeUpdate={(event) => {
            setTime(event.currentTarget.currentTime);
            onTimeUpdate?.(event);
          }}
          onLoadedMetadata={(event) => {
            setDuration(event.currentTarget.duration);
            onLoadedMetadata?.(event);
          }}
        >
          {captions && (
            <track
              kind="captions"
              default
              src={captions.src}
              label={captions.label}
              srcLang={captions.srcLang}
            />
          )}
        </audio>
        <button
          type="button"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => (playing ? audioRef.current?.pause() : audioRef.current?.play())}
          className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-transparent font-mono text-[0.8rem] text-ink transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-accent hover:text-accent"
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <div className="relative min-w-0 flex-1 cy-tap-target">
          <canvas
            key={src}
            ref={canvasRef}
            aria-hidden="true"
            width={480}
            height={44}
            className="block h-11 w-full opacity-80"
          />
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={time}
            aria-label="Seek"
            onChange={(event) => {
              const next = Number(event.target.value);
              if (audioRef.current) audioRef.current.currentTime = next;
              setTime(next);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent accent-[var(--cy-accent)] opacity-70"
          />
        </div>
        <span className="shrink-0 font-mono text-[0.64rem] text-ink-faint tabular-nums">
          {Math.floor(time / 60)}:{String(Math.floor(time % 60)).padStart(2, '0')}
        </span>
      </div>
    );
  },
);

AudioPlayer.displayName = 'AudioPlayer';
