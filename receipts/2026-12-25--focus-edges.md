---
slice: focus-edges
branch: fix/focus-edges
pr: 0
repository: butshouldwe/cypher
created: '2026-12-25'
kind: fix
control:
  base: 9df70d79e3d12ee41abbca7eaebdf66a2cfd18bc
  head: f0337c480e366c08072625b86408c57048932a2e
  run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q f0337c480e36 -- apps/docs/focus-edges.mjs apps/docs/state-marks.mjs apps/docs/story-setup.mjs packages/cypher/src/components/media/lightbox-v2.stories.tsx && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories ui/dialog.stories media/lightbox-v2.stories 2>&1 | awk ''/^   ×|^AssertionError|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
  base_transcript: receipts/evidence/focus-edges/base.txt
  head_transcript: receipts/evidence/focus-edges/head.txt
files:
  - .changeset/filmstrip-focus.md
  - .changeset/focus-edges.md
  - apps/docs/focus-edges.mjs
  - apps/docs/state-marks.mjs
  - apps/docs/story-setup.mjs
  - packages/argus/src/parts/filmstrip.tsx
  - packages/cypher/src/components/media/lightbox-v2.stories.tsx
  - packages/cypher/src/components/media/lightbox-v2.variants.ts
  - packages/cypher/src/components/ui/dialog.variants.ts
  - packages/cypher/src/styles.css
  - receipts/2026-12-25--focus-edges.md
  - receipts/evidence/focus-edges/base.txt
  - receipts/evidence/focus-edges/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: focus-edges
    run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q f0337c480e36 -- apps/docs/focus-edges.mjs apps/docs/state-marks.mjs apps/docs/story-setup.mjs packages/cypher/src/components/media/lightbox-v2.stories.tsx && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories ui/dialog.stories media/lightbox-v2.stories 2>&1 | awk ''/^   ×|^AssertionError|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
    transcript: receipts/evidence/focus-edges/head.txt
---

## Interpretation

Keyboard users need the whole solid focus ring as they move within a dialog
or a LightboxV2 strip. The scrolling box clipped the ring even when the
computed shadow or outline was correct. This also affects AlertDialog through
its shared body style. The older Lightbox is separate. Base: `main` with #104.

## Decision

Borrow six pixels from the space around the dialog body, then return them
as padding inside the scroll box. Scroll padding reserves that clearance
when focus moves. The header, fields and footer keep their positions.

For the strip, draw the theme ring over the image, six pixels inside the
border's inner edge. Use the inset system outline with a contrasting Canvas
edge in forced colors. Raise a focused paging button above the track because
the gap is only four pixels. Keeping the track dimensions unchanged preserves
paging, scroll targets and window calculations.

In a 64-item strip, ArrowRight also lost focus on the sixth thumbnail. React
replaced a whole group when its first index changed. Argus now keys the
mounted cells directly, so a moving window keeps the selected button alive.
CSS alone cannot preserve focus on a removed node.

Keeping focus was not enough. With reduced motion, End could scroll before
frame 64 mounted. Chromium then snapped to a nearby frame. Argus now applies
that jump once the new window mounts, before paint. Initial positioning and
smooth scrolling keep their original timing. Snapping stays on for browsing.

## Invariants

- Tab reaches a field with room on all four edges and a thumbnail whose four
  edges visibly change. End from the middle and Home back keep the selected
  thumbnail focused and completely within the horizontal track.
  probe: `NO_COLOR=1 pnpm -C apps/docs test:stories ui/dialog.stories media/lightbox-v2.stories`

## Verification

- `apps/docs/focus-edges.mjs`: ran the same check and Windowed story with
  both implementations, building Argus first. The base failed four stories:
  zero field clearance, missing thumbnail edges on both axes and the last
  frame’s right edge 445 pixels beyond the track. The fix passed all 17
  stories, with no axe violations reported.
  Both transcripts are filtered to failed stories, assertion errors, totals
  and axe lines.
- `docs/VISUAL-CHECK.md`: the local check, run against the base commit,
  compared 570 pictures with no changed pixels.
- `packages/argus/src/parts/filmstrip.tsx`: the pixel counts and sweeps below
  were taken on `main` with #99 plus the forced-colors change. No Argus,
  dialog or LightboxV2 source has changed on `main` since.
- `.github/workflows/quality.yml` already runs `pnpm -C apps/docs test:stories`.
  Its setup loads the checks. The thumbnail comparison uses rendered pixels,
  not the existence of a shadow. The field check measures actual clearance.
- `packages/cypher/src/components/ui/dialog.variants.ts`: in Chromium at
  900 × 800, the default field went from 12/9/1245/0 to 140/144/1276/1276
  changed pixels (left/right/top/bottom). With light forced colors it went
  from 7/5/832/0 to 94/96/851/851. Counts use a 3:1 change within six pixels
  of a control edge, comparing keyboard focus with blur.
- `packages/cypher/src/components/media/lightbox-v2.variants.ts`: the first
  thumbnail in Deep Linked and Filmstrip Side now shows all four sides:
  128/129/200/199 in ordinary colors, 86/42/133/66 in light forced colors
  and 105/99/147/144 in dark forced colors. Image colors affect these counts.

- Keyboard and layout checks in the bubblegum theme covered 156 cases.
  At 390 and 900 pixels, 3,456 focus stops included fields in both dialogs
  (md, lg and full), every thumbnail in 3-, 15- and 64-item strips on each
  edge, and both paging buttons on overflowing strips. Tab and Shift+Tab
  traversed 18 fields; arrows visited the thumbnails. That matrix only tried
  End immediately after Home, missing jumps from the middle. The
  minimum field clearance was six pixels. The 24 fitting strips had no paging
  buttons and all 48 overflowing strips had both. No dialog scrolled sideways,
  including at 320 pixels. The 60 ordinary-color layouts matched the base for
  control positions and sizes, dialog bounds and strip scroll dimensions.

- `packages/argus/src/parts/filmstrip.tsx`: the stable-key change alone left
  45 of 80 pixels hidden after End from frame 31 at 390 pixels and 30 hidden
  from frame 51 at 900. Both now show all 80. In Chromium with reduced motion
  and bubblegum, all 64 starting frames at both widths opened fully visible,
  including the last frame. All 126 jumps from earlier frames to the last
  and 128 returns to the first kept focus and the whole thumbnail in view.
  Wheel and drag still snapped without changing selection. WebKit also
  passed the two previously clipped jumps and the return trips.

## Accepted risks

- In a 900-pixel-wide strip, pressing End within 100 ms of a wheel turn can
  leave the last thumbnail out of view, though it keeps focus. It is in view
  when End comes 400 ms after the wheel. The old code lost focus after every
  wheel turn tried.
- Forced colors were emulated in Chromium, not run on Windows. Soft glow
  outside the solid ring can still be cropped. A focused thumbnail covers a
  narrow band of the image rather than painting over its neighbours.
- The virtual focus fix requires the Argus patch. The workspace links Argus
  locally; the release must update Cypher's exact dependency accordingly.

## Confidence

The failing and passing runs cover the original clipping on both axes and
focus during virtualization. The new check measures the settled rectangle,
not just the focus target. These checks do not certify every contrast theme,
custom descendant overflow container or image background.

## Reviewer Guidance

Tab to Source URL in With Form. With reduced motion on, open frame 31 in
Windowed at 390 pixels. Tab into the strip, press End and check the right
edge of frame 64. Press Home and check the left edge of frame 1, then arrow
through frame 6. Repeat at 900 pixels from frame 51 and with forced colors.
