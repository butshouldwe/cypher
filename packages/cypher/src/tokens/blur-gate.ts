/*
 * Backdrop-blur detection for the transparency gate — a pure function so
 * the checker itself is testable (a checker that cannot fail loudly should
 * not be trusted quietly; Lyra's review of #142 proved the previous regex
 * blind to kebab-case CSS, double-quoted/backtick strings, and
 * WebkitBackdropFilter, with a dead alternative besides).
 *
 * Covered forms:
 *   - Tailwind utilities: backdrop-blur, backdrop-blur-sm, backdrop-blur-[…]
 *     (backdrop-blur-none is exempt — it REMOVES blur)
 *   - CSS declarations: backdrop-filter: … blur(…)  (kebab, any file)
 *   - JS style objects and assignments: backdropFilter / WebkitBackdropFilter
 *     with any quote style, single-line or prettier-wrapped, `:` or `=`
 *
 * A match is an offender unless its own text carries var(--cy-transparency).
 * The bare `backdrop-blur` utility cannot carry a calc and is always an
 * offender — use the arbitrary-value form with the gate instead.
 */

// The utility form grabs the whole class token (ends at whitespace or a
// string delimiter), then decides — prefix-matching bit us once already.
const UTILITY = /backdrop-blur[^\s'"`,]*/g;
// [^;{}] admits newlines and is already bounded by the declaration's own
// terminators — no arbitrary length cap (a 160-char cap silently passed
// long filter chains; Lyra review of #158).
const CSS_DECL = /backdrop-filter\s*:[^;{}]*?blur\(([^)]*)\)/gi;
// [:=] covers both object-literal and `el.style.backdropFilter =` forms;
// [^;]* (newline-crossing, comma-tolerant) survives the prettier-wrapped
// `backdropFilter:\n '…'` layout — the form the codebase actually uses
// (daydream-theatre) and the previous regex was execution-proven blind to.
// Crossing a comma into a neighboring property can only err LOUD (a false
// offender), never silent.
const JS_DECL = /backdropfilter\s*[:=]\s*[^;]{0,400}?blur\(([^)]*)\)/gi;

export function findUngatedBlurs(text: string): string[] {
  const offenders: string[] = [];
  const seen = new Set<string>();
  const consider = (match: string, index: number) => {
    const key = `${index}:${match}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (!match.includes('--cy-transparency')) offenders.push(match);
  };
  for (const m of text.matchAll(UTILITY)) {
    if (m[0].startsWith('backdrop-blur-none')) continue; // removes blur — exempt
    consider(m[0], m.index ?? 0);
  }
  for (const re of [CSS_DECL, JS_DECL]) {
    for (const m of text.matchAll(re)) consider(m[0], m.index ?? 0);
  }
  return offenders;
}
