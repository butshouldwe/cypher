# Deco Pixel Engine: Gilded Machine

**Physics:** a machine hall of gilded circuitry: every pixel placed like an inlay.
**Emotional target:** the glamour of machinery. A 1929 cinema lobby wired like a 2026 terminal: precision that feels celebratory, ornament that is load-bearing. Never kitsch: the frames are jigs, not doilies.

**Theme Frontier wave 1** *(tier: experimental)*, overnight 2026-07-12, roster row 1, family: pixel × deco.

## Plate provenance
- `vibe-checks/2026-07-05-batch-07-high-variance-website-themes/09-deco-pixel-engine.png` (the reference build, TOKEN PALETTE panel is the hex source: IVORY `#F5F2E9`, BRASS `#D4AF37`, TEAL `#00F0D1`, CORAL `#FF5C4D`, LAPIS `#2453FF`, CHARCOAL base)
- Benched siblings: `art-deco-filigree` (batch-06/06: family overlap resolved in this theme's favor)

## The 11 variation axes
1. **Palette:** warm charcoal ground, ivory ink, brass accent; teal is the signal voice, coral strictly alarm, lapis reserved for code/functions. Gold hairlines everywhere lines go.
2. **Typography:** pixel-deco display: wide-tracked mono headline voice (Red Hat Mono 700, 0.12em) against a **serif body** (Literata): the deco luxury inside the machine. Mono labels at 0.22em tracking, marquee-style.
3. **Layout:** symmetric machine-hall composition: framed panels, centered apparatus, 1400px stage.
4. **Diagram grammar:** gilded circuit: deco-framed nodes with stepped-corner brass borders, orthogonal gold traces, marquee-bulb state dots.
5. **Component material:** double-frame deco: 0px plates ringed by a 1px brass line in the shadow stack; hard pixel edges; glow reserved for focus and marquee moments.
6. **Motion metaphor:** marquee chase: light runs the filigree bulb by bulb; nothing eases, everything steps (180ms base).
7. **Interaction density:** dense-ornamental; `hoverLift 0` (inlays don't float: they light up instead via brass-line intensify).
8. **Chart treatment:** brass bars, teal signal traces, hard edges, `barRadius 0`; series teal → brass → coral → lapis → ivory-muted.
9. **Logo behavior:** marquee chase on the `?`: bulbs run the stroke; the dot is the last bulb, always lit. Stays serif against the pixel field.
10. **Transition physics:** Core→Deco-Pixel: the workshop's pencil lines re-draw themselves as brass inlay; type quantizes to the pixel grid while the body settles into serif; state dots become marquee bulbs lighting in sequence.
11. **Idle metaphor:** first sign: pixels at the margins twitch; the marquee slows to a heartbeat chase · full theatre: **the de-rez:** chrome dissolves to drifting pixel dust (the reality-stone effect), content veiled last, never fully gone · wake: dust reassembles in reverse *(flagship: implemented tonight in `idle/theatres`)*

## Living behavior (§Q + axis 11)
**Living Mark:** **Marquee chase** *(implemented with this wave)*, bulbs run the stroke; the dot is the last bulb, always lit.

## Do / Don't
- **Do** keep ornament structural: every deco frame corresponds to a real panel boundary; every trace carries a real relationship.
- **Do** hold the teal/coral discipline: teal for signal/health, coral only when something is wrong.
- **Don't** let gold become yellow: `#d4af37` and up (`#e6c968` for hover), never saturated.
- **Don't** round anything except the focus ring's optical correction (2px). Pixels are the material.

## Open questions
- The wordmark deserves a true bitmap-deco display face (Departure Mono class): Red Hat Mono at 0.12em tracking is the shipped stand-in.
- Marquee chase on diagram edges (`animation: flow`) vs static gold: perf-check on dense diagrams before promoting.
