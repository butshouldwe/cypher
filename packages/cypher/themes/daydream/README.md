# Daydream — Cloud Nine

**Physics:** a nap in a hammock at golden hour — lavender air, everything soft-edged and drifting up.
**Emotional target:** calm-playful. Gentle, airy, unhurried — the delight of a well-made consumer app in its quietest moment. The soft, pastel half of the playful pair.

The companion to **Bubblegum**: same round *mechanism*, opposite *temperature*. Where Bubblegum boings, Daydream floats. Both are deliberate departures from the evidence-forward eight — they should read as a *different product*.

## "Round" is the thesis — shape + motion, not just color

Delivered through the same tokens the pipeline already routes to components (`src/styles.css` bridges `--cy-radius-*` onto Tailwind's `--radius-*`, and `--cy-ease*`/`--cy-dur*` onto ease/duration utilities — no schema change needed):

- **Radius** — the softest in the system: `surface 30px`, `plate 22px`, `control 999px` (full pills), `focus 10px`. Cards are pillows; the focus ring is a wide, gentle halo.
- **Motion** — a **floaty overshoot** that settles like a balloon let go: `ease cubic-bezier(0.34, 1.4, 0.5, 1)` (gentler overshoot than Bubblegum), `easeExpressive cubic-bezier(0.4, 1.5, 0.45, 1)`. Dreamier, slower durations (`durBase 380ms`, `durSlow 760ms`).
- **Drift** — `hoverLift -2px`, `pressShift 1px` — a soft rise, not a bounce.
- **Chart bars** — `barRadius 999px`: rounded pillow bars.

## Exact palette

`CANVAS #f5f4fc` (lavender-mist) · `PAPER #fbfaff` · `PRESSED #e9e6f8` · `INK #2c2a48` (deep indigo, AAA) · `ACCENT #6b4be8` (periwinkle-violet) · `ACCENT.DEEP #4f34b8` · `ACCENT.SOFT #e6ddff` · `FLAG #c92a51` · `AFFIRM #0c7d6a` (teal-mint).
Chart pastels: `#6b4be8` violet · `#3f9bff` sky · `#19b39a` mint · `#e06aa8` rose · `#f2a35e` peach.

## The variation axes

1. **Palette** — periwinkle-violet accent on a lavender-mist canvas, teal-mint affirmation, a calm pastel spread in the charts. Ink is a deep *indigo*, not gray-black.
2. **Typography** — a lighter rounded-sans system stack (`Quicksand` / `Comfortaa` / `Nunito` preferred, degrading to `system-ui` — never a serif). Airy display (`weight 600`), generous body leading (`1.1rem / 1.75`).
3. **Shape/material** — the biggest radii in the set with **soft borders** (`hairline 1px`, `heavy 2px`) — pillows, not stickers.
4. **Shadow** — feather-soft, violet-tinted, very diffuse (`rgba(79,52,184,…)` at low alpha, wide blur).
5. **Texture** — a faint **violet dot haze** on the canvas (`radial-gradient` dot grid, `26px` period, 5% alpha) — barely there.
6. **Motion metaphor** — a balloon let go: soft overshoot, then rest. Slower and floatier than Bubblegum.
7. **Diagram grammar** — cloud map: rounded pillow stations, soft curved threads, gentle dot pips.
8. **Chart treatment** — soft-serve: rounded pillow bars in a calm pastel spread, labeled in place.
9. **Interaction** — airy (`targetMin 48px`) with breathing room; a gentle rise on hover.
10. **Logo behavior** — the `?` drifts up and settles like a balloon: a gentle float on idle, soft violet, italic.

## Do / Don't

- **Do** keep the dot haze near-invisible (`--cy-line-grid` at 5% violet) — atmosphere, not pattern.
- **Do** use `accent.deep` for violet *text* on paper (8.04:1 AAA); the bright accent is for fills.
- **Don't** over-saturate — the whole point is the low-key pastel calm; pushing chroma turns it into Bubblegum.
- **Don't** attach the float easing to the `data-theme` swap; it's for component interactions (theme switch animates nothing).

## Contrast (WCAG 2.2, computed — pure-node checker, no browser)

Body ink is **AAA**; every functional text pair clears AA (≥4.5:1). Decorative faint ink and code comments sit at the ≥3 floor by design.

`ink.default / canvas` **12.55:1 (AAA)** · `ink.soft / canvas` 7.67:1 (AAA) · `ink.muted / canvas` 4.86:1 (AA) · `on-accent / accent` 5.33:1 (AA, button text) · `accent.deep / paper` 8.04:1 (AAA, link) · `flag / canvas` 4.89:1 (AA) · `affirm / canvas` 4.63:1 (AA) · `code.fg / code.bg` 11.87:1 (AAA); all syntax colors 4.8–5.3:1 (AA).

## Fonts — INTENDED UPGRADE

Ships on a **rounded-sans system stack** so nothing 404s tonight — only `Red Hat Mono` (code) is force-loaded; display/body prefer `Quicksand`/`Comfortaa`/`Nunito` and degrade to `system-ui`. The intended upgrade is to **register a soft rounded face** (Quicksand or Comfortaa) in `apps/docs/.storybook/preview.ts` and the app's font loader, then add it to `typography.webFonts`. Radius, motion, and color carry "round" wherever those faces aren't installed.

## Living behavior (§Q + axis 11, ratified 2026-07-12)

**Living Mark:** **Cloud iridescence** *(spec)* — mother-of-pearl drift through the stroke; the whole mark floats ±2px, slowly.

11. **Idle metaphor** — first sign: clouds drift 1% slower; the page exhales · full theatre: the page literally dreams — soft-focus float, clouds crossing *in front*, colors pastel-shift · wake: a gentle inhale, focus snaps *(flagship — implementation rides B3)*
