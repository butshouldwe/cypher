/*
 * Animated-distance detection for the motion gate. This is deliberately a
 * source scanner, not a CSS parser: its narrow contract is the two authoring
 * surfaces where Cypher owns motion distances today.
 *
 * Covered forms:
 *   - state-qualified Tailwind translate/scale utilities in *.variants.ts
 *     (plus the unqualified half when both endpoints share a source line)
 *   - arbitrary Tailwind transform/translate/scale properties in the same
 *     state-qualified form
 *   - transform translate* and scale* functions plus standalone translate/scale
 *     declarations inside @keyframes blocks in styles.css
 *
 * Zero-distance endpoints (translate 0, scale 1/100%) are neutral. Every
 * other covered distance must carry --cy-motion. A semantic motion that must
 * remain independent may opt out only with a reason-bearing comment on the
 * same or immediately preceding line:
 *
 *   cy-motion-gate: allow -- <why this distance is not motion intensity>
 *
 * This scanner intentionally does not decide whether --cy-motion,
 * motion-reduce:/prefers-reduced-motion, or MotionConfig is canonical for a
 * particular interaction. Existing findings are ratcheted by the caller
 * until that policy is settled.
 */

export interface MotionGateViolation {
  line: number;
  match: string;
}

interface LocatedViolation extends MotionGateViolation {
  index: number;
}

const EXCEPTION = /cy-motion-gate:\s*allow\s*--\s*\S/i;
const GATE_REFERENCE = /var\(\s*--cy-motion(?:\s*[,)]|\s)/;

// Starts at a source/string boundary so prose such as "translates" cannot
// become a class. The value is bounded by the same delimiters as a class list.
const UTILITY =
  /(?:^|[\s'"`])((?:[^\s'"`]+:)*-?(translate(?:-[xyz])?|scale(?:-[xyz])?)-(\[[^\]\s'"`]+\]|[^\s'"`,;)}]+))/gim;

const ARBITRARY_PROPERTY =
  /(?:^|[\s'"`])((?:[^\s'"`]+:)*\[(transform|translate|scale):[^\s'"`]+\])/gim;

// Positional data variants such as data-[side=top] are intentionally absent:
// they describe layout. These modifiers identify interaction/enter-exit state.
const MOTION_MODIFIER =
  /(?:^|[:\s'"`])(?:hover|active|focus(?:-visible|-within)?|group-(?:hover|active|focus-within)(?:\/[^:]+)?|peer-(?:checked|active|focus)(?:\/[^:]+)?|data-\[(?:starting-style|ending-style|checked|dragging|swiping|state=[^\]]+)\]|group-data-\[[^\]]+\](?:\/[^:]+)?):/i;

