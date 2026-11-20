/*
 * core full theatre — the Evidence Workshop tidies itself: marginalia
 * self-annotate and strokes re-trace, quiet and bookish. Pure SVG/CSS: a
 * fixed set of pencil marks (brackets, underlines, asterisks, carets) draw
 * themselves in around the page margins on staggered dash animations, hold,
 * and fade — then the cycle re-traces. No canvas, no rAF; unmount (wake)
 * is "pencil down, everything squared".
 */

interface Mark {
  d: string;
  x: string;
  y: string;
  accent?: boolean;
  delay: number;
}

const MARKS: Mark[] = [
  // left margin, top to bottom
  { d: 'M 8 0 L 0 2 L 0 26 L 8 28', x: '3%', y: '14%', delay: 0 },
  { d: 'M 0 6 Q 6 0 12 5 Q 18 10 24 4', x: '2.5%', y: '34%', accent: true, delay: 2.2 },
  { d: 'M 6 0 L 0 12 M 0 0 L 6 12 M -2 6 L 8 6', x: '3.5%', y: '52%', delay: 4.6 },
  { d: 'M 0 10 L 5 0 L 10 10', x: '3%', y: '72%', delay: 6.8 },
  // right margin
  { d: 'M 0 0 L 8 2 L 8 26 L 0 28', x: '95%', y: '22%', delay: 1.1 },
  { d: 'M 0 4 Q 8 -2 16 4 M 0 9 Q 8 3 16 9', x: '94.5%', y: '46%', accent: true, delay: 3.4 },
  { d: 'M 0 0 L 4 8 L 12 -2', x: '95%', y: '64%', accent: true, delay: 5.7 },
  { d: 'M 8 0 L 0 2 L 0 18 L 8 20', x: '94.5%', y: '82%', delay: 7.9 },
];

export function CoreTheatre() {
  return (
    <div className="absolute inset-0">
      {/* the reading lamp dims one stop; the page itself stays legible */}
      <div
        className="absolute inset-0"
        style={{ background: 'color-mix(in srgb, var(--cy-ink) 8%, transparent)' }}
      />
      {MARKS.map((mark, index) => (
        <svg
          key={index}
          aria-hidden="true"
          className="absolute overflow-visible"
          style={{ left: mark.x, top: mark.y }}
          width="28"
          height="30"
          viewBox="-2 -2 28 32"
        >
          <path
            className="cy-workshop-mark"
            d={mark.d}
            pathLength={1}
            fill="none"
            strokeWidth={1.6}
            strokeLinecap="round"
            style={{
              stroke: mark.accent ? 'var(--cy-accent)' : 'var(--cy-ink-muted)',
              animationDelay: `${mark.delay}s`,
            }}
          />
        </svg>
      ))}
    </div>
  );
}
