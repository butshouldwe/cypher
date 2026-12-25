// TODO(token): allow #0a0a0d, 5px — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface VideoPlayerProps extends ComponentPropsWithoutRef<'video'> {
  src: string;
  /** WebVTT captions track. */
  captions?: { src: string; label: string; srcLang: string };
  title?: string;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Native media under instrument chrome: play, seek, volume, fullscreen, CC. */
export const VideoPlayer = forwardRef<HTMLVideoElement, VideoPlayerProps>(
  ({ src, captions, title = 'Video', className, ...props }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [muted, setMuted] = useState(false);

    const control = [
      'inline-flex min-w-8 cursor-pointer items-center justify-center rounded-control border-0 bg-transparent px-1.5 py-1',
      'font-mono text-[0.72rem] text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-ink',
    ];

    return (
      <div
        ref={containerRef}
        className={cn(
          'w-full overflow-hidden rounded-surface border border-line bg-paper-raised shadow-card',
          className,
        )}
      >
        <video
          ref={(node) => {
            videoRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          src={src}
          aria-label={title}
          className="block aspect-video w-full bg-[#0a0a0d]"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
          onClick={() => (playing ? videoRef.current?.pause() : videoRef.current?.play())}
          {...props}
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
        </video>
        <div className="flex items-center gap-2 border-t border-line px-3 py-2">
          <button
            type="button"
            aria-label={playing ? 'Pause' : 'Play'}
            className={cn(control)}
            onClick={() => (playing ? videoRef.current?.pause() : videoRef.current?.play())}
          >
            {playing ? '❚❚' : '▶'}
          </button>
          <span className="font-mono text-[0.64rem] text-ink-faint tabular-nums">
            {formatTime(time)} / {formatTime(duration)}
          </span>
          <div className="grid flex-1 items-center [--seek-track:5px] before:col-start-1 before:row-start-1 before:h-[var(--seek-track)] before:rounded-control before:bg-[var(--cy-chart-track)]">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={time}
              aria-label="Seek"
              onChange={(event) => {
                const next = Number(event.target.value);
                if (videoRef.current) videoRef.current.currentTime = next;
                setTime(next);
              }}
              className="cy-tap-target col-start-1 row-start-1 h-[var(--seek-track)] w-full cursor-pointer appearance-none rounded-control bg-transparent accent-[var(--cy-accent)]"
            />
          </div>
          <button
            type="button"
            aria-label={muted ? 'Unmute' : 'Mute'}
            aria-pressed={muted}
            className={cn(control)}
            onClick={() => {
              if (!videoRef.current) return;
              videoRef.current.muted = !muted;
              setMuted(!muted);
            }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            aria-label="Fullscreen"
            className={cn(control)}
            onClick={() => containerRef.current?.requestFullscreen?.()}
          >
            ⛶
          </button>
        </div>
      </div>
    );
  },
);

VideoPlayer.displayName = 'VideoPlayer';
