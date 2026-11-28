/*
 * Cypher tokens → Hermes dashboard themes, built against the REAL schema
 * (reverse-engineered from the shipped gruvbox-dark.yaml). The earlier
 * version guessed the schema and the light themes rendered light-on-light —
 * because nothing overrode the shell's default `text-white` / `bg-black`
 * Tailwind classes. This version emits the full `customCSS` override block
 * that forces text/background against those classes, per light/dark, plus
 * legibility defaults (17px base, sized sidebar, heading hierarchy).
 *
 * Run: node scripts/emit-dashboard-themes.mjs
 * Install: cp themes/dashboard/*.yaml ~/.hermes/dashboard-themes/
 */
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canonicalColor,
  hexToRgb,
  opaqueRgb,
  rgbToHex,
  validateEmitterInputs,
  writeGenerated,
  yamlString,
} from './lib/theme-emitter-output.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ids = ['core', 'cypher', 'architect', 'hermes', 'teaching'];
await validateEmitterInputs(root);
await mkdir(join(root, 'themes/dashboard'), { recursive: true });

const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400..700;1,7..72,400..600&family=Red+Hat+Mono:wght@400..700&display=swap';

const lum = (h) => {
  const [r, g, b] = hexToRgb(h);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
const rgba = (h, a) => {
  const [r, g, b] = hexToRgb(h);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};
const toHslTriplet = (rgb) => {
  const [r, g, b] = rgb.map((v) => v / 255);
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  const l = (max + min) / 2;
  let hue = 0;
  let s = 0;
  if (d > Number.EPSILON) {
    // Keep the denominator away from cancellation near black and white.
    const denominator = l <= 0.5 ? max + min : 1 - max + (1 - min);
    s = d / denominator;
    if (max === r) hue = ((g - b) / d) % 6;
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  if (!Number.isFinite(hue) || !Number.isFinite(s) || !Number.isFinite(l))
    throw new Error('Non-finite dashboard border HSL');
  return `${Math.round(hue)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

for (const id of ids) {
  const t = JSON.parse(await readFile(join(root, 'themes', id, 'tokens.json'), 'utf8'));
  const c = t.color;
  const isDark = lum(c.surface.canvas) < 128;

  // Light themes glare when surfaces are near-white. Tone them down a notch
  // (warm + dimmer, capped below pure white) — easier on the eyes, and the
  // dark ink actually gains contrast. Dark themes pass through unchanged.
  const soften = (hex) => {
    if (isDark) return hex;
    return rgbToHex(hexToRgb(hex).map((v) => Math.min(238, Math.round(v * 0.94))));
  };

  const bg = soften(c.surface.canvas);
  const surface = soften(c.surface.paper);
  const card = soften(c.surface.paperRaised); // capped below pure white by soften()
  const fg = c.ink.default; // main text — dark on light themes, light on dark
  const fgMuted = c.ink.muted;
  const border = canonicalColor(c.line.default);
  const primary = c.accent.default;
  const primaryFg = c.accent.on;
  const success = c.state.affirm;
  const warning = c.status.proposed;
  const destructive = c.state.flag;
  // links: on dark themes the accent already pops; on light themes use the deep accent for contrast
  const link = isDark ? primary : c.accent.deep;

  // Keep the family names quoted in CSS; yamlString escapes them for YAML.
  const sans = '"Literata", "Literata Fallback", Georgia, serif';
  const mono = '"Red Hat Mono", "RHM Fallback", ui-monospace, "Courier New", monospace';

  const label = `Cypher · ${t.name.replace(/^butshouldwe\s*/i, '')}`;
  const yaml = `name: ${yamlString(`cypher-${id}`)}
label: ${yamlString(label)}
description: ${yamlString(`${t.physics} — ${isDark ? 'dark' : 'light'}.`)}

palette:
  background:
    hex: ${yamlString(bg)}
    alpha: 1.0
  midground:
    hex: ${yamlString(fg)}
    alpha: 1.0
  foreground:
    hex: ${yamlString(primary)}
    alpha: 0.0
  warmGlow: ${yamlString(rgba(fg, 0.05))}
  noiseOpacity: 0

typography:
  fontSans: ${yamlString(sans)}
  fontMono: ${yamlString(mono)}
  fontDisplay: ${yamlString(sans)}
  fontUrl: ${yamlString(FONT_URL)}
  baseSize: "17px"
  lineHeight: "1.55"
  letterSpacing: "0"

layout:
  radius: "0.5rem"
  density: comfortable

assets:
  bg: "none"

colorOverrides:
  card: ${yamlString(card)}
  cardForeground: ${yamlString(fg)}
  popover: ${yamlString(surface)}
  popoverForeground: ${yamlString(fg)}
  primary: ${yamlString(primary)}
  primaryForeground: ${yamlString(primaryFg)}
  secondary: ${yamlString(surface)}
  secondaryForeground: ${yamlString(fg)}
  muted: ${yamlString(surface)}
  mutedForeground: ${yamlString(fgMuted)}
  accent: ${yamlString(surface)}
  accentForeground: ${yamlString(primary)}
  destructive: ${yamlString(destructive)}
  destructiveForeground: ${yamlString(primaryFg)}
  success: ${yamlString(success)}
  warning: ${yamlString(warning)}
  border: ${yamlString(border)}
  input: ${yamlString(border)}
  ring: ${yamlString(primary)}

componentStyles:
  card:
    background: ${yamlString(card)}
    boxShadow: ${yamlString(`0 1px 2px ${rgba(isDark ? '#000000' : '#1c1a15', isDark ? 0.3 : 0.05)}, 0 4px 12px ${rgba(isDark ? '#000000' : '#1c1a15', isDark ? 0.35 : 0.07)}`)}
  header:
    background: ${yamlString(bg)}
    borderBottom: ${yamlString(`1px solid ${border}`)}
  backdrop:
    background: ${yamlString(bg)}
    fillerOpacity: "0"
    fillerBlendMode: "normal"
    backgroundSize: "auto"
    backgroundPosition: "center"

customCSS: |
  /* Canvas + core design-system vars. */
  :root {
    --background: ${bg} !important;
    --background-base: ${bg} !important;
    --midground: ${fg} !important;
    --midground-base: ${fg} !important;
    --foreground: ${fg} !important;
    --foreground-base: ${fg} !important;
    --color-foreground: ${fg} !important;
    --color-card: ${card} !important;
    --color-card-foreground: ${fg} !important;
    --color-popover: ${surface} !important;
    --color-popover-foreground: ${fg} !important;
    --color-primary: ${primary} !important;
    --color-primary-foreground: ${primaryFg} !important;
    --color-secondary: ${surface} !important;
    --color-secondary-foreground: ${fg} !important;
    --color-muted: ${surface} !important;
    --color-muted-foreground: ${fgMuted} !important;
    --color-accent: ${surface} !important;
    --color-accent-foreground: ${primary} !important;
    --color-destructive: ${destructive} !important;
    --color-ring: ${primary} !important;
    --warm-glow: ${rgba(fg, 0.05)} !important;
    --noise-opacity-mul: 0 !important;
    --theme-asset-bg: none !important;
    --component-backdrop-filler-opacity: 0 !important;
    --component-backdrop-filler-blend-mode: normal !important;
    --border: ${toHslTriplet(opaqueRgb(border, c.surface.canvas))} !important;
  }

  .border-border { border-color: ${border} !important; }

  /* Root canvas + default text color. */
  html, body, #root, #root > div {
    background: ${bg} !important;
    background-color: ${bg} !important;
    background-image: none !important;
    color: ${fg} !important;
  }
  #root > div.bg-black,
  #root > div[class*="bg-black"] {
    background: ${bg} !important;
    background-color: ${bg} !important;
    color: ${fg} !important;
  }

  /* Kill branded backdrop / filler layers. */
  body::before, body::after, #root::before, #root::after {
    background: none !important; background-image: none !important; box-shadow: none !important;
  }
  .pointer-events-none.fixed.inset-0[aria-hidden="true"] {
    display: none !important; opacity: 0 !important; background: none !important;
  }
  .theme-default-filler, img.theme-default-filler {
    display: none !important; opacity: 0 !important; visibility: hidden !important;
  }

  /* Fonts: Cypher mono for code, Literata for the rest. */
  code, kbd, pre, samp, .font-mono, .font-mono-ui, .xterm, .xterm * {
    font-family: ${mono} !important;
  }

  /* THE FIX: the shell paints a lot of text with text-white / text-background.
     On a ${isDark ? 'dark' : 'LIGHT'} canvas that must resolve to the theme's
     ${isDark ? 'light' : 'dark'} ink, or it is ${isDark ? 'fine' : 'invisible (light-on-light)'}. */
  h1, h2, h3, h4, h5, h6, label, p, li, dt, dd, th, td,
  [class~="text-white"]:not(.xterm):not(.xterm *),
  [class*="text-white/"]:not(.xterm):not(.xterm *),
  [class~="text-background"]:not(.xterm):not(.xterm *),
  [class*="text-background/"]:not(.xterm):not(.xterm *),
  [class~="text-foreground"], [class~="text-neutral-900"], [class~="text-zinc-900"] {
    color: ${fg} !important;
  }
  [class~="text-muted-foreground"], [class*="text-muted-foreground/"],
  [class~="text-neutral-500"], [class~="text-neutral-400"],
  [class~="text-zinc-500"], [class~="text-zinc-400"],
  [class~="text-gray-500"], [class~="text-slate-500"] {
    color: ${fgMuted} !important;
  }
  svg[class~="text-white"], [class~="text-white"] svg, [class*="text-white/"] svg {
    color: ${fgMuted} !important; fill: currentColor !important; stroke: currentColor !important;
  }

  /* Primary/accent surfaces carry on-accent text. */
  [class~="bg-primary"], [class~="bg-blue-500"], [class~="bg-blue-600"], [class~="bg-blue-700"] {
    background-color: ${primary} !important; color: ${primaryFg} !important;
  }
  [class~="bg-primary"] *, [class~="bg-blue-600"] * {
    color: ${primaryFg} !important; fill: ${primaryFg} !important; stroke: ${primaryFg} !important;
  }

  /* Links + headings. */
  a { color: ${link} !important; }
  h1 { font-size: 1.5rem !important; font-weight: 700 !important; }
  h2 { font-size: 1.2rem !important; font-weight: 700 !important; }
  h3 { font-weight: 600 !important; }

  /* Active controls -> primary reverse-video. */
  button[aria-current="page"], button[aria-selected="true"], button[aria-pressed="true"],
  button[data-state="active"], button[data-active="true"],
  [role="button"][aria-current="page"], [role="button"][data-state="active"] {
    background: ${primary} !important; background-color: ${primary} !important;
    background-image: none !important; color: ${primaryFg} !important; border-color: ${primary} !important;
  }
  button[aria-current="page"] *, button[data-state="active"] *,
  [role="button"][aria-current="page"] * {
    color: ${primaryFg} !important; fill: ${primaryFg} !important; stroke: ${primaryFg} !important;
  }

  /* Sidebar: chrome tint, legible sizing, primary active row. */
  #app-sidebar {
    background: ${card} !important; background-color: ${card} !important;
    border-right: 1px solid ${border} !important;
  }
  #app-sidebar nav a, #app-sidebar nav a[class*="opacity-"] {
    opacity: 1 !important; color: ${fg} !important; font-weight: 500 !important;
    border-radius: 0.5rem !important; margin: 0.1rem 0.5rem !important;
    padding-top: 0.6rem !important; padding-bottom: 0.6rem !important;
  }
  #app-sidebar nav a svg, #app-sidebar nav a span { color: inherit !important; }
  #app-sidebar nav a[aria-current="page"] {
    background: ${primary} !important; color: ${primaryFg} !important; opacity: 1 !important;
  }
  #app-sidebar nav a[aria-current="page"] svg, #app-sidebar nav a[aria-current="page"] span {
    color: ${primaryFg} !important;
  }
  #app-sidebar nav a, #app-sidebar nav a span,
  #app-sidebar li [role="button"], #app-sidebar li button, #app-sidebar li button span {
    font-size: 0.98rem !important; line-height: 1.35 !important;
  }
  #app-sidebar nav svg, #app-sidebar li svg { width: 1rem !important; height: 1rem !important; }
  #app-sidebar [id="hermes-sidebar-plugin-nav-heading"],
  #app-sidebar > div > span, #app-sidebar [class*="text-[0.6rem]"] {
    font-size: 0.82rem !important; line-height: 1.25 !important; color: ${fgMuted} !important;
  }

  /* Kanban: wrap instead of horizontal scroll. */
  .hermes-kanban-columns {
    display: flex !important; flex-wrap: wrap !important; align-items: stretch !important;
    overflow-x: visible !important; gap: 0.75rem !important;
  }
  .hermes-kanban-column { flex: 1 1 280px !important; min-width: 260px !important; max-width: 420px !important; max-height: none !important; }
  @media (max-width: 720px) { .hermes-kanban-column { flex-basis: 100% !important; max-width: none !important; } }
`;
  await writeGenerated(join(root, 'themes/dashboard', `${id}.yaml`), yaml);
  console.log(`emitted dashboard/${id}.yaml  (${isDark ? 'dark' : 'light'})`);
}
