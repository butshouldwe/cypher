# Public source export and npm readiness

The canonical repository retains its full history. The GitHub launch uses a
cleaned source tree and a fresh initial commit, not a rewritten or filtered
canonical history. Exporting does not publish anything.

## Export contract

Requirements: Git, Bash, Python 3.12+, gitleaks. Commit changes first, then run:

```sh
scripts/public-export.sh /path/outside/checkout/public-tree
scripts/public-export-check.sh /path/outside/checkout/public-tree
sha256sum --strict -c .public-export-source
```

The three scripts, `scripts/public_export.py`, `scripts/public-export.sh`, and
`scripts/public-export-check.sh`, are copies of the canonical export-gate source.
The checksum command above proves that the copies match the pinned hashes in
`.public-export-source`. Change the canonical source, then synchronize the copies;
do not edit a copy.

The output must be new or empty and outside the source checkout. The exporter
uses `git archive HEAD` and reads `.public-export-exclude` from that same
archive. Dirty, staged, and untracked changes do not enter the snapshot. It
never changes the source checkout, index, branch, or history. An unsafe archive
or a failed privacy check stops the export; any partial output remains for
inspection and must not be published.

Exclusions are root-relative paths or Python `fnmatch` globs, one per line.
Blank lines and lines starting with `#` are ignored. A matched directory
excludes its whole subtree. This file is the only exclusion policy: the export
has no hidden exclusions. The checker scans hidden files, paths and symlink
targets; dangling and escaping symlinks fail. The public tree is text-only:
any file that is not valid UTF-8 or contains a NUL byte fails, including every
archive and compressed form, unless `.public-export-binaries` lists its exact
path and sha256 (today: the reviewed web fonts). Changing a listed file's
bytes fails until the list is updated in a reviewed change. Credentials are
checked by the built-in patterns and by `gitleaks dir`, which must be on PATH
(the check fails without it; CI installs a pinned, checksum-verified release).
IPv4 and IPv6 addresses use independent scanners; an IPv6 address is judged
whole. Diagnostics report only a location and category, never matched content.
Each location is a sha256 prefix of the relative path (`path-sha256:<12 hex>`),
so no path text reaches logs; set `PUBLIC_EXPORT_SHOW_PATHS=1` locally to see
real paths. CI never sets it.

The checker rejects tailnet hostnames, private addresses, fleet host paths,
key/token patterns, literal 1Password item references, and email addresses other
than reserved example domains. Prefix-only credential prose is not
allowlisted. Keep non-public material that contains it out of the export.

The public tree includes contributor guidelines, source, tests, the license,
design specifications, Storybook, and library demos. It omits tools, workflows,
documentation, and apps that are not part of the public project. The public
checks do not depend on the omitted tools or workflows.

## Threat model

The export check catches **accidental** disclosure by maintainers: a tailnet
hostname in a doc, a host path in a test, a private address in a log, a key
someone forgot about. It is a second layer behind maintainer review and a
clean export; it is not an adversarial security boundary.

In scope: accidental private addresses, hostnames, host paths, personal
emails, credentials (built-in patterns plus gitleaks), and binaries or
archives that would hide them. Nothing inside the scanned tree can weaken
the check: gitleaks runs with a fixed config from outside the tree, ignores
`gitleaks:allow` comments and reads no tree `.gitleaksignore`.

Out of scope: content crafted to evade the scanner (for example, ambiguous
IPv6 text such as a hex word like `cafe:` followed by a ULA address, which
reads as one public address), and
maintainers who bypass the export entirely. A maintainer can push to the
public repository directly, so the scanner cannot be the control for that;
review of every public push is. Hostile-input findings are tracked as
follow-ups, not release blockers, unless they show a realistic accident.

## Public-npm source development

Use Node.js 26 and the pinned pnpm version. With a clean user npm configuration:

```sh
pnpm install --frozen-lockfile --registry=https://registry.npmjs.org
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm -C packages/cypher size
pnpm publish:check
```

Sibling packages link from the workspace (`linkWorkspacePackages: true`). Their
manifest dependency versions remain ordinary semver, compatible with npm and
Forgejo publishing. This makes a source checkout buildable before the public
packages exist. For git-dependent Storybook identity tests, run from a normal
clone, or initialize and commit the exported tree before testing.

The export includes no project npm configuration or credentials. Public npm is
the default, and GitHub workflows use it explicitly. The private Forgejo
workflows retain their existing scoped registry setup; they are unchanged and
excluded. Internal consumers may keep their existing user/CI registry
configuration. No internal registry is pinned in a package's `publishConfig`.

## Release boundary

All three publishable packages (`@butshouldwe/argus-base`, `@butshouldwe/argus`,
`@butshouldwe/cypher`) include license, repository, bugs, homepage, and public
access metadata. Tokens and apps are private workspace packages.

The manual GitHub workflow defaults to dry run. It packs and checks the release
tarballs, then keeps the exact bytes for inspection. A real run uses npm OIDC
Trusted Publishing and the protected `npm-release` environment to stage those
tarballs without a stored npm write token. GitHub approval does not make a
version public.

A maintainer approves staged versions in dependency order (Argus Base, Argus,
then Cypher) with `npm stage approve` or on npmjs.com, using npm 2FA. After each
approval, the maintainer reads the version metadata and downloads the published
tarball anonymously, then compares both with the build record before approving
the next version. Do not assume a public provenance attestation exists. See
[NPM-RELEASE.md](NPM-RELEASE.md) for settings and the approval and readback steps.

Dry runs and source verification do not prove that npm has authorized staging.
Do not stage or approve versions as part of export verification.

Chromatic CI separately needs its project secrets; no paid visual run is part
of the local export proof.
