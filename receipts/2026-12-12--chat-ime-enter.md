---
slice: chat-ime-enter
pr: 0
repository: butshouldwe/cypher
created: '2026-12-12'
kind: fix
control:
  base: dc070a569d5151a4119001d12f6961a25d24e770
  head: 52981ecfd7e027e777828aa4af5ad72dcf1ce4e0
  run: '( cp -RP "$INSTALLED_TREE/node_modules" . && cp -RP "$INSTALLED_TREE/packages/cypher/node_modules" packages/cypher/ && git show 52981ecfd7e027e777828aa4af5ad72dcf1ce4e0:packages/cypher/src/components/ai/chat.test.tsx > packages/cypher/src/components/ai/chat.test.tsx ) && ( set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/components/ai/chat.test.tsx --maxWorkers=1 --no-cache --retry=0 --reporter=json 2>/dev/null | jq -er ''[.numTotalTests,.numPassedTests,.numFailedTests],(.testResults[].assertionResults[]|select(.status=="failed")|.fullName)'' )'
  base_transcript: receipts/evidence/chat-ime-enter/base.txt
  head_transcript: receipts/evidence/chat-ime-enter/head.txt
files:
  - packages/cypher/src/components/ai/chat.test.tsx
  - packages/cypher/src/components/ai/chat/prompt-input.tsx
  - receipts/2026-12-12--chat-ime-enter.md
  - receipts/evidence/chat-ime-enter/base.txt
  - receipts/evidence/chat-ime-enter/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: chat-ime-enter
    run: '( cp -RP "$INSTALLED_TREE/node_modules" . && cp -RP "$INSTALLED_TREE/packages/cypher/node_modules" packages/cypher/ && git show 52981ecfd7e027e777828aa4af5ad72dcf1ce4e0:packages/cypher/src/components/ai/chat.test.tsx > packages/cypher/src/components/ai/chat.test.tsx ) && ( set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/components/ai/chat.test.tsx --maxWorkers=1 --no-cache --retry=0 --reporter=json 2>/dev/null | jq -er ''[.numTotalTests,.numPassedTests,.numFailedTests],(.testResults[].assertionResults[]|select(.status=="failed")|.fullName)'' )'
    transcript: receipts/evidence/chat-ime-enter/head.txt
---

## Interpretation

Pressing Enter to confirm text in an input method editor (IME) should not send
an unfinished message or cancel confirmation, even while the chat is busy.

## Decision

PromptInput returns before cancelling Enter or submitting when the native event
reports composition or key code 229. Checking only the composition flag misses
confirmation events that already report false.

## Invariants

Run the probe offline from the installed candidate root. For red, point
`DISPOSABLE_BASE` at a disposable copy of the recorded base with the candidate
`chat.test.tsx` overlaid. Never run the control setup in a real checkout.
The operator supplies `INSTALLED_TREE` as an absolute path to an installed
checkout. Both control copies used `cp -RP` for root and package dependencies.

- Neither IME signal cancels confirmation or submits. The next plain Enter
  submits the trimmed text once when the input is ready.
  probe: `set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/components/ai/chat.test.tsx --maxWorkers=1 --no-cache --retry=0 --reporter=json 2>/dev/null | jq -er '[.numTotalTests,.numPassedTests,.numFailedTests],(.testResults[].assertionResults[]|select(.status=="failed")|.fullName)'`
- The same tests fail on the base handler.
  red: `( cd "${DISPOSABLE_BASE:?}/packages/cypher" && set -o pipefail && node_modules/.bin/vitest run src/components/ai/chat.test.tsx --maxWorkers=1 --no-cache --retry=0 --reporter=json 2>/dev/null | jq -er '[.numTotalTests,.numPassedTests,.numFailedTests],(.testResults[].assertionResults[]|select(.status=="failed")|.fullName)' )`
  expect: "PromptInput leaves Enter to the IME (isComposing=false, keyCode=229)"

## Verification

- `receipts/evidence/chat-ime-enter/base.txt`: 9 passed, 3 failed, exit 1.
  Both IME signal cases and the busy confirmation case failed.
- `receipts/evidence/chat-ime-enter/head.txt`: 12 passed, 0 failed, exit 0.
  The standalone Vitest probe also passed all 12 tests.

## Accepted risks

- Cypher maintainers: `packages/cypher/src/components/ai/chat.test.tsx` covers
  both composition signals, trimmed submission, busy and disabled states,
  empty and whitespace input, and Shift+Enter. Synthetic events isolate the
  handler but cannot establish which signals a particular IME sends.

## Confidence

The same test file distinguishes the handlers on all three failing cases.
The counts cover the chat file only.

## Reviewer Guidance

Check that the guard precedes `preventDefault()` and that a later ordinary
Enter does not depend on clearing any stored composition state.
