---
name: Cypher — Battle Ledger
description: Battle Ledger — a scored bout under stage light. Near-black stage, warm ivory ink, one disciplined teal; mono-forward, hard-offset, diagram-native reasoning for a skeptical learning lab.
colors:
  canvas: "#101013"
  paper: "#17171c"
  paper-raised: "#1d1d23"
  paper-pressed: "#0a0a0d"
  ink: "#f0efe8"
  ink-soft: "#cfcec5"
  ink-muted: "#a3a299"
  ink-faint: "#8f8e83"
  line: "rgba(240, 239, 232, 0.16)"
  line-strong: "rgba(240, 239, 232, 0.36)"
  accent: "#4dd6c6"
  accent-deep: "#7fe6da"
  accent-soft: "rgba(77, 214, 198, 0.15)"
  on-accent: "#0a1512"
  flag-red: "#e57265"
  affirm-green: "#5fc492"
  proposed: "#e0b25c"
  code-bg: "#0c0c10"
typography:
  display:
    fontFamily: "'Red Hat Mono', 'RHM Fallback', 'Courier New', monospace"
    fontSize: "clamp(2rem, 10.5cqi, 4.6rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "'Red Hat Mono', 'RHM Fallback', 'Courier New', monospace"
    fontSize: "clamp(1.4rem, 3vw, 2.1rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0"
  title:
    fontFamily: "'Red Hat Mono', 'RHM Fallback', 'Courier New', monospace"
    fontSize: "1.15rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0.01em"
  body:
    fontFamily: "Literata, 'Literata Fallback', Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
  compact:
    fontFamily: "Literata, 'Literata Fallback', Georgia, serif"
    fontSize: "0.90625rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Red Hat Mono', 'RHM Fallback', 'Courier New', monospace"
    fontSize: "0.66rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0.14em"
  annotation:
    fontFamily: "'Red Hat Mono', 'RHM Fallback', 'Courier New', monospace"
    fontSize: "0.72rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  focus: "2px"
  plate: "2px"
  surface: "4px"
  control: "4px"
spacing:
  stack-tight: "8px"
  stack: "14px"
  stack-loose: "24px"
  gutter: "clamp(20px, 4.5vw, 64px)"
  section: "clamp(44px, 6.5vw, 80px)"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-deep}"
    textColor: "{colors.on-accent}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  ledger-card:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "24px 28px"
    shadow: "3px 3px 0 rgba(0,0,0,0.5)"
  code-plate:
    backgroundColor: "{colors.code-bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "16px 20px"
---

# Design System: Cypher — Battle Ledger

> Theme note: Cypher is theme-divergent by design (five product pillars, wildcard packages; see `CYPHER-THEMES-BRIEF.md`). This document captures the **cypher / Battle Ledger** theme — the signal/instrument pillar — as the canonical look for design generation. Semantic tokens resolve via `data-theme="cypher"` on `:root`; every value here is the Cypher resolution of a slot other themes re-resolve. Per-theme resolutions live in `packages/cypher/themes/<id>/tokens.json` (the base spine is `core` / Evidence Workshop; nine siblings re-resolve every slot).

## 1. Overview

**Creative North Star: "The Battle Ledger"**

A scored bout under stage light. Every surface behaves like the scoreboard of a rigorous eval room: agents earn autonomy in clean reps, claims resolve into token bars and eval meters, roster status is dotted and dated, and the question mark — the sacrosanct end of the `butshouldwe?` mark — is a beat that lands on activity. The feeling is disciplined competition: craft under pressure, kept legible. Near-black stage, warm ivory ink, one teal that means *signal*. Editorial scoreboard, not console sci-fi.

The system explicitly rejects generic AI-hype aesthetics (purple gradients, glassmorphism, hero metrics), marketing urgency, and — the specific trap for a dark mono theme — **neon console cosplay**: this is a printed ledger under stage light, not a HUD. If a surface reads as a terminal screensaver rather than a scored page, it has failed this system (the `CYPHER-DS-AUDIT` guardrail).

**Key Characteristics:**
- Near-black stage (`#101013`) under a faint 30px ledger-rules grid (ink at 4.5%)
- Mono-forward: Red Hat Mono is the instrument voice and leads display; Literata serif is reserved for prose
- One accent; disciplined teal does signal, focus, active, and the question mark — never neon, never sprawling
- Diagram-native scoreboard grammar: token bars, segmented eval meters, sharp-rect nodes, roster status dots
- Hard, printed material — sharp edges, brutalist hard-offset shadows, tabular numerals; runtime state as `--live-*` custom properties, motion quiet and reduced-motion-gated