const KEYFRAMES = /@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{/gi;
const DECLARATION = /\b(transform|translate|scale)\s*:\s*([^;{}]+)/gi;
const TRANSFORM_FUNCTION = /\b(translate(?:x|y|z|3d)?|scale(?:x|y|z|3d)?)\s*\(/gi;

function lineNumber(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function lineBounds(text: string, index: number): { start: number; end: number } {
  const start = text.lastIndexOf('\n', Math.max(0, index - 1)) + 1;
  const next = text.indexOf('\n', index);
  return { start, end: next === -1 ? text.length : next };
}

function hasDocumentedException(text: string, index: number): boolean {
  const current = lineBounds(text, index);
  const previousStart = current.start === 0 ? 0 : text.lastIndexOf('\n', current.start - 2) + 1;
  return EXCEPTION.test(text.slice(previousStart, current.end));
}

function unwrapArbitrary(value: string): string {
  return value.startsWith('[') && value.endsWith(']') ? value.slice(1, -1) : value;
}

function isNeutralUtility(kind: string, rawValue: string): boolean {
  const value = unwrapArbitrary(rawValue).trim().toLowerCase();
  if (kind.startsWith('translate')) return /^[-+]?0(?:[a-z%]+)?$/.test(value);
  return value === '100' || value === '1' || value === '100%' || value === 'none';
}

function splitCssValues(value: string): string[] {
  const values: string[] = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];
    if (char === '(') depth += 1;
    else if (char === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && (char === ',' || /\s/.test(char ?? ''))) {
      if (value.slice(start, i).trim()) values.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (value.slice(start).trim()) values.push(value.slice(start).trim());
  return values;
}

function isNeutralCss(kind: 'translate' | 'scale', rawValue: string): boolean {
  const value = rawValue.trim().toLowerCase();
  if (value === 'none') return true;
  const values = splitCssValues(value);
  if (values.length === 0) return false;
  if (kind === 'translate') return values.every((part) => /^[-+]?0(?:[a-z%]+)?$/.test(part));
  return values.every((part) => part === '1' || part === '100%');
}

function closingDelimiter(text: string, opening: number, open: string, close: string): number {
  let depth = 0;
  for (let i = opening; i < text.length; i += 1) {
    if (text[i] === open) depth += 1;
    else if (text[i] === close) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return text.length - 1;
}

function isStateQualified(token: string): boolean {
  const utilityStart = token.search(/-?(?:translate(?:-[xyz])?|scale(?:-[xyz])?)-/i);
  const arbitraryStart = token.search(/\[(?:transform|translate|scale):/i);
  const boundary = utilityStart >= 0 ? utilityStart : arbitraryStart;
  return boundary > 0 && MOTION_MODIFIER.test(token.slice(0, boundary));
}

function lineHasMotionModifier(text: string, index: number): boolean {
  const { start, end } = lineBounds(text, index);
  return MOTION_MODIFIER.test(text.slice(start, end));
}

function addViolation(
  violations: LocatedViolation[],
  text: string,
  index: number,
  match: string,
): void {
  if (GATE_REFERENCE.test(match) || hasDocumentedException(text, index)) return;
  violations.push({ index, line: lineNumber(text, index), match });
}

function scanVariantUtilities(text: string, violations: LocatedViolation[]): void {
  for (const found of text.matchAll(UTILITY)) {
    const token = found[1];
    const kind = found[2];
    const value = found[3];
    if (!token || !kind || !value || value === '*') continue;
    const index = (found.index ?? 0) + found[0].length - token.length;
    if (!isStateQualified(token) && !lineHasMotionModifier(text, index)) continue;
    if (isNeutralUtility(kind, value)) continue;
    addViolation(violations, text, index, token);
  }

  for (const found of text.matchAll(ARBITRARY_PROPERTY)) {
    const token = found[1];
    const property = found[2]?.toLowerCase();
    if (!token || !property || !isStateQualified(token)) continue;
    const index = (found.index ?? 0) + found[0].length - token.length;
    const propertyStart = token.toLowerCase().lastIndexOf(`[${property}:`);
    const value = token.slice(propertyStart + property.length + 2, -1);
    if (
      (property === 'translate' || property === 'scale') &&
      isNeutralCss(property, value.replaceAll('_', ' '))
    ) {
      continue;
    }
    addViolation(violations, text, index, token);
  }
}

function scanTransformFunctions(
  text: string,
  value: string,
  valueIndex: number,
  keyframeName: string,
  violations: LocatedViolation[],
): void {
  for (const found of value.matchAll(TRANSFORM_FUNCTION)) {
    const name = found[1];
    if (!name) continue;
    const start = found.index ?? 0;
    const opening = start + found[0].lastIndexOf('(');
    const closing = closingDelimiter(value, opening, '(', ')');
    const match = value.slice(start, closing + 1).trim();
    const kind = name.toLowerCase().startsWith('translate') ? 'translate' : 'scale';
    const argument = match.slice(match.indexOf('(') + 1, -1);
    if (isNeutralCss(kind, argument)) continue;
    addViolation(violations, text, valueIndex + start, `@keyframes ${keyframeName}: ${match}`);
  }
}

function scanKeyframes(text: string, violations: LocatedViolation[]): void {
  for (const keyframes of text.matchAll(KEYFRAMES)) {
    const name = keyframes[1];
    if (!name) continue;
    const opening = (keyframes.index ?? 0) + keyframes[0].lastIndexOf('{');
    const closing = closingDelimiter(text, opening, '{', '}');
    const bodyStart = opening + 1;
    const body = text.slice(bodyStart, closing);

    for (const declaration of body.matchAll(DECLARATION)) {
      const property = declaration[1]?.toLowerCase();
      const value = declaration[2];
      if (!property || value === undefined) continue;
      const declarationIndex = bodyStart + (declaration.index ?? 0);
      const valueIndex = declarationIndex + declaration[0].indexOf(value);
      if (property === 'transform') {
        scanTransformFunctions(text, value, valueIndex, name, violations);
        continue;
      }
      if (property !== 'translate' && property !== 'scale') continue;
      if (isNeutralCss(property, value)) continue;
      addViolation(
        violations,
        text,
        declarationIndex,
        `@keyframes ${name}: ${property}: ${value.trim()}`,
      );
    }
  }
}

export function findUngatedMotionDistances(text: string): MotionGateViolation[] {
  const violations: LocatedViolation[] = [];
  scanVariantUtilities(text, violations);
  scanKeyframes(text, violations);
  return violations.sort((a, b) => a.index - b.index).map(({ line, match }) => ({ line, match }));
}
