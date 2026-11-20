# Marble Circuit — Neoclassical Cybercore

**Physics:** ancient order wired from within — marble panels, chrome frames, lapis circuitry.
**Emotional target:** clean futurism with mythic intelligence. Classical cues that feel modern and functional — a temple that is also a live system. Strong Hermes adjacency.

**Tier-2 wildcard #6.** Built for the Hermes-extension / architecture-essay / agent-routing-map surfaces (per finalist-wildcards brief): proof that classical cues can feel modern and functional.

## Source concept art
- `brand-kit/reference-images/high-variance/01-marble-circuit-neoclassical-cybercore.png` (the reference build — its THEME TOKENS row is the source of truth for the hexes)
- `vibe-checks/2026-07-05-batch-07-high-variance-website-themes/01-marble-circuit-neoclassical-cybercore.png`
- `candidates/03-neoclassical-cybercore/`

## Exact palette (from the board's THEME TOKENS row)
`LAPIS #1E3ABA` (accent) · `MARBLE #F6F6F4` (paper) · `CHROME #C7CCD4` (lines/frames) · `OBSIDIAN #080D10` (ink) · `ACID CYAN #00F5E0` (live signal).

**Acid cyan is quarantined.** Cyan on marble is ~1.3:1 — unreadable. It lives ONLY in the board-accurate **dark terminal (code surface)**, where it pops at ~13:1, and in large live-signal fills/indicators. It is never body text and never a light-surface chart fill. This keeps the WCAG-AA floor honest while staying true to the board (whose "ASK THE MODEL" console is a black inset in the stone).

## The 10 variation axes
1. **Palette** — cool veined marble (`#ececea`/`#f6f6f4`), deep-lapis accent (`#1e3aba`), chrome frames (`#c7ccd4`), obsidian ink (`#080d10`). Cool/classical vs Core's warm paper.
2. **Typography** — inscriptional serif display (uppercase + `0.18em`-tracked mono labels); the console is a dark obsidian inset in the stone.
3. **Layout** — monumental and symmetrical: wide gutters, framed panels, temple/pediment composition (`pageInline` up to 80px).
4. **Diagram grammar** — classical circuit: beveled medallion nodes, orthogonal chrome traces, lapis edges, temple-framed canvas.
5. **Component material** — cut marble with a chrome bevel: small precise radii (3–4px), substantial chrome frames (`border.strong 2px`, `heavy 3px`).
6. **Motion metaphor** — measured and ceremonial: stone settles (`durSlow 640ms`), the circuit lights instantly.
7. **Interaction density** — measured; framed targets; panels lift slightly (`hoverLift -1px`).
8. **Chart treatment** — engraved meters: lapis fills, chrome axes, bronze/laurel/crimson series, no gradients.
9. **Logo behavior** — the `b?` medallion sits in the pediment, engraved in marble, lit by lapis; stays serif (stable anchor).
10. **Transition physics** — Core→Marble-Circuit: paper hardens into marble; chrome frames snap around panels; lapis circuitry lights along the diagram edges; the `?` is inlaid into the pediment medallion.

## Do / Don't
- **Do** frame content in chrome-edged marble panels; use uppercase inscriptional headings sparingly for weight.
- **Do** reserve acid cyan for the dark console and large live indicators only.
- **Don't** put cyan (or any light hue) on marble as text or small marks — it fails contrast.
- **Don't** overuse gilt/ornament; the authority here is *structural* (marble + chrome), not decorative.

## Contrast (WCAG 2.2, computed)
ink.default / canvas **16.51:1 (AAA)** · ink.soft / canvas 10.02:1 (AAA) · ink.muted / canvas 5.72:1 (AA) · accent / canvas 7.49:1 (AAA) · on-accent / accent 8.19:1 (AAA). (Code-surface acid-cyan `#00f5e0` on `#0d1117` ≈ 13:1.)

## Fonts — INTENDED UPGRADE
Ships on Literata (serif display/body) + Red Hat Mono (labels) so nothing 404s tonight. The intended display upgrade is an **inscriptional / Trajan-class face** (e.g. Cinzel) for the monumental wordmark and section heads; Literata uppercase + positive tracking is the shipped stand-in. Swap requires registering the face in `apps/docs/.storybook/preview.ts` and the app's font loader, then pointing `typography.families.display` at it.

## Living behavior (§Q + axis 11, ratified 2026-07-12)

**Living Mark:** **Gilded inlay** *(spec)* — pointer-angle specular catch on a chiseled gold vein; the dot is a polished bearing.

11. **Idle metaphor** — first sign: the gilded vein's specular dims to museum lighting · full theatre: night at the gallery — one slow light sweep crosses the marble, bearings glint in turn · wake: house lights up