## 2. Colors

An ink-on-stage monochrome with a single teal signal; state colors appear only when a state is genuinely reported.

### Primary
- **Accent Teal** (#4dd6c6): the color of signal, focus, selected intent, active meters, and the question mark. Buttons, links, edge flows, the `?`. Brightens to **Accent Deep** (#7fe6da) on hover/press. **Accent Soft** (rgba 15%) is its selection/soft-fill tint. On accent, text is near-black **On-Accent** (#0a1512). Keep it disciplined — one teal, never a second hue, never neon glow.

### Neutral
- **Canvas** (#101013): the stage — near-black stock carrying the ledger-rules grid.
- **Paper** (#17171c) / **Paper Raised** (#1d1d23): card and plate surfaces; raised is the brightest sheet in the stack. **Paper Pressed** (#0a0a0d) for pressed/recessed states; **Code Bg** (#0c0c10) for code plates.
- **Ink** (#f0efe8): headlines and primary text — warm ivory, not clinical white. **Ink Soft** (#cfcec5) body prose; **Ink Muted** (#a3a299) supporting text; **Ink Faint** (#8f8e83) the quietest legal text — the floor, not a whisper.
- **Line** (rgba 16%) / **Line Strong** (rgba 36%): translucent hairlines and dividers — structure is drawn in light, not cast.

### Tertiary
- **Flag Red** (#e57265): red flags only — contradictions, failures, the "no"/rejected path, error states. Never decoration, never a second accent.
- **Affirm Green** (#5fc492): confirmed/accepted states. **Proposed** (#e0b25c): the amber "under review" status. Their rarity is deliberate; status color reports, it doesn't decorate.

### Named Rules
**The One Accent Rule.** Teal is the only active color. Warnings, AI surfaces, and new features do not get their own hue; they get apparatus (labels, flags, meters) in the existing palette.
**The Printed, Not Glowing Rule.** Color arrives as ink on stage: flat fills, hairlines, washes. No gradients-as-decoration, no neon glow, no translucency-as-material — the one exception is the disciplined focus glow.

## 3. Typography

**Display / Instrument Font:** Red Hat Mono (variable 300–700, true italic; fallback: metric-tuned Courier New). The instrument leads — mono carries display, headlines, labels, meta, data, and code. This is the theme's defining move.
**Prose Font:** Literata (variable, optical-size axis; fallback: metric-tuned Georgia) — reserved for running argument at a comfortable measure; the calm counterweight to the mono readouts. The italic serif `?` is the brand's most recognizable glyph and stays serif even here.

**Character:** The mono does the work — high-contrast display cuts at hero scale, sturdy field labels, tabular data — while the serif is reserved for the paragraphs where the argument actually gets made. Mono is never technical costume; every mono string is a label, measurement, readout, or code.

### Hierarchy
- **Display** (600 mono, clamp(2rem–4.6rem) via container-query units, 1.02, −0.01em): the lockup and hero questions.
- **Headline** (600 mono, clamp(1.4rem–2.1rem), 1.1): section headings; often ends with an accent period or italic accent `?`.
- **Title** (600 mono, 1.15rem, +0.01em): card titles and h2s.
- **Body** (400 serif, 1.0625rem, 1.65): prose at a 68ch measure (60–75ch band).
- **Compact** (400 serif, 0.90625rem, 1.5): dense prose in captions and list rows.
- **Label** (500 mono, 0.66rem, +0.14em, uppercase): field labels, meta, readouts — "TOKENS", "LATENCY", "FIG. 01".
- **Annotation** (400 mono, 0.72rem): the instrument's hand in margins and plates.

### Named Rules
**The Question Mark Rule.** The `?` is part of the wordmark, never an add-on badge. It takes teal and italic-serif and stays that way even in this mono theme (a stable anchor); the wordmark stays ink and lowercase. The standalone `?` may serve as anchor, loader, progress fill, send mark, watermark, or a beat that pulses on activity.
**The Working Apparatus Rule.** Mono never appears as decoration; every mono string has a job — label, measurement, readout, or code.

## 4. Elevation

Depth is drawn first, cast second — but this theme casts hard: brutalist hard-offset shadows, a single crisp black block behind the surface, no blur. Surfaces read as cards racked on the stage (canvas → paper → paper-raised), and the ledger grid showing through keeps everything sitting on the scoring table.

### Shadow Vocabulary
- **Card / rest** (`3px 3px 0 rgba(0,0,0,0.5)`): plates, ledger cards, code blocks — one hard offset, no blur.
- **Raised / hover** (`5px 5px 0 rgba(0,0,0,0.55)`): a deeper offset; press-shift 1px, never a scale.
- **Overlay / popover / toast** deepen the same hard offset (`8px 8px 0`, `6px 6px 0`, `10px 10px 0`).
- **Focus ring**: a two-layer teal ring plus a soft outer glow (`0 0 0 2px canvas, 0 0 0 4.5px accent, 0 0 16px 4px accent@38%`) — the one sanctioned glow.

### Named Rules
**The Hard Offset Rule.** Shadows are a single crisp block, never a soft plural drop. If a blurred shadow looks acceptable, the surface probably wanted a hairline border instead.

## 5. Components

### Buttons
- **Shape:** sharp 4px radius (never pill), 44px min height, mono label
- **Primary:** teal fill, near-black text (#0a1512), brightens to #7fe6da on hover; 1px press-shift (no hover-lift)
- **Secondary:** transparent with line-strong border; border brightens and fill rises to paper-raised on hover
- **Focus:** the two-layer ring + soft glow token on all interactive elements — never `outline: none` bare

### Cards / Containers (Ledger Cards & Plates)
- **Corner Style:** 4px surfaces, 2px inner plates — hard, not rounded
- **Background:** paper-raised on canvas; 1px translucent line border always; hard-offset shadow
- **Interaction:** press-shift on click, not scale; density is data-first and tabular
- **Signature:** cards may carry a content-tinted top rule fed by prop-for-that `img-color` extraction

### Inputs / Fields
- **Style:** printed borders on paper-raised — never filled gray SaaS fields; sharp 4px
- **Focus:** the focus-ring token; validation states drive from prop-for-that `field` properties (`--live-valid`, `--live-dirty`) in CSS

### Navigation
- Sticky, solid canvas with a bottom hairline (no glass blur); mono uppercase links that turn teal on hover; the nav `?` fills with accent as scroll progress via native scroll timeline, falling back to solid accent.

### Scoreboard Diagrams (signature)
Sharp-rect nodes on paper-raised with mono labels; grammar: token bars, segmented eval meters, variant brackets, roster **status dots** (accepted / proposed / superseded / rejected), YES/NO edge labels (accent/flag), solid teal edges that flow. Charts are eval scorecards — segmented meters, hard edges, tabular numerals, 1px bar radius. Edges draw in on viewport entry; plates tilt subtly to `pointer-local`; every distance multiplies by `--cy-motion`.

### The Living Question Mark (signature)
Hero: spring entrance, idle breath, pointer lean. Nav: scroll-progress ink fill. A beat that pulses on activity. States: ghost watermark in empty states, flag-red in error apparatus, plate signature in a hairline circle. Stays italic-serif teal throughout.

## 6. Do's and Don'ts

### Do:
- **Do** resolve every visual value through `--cy-*` semantic tokens; components never carry raw hex/px. Theme divergence depends on it.
- **Do** let the mono lead — display, labels, data, readouts — and keep the serif for prose only.
- **Do** keep material hard: sharp 4px/2px edges, single hard-offset shadows, tabular numerals, press-shift not lift.
- **Do** gate motion through `--cy-motion`; land everything on the beat — ~190ms on `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Do** give every element a plausible job (label, measurement, readout, apparatus) — "evidence over vibes" applies to pixels too.
- **Do** keep prose at 60–75ch, AA contrast minimum (AAA where feasible), 44px targets, visible focus rings.

### Don't:
- **Don't** slip into neon console sci-fi — glowing terminals, scanline cosplay, fake typing. This is a scored ledger under stage light, per the DS-audit guardrail.
- **Don't** round the corners or soften the shadows into a SaaS card; no pills, no blurred drops.
- **Don't** let serif lead — the instrument voice (mono) is the display; serif is reserved for the argument.
- **Don't** introduce a second active color; flag red, affirm green, and amber proposed report states, never decorate. Never let the teal glow or sprawl.
- **Don't** ship generic AI-hype aesthetics (purple gradients, glassmorphism, hero-metric templates, floating blobs).
- **Don't** let the wordmark wrap, recolor (beyond the `?`), gain symbols, or lose its question mark. It survives every theme or the theme is wrong.
