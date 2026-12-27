/*
 * Accessibility gates over the emitted token layer — pure functions of
 * themes.gen.css and owned source, no browser. Four instruments, each at
 * error severity with an explicit, named baseline where the estate
 * currently fails:
 *
 * 1. Composited non-text contrast: --cy-line-strong must clear the WCAG
 *    1.4.11 3:1 floor against canvas AND paper AFTER alpha compositing
 *    (plain WCAG tooling reads alpha channels wrong and reports zero
 *    failures — Wave-1 research, spatial §11 + canon Exp 4).
 * 2. APCA (SAPC-4g) polarity-aware lightness contrast for the type roles.
 *    WCAG 2.x stays the compliance floor; APCA is the internal co-design
 *    gate. Required-Lc thresholds follow the Wave-1 canon report's
 *    font-size anchors (11.2/11.5px steps need Lc 120–125; 18px body
 *    needs 75).
 * 3. The transparency gate: every backdrop blur in src/components must
 *    multiply by --cy-transparency (the see-through counterpart of
 *    --cy-motion, emitted by emit-tokens.mjs).
 * 4. The motion-distance gate: covered translate/scale distances in
 *    component variants and styles.css keyframes must reference --cy-motion.
 *
 * BASELINE SEMANTICS (both directions ratchet): a theme/role listed in a
 * baseline is a KNOWN failure allowed to persist while the burn-down is
 * scheduled; a failure NOT in the baseline breaks the build (no new
 * regressions), and a baseline entry that now PASSES also breaks the
 * build (delete the entry — the baseline may only shrink).
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findUngatedBlurs } from './blur-gate';
import { findUngatedMotionDistances } from './motion-gate';
import { findRawTokenValues } from './raw-token-gate';
import { themeIds } from './tokens.gen';

const css = readFileSync('src/tokens/themes.gen.css', 'utf8');

const themeBlock = (id: string): string => {
  const start = css.indexOf(`[data-theme='${id}']`);
  const end = css.indexOf('}', start);
  return css.slice(start, end);
};

const varOf = (block: string, name: string): string => {
  const m = block.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!m?.[1]) throw new Error(`missing ${name}`);
  return m[1].trim();
};

/* ---- color parsing: #hex and rgba() only; anything else fails loudly ---- */

interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(v: string): RGBA {
  const hex = v.match(/^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/);
  if (hex?.[1]) {
    const h = hex[1];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: hex[2] ? parseInt(hex[2], 16) / 255 : 1,
    };
  }
  const rgba = v.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/,
  );
  if (rgba) {
    return {
      r: Number(rgba[1]),
      g: Number(rgba[2]),
      b: Number(rgba[3]),
      a: rgba[4] === undefined ? 1 : Number(rgba[4]),
    };
  }
  throw new Error(`unparseable color for this gate: ${v}`);
}

/** source-over composite of fg (with alpha) on an opaque bg */
const composite = (fg: RGBA, bg: RGBA): RGBA => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});

/* ---- WCAG 2.x relative luminance + contrast ratio ---- */

// Linearization threshold 0.04045 (IEC sRGB) rather than WCAG 2.x's printed
// 0.03928 (an obsolete sRGB draft value the W3C errata acknowledges). The
// branch divergence only exists for fractional composited channels and is
// ~1e-4 in luminance — it cannot flip a verdict against 3:1 margins.
function wcagLuminance({ r, g, b }: RGBA): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function wcagRatio(a: RGBA, b: RGBA): number {
  const ya = wcagLuminance(a);
  const yb = wcagLuminance(b);
  return (Math.max(ya, yb) + 0.05) / (Math.min(ya, yb) + 0.05);
}

/* ---- APCA (SAPC-4g, apca-w3 0.1.9 constants) ---- */

function apcaY({ r, g, b }: RGBA): number {
  const c = (v: number) => (v / 255) ** 2.4;
  let y = 0.2126729 * c(r) + 0.7151522 * c(g) + 0.072175 * c(b);
  if (y < 0.022) y += (0.022 - y) ** 1.414;
  return y;
}

/** Lc of text on background; sign follows polarity, we use |Lc|. */
function apcaLc(text: RGBA, bg: RGBA): number {
  const ytx = apcaY(text);
  const ybg = apcaY(bg);
  const sapc =
    ybg > ytx
      ? (ybg ** 0.56 - ytx ** 0.57) * 1.14 // dark text on light
      : (ybg ** 0.65 - ytx ** 0.62) * 1.14; // light text on dark
  const out = Math.abs(sapc) < 0.1 ? 0 : sapc > 0 ? sapc - 0.027 : sapc + 0.027;
  return Math.abs(out * 100);
}

/**
 * Required Lc per (px, weight) — anchored on the Wave-1 canon report's
 * measured claims, conservative between anchors. 125 effectively marks
 * "structurally too small for body-class use at any token color."
 */
function requiredLc(px: number, weight: number): number {
  const table: Array<[number, number]> = [
    // [minPx, required Lc] at weight 400 — exact inversions of apca-w3's
    // fontMatrixAscend rows (Lc60→24px, 75→18, 85→16.5, 90→16, 100→15,
    // 105→14.5, 110→14); flat between anchors = conservative. The sparse
    // table it replaces over-demanded at 17px and under-demanded at 14px
    // versus the published matrix. Not an inversion:
    // published Lc120→11px with an Lc115→12.5px row between — [12, 120] is
    // deliberately conservative for the 12–12.5px band.
    [24, 60],
    [18, 75],
    [16.5, 85],
    [16, 90],
    [15, 100],
    [14.5, 105],
    [14, 110],
    [12, 120],
    [0, 125],
  ];
  const bump = weight >= 500 ? -7.5 : 0; // heavier weight earns a step down
  for (const [minPx, lc] of table) {
    if (px >= minPx) return lc + bump; // min reachable = 60 - 7.5; no floor needed
  }
  return 125;
}

