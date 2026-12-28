# Security policy

## Supported versions

Pre-1.0. Only the latest revision of `main` receives fixes; there is no
back-porting.

## Reporting a vulnerability

Report privately through GitHub Security Advisories: use "Report a
vulnerability" under the Security tab at
[github.com/butshouldwe/cypher/security/advisories/new](https://github.com/butshouldwe/cypher/security/advisories/new).
Do not open a public issue for a suspected vulnerability.

## Response timeline

All timelines start when we receive the report.

- We will acknowledge the report within 7 days.
- For high and critical reports, we will provide a fix or mitigation plan
  within 30 days.
- We will coordinate public disclosure with the reporter within 90 days.

## Scope

Advisory scope covers `@butshouldwe/cypher` (including its bundled Argus
lightbox), existing npm versions of `@butshouldwe/argus` and
`@butshouldwe/argus-base`, the repo tooling in
`scripts/` (token emission, publish checks), and the CI workflows under
`.github/workflows/`.

In scope: anything a consumer could be exposed to through the published
artifacts or that could weaken the repo's gates: unsafe rendered output
(injection, unsafe URL handling, DOM clobbering), dependency-resolution or
publish-pipeline weaknesses, and CI steps that could exfiltrate credentials.

Out of scope: the demo/docs/landing apps (not published), and third-party
dependencies themselves; report those upstream.
