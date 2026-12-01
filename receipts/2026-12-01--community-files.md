---
slice: community-files
pr: 0
repository: butshouldwe/cypher
created: 2026-12-01
files:
  - .github/CODE_OF_CONDUCT.md
  - .github/ISSUE_TEMPLATE/bug.yml
  - .github/ISSUE_TEMPLATE/config.yml
  - .github/ISSUE_TEMPLATE/docs.yml
  - .github/ISSUE_TEMPLATE/feature.yml
  - .public-export-emails
  - CONTRIBUTING.md
  - SECURITY.md
  - receipts/2026-12-01--community-files.md
  - receipts/evidence/community-files/issue-forms.txt
  - receipts/evidence/community-files/public-export.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: public-export
    run: 'd=$(mktemp -d) && scripts/public-export.sh "$d/export" && scripts/public-export-check.sh "$d/export"; rc=$?; rm -rf "$d"; exit $rc'
    transcript: receipts/evidence/community-files/public-export.txt
  - name: issue-forms
    run: 'cd apps/docs && node -e ''const Y=require("yaml"),fs=require("fs"),D="../../.github/ISSUE_TEMPLATE/";for(const f of fs.readdirSync(D).sort()){const d=Y.parse(fs.readFileSync(D+f,"utf8")),b=d.body||[],ids=b.map(x=>x.id).filter(Boolean);console.log(f,"elements="+(d.body||d.contact_links).length,"required="+b.filter(x=>x.validations&&x.validations.required).length,"unique_ids="+(new Set(ids).size===ids.length))}'''
    transcript: receipts/evidence/community-files/issue-forms.txt
---

## Interpretation

The public repository had no code of conduct and no issue templates, so
GitHub's community profile was incomplete and a visitor had no guided way to
report a bug or ask a question.

## Decision

Adopt Contributor Covenant 3.0 with conduct@butshouldwe.com as the reporting
address. The text is unchanged apart from that address, the removal of one
editorial note meant for adopters, and line wrapping; it renders the same.
Add three issue forms (bug, feature or component request, docs gap or
question) and turn blank issues off. The chooser links to private security
advisories and to Storybook. Allow the conduct address only in
`.github/*.md` through `.public-export-emails`, the narrowest entry the
export policy supports.

## Invariants

- The public export still passes with the new address, and no other address
  is allowed.
  probe: `scripts/public-export.sh` then `scripts/public-export-check.sh`
- Each issue form parses, with unique element ids.
  probe: parse `.github/ISSUE_TEMPLATE/*.yml` with `yaml` (issue-forms)

## Accepted risks

- The reporting address must reach a maintainer before merge; the repository
  cannot test mail delivery.
- GitHub validates and renders issue forms only from the default branch, so a
  form-schema mistake would show only after merge.

## Verification

- Public export: PASS, 1,084 files, gitleaks clean.
- Issue forms: all four parse; bug has 5 required fields, feature 2, docs 1.
- GitHub renders issue forms from the default branch only, so the chooser is
  checked live after merge.