// Compact uses the WCAG AA test below: some themes cannot meet APCA at
// any size between annotation and body with the actual soft ink.
/** type roles under the gate: [role, sizeVar as rem, weightVar] */
const ROLES = ['body', 'annotation', 'meta', 'label'] as const;

function roleSpec(block: string, role: (typeof ROLES)[number]): { px: number; weight: number } {
  const size = varOf(block, `--cy-type-${role}-size`);
  const weight = Number(varOf(block, `--cy-type-${role}-weight`));
  const rem = size.match(/^([\d.]+)rem$/);
  const pxm = size.match(/^([\d.]+)px$/);
  const px = rem ? Number(rem[1]) * 16 : pxm ? Number(pxm[1]) : NaN;
  if (Number.isNaN(px)) throw new Error(`non-static size for ${role}: ${size}`);
  return { px, weight };
}

/* ----------------------------------------------------------------------- */

it.each(themeIds)('R2: compact text meets WCAG AA on canvas and paper in %s', (id) => {
  const block = themeBlock(id);
  const ink = parseColor(varOf(block, '--cy-ink-soft'));
  for (const surface of ['canvas', 'paper']) {
    const bg = parseColor(varOf(block, `--cy-surface-${surface}`));
    expect(
      wcagRatio(composite(ink, bg), bg),
      `${id}: compact on ${surface}`,
    ).toBeGreaterThanOrEqual(4.5);
  }
});

