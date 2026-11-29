"""Tests for scripts/privacy_scan.py. Run: python3 -m unittest scripts/test_privacy_scan.py"""

import os
import random
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import privacy_scan

SCANNER = Path(__file__).resolve().parent / "privacy_scan.py"
GIT_ENV = {
    "PATH": os.environ.get("PATH", ""),
    "GIT_AUTHOR_NAME": "Test",
    "GIT_AUTHOR_EMAIL": "test@example.com",
    "GIT_COMMITTER_NAME": "Test",
    "GIT_COMMITTER_EMAIL": "test@example.com",
    "GIT_CONFIG_GLOBAL": os.devnull,
    "GIT_CONFIG_NOSYSTEM": "1",
}


def j(*parts: str) -> str:
    return "".join(parts)


# Each sample is built at run time, so no committed line of this file matches.
DIRTY = {
    "secret-manager-reference": j("o", "p:", "//", "team-vault/deploy/key"),
    "credential-assignment": j("API", "_KEY", "=", "abcd1234efgh5678"),
    "api-key-literal": j("s", "k-", "A1b2C3d4E5f6G7h8I9j0K1l2"),
    "private-network-hostname": j("build-box", ".", "inter", "nal"),
    "private-network-address": j("19", "2.16", "8.4.20"),
    "absolute-home-path": j("/", "home", "/", "someone/notes.txt"),
    "absolute-service-path": j("/", "srv", "/", "app/config.yaml"),
    "private-key-header": j("-" * 5, "BEGIN ", "RSA ", "PRIVATE", " KEY", "-" * 5),
}
CLEAN = "const tone = 'calm';\n"


class Repo:
    def __init__(self, root: str):
        self.root = root
        self.git("init", "-q", "-b", "main")

    def git(self, *args: str) -> str:
        return subprocess.run(["git", *args], cwd=self.root, env=GIT_ENV, check=True,
                              capture_output=True, text=True).stdout.strip()

    def commit(self, files: dict[str, str | bytes], message: str = "change") -> str:
        for name, content in files.items():
            path = Path(self.root, name)
            path.parent.mkdir(parents=True, exist_ok=True)
            if isinstance(content, bytes):
                path.write_bytes(content)
            else:
                path.write_text(content, encoding="utf-8")
            self.git("add", name)
        self.git("commit", "-q", "-m", message)
        return self.git("rev-parse", "HEAD")


def scan(*args: str, **env: str) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, str(SCANNER), *args], env={**GIT_ENV, **env},
                          capture_output=True, text=True)


