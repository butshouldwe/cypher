# Public npm release

The npm registry is the record of what is published. The Publish workflow
processes this repository's packages in this order:

1. `@butshouldwe/argus-base`
2. `@butshouldwe/argus`
3. `@butshouldwe/cypher`

## Protect the release environment

1. Verify that this is the public GitHub repository that owns the packages.
2. In Settings > Environments, create `npm-release`. Verify the release
   approver's GitHub account and add it as a required reviewer.
3. Stop if the repository plan cannot enforce a required reviewer. Naming an
   environment in the workflow does not enforce reviewer approval.
4. Set deployment branches to selected branches and allow only `main`. Disable
   administrator bypass. Enable prevent self-review when a separate maintainer
   dispatches releases. Leave it off only if the same maintainer must dispatch
   and approve.
5. Check repository, organization, and environment secrets. Do not store or
   pass `NPM_TOKEN`, `NODE_AUTH_TOKEN`, or any other npm write token.

## Inspect a dry run

1. Dispatch **Publish** from `main` with `dry_run: true`. Verify the source
   commit and confirm that the build and package checks pass. The build job
   has no OIDC permission. A dry run checks the artifact locally. It does not contact
   npm to stage anything or prove OIDC authorization or reviewer enforcement.
2. Download the `npm-release` artifact from that run. Extract it into an empty
   directory. Read `manifest.json` and `SHA256SUMS`. Compare the package names
   and versions with the approved release.
3. Run `sha256sum -c SHA256SUMS` from the extracted directory. List each
   tarball's contents with `tar -tzf`. Stop on a failed checksum, unexpected
   file, or host path. Use the exact checked tarballs. Do not repack them.

## Configure Trusted Publishing

1. In each package's npm settings, add a GitHub Actions publisher under
   **Trusted publishing**. Use these values:

   | Field                | Value                  |
   | -------------------- | ---------------------- |
   | Organization or user | `butshouldwe`          |
   | Repository           | `cypher`               |
   | Workflow filename    | `publish.yml`          |
   | Environment name     | `npm-release`          |
   | Allowed actions      | Staged publishing only |

   Enter the workflow filename, not its path. Do not grant direct publishing
   or tag management. Check existing bindings too: npm may have granted them
   direct publishing only. A maintainer must confirm these settings before
   enabling a real staging run.
2. Under **Publishing access**, select **Require two-factor authentication and
   disallow tokens**. This blocks traditional publishing tokens but allows
   Trusted Publishing with OIDC.
3. Create the publisher when an approved, unpublished version is ready. It
   expires if its first successful publish does not occur within two days.
   Recreate an expired publisher before the next approved release. Do not bump
   a version to test authentication. Verify the binding if the repository
   changes identity.

## Release through the workflow

1. Get approval for the version changes and every package in the workflow.
   Dispatch **Publish** from `main` with `dry_run: false`.
2. Have the release approver verify the source commit, checks, and artifact
   from that run before approving the waiting `npm-release` job.
3. Read the stage IDs from the job log. The job pins npm 11.21.3, installs no
   project dependencies, and runs no package lifecycle scripts. It stages the
   same checksummed tarballs with OIDC. A version already on the public registry
   is skipped only if its metadata and downloaded bytes match the build. A
   skip does not exercise OIDC. Unknown registry errors stop the job.

## Approve on npm and verify the public tarballs

1. Sign in to npm as a maintainer with publishing access and 2FA enabled.
   For CLI approval, use Node 22.14.0 or later and npm 11.15.0 or later.
2. Match each staged version and its stage ID to the workflow log and manifest.
   Use `npm stage view <stage-id>` or the **Staged Packages** tab on npmjs.com.
   Download the staged tarball and compare its SHA-256 with `SHA256SUMS` before
   approving. Stop if any version or checksum differs.
3. Approve each staged version, in the package order above, with
   `npm stage approve <stage-id>` or **Approve** on npmjs.com. Complete npm's
   2FA prompt. GitHub environment approval only lets CI stage the package;
   it does not make the version public.
4. After each approval, use an unauthenticated HTTPS request to read the exact
   version's `dist` from `https://registry.npmjs.org/` (for example,
   `/@butshouldwe%2fargus/0.1.2`). Compare `dist.integrity` with the manifest.
   Confirm `dist.tarball` points to that registry, then download it without
   credentials or redirects. Compare its SHA-256 with `SHA256SUMS`. Also read
   the package's `/latest` endpoint and confirm its `version` is expected.
   If npm is still processing the approval, retry the anonymous read before
   proceeding. Do not approve the next package if verification fails.

## Tag every release

Every public version gets a git tag. A release is not complete until its tags
are on GitHub. Tag only after the anonymous reads pass for every package.

1. Tag the commit that the workflow ran from. Create one annotated tag for
   each released package version, named `<package>@<version>`:

   ```sh
   git tag -a '@butshouldwe/cypher@0.4.0' <source-commit> \
     -m '@butshouldwe/cypher@0.4.0'
   ```

2. Push the tags with the repository's write deploy key. A tag ruleset blocks
   tag creation, update and deletion for everyone else, administrators
   included. Before the first SSH push, check that `ssh-keygen -F github.com`
   finds GitHub's host key. If it does not, add the key only after you compare
   its fingerprint with the `ssh_key_fingerprints` that GitHub publishes at
   `https://api.github.com/meta`.

   Start a separate agent and pipe the private key from your secret store into
   it, so the key is never written to disk. Confirm that the fingerprint
   `ssh-add -l` prints matches the deploy key in Settings > Deploy keys. Push
   every tag of the release in one command, then stop the agent:

   ```sh
   eval "$(ssh-agent -s)"
   <command that prints the private key> | ssh-add -t 900 -
   ssh-add -l
   GIT_SSH_COMMAND='ssh -F /dev/null -o User=git -o StrictHostKeyChecking=yes' \
     git push ssh://github.com/butshouldwe/cypher.git \
     'refs/tags/@butshouldwe/cypher@0.4.0'
   ssh-agent -k
   ```

   Push to the SSH URL itself. Do not add an SSH push URL to a remote that
   already has one: git then pushes to both, and the token push is refused.

3. Create the GitHub Release on the `@butshouldwe/cypher` tag. Use
   `--verify-tag`, so the command stops if the tag is not on GitHub:

   ```sh
   gh release create '@butshouldwe/cypher@0.4.0' --repo butshouldwe/cypher \
     --verify-tag --title 'Cypher 0.4.0' --notes-file <notes> --latest
   ```

   The notes name the other packages released with it. Their tags have no
   separate GitHub Release.
4. Run `git ls-remote --tags https://github.com/butshouldwe/cypher`. Confirm
   that each released version has a tag and that each tag peels (`^{}`) to
   the source commit.

## Handle a failed or bad release

1. After a partial failure, check both staged and public versions before
   rerunning. A staged version reserves its version number but does not show
   in public metadata. Do not resubmit it. Review the stage IDs and bytes,
   then continue approval or reject the incorrect stage with npm 2FA before
   retrying it. Do not treat an unreadable response as proof of absence.
2. If a bad version is public, have the release approver decide whether to
   deprecate it and approve a new version. npm versions are immutable. Do not
   overwrite or attempt to republish a version.
3. To stop future releases, get approval before disabling the workflow and
   removing its trusted publisher.

## References

- [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers)
- [npm Staged Publishing](https://docs.npmjs.com/staged-publishing)
- https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment