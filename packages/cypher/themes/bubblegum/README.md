# Bubblegum — Candy Counter

**Physics:** a sweet shop at eye level — everything rounded, glossy, and one bounce from a giggle.
**Emotional target:** consumer-delight, Duolingo-adjacent joy. High energy, friendly, unserious about itself but serious about legibility. The bright, saturated half of the playful pair.

Built as a deliberate **departure** from the evidence-forward eight (core / architect / creation-engine / crt-rain / cypher / hermes / marble-circuit / teaching). Those are restrained workshops; this is a candy counter. It should read as a *different product*.

## "Round" is the thesis — shape + motion, not just color

The round feeling is delivered by tokens that already flow through the pipeline into components (no schema change needed — `src/styles.css` bridges `--cy-radius-*` onto Tailwind's `--radius-*` scale, and `--cy-ease*`/`--cy-dur*` onto the ease/duration utilities):

- **Radius** — `surface 26px`, `plate 18px`, `control 999px` (full pills), `focus 8px`. Cards pillow, buttons and inputs are lozenges, the focus ring is a fat rounded halo.
- **Motion** — springy **back-out** easing whose curve overshoots past 1 so things *boing* into place instead of gliding: `ease cubic-bezier(0.34, 1.56, 0.64, 1)`, `easeExpressive cubic-bezier(0.5, 1.8, 0.4, 1)`. Snappy durations (`durBase 300ms`).
- **Bounce** — `hoverLift -3px` (a bigger float than the evidence themes), `pressShift 2px`.
- **Chart bars** — `barRadius 999px`: fat pill bars, not rectangles.

## Exact palette

`CANVAS #fff2f5` (strawberry-milk) · `PAPER #fffafb` · `PRESSED #ffe0e9` · `INK #3d1b2b` (deep plum, AAA) · `ACCENT #d81b60` (raspberry) · `ACCENT.DEEP #a3134b` · `ACCENT.SOFT #ffd6e6` · `FLAG #d21f3c` · `AFFIRM #0a7a52`.
Chart flavors: `#e5187a` pink · `#ff7a1a` tangerine · `#2aa7ff` sky · `#12b886` mint · `#f5b400` lemon.

## The variation axes

1. **Palette** — saturated raspberry accent on a warm strawberry-milk canvas; a whole candy jar in the charts (pink → tangerine → sky → mint → lemon). Ink is a deep *plum*, not gray-black — warmth even in the type.
2. **Typography** — a rounded-sans system stack (`Baloo 2` / `Fredoka` / `Quicksand` preferred, degrading to `system-ui` — never a serif). Chunky display (`weight 800`), friendly readable body (`1.125rem / 1.7`).
3. **Shape/material** — big rounded surfaces + full-pill controls; **chunky friendly borders** (`hairline 1.5px`, `heavy 3px`) like a sticker outline.
4. **Shadow** — soft, rose-tinted, pillowy (`rgba(163,19,75,…)` at low alpha, wide blur) — candy gloss, not office drop-shadow.
5. **Texture** — pink **polka dots** on the canvas (`radial-gradient` dot grid, `22px` period).
6. **Motion metaphor** — a spring under every surface; back-out overshoot, snappy.
7. **Diagram grammar** — gumball map: fat pill stations, curved candy-lace paths, dot state pips.
8. **Chart treatment** — a candy jar: fat pill bars, direct labels, a fistful of bright flavors.
9. **Interaction** — generous and tappable (`targetMin 48px`), the biggest hover bounce in the set.
10. **Logo behavior** — the `?` bounces on a spring when idle: a bubble that won't sit still, big and round and magenta.

## Do / Don't

- **Do** keep the polka dots faint (`--cy-line-grid` at 6% pink) — texture, not confetti-storm; legibility first.
- **Do** let the accent carry white text only at fill weight (`on-accent / accent` clears AA at 4.79:1); use `accent.deep` for accent-colored *text* on paper.
- **Don't** darken the canvas to chase drama — the joy is in the light, high-key key.
- **Don't** add theme-switch bounce loops; the springy easing is for component interactions, not the `data-theme` swap (theme switch animates nothing).

## Contrast (WCAG 2.2, computed — pure-node checker, no browser)

Body ink is **AAA**; every functional text pair clears AA (≥4.5:1). Decorative faint ink and code comments sit at the ≥3 floor by design.

`ink.default / canvas` **13.86:1 (AAA)** · `ink.soft / canvas` 8.11:1 (AAA) · `ink.muted / canvas` 5.65:1 (AA) · `on-accent / accent` 4.79:1 (AA, button text) · `accent.deep / paper` 7.38:1 (AAA, link) · `flag / canvas` 4.82:1 (AA) · `affirm / canvas` 4.92:1 (AA) · `code.fg / code.bg` 13.29:1 (AAA); all syntax colors 4.6–5.8:1 (AA).

## Fonts — INTENDED UPGRADE

Ships on a **rounded-sans system stack** so nothing 404s tonight — only `Red Hat Mono` (code) is force-loaded; display/body prefer `Baloo 2`/`Fredoka`/`Quicksand` and degrade to `system-ui`. The intended upgrade is to **register a rounded display face** (Baloo 2 or Fredoka) in `apps/docs/.storybook/preview.ts` and the app's font loader, then add it to `typography.webFonts`. That is the one identity beat the shipped stand-in doesn't fully deliver where those faces aren't installed; radius, motion, and color carry "round" regardless.

## Living behavior (§Q + axis 11, ratified 2026-07-12)

**Living Mark:** **Candy gloss** *(flagship, implemented)* — hard specular that follows the pointer and wobbles jelly-like on hover; pops on press.

11. **Idle metaphor** — first sign: the gloss settles and candy colors soften like cooling taffy · full theatre: bubbles drift up through the page, the odd one popping · wake: every bubble pops at once, colors snap back glossy
