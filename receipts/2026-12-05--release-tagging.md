---
slice: release-tagging
pr: 45
created: '2026-12-05'
files:
  - CONTRIBUTING.md
  - docs/NPM-RELEASE.md
  - receipts/2026-12-05--release-tagging.md
  - receipts/evidence/release-tagging/release-tags.txt
depends_on:
  - receipts/2026-12-05--release-0.4.0.md
supersedes: []
probes:
  - name: release-tags
    run: git ls-remote --tags https://github.com/butshouldwe/cypher
    transcript: receipts/evidence/release-tagging/release-tags.txt
---

## Interpretation

The maintainer's rule: every release is tagged. The 0.4.0 release had no step
for it, and the first GitHub Release attempt failed because the tag ruleset
refuses tag creation to everyone except the write deploy key.

## Decision

Add a "Tag every release" section to `docs/NPM-RELEASE.md`, after the anonymous
reads and before failure handling. Each released package version gets an
annotated tag named `<package>@<version>` on the commit the workflow ran from.
The deploy key pushes the tags from a short-lived agent. One GitHub Release on
the Cypher tag lists the other packages. `CONTRIBUTING.md` names tagging as part
of a release.

Tagging stays manual. A workflow step cannot replace it, because npm approval
happens outside CI, and the tag ruleset would need a new bypass actor.

The push example targets the SSH URL directly. During the 0.4.0 tagging, the
release checkout's remote already had an HTTPS push URL. Adding the SSH URL to
it with `-c` made git push to both, and the ruleset refused the token push.
This is an observation from that session; the probe below does not record it.

## Invariants

- Each released version since 0.4.0 has a tag that peels to its source commit.
  probe: `git ls-remote --tags https://github.com/butshouldwe/cypher`

## Verification

- `receipts/evidence/release-tagging/release-tags.txt` lists the tags for
  Cypher 0.4.0, Argus 0.1.2 and Argus Base 0.1.2. Each peels to `b623fe6a`,
  the merge of the 0.4.0 release preparation.

## Accepted risks

- The procedure depends on one write deploy key. Losing it blocks tagging until
  a maintainer adds a new key.

## Confidence

The steps are the ones used for the 0.4.0 tags. The text has no automated
check beyond the tag readback.

## Reviewer Guidance

Check that the section order matches the release order: approve, read back,
then tag. Check that no command in the section writes the private key to disk.
