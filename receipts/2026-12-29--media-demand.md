---
slice: media-demand
branch: fix/media-demand
pr: 0
repository: butshouldwe/cypher
created: '2026-12-29'
kind: fix
control:
  base: 74e3d0c39ec3838636718cf11d7b4f387fde1253
  head: 8a704cffefb06c4e994e4fa1f184f357263580ce
  run: "set -o pipefail; pnpm -C packages/cypher test audio-player.test lightbox.test masonry.test --maxWorkers=2 --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'"
  base_transcript: receipts/evidence/media-demand/base.txt
  head_transcript: receipts/evidence/media-demand/head.txt
files:
  - .changeset/media-demand.md
  - packages/cypher/src/components/media/lightbox.test.tsx
  - packages/cypher/src/components/media/lightbox.tsx
  - packages/cypher/src/components/media/lightbox.variants.ts
  - packages/cypher/src/components/media/masonry.test.tsx
  - packages/cypher/src/components/media/masonry.tsx
  - packages/cypher/src/components/stretch/audio-player.test.tsx
  - packages/cypher/src/components/stretch/audio-player.tsx
  - receipts/2026-12-29--media-demand.md
  - receipts/evidence/media-demand/base.txt
  - receipts/evidence/media-demand/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: media-demand
    run: "set -o pipefail; pnpm -C packages/cypher test audio-player.test lightbox.test masonry.test --maxWorkers=2 --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'"
    transcript: receipts/evidence/media-demand/head.txt
---

## Interpretation

Mounting an idle audio player fetched the complete waveform source. Opening a large
gallery requested every image. Masonry forced a grid layout between consecutive item
measurements.

## Decision

Start waveform decoding once on first play for each source and close the context on
completion or cleanup. Defer offscreen thumbnails with native image loading. Keep the
active one eager and the whole strip reachable. Batch grid reads before writes and
track actual item elements instead of React child identity.

## Invariants

The seek control and media callbacks work without a waveform. Playback resumes
without a second waveform request. All filmstrip buttons remain in the tab order and
grid items stay in DOM order.

- probe: `pnpm -C packages/cypher test audio-player.test lightbox.test masonry.test`

## Verification

In Chromium at 800 pixels, a 160044-byte WAV with preload none cost 160044 waveform
bytes on mount before and zero after. First play still requested the file. Opening
item zero of 100 unique images without thumbs requested 100 distinct URLs before and
26 after. With 40 fixed-height items, the layout count dropped from 42 to 2 and all
40 spans remained. Ten unchanged renders rebuilt the resize observer ten times before
and zero after.

- `receipts/evidence/media-demand/base.txt` records the failing tests on the base
  with only the new test files overlaid.
- `receipts/evidence/media-demand/head.txt` records the same tests after the fix.

## Accepted risks

The browser chooses the lazy loading distance. The waveform now appears on play, not
mount. Playback can still require a full decode. The audio test now starts playback
before asserting abort and close because idle sources must not allocate contexts.

## Confidence

The browser run counts waveform fetch bodies separately from the audio element. The
layout count includes mounting and a final forced read. The unit tests assert
ordering and lifecycle, not a browser-specific threshold.

## Reviewer Guidance

Try pausing and resuming, then switching sources. Scroll to the end of a large
filmstrip and check thumbnail focus. Replace a child inside an existing masonry
wrapper.