it('keeps HUD text at AA on every surface', () => {
  expect(themeIds).toContain('hud');
  const block = themeBlock('hud');
  const color = (name: string) => parseColor(varOf(block, `--cy-${name}`));
  const text = [
    'ink',
    'ink-soft',
    'ink-muted',
    'ink-faint',
    'accent',
    'accent-deep',
    'affirm',
    'flag',
    'status-accepted',
    'status-proposed',
    'status-superseded',
    'status-rejected',
    'code-fg',
    'code-key',
    'code-string',
    'code-comment',
    'code-keyword',
    'code-symbol',
    'code-constant',
    'code-fn',
  ];
  for (const surface of [
    'surface-canvas',
    'surface-paper',
    'surface-paper-raised',
    'surface-pressed',
    'code-bg',
  ]) {
    const bg = color(surface);
    for (const ink of text) {
      expect(wcagRatio(color(ink), bg), `${ink} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  for (const fill of ['accent', 'accent-deep', 'affirm', 'flag', 'status-proposed']) {
    expect(
      wcagRatio(color('on-accent'), color(fill)),
      `on-accent on ${fill}`,
    ).toBeGreaterThanOrEqual(4.5);
  }
});

describe('composited non-text contrast — --cy-line-strong ≥ 3:1 (SC 1.4.11)', () => {
  // Burn-down list. Values measured by THIS test on 2026-07-24; each entry
  // is themeId → the surfaces it currently fails against. Delete entries as
  // token surgery lands — the test forces the deletion.
  const BASELINE: Record<string, string[]> = {
    core: ['--cy-surface-canvas 2.26:1', '--cy-surface-paper 2.44:1'],
    bubblegum: ['--cy-surface-canvas 1.79:1', '--cy-surface-paper 1.89:1'],
    'creation-engine': ['--cy-surface-canvas 2.61:1', '--cy-surface-paper 2.66:1'],
    'crt-rain': ['--cy-surface-canvas 1.82:1', '--cy-surface-paper 1.85:1'],
    daydream: ['--cy-surface-canvas 1.62:1', '--cy-surface-paper 1.71:1'],
    'deco-pixel-engine': ['--cy-surface-canvas 2.91:1', '--cy-surface-paper 2.93:1'],
    hermes: ['--cy-surface-canvas 2.61:1', '--cy-surface-paper 2.62:1'],
    'marble-circuit': ['--cy-surface-canvas 2.95:1'],
    teaching: ['--cy-surface-canvas 2.21:1', '--cy-surface-paper 2.34:1'],
  };

  it('baseline carries no stale theme keys', () => {
    expect(
      Object.keys(BASELINE).filter((k) => !(themeIds as readonly string[]).includes(k)),
    ).toEqual([]);
  });

  for (const id of themeIds) {
    it(id, () => {
      const block = themeBlock(id);
      const line = parseColor(varOf(block, '--cy-line-strong'));
      const failures: string[] = [];
      for (const surface of ['--cy-surface-canvas', '--cy-surface-paper']) {
        const bg = parseColor(varOf(block, surface));
        const ratio = wcagRatio(composite(line, bg), bg);
        if (ratio < 3) failures.push(`${surface} ${ratio.toFixed(2)}:1`);
      }
      expect(failures, `new 1.4.11 failure(s) — fix the token, never the baseline`).toEqual(
        BASELINE[id] ?? [],
      );
    });
  }
});

describe('APCA type-role contrast (internal gate; WCAG 2.x remains the floor)', () => {
  // Burn-down list: themeId → role/ink pairs currently below required Lc.
  // The label/meta rows document the report's structural finding: steps at
  // ~11.2–11.5px demand Lc beyond what any token pair can deliver — the
  // burn-down for those is the type-scale raise program, not color surgery.
  const BASELINE: Record<string, string[]> = {
    core: [
      'annotation/--cy-ink Lc 99.4 < 120 @12px/400',
      'annotation/--cy-ink-muted Lc 78.8 < 120 @12px/400',
      'meta/--cy-ink Lc 99.4 < 125 @11.52px/400',
      'meta/--cy-ink-muted Lc 78.8 < 125 @11.52px/400',
      'label/--cy-ink Lc 99.4 < 117.5 @11.2px/500',
      'label/--cy-ink-muted Lc 78.8 < 117.5 @11.2px/500',
    ],
    architect: [
      'annotation/--cy-ink Lc 90.2 < 125 @11.68px/400',
      'annotation/--cy-ink-muted Lc 46.7 < 125 @11.68px/400',
      'meta/--cy-ink Lc 90.2 < 125 @11.52px/400',
      'meta/--cy-ink-muted Lc 46.7 < 125 @11.52px/400',
      'label/--cy-ink Lc 90.2 < 117.5 @10.88px/500',
      'label/--cy-ink-muted Lc 46.7 < 117.5 @10.88px/500',
    ],
    'argument-transit': [
      'annotation/--cy-ink Lc 103.6 < 120 @12px/400',
      'annotation/--cy-ink-muted Lc 84.2 < 120 @12px/400',
      'meta/--cy-ink Lc 103.6 < 117.5 @11.2px/500',
      'meta/--cy-ink-muted Lc 84.2 < 117.5 @11.2px/500',
      'label/--cy-ink Lc 103.6 < 117.5 @10.88px/500',
      'label/--cy-ink-muted Lc 84.2 < 117.5 @10.88px/500',
    ],
    'audit-planetarium': [
      'body/--cy-ink Lc 84.2 < 85 @17px/400',
      'annotation/--cy-ink Lc 84.2 < 120 @12.16px/400',
      'annotation/--cy-ink-muted Lc 48.6 < 120 @12.16px/400',
      'meta/--cy-ink Lc 84.2 < 125 @10.88px/400',
      'meta/--cy-ink-muted Lc 48.6 < 125 @10.88px/400',
      'label/--cy-ink Lc 84.2 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 48.6 < 117.5 @10.56px/500',
    ],
    bubblegum: [
      'annotation/--cy-ink Lc 99.5 < 120 @13.6px/400',
      'annotation/--cy-ink-muted Lc 78.2 < 120 @13.6px/400',
      'meta/--cy-ink Lc 99.5 < 112.5 @12.48px/500',
      'meta/--cy-ink-muted Lc 78.2 < 112.5 @12.48px/500',
      'label/--cy-ink Lc 99.5 < 112.5 @12.48px/700',
      'label/--cy-ink-muted Lc 78.2 < 112.5 @12.48px/700',
    ],
    'creation-engine': [
      'annotation/--cy-ink Lc 88.5 < 125 @11.52px/400',
      'annotation/--cy-ink-muted Lc 42.9 < 125 @11.52px/400',
      'meta/--cy-ink Lc 88.5 < 125 @11.2px/400',
      'meta/--cy-ink-muted Lc 42.9 < 125 @11.2px/400',
      'label/--cy-ink Lc 88.5 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 42.9 < 117.5 @10.56px/500',
    ],
    'crt-rain': [
      'body/--cy-ink Lc 58.4 < 90 @16px/400',
      'annotation/--cy-ink Lc 58.4 < 125 @11.52px/400',
      'annotation/--cy-ink-muted Lc 36.1 < 125 @11.52px/400',
      'meta/--cy-ink Lc 58.4 < 125 @11.2px/400',
      'meta/--cy-ink-muted Lc 36.1 < 125 @11.2px/400',
      'label/--cy-ink Lc 58.4 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 36.1 < 117.5 @10.56px/500',
    ],
    cypher: [
      'annotation/--cy-ink Lc 96.2 < 125 @11.52px/400',
      'annotation/--cy-ink-muted Lc 50.6 < 125 @11.52px/400',
      'meta/--cy-ink Lc 96.2 < 125 @11.2px/400',
      'meta/--cy-ink-muted Lc 50.6 < 125 @11.2px/400',
      'label/--cy-ink Lc 96.2 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 50.6 < 117.5 @10.56px/500',
    ],
    daydream: [
      'annotation/--cy-ink Lc 97.6 < 120 @13.28px/400',
      'annotation/--cy-ink-muted Lc 73.7 < 120 @13.28px/400',
      'meta/--cy-ink Lc 97.6 < 120 @12.32px/400',
      'meta/--cy-ink-muted Lc 73.7 < 120 @12.32px/400',
      'label/--cy-ink Lc 97.6 < 112.5 @12.16px/600',
      'label/--cy-ink-muted Lc 73.7 < 112.5 @12.16px/600',
    ],
    'deco-pixel-engine': [
      'annotation/--cy-ink Lc 98.9 < 125 @11.84px/400',
      'annotation/--cy-ink-muted Lc 56.8 < 125 @11.84px/400',
      'meta/--cy-ink Lc 98.9 < 125 @10.88px/400',
      'meta/--cy-ink-muted Lc 56.8 < 125 @10.88px/400',
      'label/--cy-ink Lc 98.9 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 56.8 < 117.5 @10.56px/500',
    ],
    'field-systems': [
      'annotation/--cy-ink Lc 98.3 < 125 @11.84px/400',
      'annotation/--cy-ink-muted Lc 80.1 < 125 @11.84px/400',
      'meta/--cy-ink Lc 98.3 < 117.5 @10.88px/500',
      'meta/--cy-ink-muted Lc 80.1 < 117.5 @10.88px/500',
      'label/--cy-ink Lc 98.3 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 80.1 < 117.5 @10.56px/500',
    ],
    'frequency-cloister': [
      'body/--cy-ink Lc 78.5 < 85 @17px/400',
      'annotation/--cy-ink Lc 78.5 < 120 @12.16px/400',
      'annotation/--cy-ink-muted Lc 42.6 < 120 @12.16px/400',
      'meta/--cy-ink Lc 78.5 < 125 @10.88px/400',
      'meta/--cy-ink-muted Lc 42.6 < 125 @10.88px/400',
      'label/--cy-ink Lc 78.5 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 42.6 < 117.5 @10.56px/500',
    ],
    hermes: [
      'annotation/--cy-ink Lc 92.6 < 125 @11.84px/400',
      'annotation/--cy-ink-muted Lc 47.7 < 125 @11.84px/400',
      'meta/--cy-ink Lc 92.6 < 125 @11.36px/400',
      'meta/--cy-ink-muted Lc 47.7 < 125 @11.36px/400',
      'label/--cy-ink Lc 92.6 < 117.5 @10.88px/500',
      'label/--cy-ink-muted Lc 47.7 < 117.5 @10.88px/500',
    ],
    'living-protocol': [
      'body/--cy-ink Lc 79.7 < 85 @17px/400',
      'annotation/--cy-ink Lc 79.7 < 120 @12.48px/400',
      'annotation/--cy-ink-muted Lc 48.9 < 120 @12.48px/400',
      'meta/--cy-ink Lc 79.7 < 125 @11.2px/400',
      'meta/--cy-ink-muted Lc 48.9 < 125 @11.2px/400',
      'label/--cy-ink Lc 79.7 < 117.5 @10.88px/500',
      'label/--cy-ink-muted Lc 48.9 < 117.5 @10.88px/500',
    ],
    'marble-circuit': [
      'annotation/--cy-ink Lc 100.3 < 120 @12px/400',
      'annotation/--cy-ink-muted Lc 77.9 < 120 @12px/400',
      'meta/--cy-ink Lc 100.3 < 125 @11.52px/400',
      'meta/--cy-ink-muted Lc 77.9 < 125 @11.52px/400',
      'label/--cy-ink Lc 100.3 < 117.5 @11.2px/500',
      'label/--cy-ink-muted Lc 77.9 < 117.5 @11.2px/500',
    ],
    'pearl-protocol': [
      'annotation/--cy-ink Lc 99.1 < 120 @12.16px/400',
      'annotation/--cy-ink-muted Lc 76.9 < 120 @12.16px/400',
      'meta/--cy-ink Lc 99.1 < 125 @11.2px/400',
      'meta/--cy-ink-muted Lc 76.9 < 125 @11.2px/400',
      'label/--cy-ink Lc 99.1 < 117.5 @10.88px/500',
      'label/--cy-ink-muted Lc 76.9 < 117.5 @10.88px/500',
    ],
    'riso-proof': [
      'annotation/--cy-ink Lc 100.7 < 120 @12.16px/400',
      'annotation/--cy-ink-muted Lc 84.8 < 120 @12.16px/400',
      'meta/--cy-ink Lc 100.7 < 117.5 @11.2px/500',
      'meta/--cy-ink-muted Lc 84.8 < 117.5 @11.2px/500',
      'label/--cy-ink Lc 100.7 < 117.5 @10.88px/500',
      'label/--cy-ink-muted Lc 84.8 < 117.5 @10.88px/500',
    ],
    'single-source': [
      'annotation/--cy-ink Lc 91.3 < 120 @12.16px/400',
      'annotation/--cy-ink-muted Lc 48.9 < 120 @12.16px/400',
      'meta/--cy-ink Lc 91.3 < 125 @10.88px/400',
      'meta/--cy-ink-muted Lc 48.9 < 125 @10.88px/400',
      'label/--cy-ink Lc 91.3 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 48.9 < 117.5 @10.56px/500',
    ],
    teaching: [
      'annotation/--cy-ink Lc 101.2 < 120 @12.8px/400',
      'annotation/--cy-ink-muted Lc 79.1 < 120 @12.8px/400',
      'meta/--cy-ink Lc 101.2 < 120 @12.16px/400',
      'meta/--cy-ink-muted Lc 79.1 < 120 @12.16px/400',
      'label/--cy-ink Lc 101.2 < 117.5 @11.84px/500',
      'label/--cy-ink-muted Lc 79.1 < 117.5 @11.84px/500',
    ],
    'tension-press': [
      'annotation/--cy-ink Lc 96.4 < 125 @11.84px/400',
      'annotation/--cy-ink-muted Lc 79.3 < 125 @11.84px/400',
      'meta/--cy-ink Lc 96.4 < 117.5 @10.88px/500',
      'meta/--cy-ink-muted Lc 79.3 < 117.5 @10.88px/500',
      'label/--cy-ink Lc 96.4 < 117.5 @10.56px/500',
      'label/--cy-ink-muted Lc 79.3 < 117.5 @10.56px/500',
    ],
  };

  it('baseline carries no stale theme keys', () => {
    expect(
      Object.keys(BASELINE).filter((k) => !(themeIds as readonly string[]).includes(k)),
    ).toEqual([]);
  });

  for (const id of themeIds) {
    it(id, () => {
      const block = themeBlock(id);
      const paper = parseColor(varOf(block, '--cy-surface-paper'));
      const failures: string[] = [];
      for (const role of ROLES) {
        const { px, weight } = roleSpec(block, role);
        const need = requiredLc(px, weight);
        // ink for running text roles; ink-muted is the documented voice of
        // meta/label chrome — both inks must clear the bar for the role.
        for (const inkVar of role === 'body' ? ['--cy-ink'] : ['--cy-ink', '--cy-ink-muted']) {
          const ink = parseColor(varOf(block, inkVar));
          const lc = apcaLc(composite(ink, paper), paper);
          if (lc < need) {
            failures.push(`${role}/${inkVar} Lc ${lc.toFixed(1)} < ${need} @${px}px/${weight}`);
          }
        }
      }
      expect(failures, `new APCA failure(s) — fix tokens or the scale, never the baseline`).toEqual(
        BASELINE[id] ?? [],
      );
    });
  }
});

describe('the transparency gate', () => {
  it('is emitted at :root with both preference fallbacks', () => {
    expect(css).toMatch(/--cy-transparency:\s*1/);
    expect(css).toMatch(
      /@media \(prefers-reduced-transparency: reduce\), \(prefers-contrast: more\)/,
    );
  });

  it('every backdrop blur in src/components multiplies by it', async () => {
    const { readdirSync } = await import('node:fs');
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? walk(`${dir}/${e.name}`)
          : /\.(tsx?|css)$/.test(e.name)
            ? [`${dir}/${e.name}`]
            : [],
      );
    const offenders = walk('src/components').flatMap((f) =>
      findUngatedBlurs(readFileSync(f, 'utf8')).map((m) => `${f}: ${m}`),
    );
    expect(offenders, 'gate new blurs with calc(<radius> * var(--cy-transparency))').toEqual([]);
  });

  // The checker's own red-states: every form the gate claims to cover must
  // be caught, and gated/exempt forms must pass. The previous regex missed
  // four of these forms.
  it('the blur detector catches every claimed form (checker self-test)', () => {
    const caught = [
      'backdrop-blur-[6px]',
      'backdrop-blur-sm',
      'backdrop-blur',
      '.veil { backdrop-filter: blur(6px); }',
      "backdropFilter: 'blur(4px)'",
      'backdropFilter: "blur(4px)"',
      'backdropFilter: `blur(${r}px)`',
      "WebkitBackdropFilter: 'blur(4px)'",
      'backdrop-filter: saturate(0.8) blur(3px);',
      // prettier-wrapped JS form — the previous detector missed this layout.
      "backdropFilter:\n            'blur(4px) saturate(0.8)',",
      "WebkitBackdropFilter:\n  'blur(4px)',",
      "el.style.backdropFilter = 'blur(4px)'",
      // >160-char preamble — the old gap cap silently passed this
      `backdrop-filter: ${'saturate(0.8) '.repeat(14)}blur(9px);`,
    ];
    for (const probe of caught) {
      expect(findUngatedBlurs(probe), `${probe}`).not.toEqual([]);
    }
    const clean = [
      'backdrop-blur-[calc(6px*var(--cy-transparency))]',
      'backdrop-filter: blur(calc(1.6px * var(--cy-transparency)));',
      "backdropFilter: 'blur(calc(2px * var(--cy-transparency)))'",
      'backdrop-blur-none',
      'backdrop-filter: saturate(0.7);',
    ];
    for (const probe of clean) {
      expect(findUngatedBlurs(probe), `${probe}`).toEqual([]);
    }
  });
});

describe('the motion-distance gate', () => {
  // Burn-down list. These are known source findings, not policy exemptions:
  // a new finding fails and a fixed finding also fails until its entry is
  // deleted, so the baseline can only shrink. Captured 2026-08-02:
  // 59 component-variant findings + 26 styles.css keyframe findings.
  const BASELINE: string[] = [
    'src/components/ai/citation-card.variants.ts: hover:translate-y-[var(--cy-hover-lift)]',
    'src/components/expressive/compare.variants.ts: group-active/compare:scale-110',
    'src/components/expressive/compare.variants.ts: hover:scale-105',
    'src/components/expressive/reveal.variants.ts: group-data-[entered=true]/reveal:scale-x-0',
    'src/components/expressive/reveal.variants.ts: translate-y-5',
    'src/components/media/lightbox-v2.variants.ts: data-[ending-style]:scale-[0.98]',
    'src/components/media/lightbox-v2.variants.ts: data-[starting-style]:scale-[0.98]',
    'src/components/ui/autocomplete.variants.ts: data-[starting-style]:scale-95',
    'src/components/ui/callout.variants.ts: group-focus-within:-translate-y-0.5',
    'src/components/ui/callout.variants.ts: group-hover:-translate-y-0.5',
    'src/components/ui/callout.variants.ts: group-hover:-translate-y-1',
    'src/components/ui/combobox.variants.ts: data-[ending-style]:scale-97',
    'src/components/ui/combobox.variants.ts: data-[side=bottom]:data-[starting-style]:-translate-y-1',
    'src/components/ui/combobox.variants.ts: data-[side=top]:data-[starting-style]:translate-y-1',
    'src/components/ui/combobox.variants.ts: data-[starting-style]:scale-95',
    'src/components/ui/command-palette.variants.ts: data-[ending-style]:scale-[0.99]',
    'src/components/ui/command-palette.variants.ts: data-[starting-style]:-translate-y-1',
    'src/components/ui/command-palette.variants.ts: data-[starting-style]:scale-[0.98]',
    'src/components/ui/dialog.variants.ts: data-[ending-style]:translate-y-2',
    'src/components/ui/dialog.variants.ts: data-[ending-style]:translate-y-full',
    'src/components/ui/dialog.variants.ts: data-[starting-style]:translate-y-3',
    'src/components/ui/dialog.variants.ts: data-[starting-style]:translate-y-full',
    'src/components/ui/dialog.variants.ts: sm:data-[ending-style]:scale-[0.98]',
    'src/components/ui/dialog.variants.ts: sm:data-[ending-style]:translate-y-[calc(-50%+6px)]',
    'src/components/ui/dialog.variants.ts: sm:data-[starting-style]:scale-[0.96]',
    'src/components/ui/dialog.variants.ts: sm:data-[starting-style]:translate-y-[calc(-50%+10px)]',
    'src/components/ui/drawer.variants.ts: data-[ending-style]:-translate-x-full',
    'src/components/ui/drawer.variants.ts: data-[ending-style]:-translate-y-full',
    'src/components/ui/drawer.variants.ts: data-[ending-style]:translate-x-full',
    'src/components/ui/drawer.variants.ts: data-[ending-style]:translate-y-full',
    'src/components/ui/drawer.variants.ts: data-[starting-style]:-translate-x-full',
    'src/components/ui/drawer.variants.ts: data-[starting-style]:-translate-y-full',
    'src/components/ui/drawer.variants.ts: data-[starting-style]:translate-x-full',
    'src/components/ui/drawer.variants.ts: data-[starting-style]:translate-y-full',
    'src/components/ui/menu.variants.ts: data-[ending-style]:scale-[0.97]',
    'src/components/ui/menu.variants.ts: data-[starting-style]:scale-95',
    'src/components/ui/navigation-menu.variants.ts: data-[starting-style]:scale-95',
    'src/components/ui/popover.variants.ts: data-[ending-style]:scale-97',
    'src/components/ui/popover.variants.ts: data-[side=bottom]:data-[starting-style]:-translate-y-1',
    'src/components/ui/popover.variants.ts: data-[side=left]:data-[starting-style]:translate-x-1',
    'src/components/ui/popover.variants.ts: data-[side=right]:data-[starting-style]:-translate-x-1',
    'src/components/ui/popover.variants.ts: data-[side=top]:data-[starting-style]:translate-y-1',
    'src/components/ui/popover.variants.ts: data-[starting-style]:scale-95',
    'src/components/ui/select.variants.ts: data-[ending-style]:scale-97',
    'src/components/ui/select.variants.ts: data-[side=bottom]:data-[starting-style]:-translate-y-1',
    'src/components/ui/select.variants.ts: data-[side=top]:data-[starting-style]:translate-y-1',
    'src/components/ui/select.variants.ts: data-[starting-style]:scale-95',
    'src/components/ui/slider.variants.ts: data-[dragging]:scale-110',
    'src/components/ui/slider.variants.ts: hover:scale-110',
    'src/components/ui/switch.variants.ts: data-[checked]:translate-x-[16px]',
    'src/components/ui/toast.variants.ts: data-[ending-style]:translate-y-1.5',
    'src/components/ui/toast.variants.ts: data-[starting-style]:translate-y-3',
    'src/components/ui/toast.variants.ts: data-[swiping]:[translate:var(--toast-swipe-movement-x)_var(--toast-swipe-movement-y)]',
    'src/components/ui/tooltip.variants.ts: data-[ending-style]:scale-95',
    'src/components/ui/tooltip.variants.ts: data-[side=bottom]:data-[starting-style]:-translate-y-1',
    'src/components/ui/tooltip.variants.ts: data-[side=left]:data-[starting-style]:translate-x-1',
    'src/components/ui/tooltip.variants.ts: data-[side=right]:data-[starting-style]:-translate-x-1',
    'src/components/ui/tooltip.variants.ts: data-[side=top]:data-[starting-style]:translate-y-1',
    'src/components/ui/tooltip.variants.ts: data-[starting-style]:scale-95',
    'src/styles.css: @keyframes cy-carousel-parallax: scale(0.92)',
    'src/styles.css: @keyframes cy-container-scroll: scale(0.92)',
    'src/styles.css: @keyframes cy-daydream-drift: translateX(calc(100vw + 140vmin))',
    'src/styles.css: @keyframes cy-ken-burns: scale(1.02)',
    'src/styles.css: @keyframes cy-ken-burns: scale(1.09)',
    'src/styles.css: @keyframes cy-ken-burns: translate(1.2%, -0.8%)',
    'src/styles.css: @keyframes cy-mark-breathe: scale(1.1)',
    'src/styles.css: @keyframes cy-mark-drift: translateY(-3px)',
    'src/styles.css: @keyframes cy-mark-glitch: translate(-1.5px, 1px)',
    'src/styles.css: @keyframes cy-mark-glitch: translate(1.5px, -0.5px)',
    'src/styles.css: @keyframes cy-mark-idle-bounce: translateY(-1px)',
    'src/styles.css: @keyframes cy-mark-idle-bounce: translateY(-3px)',
    'src/styles.css: @keyframes cy-mark-idle-flutter: translateX(0.7px)',
    'src/styles.css: @keyframes cy-mark-idle-misregister: translate(0.8px, -0.5px)',
    'src/styles.css: @keyframes cy-mark-misregister-b: translate(-1px, 1px)',
    'src/styles.css: @keyframes cy-mark-misregister: translate(1px, -1px)',
    'src/styles.css: @keyframes cy-mark-pop: scale(1.35)',
    'src/styles.css: @keyframes cy-mark-spark: scale(2.4)',
    'src/styles.css: @keyframes cy-marquee: translateX(calc(-100% - var(--marquee-gap, 3rem)))',
    'src/styles.css: @keyframes cy-parallax: translateY(calc(var(--parallax-depth, 0.3) * -60px))',
    'src/styles.css: @keyframes cy-parallax: translateY(calc(var(--parallax-depth, 0.3) * 60px))',
    'src/styles.css: @keyframes cy-refrain: translate(0, -50%)',
    'src/styles.css: @keyframes cy-refrain: translate(calc(-100cqw - 100%), -50%)',
    'src/styles.css: @keyframes cy-scroll-progress: scaleX(0)',
    'src/styles.css: @keyframes cy-think-pulse: scale(0.8)',
    'src/styles.css: @keyframes cy-trace: scaleY(0)',
  ];

  it('animated translate/scale distances reference --cy-motion', async () => {
    const { readdirSync } = await import('node:fs');
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? walk(`${dir}/${entry.name}`)
          : entry.name.endsWith('.variants.ts')
            ? [`${dir}/${entry.name}`]
            : [],
      );
    const sources = [...walk('src/components'), 'src/styles.css'];
    const findings = sources
      .flatMap((file) =>
        findUngatedMotionDistances(readFileSync(file, 'utf8')).map(
          ({ match }) => `${file}: ${match}`,
        ),
      )
      .sort();

    expect(
      findings,
      'gate new motion with --cy-motion or a reason-bearing cy-motion-gate exception',
    ).toEqual(BASELINE);
  });

  it('the motion detector catches every claimed form (checker self-test)', () => {
    const variants = [
      'data-[starting-style]:translate-y-2',
      'hover:scale-95',
      'translate-y-5 group-data-[entered=true]/reveal:translate-y-0',
      'data-[starting-style]:[transform:translateY(8px)]',
      'data-[dragging]:[scale:1.1]',
      'data-[swiping]:[translate:var(--swipe-x)_0]',
      'hover:scale-[var(--cy-motionless)]',
    ];
    for (const probe of variants) {
      expect(findUngatedMotionDistances(`const styles = '${probe}'`), `${probe}`).not.toEqual([]);
    }

    const keyframes = `
      @keyframes planted-motion-violation {
        from { transform: translateY(8px) scale(0.95); }
        to { translate: 1rem 0; scale: 1.1; }
      }
    `;
    expect(findUngatedMotionDistances(keyframes).map(({ match }) => match)).toEqual([
      '@keyframes planted-motion-violation: translateY(8px)',
      '@keyframes planted-motion-violation: scale(0.95)',
      '@keyframes planted-motion-violation: translate: 1rem 0',
      '@keyframes planted-motion-violation: scale: 1.1',
    ]);

    const clean = [
      'data-[starting-style]:translate-y-[calc(0.5rem*var(--cy-motion))]',
      'hover:scale-[calc(1-0.05*var(--cy-motion))]',
      'data-[ending-style]:translate-y-0 data-[ending-style]:scale-100',
      'data-[ending-style]:[translate:0_0]',
      'hover:[transform:translateY(calc(8px*var(--cy-motion)))]',
      '@keyframes gated { from { transform: translateY(calc(8px * var(--cy-motion))) scale(calc(1 - 0.05 * var(--cy-motion))); } }',
      '.not-a-keyframe { transform: translateY(8px) scale(0.95); }',
      '@keyframes semantic-position { /* cy-motion-gate: allow -- scroll position is data */ transform: translateX(20%); }',
      "// cy-motion-gate: allow -- direct manipulation follows the pointer\nconst drag = 'data-[dragging]:translate-x-4';",
    ];
    for (const probe of clean) {
      expect(findUngatedMotionDistances(probe), `${probe}`).toEqual([]);
    }
  });
});

describe('the raw token value gate', () => {
  it('component TSX uses semantic tokens instead of raw hex and px values', async () => {
    const { readdirSync } = await import('node:fs');
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? walk(`${dir}/${entry.name}`)
          : entry.name.endsWith('.tsx')
            ? [`${dir}/${entry.name}`]
            : [],
      );
    const offenders = walk('src/components').flatMap((file) =>
      findRawTokenValues(readFileSync(file, 'utf8')).map((value) => `${file}:${value}`),
    );
    expect(offenders, 'use a var(--cy-*)/token reference or document TODO(token)').toEqual([]);
  });

  it('catches every claimed raw hex and px form (checker self-test)', () => {
    const caught = [
      '#abc',
      '#abcdef',
      '#aabbccdd',
      '#ABCDEF',
      '1px',
      '1.5px',
      '.5px',
      'shadow-[0_1px_2px_var(--cy-line)]',
      '[-webkit-text-stroke:1.5px_var(--cy-line-strong)]',
      '// TODO(token): allow #abcdef — stale markers fail loudly',
      "const a = '#abc'; const b = '#abc';\n// TODO(token): allow #abc — exceptions are counted",
    ];
    for (const probe of caught) {
      expect(findRawTokenValues(probe)).not.toEqual([]);
    }
    const clean = [
      'bg-accent text-on-accent',
      'color: var(--cy-accent)',
      "const id = '#abcd';",
      "const id = '#abcde';",
      "const id = '#abcdef0';",
      '// a 44px target described in prose',
      '/* #abcdef is documentation, not a value */',
      "const fixture = '#abcdef';\n// TODO(token): allow #abcdef — fixture data has no semantic token",
    ];
    for (const probe of clean) {
      expect(findRawTokenValues(probe)).toEqual([]);
    }
  });
});

describe('generated facts stay true in canonical prose', () => {
  const WORDS: Record<number, string> = {
    15: 'fifteen',
    16: 'sixteen',
    17: 'seventeen',
    18: 'eighteen',
    19: 'nineteen',
    20: 'twenty',
    21: 'twenty-one',
    22: 'twenty-two',
    23: 'twenty-three',
    24: 'twenty-four',
    25: 'twenty-five',
  };

  it('public docs state the real theme count and internal skill prose stays current', () => {
    // Public documentation is mandatory in both canonical and exported trees.
    const readme = readFileSync('../../README.md', 'utf8');
    const count = readme.match(/\*\*Theme inventory:\*\* (\d+) complete themes\./);
    expect(count, 'README must carry the machine-checked theme claim').not.toBeNull();
    expect(Number(count?.[1])).toBe(themeIds.length);

    // Agent workflow payloads are intentionally absent from the public export.
    // Keep checking them when present; never make the public README optional.
    const skillPath = '../../.claude/skills/cypher/SKILL.md';
    if (!existsSync(skillPath)) return;
    const word = WORDS[themeIds.length];
    expect(word, `add ${themeIds.length} to the WORDS table`).toBeDefined();
    const skill = readFileSync(skillPath, 'utf8');
    expect(skill).toContain(`${word} complete themes`);
    expect(skill).toContain(`${word} themes`);
    expect(skill).toContain(`one of ${word} ids`);
    // Presence of the new fact is not enough — a partially-updated file
    // could still carry the old count elsewhere. Assert absence of every
    // OTHER count word in the counted phrasings.
    for (const [n, w] of Object.entries(WORDS)) {
      if (Number(n) === themeIds.length) continue;
      for (const phrase of [`${w} complete themes`, `${w} themes`, `one of ${w} ids`]) {
        expect(skill, `stale count: "${phrase}"`).not.toContain(phrase);
      }
    }
  });

  it('canonical docs state the component inventory exported by the public barrel', () => {
    const barrel = readFileSync('src/index.ts', 'utf8');
    const families = new Set<string>();
    const uiModules = new Set<string>();
    const exportFromPattern = /export\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;

    for (const match of barrel.matchAll(exportFromPattern)) {
      const clause = match[1]?.trim();
      const specifier = match[2];
      if (clause === undefined || specifier === undefined) continue;

      if (specifier === './diagrams') {
        families.add('diagrams');
        continue;
      }

      const componentPath = specifier.match(/^\.\/components\/([^/]+)(?:\/(.+))?$/);
      if (componentPath?.[1] === undefined) continue;
      families.add(componentPath[1]);

      const modulePath = componentPath[2];
      const exportsRuntimeValue =
        clause === '*' ||
        (!clause.startsWith('type ') &&
          clause
            .replace(/^\{/, '')
            .replace(/\}$/, '')
            .split(',')
            .some((entry) => !entry.trim().startsWith('type ')));
      if (
        componentPath[1] === 'ui' &&
        modulePath !== undefined &&
        !modulePath.endsWith('.variants') &&
        exportsRuntimeValue
      ) {
        uiModules.add(modulePath);
      }
    }

    const expectedFamilies = [...families].sort();
    const inventoryPattern =
      /\*\*Public component inventory:\*\* (\d+) `components\/ui` modules;\s+barrel families:\s+((?:`[^`]+`(?:,\s+)?)+)\./;

    // The public README is always required. Canonical-only context files are
    // additionally checked when present, but are omitted by the export policy.
    const docs = [
      '../../README.md',
      ...['../../CONTEXT.md', '../../CLAUDE.md'].filter((path) => existsSync(path)),
    ];
    for (const path of docs) {
      const doc = readFileSync(path, 'utf8');
      const inventory = doc.match(inventoryPattern);
      expect(inventory, `${path} must carry the machine-checked inventory claim`).not.toBeNull();
      if (inventory === null) throw new Error(`${path} is missing its component inventory`);

      const documentedCount = Number(inventory[1]);
      const documentedFamilies = [...(inventory[2]?.matchAll(/`([^`]+)`/g) ?? [])].map(
        (match) => match[1],
      );
      expect(documentedCount, `${path} has a stale components/ui count`).toBe(uiModules.size);
      expect(documentedFamilies, `${path} has stale barrel families`).toEqual(expectedFamilies);
    }
  });
});

describe('verify the verifier — the a11y suite itself', () => {
  it('the shared audit options exclude exactly the five documented rules, all hard-disabled', async () => {
    // Inspect the shared module directly: the old regex missed array-form
    // disables and entries with extra keys. Both audits use this one module.
    const { A11Y_AUDIT_OPTIONS, EXCLUDED_A11Y_RULES } = await import('../a11y-audit-options');
    expect(EXCLUDED_A11Y_RULES).toEqual(
      ['bypass', 'color-contrast', 'landmark-one-main', 'page-has-heading-one', 'region'].sort(),
    );
    for (const [rule, cfg] of Object.entries(A11Y_AUDIT_OPTIONS.rules)) {
      expect(cfg, `${rule}`).toEqual({ enabled: false });
    }
    for (const f of ['src/stories.a11y.test.tsx', 'src/red-state.a11y.test.tsx']) {
      expect(readFileSync(f, 'utf8'), `${f}`).toContain("from './a11y-audit-options'");
    }
  });
});
