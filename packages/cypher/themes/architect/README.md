# Architect — Signal Hierarchy

**Physics:** live traces on the operations room's glass.
**Emotional target:** technical without being cold; dense without being noisy. Every hue earns its place. Backstage skeleton, topology, live traces, dashboards.

**Tier-1 pillar #4.** Source concept: `brand-kit/reference-images/website-concepts/05-architect-signal-hierarchy.png`.

## The 10 variation axes
1. **Palette** — cool graphite (`#15181e`), warm-neutral ink (`#e9e7de`), periwinkle accent (`#86a8ff`) with restrained semantic hues.
2. **Typography** — mono display (Red Hat Mono) + serif body (Literata); instrument labels over prose.
3. **Layout** — dense inspector rails and timelines in the margins; tabular data.
4. **Diagram grammar** — topology: nodes as status dots, edges as dashed traces, margins as inspectors and timelines (`node.shape: chamfered`, `edge.style: dashed`).
5. **Component material** — chamfered panels; medium radii (`surface 6px`); deep ambient shadows.
6. **Motion metaphor** — instruments respond: snap, settle, report (`durBase 220ms`).
7. **Interaction density** — dense; inspector rails; `hoverLift 0`.
8. **Chart treatment** — live traces and semantic-status meters; every hue earns its place.
9. **Logo behavior** — reads as an instrument label; the `?` stays the scroll-progress fill.
10. **Transition physics** — Core→Architect: diagram annotations compress into metrics; nodes become topology; margins become inspectors and timelines.

## Do / Don't
- **Do** keep the palette restrained and let status color mean something.
- **Don't** add decorative hue — noise is the failure mode here.

*Contract note (2026-07-11): README added by Writer-Themes; no token values changed. (Absorbed from the ADR viewer's hand-synced CSS; full Architect package lands in a later phase.)*

## Living behavior (§Q + axis 11, ratified 2026-07-12)

**Living Mark:** **Trace-route** *(spec)* — the stroke lights segment-by-segment with scroll; the dot is a status LED wired to real page state.

11. **Idle metaphor** — first sign: the status LED slows to a standby blink · full theatre: blueprint mode — dimension callouts and construction lines ghost in over the layout · wake: callouts retract, LED back to steady
