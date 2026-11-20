# CRT Rain — Phosphor Terminal

**Physics:** the interface resolves out of phosphor rain, scanline by scanline.
**Emotional target:** late-night focus. Nostalgia without sentimentality. Low-resolution *discipline*, not arcade cosplay — the constraint stays premium and usable.

**Tier-2 wildcard #3.** Built for the Cypher variant / component-token preview / theme-transition-demo surfaces (per finalist-wildcards brief): proof that a low-resolution constraint can remain premium and usable.

## Source concept art
- `brand-kit/reference-images/high-variance/03-crt-rain-synthwave-neo-pixel.png` (the reference build — its TOKEN PALETTE panel is the source of truth for the hexes)
- `vibe-checks/2026-07-05-batch-07-high-variance-website-themes/03-crt-rain-synthwave-neo-pixel.png`
- `candidates/04-synthwave-pixel/`

## Exact palette (from the board's TOKEN PALETTE panel)
`BASE #0B0F14` · `TEXT #A6B0C0` · `ACCENT #FF3EA5` (magenta) · `SIGNAL #00B5FF` (cyan) · `CAUTION #FF8800` · `GOOD #00FF9D` · `BAD #FF375F` · `MUTED #2A313C`. Magenta is the functional accent; cyan leads the data/chart voice — a synthwave duotone.

## The 10 variation axes
1. **Palette** — near-black `#0b0f14`, hot-magenta accent, phosphor-cyan signal, amber/green/red state colors. Duotone glow.
2. **Typography** — *mono-forward*: display, headline, and body are all Red Hat Mono (a CRT is monospaced). The only theme with a mono body. Logo stays serif (the one serif glyph in a pixel field).
3. **Layout** — dense terminal readouts, monospace tables, grid-locked.
4. **Diagram grammar** — pixel schematic: hard-rect nodes, orthogonal stepped traces, phosphor state dots (`node.shape: pixel-rect`, `edge.style: stepped`).
5. **Component material** — hard pixel edges: near-zero radii (`plate 0px`, `surface/control 2px`), flat cards with a drop, neon glow reserved for focus.
6. **Motion metaphor** — signal quantizes: snap to the raster, no smooth curves. Fast and short (`durBase 160ms`, sharp `ease`).
7. **Interaction density** — dense; `hoverLift 0` (pixels don't float).
8. **Chart treatment** — phosphor bars and signal traces, hard edges (`barRadius 0`), no gradients; series lead cyan → magenta → green → amber → gray.
9. **Logo behavior** — the `?` blinks like a terminal cursor; phosphor pulse on activity; stays serif (stable anchor).
10. **Transition physics** — Core→CRT-Rain: the interface reconstructs through scanlines; smooth diagrams quantize into pixel paths; state colors become phosphor / cyan / magenta / amber.

## Do / Don't
- **Do** keep the scanline texture subtle (`--cy-line-grid` at 5% over a 3px period) — legibility first.
- **Do** lean on the magenta/cyan duotone; let amber/green/red stay strictly semantic (caution/good/bad).
- **Don't** add CRT bloom/wobble/chromatic-aberration motion loops — that breaks the "discipline, not cosplay" thesis and trips the theme-switch-animates-nothing rule.
- **Don't** use magenta or cyan for long body text; body is the phosphor gray `#a6b0c0`.

## Contrast (WCAG 2.2, computed)
ink.default / canvas **8.78:1 (AAA)** · ink.soft / canvas 6.43:1 (AA) · ink.muted / canvas 5.15:1 (AA) · accent / canvas 5.93:1 (AA) · on-accent / accent 5.97:1 (AA).

## Fonts — INTENDED UPGRADE
Ships on Red Hat Mono (mono body/display) + Literata (logo anchor) so nothing 404s tonight. The intended display upgrade is a **bitmap / pixel face** (e.g. Departure Mono, or a 5×7 pixel wordmark) for the hero lockup — that is the one thing the shipped mono stand-in doesn't fully deliver. Swap requires registering the face in `apps/docs/.storybook/preview.ts` and the app's font loader, then pointing `typography.families.display` at it.

## Living behavior (§Q + axis 11, ratified 2026-07-12)

**Living Mark:** **Phosphor bloom** *(flagship, implemented)* — burns one stop brighter than the field; an occasional scanline pass; rare seeded glitch jitter; at idle it rains inside the glyph.

11. **Idle metaphor** — first sign: phosphor flicker deepens, scanlines slow · full theatre: screensaver rain floods the viewport; a static burn-in ghost of the page develops · wake: degauss wobble *(flagship — implementation rides B1)*
