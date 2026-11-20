// TODO(token): allow 1.6px, #f3d9ee, #dbe6fa, 14px — component-specific geometry or concrete data has no semantic token equivalent.
/*
 * daydream full theatre — the page literally dreams: clouds cross *in
 * front* of the content, focus softens, colors pastel-shift. Pure CSS: the
 * clouds are big blurred gradient blobs on long drift loops (transform
 * only), the dream veil is a gentle backdrop filter. Wake's "gentle
 * inhale, focus snaps" is the IdleStage waking fade — all work here is
 * compositor-only, and unmount cancels everything.
 */

const CLOUDS = [
  { top: '8%', size: '46vmin', duration: '85s', delay: '0s', opacity: 0.5 },
  { top: '34%', size: '60vmin', duration: '120s', delay: '-40s', opacity: 0.4 },
  { top: '58%', size: '38vmin', duration: '70s', delay: '-18s', opacity: 0.45 },
  { top: '76%', size: '52vmin', duration: '105s', delay: '-70s', opacity: 0.35 },
] as const;

export function DaydreamTheatre() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* the dream veil: soft focus + pastel shift, content stays readable */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter:
            'blur(calc(1.6px * var(--cy-transparency))) saturate(0.82) brightness(1.04)',
          // A real two-tone dream shift: dawn pink into sky blue. (These were
          // two var(--cy-accent-soft) fallbacks, which always collapsed to one
          // tone since the token is defined; this decorative daydream-only veil
          // takes literals so the pink->blue actually reads.)
          background:
            'linear-gradient(160deg, color-mix(in srgb, #f3d9ee 30%, transparent), transparent 55%, color-mix(in srgb, #dbe6fa 24%, transparent))',
        }}
      />
      {CLOUDS.map((cloud, index) => (
        <div
          key={index}
          className="cy-daydream-cloud absolute"
          style={{
            top: cloud.top,
            left: '-70vmin',
            width: cloud.size,
            height: `calc(${cloud.size} * 0.42)`,
            opacity: cloud.opacity,
            background:
              'radial-gradient(50% 55% at 35% 60%, rgba(255,255,255,0.9), rgba(255,255,255,0.45) 55%, transparent 75%), radial-gradient(45% 50% at 65% 45%, rgba(255,255,255,0.8), transparent 70%)',
            filter: 'blur(14px)',
            animation: `cy-daydream-drift ${cloud.duration} linear ${cloud.delay} infinite`,
          }}
        />
      ))}
    </div>
  );
}
