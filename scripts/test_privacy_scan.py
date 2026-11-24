"""Tests for scripts/privacy_scan.py. Run: python3 -m unittest scripts/test_privacy_scan.py"""

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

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

    def test_binary_blob_is_skipped_and_listed(self):
        blob = b"\x00\x01" + DIRTY["private-network-address"].encode() + b"\n"
        head = self.repo.commit({"font.woff2": blob})
        result = scan("--repo", self.repo.root, "--rev", f"{self.base}..{head}")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn("skipped binary", result.stdout)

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

    def test_bad_revision_exits_2(self):
        self.assertEqual(scan("--repo", self.repo.root, "--rev", "nope..HEAD").returncode, 2)


class ThreadMode(unittest.TestCase):
    def test_missing_credentials_exit_2(self):
        self.assertEqual(scan("--thread", "1").returncode, 2)


if __name__ == "__main__":
    unittest.main()
