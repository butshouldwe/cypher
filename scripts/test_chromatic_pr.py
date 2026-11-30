"""Exercise the publisher's data validation without credentials or a hosted run."""
import hashlib
import json
import os
import stat
import tempfile
import unittest
from pathlib import Path
from subprocess import CompletedProcess, run
from unittest.mock import patch
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from scripts.chromatic_pr import prepare, read_metadata, unpack_storybook, validate_pr

SHA = "a" * 40
REPO = {"id": 10, "full_name": "org/library"}
FORK = {"id": 20, "full_name": "contributor/library"}


class PublisherTest(unittest.TestCase):
    def divergent_repos(self, root):
        remote, checkout = root / "remote", root / "checkout"

        def git(*args, cwd=remote):
            return run(["git", *args], cwd=cwd, text=True, capture_output=True,
                       check=True).stdout.strip()

        remote.mkdir()
        git("init", "-b", "main")
        git("config", "user.name", "Fixture")
        git("config", "user.email", "fixture@example.com")
        config = remote / "chromatic.config.json"
        config.write_text("{}")
        git("add", ".")
        git("commit", "-m", "shared ancestor")
        ancestor = git("rev-parse", "HEAD")
        git("commit", "--allow-empty", "-m", "main only")
        main = git("rev-parse", "HEAD")
        git("clone", str(remote), str(checkout))
        git("checkout", "--detach", main, cwd=checkout)
        git("checkout", "--detach", ancestor)
        config.write_text('{"fixture": "PR data"}')
        git("commit", "-am", "fork only")
        fork = git("rev-parse", "HEAD")
        git("update-ref", "refs/pull/41/head", fork)
        return git, checkout, ancestor, main, fork

    def test_prepare_emits_only_verified_outputs(self):
        for scenario in ("valid", "bad digest", "moved ref"):
            with (self.subTest(scenario=scenario),
                  tempfile.TemporaryDirectory() as tmp):
                root = Path(tmp)
                git, checkout, ancestor, main, fork = self.divergent_repos(root)
                if scenario == "moved ref":
                    git("update-ref", "refs/pull/41/head", main)
                metadata = {"number": 41, "sha": fork, "ref": "feature/story",
                            "repo": FORK["full_name"]}
                archive = self.archive(root, metadata=json.dumps(metadata).encode())
                digest = hashlib.sha256(archive.read_bytes()).hexdigest()
                artifact = {"id": 12, "expired": False, "name": "chromatic-docs-2",
                            "size_in_bytes": archive.stat().st_size,
                            "digest": "sha256:" + ("0" * 64 if scenario == "bad digest"
                                                   else digest)}
                trigger = {"id": 94, "run_attempt": 2, "event": "pull_request",
                           "path": ".github/workflows/chromatic-pr.yml",
                           "conclusion": "success", "repository": REPO,
                           "head_sha": fork, "head_branch": metadata["ref"],
                           "head_repository": FORK, "pull_requests": []}
                path, outputs = root / "event.json", root / "output"
                path.write_text(json.dumps({"action": "completed", "repository": REPO,
                                            "workflow_run": trigger}))
                pr = {"number": 41, "state": "open", "draft": False,
                      "head": {"sha": fork, "ref": metadata["ref"], "repo": FORK},
                      "base": {"repo": REPO}}
                env = {"GITHUB_EVENT_NAME": "workflow_run", "GITHUB_EVENT_PATH": str(path),
                       "GITHUB_REPOSITORY": REPO["full_name"], "RUNNER_TEMP": tmp,
                       "GITHUB_OUTPUT": str(outputs)}
                responses = {
                    "actions/runs/94/artifacts?name=chromatic-docs-2": {
                        "total_count": 1, "artifacts": [artifact],
                    },
                    "pulls/41": pr,
                    "pulls?state=open&head=contributor%3Afeature%2Fstory": [pr],
                }

                def respond(endpoint):
                    return responses[endpoint.removeprefix("repos/org/library/")]

                with (patch.dict(os.environ, env),
                      patch("scripts.chromatic_pr.api", side_effect=respond),
                      patch("scripts.chromatic_pr.subprocess.run") as command):
                    # Use real Git against the local fixture; stub GitHub's API.
                    def download(args, **kwargs):
                        if args[0] != "gh":
                            return run(args, cwd=checkout, **kwargs)
                        self.assertEqual(args[-1],
                                         "repos/org/library/actions/artifacts/12/zip")
                        kwargs["stdout"].write(archive.read_bytes())
                        return CompletedProcess(args, 0)

                    command.side_effect = download
                    if scenario != "valid":
                        reason = ("digest mismatch" if scenario == "bad digest"
                                  else "PR ref moved")
                        with self.assertRaisesRegex(ValueError, reason):
                            prepare()
                        self.assertFalse(outputs.exists())
                        self.assertEqual(git("rev-parse", "HEAD", cwd=checkout), main)
                        print(f"red control: {scenario} -> {reason}")
                        continue
                    prepare()
                published = dict(line.split("=", 1)
                                 for line in outputs.read_text().splitlines())
                # The pinned CLI walks HEAD; it must see the shared baseline,
                # not the newer main-only commit, without materializing PR files.
                candidates = git("rev-list", "HEAD", "-n", "5", "--not", cwd=checkout)
                self.assertEqual(candidates.splitlines(), [fork, ancestor])
                self.assertEqual(git("rev-parse", "refs/heads/main", cwd=checkout), main)
                config = "chromatic.config.json"
                self.assertEqual((checkout / config).read_text(), "{}")
                self.assertEqual(git("show", f":{config}", cwd=checkout), "{}")
                self.assertEqual(git("diff", "--cached", main, cwd=checkout), "")
                self.assertEqual(git("diff", cwd=checkout), "")
                print("ancestry control: shared ancestor found, main-only commit excluded")
                probe = Path("apps/docs/scripts/chromatic-baseline.cjs").resolve()
                run(["node", "--unhandled-rejections=strict", str(probe),
                     str(checkout), ancestor, main], check=True)
                self.assertEqual(published.pop("project"), "docs")
                storybook = Path(published.pop("path"))
                self.assertTrue(storybook.is_relative_to(root))
                self.assertEqual((storybook / "iframe.html").read_bytes(), b"preview")
                self.assertEqual(published,
                                 {k: metadata[k] for k in ("sha", "ref", "repo")})

    def test_matches_fork_even_when_event_has_no_linked_pr(self):
        for head_repo in (FORK, REPO):
            with self.subTest(repo=head_repo), tempfile.TemporaryDirectory() as tmp:
                file = Path(tmp) / "pr.json"
                file.write_text(json.dumps({
                    "number": 41, "sha": SHA, "ref": "feature/story",
                    "repo": head_repo["full_name"],
                }))
                metadata = read_metadata(file)
                run = {"head_sha": SHA, "head_branch": "feature/story",
                       "head_repository": head_repo, "pull_requests": []}
                pr = {"number": 41, "state": "open", "draft": False,
                      "head": {"sha": SHA, "ref": "feature/story", "repo": head_repo},
                      "base": {"repo": REPO}}
                validate_pr(metadata, run, pr, REPO)
                for mutant in ({"draft": True}, {"state": "closed"}, {"number": 42},
                               {"head": dict(pr["head"], sha="b" * 40)},
                               {"head": dict(pr["head"], ref="other")},
                               {"head": dict(pr["head"], repo=dict(head_repo, id=99))},
                               {"base": {"repo": FORK}}):
                    with self.subTest(mutant=mutant), self.assertRaises(ValueError):
                        validate_pr(metadata, run, pr | mutant, REPO)
                for mutant in ({"pull_requests": [{"number": 42}]},
                               {"head_sha": "b" * 40}, {"head_branch": "other"},
                               {"head_repository": dict(head_repo, id=99)}):
                    with self.subTest(mutant=mutant), self.assertRaises(ValueError):
                        validate_pr(metadata, run | mutant, pr, REPO)

    def test_metadata_rejects_bad_types_and_noncanonical_values(self):
        valid = {"number": 41, "sha": SHA, "ref": "feature/story",
                 "repo": FORK["full_name"]}
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "pr.json"
            for mutant in ({"number": True}, {"sha": SHA.upper()}, {"repo": "no-slug"},
                           {"ref": "feature\nnewline"}, {"ref": "feature/../other"},
                           {"extra": "field"}):
                file.write_text(json.dumps(valid | mutant))
                with self.subTest(mutant=mutant), self.assertRaises(ValueError):
                    read_metadata(file)

    def test_regular_archive_is_unpacked_as_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            archive = self.archive(root)
            target = root / "artifact"
            unpack_storybook(archive, target)
            self.assertEqual((target / "pr.json").read_bytes(), b"{}")
            self.assertEqual((target / "storybook/iframe.html").read_bytes(), b"preview")
            self.assertEqual((target / "storybook/assets/entry.js").read_bytes(), b"js")

    def test_refuses_archive_before_writing_bad_paths_or_types(self):
        symlink = ZipInfo("storybook/assets/link")
        symlink.create_system = 3
        symlink.external_attr = (stat.S_IFLNK | 0o777) << 16
        for member in ("../outside", "/outside", "storybook/../../outside",
                       "storybook/assets\\outside", "storybook/iframe.html", symlink):
            with self.subTest(member=member), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                archive = self.archive(root, member)
                target = root / "artifact"
                with self.assertRaisesRegex(ValueError, "archive member"):
                    unpack_storybook(archive, target)
                self.assertFalse(target.exists())

    def archive(self, root, extra=None, metadata=b"{}"):
        import warnings
        path = root / "artifact.zip"
        with ZipFile(path, "w", compression=ZIP_DEFLATED) as bundle:
            bundle.writestr("pr.json", metadata)
            bundle.writestr("storybook/iframe.html", b"preview")
            bundle.writestr("storybook/index.json", b"{}")
            bundle.writestr("storybook/assets/entry.js", b"js")
            if extra is not None:
                with warnings.catch_warnings():
                    warnings.filterwarnings("ignore", message="Duplicate name:")
                    bundle.writestr(extra, b"data")
        return path


if __name__ == "__main__":
    unittest.main()
