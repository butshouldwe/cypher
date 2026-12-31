---
slice: url-pill-corners
branch: fix/url-pill-corners
pr: 0
repository: butshouldwe/cypher
created: '2026-12-31'
kind: fix
files:
  - .changeset/url-pill-corners.md
  - apps/docs/src/guidance/UrlPill.mdx
  - packages/cypher/src/components/ui/url-pill.stories.tsx
  - packages/cypher/src/components/ui/url-pill.test.tsx
  - packages/cypher/src/components/ui/url-pill.tsx
  - packages/cypher/src/components/ui/url-pill.variants.ts
  - receipts/2026-12-31--url-pill-corners.md
  - receipts/evidence/url-pill-corners/after-1280.png
  - receipts/evidence/url-pill-corners/after-375.png
  - receipts/evidence/url-pill-corners/base.txt
  - receipts/evidence/url-pill-corners/before-after.png
  - receipts/evidence/url-pill-corners/desktop.png
  - receipts/evidence/url-pill-corners/head.txt
depends_on: []
supersedes: []
gate_config: []
control:
  run: "set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run url-pill 2>&1 | awk '/Tests  |AssertionError:/'"
  base: 00e8b530a579d28099dbea18ede8ba9ff2d42e30
  head: 68c5a183ff6c6bbfede52558b706f055fc6b1a03
  base_transcript: receipts/evidence/url-pill-corners/base.txt
  head_transcript: receipts/evidence/url-pill-corners/head.txt
probes:
  - name: url-pill-corners
    run: "set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run url-pill 2>&1 | awk '/Tests  |AssertionError:/'"
    transcript: receipts/evidence/url-pill-corners/head.txt
---

## Interpretation

In butshouldwe/cypher, a single-line UrlPill should keep the theme's shape.
A wrapped or expanded one should leave room for its text and both focus outlines.

## Decision

Cap the outer radius at half the 1.5rem control plus a 1px border. This keeps
smaller theme radii intact. Use the inside radius for the controls and as a
floor for horizontal padding. The button spans the whole link row, so the
centered ellipsis belongs to the whole site name and its divider meets two
straight edges. Opening the address squares off only the adjoining corners.
The full address gets its own divider and more vertical space.

Use a 2px inset outline rather than clipping the exterior ring. Use word break
elements after dots instead of inserting invisible characters. Keep the existing
break-anywhere fallback for parts wider than the available space.

## Invariants

- The four dots in the test host offer breaks without changing its text or the link name.
  probe: `set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run url-pill 2>&1 | awk '/Tests  |AssertionError:/'`
  red: `pnpm -C packages/cypher test url-pill` expect: "AssertionError: expected [] to deeply equal"

The red run used the new test against the base component. The base transcript
replays it with the test file copied into a disposable base snapshot and the
same installed Vitest binary as the head. Both transcripts omit startup noise.

## Verification

The first push check rejected a control revision that preceded the screenshots.
The same probe at 68c5a183, including the images, gave a byte-identical transcript.
The implementation is unchanged from 55e9e353. Results for that implementation:

- `receipts/evidence/url-pill-corners/base.txt` shows the missing breaks and 22 passes.
- `receipts/evidence/url-pill-corners/head.txt` shows all 23 tests passing.
- `pnpm -C apps/docs test:stories url-pill.stories.tsx` passed six stories with
  zero violations in six axe audits.
- `pnpm install --frozen-lockfile`, `pnpm lint` and `pnpm format:check` passed.
  Lint reported zero new errors and six warnings in the delta.
- `pnpm typecheck` and `pnpm publish:check` passed eight tasks each.
- `pnpm test` passed ten tasks, including 4,171 package tests.
- `pnpm -C packages/cypher size` measured 185.01 kB for the UI entry (limit 216 kB).

[Phone comparison](evidence/url-pill-corners/before-after.png) ·
[Desktop comparison](evidence/url-pill-corners/desktop.png)

The same Wrapping story ran against both implementations. At 375 px, the
first line now ends after the dot before collections. At 1280 px it ends
after the next dot. The desktop sheet crops unused canvas. Both sheets keep
2× device pixels. See the PR for the clean-head visual check.

[Open at 375](evidence/url-pill-corners/after-375.png) ·
[Open at 1280](evidence/url-pill-corners/after-1280.png)

Rows show the seven 999px themes in generated order, then the Storybook default
and the square theme. Columns use light and dark browser preferences. A theme's
fixed palette can look the same in both. In Chromium and WebKit, Tab reached the
wrapped link then the button, Space opened it and Enter closed it. Neither the
page nor the wrapped link overflowed horizontally. Targets measured at least
24 by 24 CSS pixels. Chromium clipboard reads matched the host and full address.

A separate Chromium pass at 375 px checked the Wrapping story in 25 themes.
Axe reported no violations. The lowest contrast of ink and soft ink against
paper and pressed surfaces was 6.18:1. Forced colors were inspected separately.

## Accepted risks

An individual part can still break within a word on a very narrow surface.
The existing compact target minimum is not a 44px touch target.

## Confidence

The screenshots cover keyboard focus, hover, press and expansion with reduced
motion. Browser checks do not replace physical device or screen reader testing.

## Reviewer Guidance

Open Navigation → UrlPill → Wrapping at 375 px. Tab between the second link
and its button before and after opening it. Check the divider, lower corners
and line breaks, then compare the bare site in Sources.