class CommitMode(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = Repo(self.tmp.name)
        self.base = self.repo.commit({"a.ts": CLEAN}, "base")

    def tearDown(self):
        self.tmp.cleanup()

    def test_each_pattern_fails_and_hides_the_match(self):
        for name, sample in DIRTY.items():
            with self.subTest(name):
                head = self.repo.commit({f"{name}.txt": f"x {sample}\n"})
                result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
                self.assertEqual(result.returncode, 1, result.stdout)
                self.assertIn(f"HIT {name} ", result.stdout)
                self.assertNotIn(sample, result.stdout + result.stderr)
                self.base = head

    def test_clean_range_passes(self):
        head = self.repo.commit({"b.ts": CLEAN})
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn("clean: 1 commit(s)", result.stdout)

    def test_history_before_the_range_is_not_scanned(self):
        dirty = self.repo.commit({"old.txt": DIRTY["private-network-address"] + "\n"})
        head = self.repo.commit({"b.ts": CLEAN})
        self.assertEqual(scan("--repo", self.repo.root, "--rev", f"{dirty}..{head}").returncode, 0)
        self.assertEqual(scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}").returncode, 1)

    def test_commit_message_is_scanned(self):
        head = self.repo.commit({"b.ts": CLEAN}, "fix " + DIRTY["absolute-service-path"])
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
        self.assertEqual(result.returncode, 1)
        self.assertIn("message line=1", result.stdout)

    def test_policy_b_agent_trailer_is_skipped_whole(self):
        word = j("lou", "pe")
        trailer = j("Co-authored-by: ", word.title(), " <", word, "@agents.butshouldwe.com>")
        head = self.repo.commit({"b.ts": CLEAN}, "fix the rail\n\n" + trailer)
        patterns = Path(self.tmp.name, "..", "patterns-b.txt").resolve()
        patterns.write_text(word + "\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}",
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn("policy-b agent trailer line(s)=1", result.stdout)
        self.assertNotIn(word, (result.stdout + result.stderr).lower())

    def test_trailer_identity_that_is_credential_shaped_still_hits(self):
        for label, sample, pattern in (
            ("api-key", j("gh", "p_", "A" * 36), "api-key-literal"),
            ("network-address", j("19", "2.16", "8.4.20"), "private-network-address"),
        ):
            with self.subTest(label):
                trailer = j("Co-authored-by: ", sample, " <", sample, "@agents.butshouldwe.com>")
                head = self.repo.commit({f"b-{label}.ts": CLEAN}, "fix the rail\n\n" + trailer)
                result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
                self.assertEqual(result.returncode, 1, result.stdout)
                self.assertIn(f"HIT {pattern} ", result.stdout)
                self.assertIn("policy-b agent trailer line(s)=1", result.stdout)
                self.base = head

    def test_only_the_final_trailer_block_is_exempt(self):
        word = "confidential-alias"
        patterns = Path(self.tmp.name, "..", "patterns-i.txt").resolve()
        patterns.write_text(word + "\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        early = j("Co-authored-by: ", word, " <", word, "@agents.butshouldwe.com>")
        final = j("Co-authored-by: Builder <", "Builder", "@agents.butshouldwe.com>")
        message = "fix the rail\n\n" + early + "\n\n" + final
        head = self.repo.commit({"b-blocks.ts": CLEAN}, message)
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}",
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT private-pattern", result.stdout)
        self.assertIn("policy-b agent trailer line(s)=1", result.stdout)
        self.base = head

    def test_other_domain_coauthor_trailer_still_fails(self):
        word = j("lou", "pe")
        trailer = j("Co-authored-by: ", word.title(), " <", word, "@example.com>")
        head = self.repo.commit({"b.ts": CLEAN}, "fix the rail\n\n" + trailer)
        patterns = Path(self.tmp.name, "..", "patterns-c.txt").resolve()
        patterns.write_text(word + "\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}",
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT private-pattern", result.stdout)

    def test_trailer_with_foreign_fields_fails(self):
        sample = DIRTY["credential-assignment"]
        for name, message in {
            "display-name": j("Co-authored-by: ", sample, " <", "bot@",
                              "agents.butshouldwe.com>"),
            "local-part": j("Co-authored-by: Bot <", sample, "@agents.butshouldwe.com>"),
        }.items():
            with self.subTest(name):
                head = self.repo.commit({f"b-{name}.ts": CLEAN}, "fix the rail\n\n" + message)
                result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
                self.assertEqual(result.returncode, 1, result.stdout)
                self.assertIn("HIT credential-assignment", result.stdout)
                self.assertNotIn("policy-b agent trailer line(s)=", result.stdout)
                self.base = head

    def test_trailer_shape_outside_the_final_block_fails(self):
        word = j("lou", "pe")
        trailer = j("Co-authored-by: ", word.title(), " <", word, "@agents.butshouldwe.com>")
        head = self.repo.commit({"b.ts": CLEAN}, trailer + "\n\nand then more text")
        patterns = Path(self.tmp.name, "..", "patterns-g.txt").resolve()
        patterns.write_text(word + "\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}",
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT private-pattern", result.stdout)

    def test_trailer_with_text_after_the_address_fails(self):
        word = j("lou", "pe")
        line = j("Co-authored-by: ", word.title(), " <", word, "@agents.butshouldwe.com>",
                 " and more")
        head = self.repo.commit({"b.ts": CLEAN}, "fix the rail\n\n" + line)
        patterns = Path(self.tmp.name, "..", "patterns-h.txt").resolve()
        patterns.write_text(word + "\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}",
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT private-pattern", result.stdout)

    def test_trailer_shaped_line_inside_a_blob_is_scanned(self):
        word = j("lou", "pe")
        line = j("Co-authored-by: ", word.title(), " <", word, "@agents.butshouldwe.com>")
        head = self.repo.commit({"notes.md": line + "\n"})
        patterns = Path(self.tmp.name, "..", "patterns-d.txt").resolve()
        patterns.write_text(word + "\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}",
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT private-pattern", result.stdout)

    def test_harness_guard_line_is_allowed_verbatim(self):
        guard = j("raise SystemExit(runpy.run_path(\"", "/", "srv/", "butshouldwe/skills-" "runtime"
                  "/org/delivery/" "forge" "jo-pr-" "protocol/scripts/evidence-" "check.py",
                  "\")[\"run_adapter\"](__file__))")
        head = self.repo.commit({"probe.py": guard + "\n"})
        patterns = Path(self.tmp.name, "..", "patterns-e.txt").resolve()
        patterns.write_text("runpy\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}",
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn("harness guard line skipped", result.stdout)

    def test_guard_line_with_any_addition_still_hits(self):
        guard = j("raise SystemExit(runpy.run_path(\"", "/", "srv/", "butshouldwe/skills-" "runtime"
                  "/org/delivery/" "forge" "jo-pr-" "protocol/scripts/evidence-" "check.py",
                  "\")[\"run_adapter\"](__file__)) # plus more")
        head = self.repo.commit({"probe.py": guard + "\n"})
        patterns = Path(self.tmp.name, "..", "patterns-f.txt").resolve()
        patterns.write_text("run_adapter\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}",
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT private-pattern", result.stdout)

    def test_nul_bytes_do_not_hide_a_match(self):
        blob = b"\x00\x01" + DIRTY["private-network-address"].encode() + b"\n"
        head = self.repo.commit({"font.woff2": blob})
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
        self.assertEqual(result.returncode, 1, result.stdout)

    def test_utf16_text_is_decoded(self):
        blob = DIRTY["api-key-literal"].encode("utf-16")
        head = self.repo.commit({"notes.txt": blob})
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT api-key-literal", result.stdout)

    def test_bomless_wide_text_is_decoded(self):
        sample = DIRTY["api-key-literal"]
        for encoding in ("utf-16-le", "utf-16-be", "utf-32-le", "utf-32-be"):
            with self.subTest(encoding):
                head = self.repo.commit({f"{encoding}.txt": sample.encode(encoding)})
                result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
                self.assertEqual(result.returncode, 1, result.stdout)
                self.base = head

    def test_added_duplicate_of_an_existing_line_is_scanned(self):
        line = DIRTY["private-network-address"] + "\n"
        accepted = self.repo.commit({"c.txt": line})
        head = self.repo.commit({"c.txt": line + line})
        result = scan("--repo", self.repo.root, "--rev", f"{accepted}..{head}")
        self.assertEqual(result.returncode, 1, result.stdout)

    def test_merge_does_not_rescan_accepted_base_content(self):
        self.repo.git("checkout", "-q", "-b", "topic")
        topic = self.repo.commit({"b.ts": CLEAN})
        self.repo.git("checkout", "-q", "main")
        main = self.repo.commit({"a.ts": CLEAN + DIRTY["private-network-address"] + "\n"})
        self.repo.git("checkout", "-q", "topic")
        self.repo.git("merge", "-q", "--no-edit", "main")
        head = self.repo.git("rev-parse", "HEAD")
        result = scan("--repo", self.repo.root, "--rev", f"{main}..{head}")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertNotEqual(topic, head)

    def test_merge_resolution_is_scanned(self):
        self.repo.git("checkout", "-q", "-b", "topic")
        self.repo.commit({"a.ts": "topic\n"})
        self.repo.git("checkout", "-q", "main")
        main = self.repo.commit({"a.ts": "main\n"})
        self.repo.git("checkout", "-q", "topic")
        subprocess.run(["git", "merge", "-q", "--no-commit", "main"], cwd=self.repo.root,
                       env=GIT_ENV, capture_output=True)
        Path(self.repo.root, "a.ts").write_text(DIRTY["absolute-service-path"] + "\n",
                                                encoding="utf-8")
        self.repo.git("add", "a.ts")
        self.repo.git("commit", "-q", "--no-edit")
        head = self.repo.git("rev-parse", "HEAD")
        result = scan("--repo", self.repo.root, "--rev", f"{main}..{head}")
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT absolute-service-path", result.stdout)

    def test_private_pattern_file_is_used_and_not_printed(self):
        word = j("zebra", "lantern")
        head = self.repo.commit({"b.md": f"ask {word.title()} later\n"})
        patterns = Path(self.tmp.name, "..", "patterns.txt").resolve()
        patterns.write_text(f"\\b{word}\\b\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        rng = f"{self.base}..{head}"
        self.assertEqual(scan("--repo", self.repo.root, "--rev", rng).returncode, 0)
        result = scan("--repo", self.repo.root, "--rev", rng, PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 1)
        self.assertIn("HIT private-pattern", result.stdout)
        self.assertNotIn(word, result.stdout.lower())

    def test_unusable_pattern_file_exits_2(self):
        result = scan("--repo", self.repo.root, "--rev", self.base,
                      PRIVACY_PATTERNS_FILE=str(Path(self.tmp.name, "missing.txt")))
        self.assertEqual(result.returncode, 2)

    def test_oversized_pattern_exits_2_without_quoting_it(self):
        patterns = Path(self.tmp.name, "..", "huge.txt").resolve()
        patterns.write_text("a{99999999999}\n", encoding="utf-8")
        self.addCleanup(patterns.unlink)
        result = scan("--repo", self.repo.root, "--rev", self.base,
                      PRIVACY_PATTERNS_FILE=str(patterns))
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertNotIn("99999999999", result.stdout + result.stderr)
        self.assertNotIn("Traceback", result.stderr)

    def test_submodule_entry_name_is_scanned(self):
        name = DIRTY["private-network-hostname"]
        self.repo.git("update-index", "--add", "--cacheinfo", f"160000,{self.base},{name}")
        self.repo.git("commit", "-q", "-m", "add submodule")
        head = self.repo.git("rev-parse", "HEAD")
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("HIT private-network-hostname", result.stdout)
        self.assertNotIn(name, result.stdout)

    def test_bad_revision_exits_2(self):
        self.assertEqual(scan("--repo", self.repo.root, "--rev", "nope..HEAD").returncode, 2)


class ThreadMode(unittest.TestCase):
    def test_missing_credentials_exit_2(self):
        self.assertEqual(scan("--thread", "1").returncode, 2)

    def test_report_link_exception_is_bound_to_app_pr_and_path(self):
        repo, word = "example/project", "zebralantern"
        ref = f"{word}/benchmarks"
        link = f"https://app.codspeed.io/{repo}/branches/{word}%2Fbenchmarks"
        comment = {
            "id": 2, "user": {"login": "codspeed[bot]", "type": "Bot"},
            "performed_via_github_app": {"slug": "codspeed"},
        }
        head = {"ref": ref, "repo": {"full_name": repo, "private": False}}
        markdown = f"- [``Measurement``]({link}?runnerMode=Simulation): 10 ms"
        html = f'<a href="{link}?utm_source=github">'
        nested = f"https://example.com/?u={link}"
        secret = DIRTY["api-key-literal"]
        cases = [
            (markdown, {}, {}, True, set()),
            (html, {}, {}, True, set()),
            (markdown.replace("Measurement", word), {}, {}, True, {"private-pattern"}),
            (html.replace('">', '">Report</a>'), {}, {}, True, {"private-pattern"}),
            (f"<a href='https://example.com/?href=\"{link}\"'>Report</a>",
             {}, {}, True, {"private-pattern"}),
            (f'<a title="{link}" href="https://example.com">', {}, {}, True,
             {"private-pattern"}),
            (f'<a data-href="{link}">', {}, {}, True, {"private-pattern"}),
            (f"- [``Measurement``]({nested}): 10 ms", {}, {}, True, {"private-pattern"}),
            (f'<a href="{nested}">', {}, {}, True, {"private-pattern"}),
            (f"[Measurement]({link}): 10 ms", {}, {}, True, {"private-pattern"}),
            (markdown + f" {word}", {}, {}, True, {"private-pattern"}),
            (markdown.replace("Simulation", word), {}, {}, True, {"private-pattern"}),
            (markdown.replace("Simulation", secret), {}, {}, True, {"api-key-literal"}),
            (markdown.replace("app.codspeed.io", "app.codspeed.io.example.com"),
             {}, {}, True, {"private-pattern"}),
            (markdown.replace("app.codspeed.io", "app.codspeed.io@example.com"),
             {}, {}, True, {"private-pattern"}),
            (markdown.replace("benchmarks?", "benchmarks-extra?"),
             {}, {}, True, {"private-pattern"}),
            (markdown, {"performed_via_github_app": None}, {}, True, {"private-pattern"}),
            (markdown, {"user": {"login": "other[bot]", "type": "Bot"}},
             {}, True, {"private-pattern"}),
            (markdown, {}, {"ref": "other/benchmarks"}, True, {"private-pattern"}),
            (markdown, {}, {"repo": {"full_name": repo, "private": True}},
             True, {"private-pattern"}),
            (markdown, {}, {"repo": {"full_name": "fork/project", "private": False}},
             True, {"private-pattern"}),
            (markdown, {}, {}, False, {"private-pattern"}),
        ]
        seed = int(os.environ.get("REPORT_LINK_PROP_SEED", "35"))
        print(f"report link test seed={seed}", file=sys.stderr)
        rng = random.Random(seed)
        for _ in range(int(os.environ.get("REPORT_LINK_PROP_CASES", "100"))):
            suffix = str(rng.randrange(10**10))
            valid = rng.choice((True, False))
            url = link if valid else link + suffix
            cases.append((f"- [``Report {suffix}``]({url}?run={suffix}): {suffix} ms",
                          {}, {}, True, set() if valid else {"private-pattern"}))
        for index, case in enumerate(cases):
            body, comment_overrides, head_overrides, is_pr, expected = case
            with self.subTest(case=index):
                issue = {"title": "Benchmark", **({"pull_request": {}} if is_pr else {})}

                def pages(url, _):
                    endpoint = url.split(f"/repos/{repo}/", 1)[1].split("?", 1)[0]
                    report = {**comment, **comment_overrides, "body": body}
                    return iter({
                        "issues/35": [issue],
                        "issues/35/comments": [report],
                        "pulls/35": [{"head": {**head, **head_overrides}}],
                        "pulls/35/reviews": [],
                        "pulls/35/comments": [],
                    }[endpoint])

                with patch.object(privacy_scan, "github_pages", side_effect=pages), \
                     patch("builtins.print"):
                    count, hits = privacy_scan.scan_thread(
                        35, [re.compile(rf"\b{word}\b")],
                        {"GITHUB_REPOSITORY": repo, "GITHUB_TOKEN": "fixture"},
                    )
                self.assertEqual(count, 3)
                self.assertEqual({hit.pattern for hit in hits}, expected)
                for hit in hits:
                    self.assertEqual(hit.place, "thread=35 comment=2 line=1")


if __name__ == "__main__":
    unittest.main()
