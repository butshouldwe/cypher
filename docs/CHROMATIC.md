# Chromatic Playbook — Visual Testing, Headless Error-Fetch, and the Flaky-Test Patterns to Audit

**What this is.** A field report from wiring Chromatic into the Cypher design system (pnpm monorepo, Storybook 10, Base UI). It covers the setup that works, a **headless way to read build failures without the Chromatic UI**, the exact **flaky-test patterns** that only surface in a real browser (directly applicable to auditing FeltUI and any other Chromatic project), and the **hard limits** of what the project token can and can't fetch.

**Audience.** Anyone auditing a Chromatic integration that feels unstable. If your interaction tests are flaky, jump to [The three flaky-test patterns](#the-three-flaky-test-patterns) and [Audit checklist](#audit-checklist).

---

## TL;DR

- **The MAJOR unlock:** `--junit-report` writes a machine-readable report of every story's interaction test. Parse it and you get *which stories broke and why*, in CI or locally, **no UI**. Script: [`scripts/chromatic-errors.mjs`](../scripts/chromatic-errors.mjs).
- **Chromatic runs your play functions in a real browser** — usually the *first* place they run one. So it catches three whole classes of test bug that jsdom/vitest never do: **portaled DOM, ambiguous queries, and animation timing.** These are the flakiness. They are deterministic bugs, not "Chromatic being flaky."
- **Build results (change/error counts, which stories, build URL)** are available headlessly via the **GitHub Action's outputs**. The **raw diff images are not** available via the project token (it returns `app: null` outside a publish session) — that needs a Chromatic *personal access token*.

---

## Snapshot policy

- **Default to one captured kitchen-sink story per family.** Add static specimens to
  the family's `Snapshot` under `Visual Regression`, using `PropMatrix` to keep the
  variants labelled. Keep component stories available for documentation and interaction
  tests; set `chromatic.disableSnapshot: true` on any individual capture the matrix replaces.
- **Keep theme coverage in the same capture.** Include the component's theme sweep as
  a row alongside its variant/state row. A toolbar theme is not a substitute for rendering
  the existing theme panels. Use the original Storybook args and decorators rather than
  duplicating fixtures. Don't opt the individual `Themes` story in again.
- **Keep a standalone capture only when the family matrix cannot show the state faithfully.**
  Examples: viewport-dependent shells or lightboxes, large maps and workflows, and a
  dedicated contrast regression such as the warning badge on all three standard surfaces.
  An animated or portaled demo can stay an interaction story; capture a static surface
  in the family matrix where possible.

Before pushing, use the local Storybook MCP to preview each affected matrix. Open the
returned previews at phone and desktop widths; check that every specimen is visible
at the capture width and that existing theme rows still render. At the default 1200px
capture width, check the uncropped height against Chromatic's
[25 million image-pixel limit](https://www.chromatic.com/docs/modes/viewports/#are-there-any-constraints-on-the-viewport-size-that-i-can-choose)
at 2× device pixel ratio. If a family exceeds the limit, split it by specimen or by
non-overlapping theme ranges rather than cropping any coverage. Count enabled stories
from the built `apps/docs/storybook-static/index.json` and the stories' **effective**
`chromatic` parameters (after meta/story overrides), not from story names or string
occurrences. Exclude docs entries and stories with `disableSnapshot` or `disable` set
to `true`. This is the full-build story count before browser, viewport or mode
multipliers; it does not require publishing a build to Chromatic.

---

## The setup that works (pnpm monorepo)

Storybook lives in `apps/docs`. The gotcha: `chromaui/action` auto-detects the package manager, and **gets it wrong in a pnpm workspace** (no lockfile in the subdir). The fix is to **build Storybook yourself and hand Chromatic the built dir** — the action then never installs or builds, so it can't guess wrong.

```yaml
# .github/workflows/chromatic.yml
- run: pnpm install --frozen-lockfile
- run: pnpm --filter @cypher/docs build          # → apps/docs/storybook-static
- uses: chromaui/action@latest
  with:
    projectToken: ${{ secrets.CHROMATIC_PROJECT_TOKEN }}
    storybookBuildDir: apps/docs/storybook-static  # skip the action's install+build
    exitZeroOnChanges: true    # PR reports changes; you accept them in Chromatic
    autoAcceptChanges: main    # main is the baseline — its changes auto-accept
    junitReport: true          # ← the unlock
```

Other essentials:
- **`fetch-depth: 0`** on checkout — Chromatic needs full git history to find the baseline. Without it, every build looks like "all new."
- **Token is a CI secret** (`CHROMATIC_PROJECT_TOKEN`), never committed. (Unlike a publishable app key, this is genuinely secret — it can publish to your project.)
- **`concurrency` + `cancel-in-progress`** so PR pushes don't queue stale builds.

---

## The MAJOR unlock: read failures without the UI

Chromatic executes each story's **play function** (interaction test) in a real browser. With `--junit-report` (or the action's `junitReport: true`) it emits a standard JUnit XML: one `<testcase>` per story, with `<failure>`/`<error>` and the message. That is the whole game — it's machine-readable and it contains the actual reason.

```bash
# local
pnpm --filter @cypher/docs chromatic         # writes chromatic-report.xml
pnpm --filter @cypher/docs chromatic:errors  # prints failing stories + why

# CI: the workflow uploads `chromatic-junit-report` as an artifact even on
# failure — download it and run the same parser.
node scripts/chromatic-errors.mjs path/to/report.xml
```

Sample output — this is exactly how the three bugs below were found, without ever opening Chromatic:

```
✖ 1 failing story:
  Overlays.Dialog :: Opens And Closes
    Snapshot is broken due to an error in your Storybook
```

The parser is ~40 lines of regex over the XML ([`scripts/chromatic-errors.mjs`](../scripts/chromatic-errors.mjs)) — portable to any repo with a Chromatic JUnit report.

---

## The three flaky-test patterns

These are why "Chromatic tests are unstable." None of them are Chromatic's fault — they're play-function bugs that **only fail in a real browser**, so they pass locally (jsdom) and fail in CI, which reads as flakiness. All three showed up in this repo; all three are one-line fixes.

### 1. Portaled DOM — query the document, not the canvas
Overlays (dialogs, listboxes, popovers, tooltips, menus, selects) render in a **portal at `<body>`**, outside Storybook's `canvasElement`. `within(canvasElement).findByRole('option')` can't see them.

```diff
- await expect(await canvas.findByRole('option', { name: 'writing-shape' }))
+ await expect(await screen.findByRole('option', { name: 'writing-shape' }))   // screen = document.body
```
Rule: the **trigger** is in the canvas; the **popup** is in `screen`/`document.body`.

### 2. Ambiguous queries — regex that matches more than you think
`getByLabelText(/email/i)` matched both the "Email" field **and** a switch whose label was "**Email** me price-drop alerts." Fails with "found multiple elements." Real browsers compute accessible names more fully than jsdom, so the ambiguity only bites in Chromatic.

```diff
- const email = canvas.getByLabelText(/email/i)
+ const email = canvas.getByPlaceholderText('you@example.com')  // unique, unambiguous
```
Rule: prefer **unique, specific** queries (placeholder, exact label, role+exact name) over broad regexes.

### 3. Animation timing — wait for removal, don't assert it
Asserting an element is gone **immediately** after a close click fails, because the close is **animated** and the node lingers in the DOM during the exit transition. This is the single biggest source of *intermittent* failures — it passes or fails on timing, so the failing set shifts between runs.

```diff
  await userEvent.click(closeButton)
- await expect(body.queryByRole('dialog')).not.toBeInTheDocument()
+ await waitFor(() => expect(body.queryByRole('dialog')).not.toBeInTheDocument())
```
Rule: any assertion about something **disappearing** after an interaction must be wrapped in `waitFor` (or `waitForElementToBeRemoved`). Same for anything *appearing* — use `findBy*`, never `getBy*`, right after an interaction.

---

## Non-deterministic snapshots (the *other* instability)

The three patterns above are play-function *failures* (broken). The second family is a snapshot that flags as **changed every build even though nothing changed** — the classic "flaky visual test." Root cause is always the same: the pixels aren't deterministic at capture time.

- **Canvas / WebGL driven by `requestAnimationFrame` — the big one.** Chromatic **pauses CSS animations** at capture but **cannot pause a JS rAF loop**, so a canvas animating via `requestAnimationFrame` shows a different frame every build. There's no stable frame to diff. (This is exactly what flagged in our own `Expressive/Felt UI :: Canvas` — a rAF sine wave.)
  - Fix — live demo, not a regression target: `parameters: { chromatic: { disable: true } }`.
  - Fix — you want a regression check: render a **fixed frame** under Chromatic (respect `prefers-reduced-motion`, which Chromatic can force, and draw frame 0 once — no rAF).
- **CSS animations/transitions** are usually fine (Chromatic freezes them). If one still flaps: `parameters: { chromatic: { pauseAnimationAtEnd: true } }`.
- **Randomness / time** — `Math.random()`, `Date.now()`, `new Date()` in render: seed the RNG and freeze the clock in the story.
- **Counters / typewriters that *settle*** (count up, then stop): snapshot after they finish with `parameters: { chromatic: { delay: 800 } }`; exclude if they never settle.

The tell: flagged **changed** (not **broken**) on a build where you touched nothing near it. **JS/canvas animation is the usual culprit — CSS animation rarely is, because Chromatic pauses it.**

## Audit checklist

Run these greps against any Chromatic project's stories (this is how to audit FeltUI):

```bash
# 1. Immediate disappearance assertions (flaky — pattern #3) — should be wrapped in waitFor
grep -rn "not\.toBeInTheDocument" --include="*.stories.*" | grep -v waitFor

# 2. canvasElement querying portaled roles (pattern #1) — should use screen/body
grep -rn "within(canvasElement)" --include="*.stories.*" | grep -E "option|dialog|menu|listbox|tooltip|menuitem"

# 3. getBy* immediately after an interaction (pattern #3) — should be findBy*
#    (review click/type/tab followed by getByRole/getByText on the next line)

# 4. Broad regex queries (pattern #2) — /word/i that could match multiple labels
grep -rn "getBy\(LabelText\|Text\|Role\)(/.*/i" --include="*.stories.*"

# 5. Non-deterministic canvas/rAF (flags "changed" every build) — needs
#    chromatic.disable or a frozen frame. Cross-check hits against a
#    `parameters: { chromatic: { disable: true } }` or a reduced-motion path.
grep -rln "requestAnimationFrame\|getContext(" --include="*.tsx" src \
  | xargs -I{} sh -c 'echo "canvas/rAF component: {}"'
```

Also check the CI config: `fetch-depth: 0` present, token in secrets not committed, and Storybook built by *your* package manager rather than the action guessing.

---

## The DOUBLE MAJOR: reviewing a PR's visual changes headlessly

Goal: for a PR, pull the **comment** and the **visual result** without opening Chromatic. Here's exactly what is and isn't reachable.

**✅ The PR comment — trivially:**
```bash
gh pr view <PR> --json comments -q '.comments[].body'
```

**✅ Build results (change count, error count, build URL, Storybook URL) — via the Action's outputs.** These are the headless "did anything change, and where do I look" signal. The workflow captures them into the job summary so they show on the PR's Actions run:
```yaml
- uses: chromaui/action@latest
  id: chromatic
  with: { ... }
- if: always()
  run: |
    {
      echo "### Chromatic"
      echo "- Build: ${{ steps.chromatic.outputs.buildUrl }}"
      echo "- Visual changes: ${{ steps.chromatic.outputs.changeCount }}"
      echo "- Errors: ${{ steps.chromatic.outputs.errorCount }}"
      echo "- Storybook: ${{ steps.chromatic.outputs.storybookUrl }}"
    } >> "$GITHUB_STEP_SUMMARY"
```
`buildUrl` is the deep link to the diffs. `changeCount > 0` means "there are visual changes to review."

**✅ Which stories changed/broke — via the JUnit report** (errors) and the build's test list.

**⛔ Post-hoc build reads (results *or* images) — impossible with the project token, and Chromatic offers no user token.** This was chased to the bottom. Chromatic's GraphQL API (`https://index.chromatic.com/graphql`) is theirs to configure — introspection is off (`INTROSPECTION_NOT_ALLOWED`, standard hardening) and it's session-authenticated. The project token is **not a read credential**:
- A bare query returns `app: null`.
- The CLI exchanges the project token for a JWT via `mutation { createAppToken(code: $projectToken) }` — but that **app-code JWT is publish-scoped**. Query any *existing* build's fields with it and you get `"Cannot access those build fields when authenticating with app code."` It can only read the build it is **actively creating** inside a publish session (that's how the CLI's own `ReportQuery`/`SnapshotBuildQuery` work).
- There is **no personal/user access token** in Chromatic for the app GraphQL — the project token is the only one.

Net: **you cannot pull an existing build's results or diff images out-of-band.** `comparisons` is a real field on `Test`, but it's gated behind the session auth the web UI uses. The headless signal must be captured **at build time** — which is exactly why the CI step above writes counts + `buildUrl` to the job summary and uploads the JUnit report. For the pixels, click `buildUrl`. If you want the images in an automated loop, the only path is a **browser-automation step in CI** that logs into Chromatic and screenshots the review page — not worth it versus the counts + link.

---

## Reference

- Published Storybook (this project): `https://main--6a4f9e396f41e74fc90bf312.chromatic.com`
- Error-fetch script: [`scripts/chromatic-errors.mjs`](../scripts/chromatic-errors.mjs)
- CI workflow: [`.github/workflows/chromatic.yml`](../.github/workflows/chromatic.yml)
- Chromatic API endpoint: `https://index.chromatic.com/graphql` (Bearer = token; introspection off; project token = session-scoped only)
