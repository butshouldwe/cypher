"""Exercise the trusted thread scanner through its HTTP boundary."""

import contextlib
from email.message import Message
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import textwrap
import unittest
from unittest.mock import patch, sentinel
from urllib.error import HTTPError

from scripts import thread_check_run as gate

REPO = "example/project"
SHA = "a" * 40
CONTEXT = "Privacy text (thread)"
CANARY = "synthetic-thread-status-canary"
WORKFLOWS = Path(__file__).resolve().parents[1] / ".github/workflows"


class Response(io.BytesIO):
    headers = {}


class ThreadStatus(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.patterns = Path(scratch.name) / "patterns.txt"
        self.patterns.write_text(CANARY + "\n", encoding="utf-8")
        self.env = {"GITHUB_REPOSITORY": REPO, "GITHUB_TOKEN": str(sentinel.thread_auth), "GITHUB_RUN_ID": "123",
                    "PRIVACY_PATTERNS_FILE": str(self.patterns)}
        self.writes = []
        self.events = []
        self.body = "Clean text."
        self.body_after_first_read = None
        self.comments = []
        self.comments_after_first_read = None
        self.reject_pending = False
        self.second_body = None
        self.fail_pull_read = False
        self.before_success_post = None

    def respond(self, request, *, timeout):
        self.assertEqual(request.get_header("Authorization"), f"Bearer {sentinel.thread_auth}")
        endpoint = request.full_url.removeprefix(f"https://api.github.com/repos/{REPO}")
        self.events.append((request.get_method(), endpoint))
        if self.fail_pull_read and endpoint == "/pulls/7":
            raise HTTPError(request.full_url, 503, "Unavailable", Message(), None)
        pull = {"number": 7, "head": {"sha": SHA, "ref": f"{CANARY}/benchmarks",
                                     "repo": {"full_name": REPO, "private": False}}}
        other_pull = {"number": 8, "head": {"sha": SHA}}
        if request.get_method() == "POST":
            data = json.loads(request.data)
            if endpoint == f"/statuses/{SHA}":
                self.assertEqual(data.get("target_url"), f"https://github.com/{REPO}/actions/runs/123")
                self.assertNotIn(CANARY, request.data.decode())
            if self.reject_pending and data.get("state") == "pending":
                raise HTTPError(request.full_url, 403, "Forbidden", Message(), None)
            if data.get("state") == "success" and self.before_success_post is not None:
                callback, self.before_success_post = self.before_success_post, None
                callback()
            self.writes.append((endpoint, data.get("context"), data.get("state")))
            value = {}
        elif endpoint == "/issues/7":
            value = {"title": "A change", "body": self.body, "pull_request": {}}
            if self.body_after_first_read is not None:
                self.body = self.body_after_first_read
        elif endpoint == "/issues/8" and self.second_body is not None:
            value = {"title": "Another change", "body": self.second_body, "pull_request": {}}
        elif endpoint == "/issues/7/comments?per_page=100":
            value = self.comments
            if self.comments_after_first_read is not None:
                self.comments = self.comments_after_first_read
        else:
            routes = {"/pulls/7": pull, "/pulls/8": other_pull,
                      "/pulls?state=open&per_page=100&page=1": [pull],
                      "/pulls?state=open&per_page=100": [pull, other_pull] if self.second_body is not None else [pull]}
            for number in (7, 8):
                for root, collection in (("issues", "comments"), ("pulls", "reviews"),
                                         ("pulls", "comments")):
                    routes[f"/{root}/{number}/{collection}?per_page=100"] = []
            self.assertIn(endpoint, routes)
            value = routes[endpoint]
        return Response(json.dumps(value).encode())

    def run_gate(self, **event):
        log = io.StringIO()
        with (patch.dict(os.environ, self.env, clear=True),
              patch("urllib.request.urlopen", self.respond), patch("time.sleep"),
              contextlib.redirect_stdout(log), contextlib.redirect_stderr(log)):
            try:
                rc = self.run_workflow_steps(**event)
            except SystemExit as exc:
                self.assertIsInstance(exc.code, str)
                rc = 2
        self.assertNotIn(CANARY, log.getvalue())
        return rc

    def assert_states(self, *states):
        self.assertEqual([(f"/statuses/{SHA}", CONTEXT, state) for state in states], self.writes)

    def test_first_scan_passes_and_same_head_edit_regates(self):
        self.assertEqual(0, self.run_gate())
        self.assert_states("pending", "success")
        self.assertLess(self.events.index(("POST", f"/statuses/{SHA}")),
                        self.events.index(("GET", "/issues/7")))
        self.body = CANARY
        self.assertEqual(1, self.run_gate())
        self.assert_states("pending", "success", "pending", "failure")
        self.body = "Clean again."
        self.assertEqual(0, self.run_gate())
        self.assert_states("pending", "success", "pending", "failure", "pending", "success")

    def test_pending_write_failure_stops_before_scanning(self):
        self.reject_pending = True
        self.assertEqual(2, self.run_gate())
        self.assert_states()
        self.assertNotIn(("GET", "/issues/7"), self.events)

    def test_changed_snapshot_cannot_publish_success(self):
        self.body_after_first_read = CANARY
        self.assertEqual(2, self.run_gate())
        self.assert_states("pending")

    def codspeed_comment(self):
        url = f"https://app.codspeed.io/{REPO}/branches/{CANARY}%2Fbenchmarks"
        return {"id": 5, "body": f'<a href="{url}?run=2">',
                "user": {"login": "codspeed[bot]", "type": "Bot"},
                "performed_via_github_app": {"slug": "codspeed"}}

    def test_report_keeps_comment_and_publishes_success(self):
        self.comments = [self.codspeed_comment()]
        self.assertEqual(0, self.run_gate())
        self.assert_states("pending", "success")

    def test_changed_report_attribution_cannot_publish_success(self):
        comment = self.codspeed_comment()
        self.comments = [comment]
        self.comments_after_first_read = [{**comment, "performed_via_github_app": None}]
        self.assertEqual(2, self.run_gate())
        self.assert_states("pending")

    def test_other_pull_request_on_same_head_can_block(self):
        self.second_body = CANARY
        self.assertEqual(1, self.run_gate())
        self.assert_states("pending", "failure")

    def test_missing_pattern_list_cannot_publish_success(self):
        del self.env["PRIVACY_PATTERNS_FILE"]
        self.assertEqual(2, self.run_gate())
        self.assert_states("pending", "error")

    def test_invalid_pattern_list_cannot_publish_success(self):
        self.patterns.write_text(CANARY + "[\n", encoding="utf-8")
        self.assertEqual(2, self.run_gate())
        self.assert_states("pending", "error")

    def test_event_head_is_pending_even_if_first_read_fails(self):
        self.assertEqual(0, self.run_gate())
        self.fail_pull_read = True
        self.assertEqual(2, self.run_gate())
        self.assert_states("pending", "success", "pending")
        self.assertEqual(("POST", f"/statuses/{SHA}"), self.events[-4])

    def test_trusted_source_fetch_failure_leaves_old_success_pending(self):
        self.assertEqual(0, self.run_gate())
        self.assertEqual(2, self.run_gate(fetch_source=True))
        self.assert_states("pending", "success", "pending")
        self.assertIn("does not appear to be a git repository", self.fetch_result.stderr)

    def test_fetch_extracts_both_scripts_from_the_default_branch(self):
        repo = self.patterns.parent / (REPO + ".git")
        repo.mkdir(parents=True)

        def git(*args):
            subprocess.run(["git", "-c", "user.name=Test", "-c", "user.email=test@example.com", *args],
                           cwd=repo, check=True, capture_output=True, timeout=10)

        git("init", "--template=", "--initial-branch=main")
        (repo / "scripts").mkdir()
        filenames = ("privacy_scan.py", "thread_check_run.py")
        for name in filenames:
            (repo / "scripts" / name).write_text(f"# trusted {name}\n")
        git("add", "scripts")
        git("commit", "-m", "Default branch")
        git("switch", "-c", "other")
        git("rm", *(f"scripts/{name}" for name in filenames))
        git("commit", "-m", "Other branch")

        self.assertEqual(0, self.run_gate(fetch_source=True))
        self.assert_states("pending", "success")
        env = self.patterns.with_name("github-env").read_text().splitlines()
        target = Path(dict(line.split("=", 1) for line in env)["TRUSTED_SCRIPTS"])
        for name in filenames:
            self.assertEqual(f"# trusted {name}\n", (target / name).read_text())

    def test_comment_without_event_sha_resolves_head_before_invalidation(self):
        self.assertEqual(0, self.run_gate(event_head=""))
        self.assert_states("pending", "success")
        self.assertEqual([("GET", "/pulls/7"), ("POST", f"/statuses/{SHA}")], self.events[:2])

    def test_head_move_after_invalidation_cannot_publish_on_either_head(self):
        self.assertEqual(2, self.run_gate(event_head="b" * 40))
        self.assertEqual([(f"/statuses/{'b' * 40}", CONTEXT, "pending")], self.writes)

    def test_review_run_without_pr_number_needs_an_exact_head_match(self):
        self.assertEqual(2, self.run_gate(event_head="", thread="", run_head="b" * 40))
        self.assert_states()
        self.assertEqual(0, self.run_gate(event_head="", thread="", run_head=SHA))
        self.assert_states("pending", "success")

    def test_issue_text_is_scanned_without_posting_a_commit_status(self):
        self.body = CANARY
        self.assertEqual(1, self.run_gate(event_head="", is_pr="false"))
        self.assert_states()
        self.assertNotIn(("GET", "/pulls/7"), self.events)

    def test_new_scan_at_final_post_boundary_finishes_last_under_shared_lock(self):
        # Model only the Actions lock: the wire requests and both scans are real
        # code. Inject the new event after the older scan's final snapshot read.
        for shared_lock in (False, True):
            with self.subTest(shared_lock=shared_lock):
                self.writes.clear()
                self.body = "Clean text."
                queued = []

                def review_arrives():
                    self.body = CANARY
                    def scan():
                        return self.run_gate(event_head="", thread="", run_head=SHA)

                    if shared_lock:
                        queued.append(scan)
                    else:
                        self.assertEqual(1, scan())

                self.before_success_post = review_arrives
                self.assertEqual(0, self.run_gate())
                for scan in queued:
                    self.assertEqual(1, scan())
                if shared_lock:
                    self.assert_states("pending", "success", "pending", "failure")
                else:
                    self.assert_states("pending", "pending", "failure", "success")

    def run_workflow_steps(self, event_head=SHA, thread="7", is_pr="true", run_head="", fetch_source=False):
        workflow = (WORKFLOWS / "privacy-text-publish.yml").read_text()
        _, marker, script = workflow.partition("python3 -I - <<'PY'\n")
        self.assertTrue(marker, "the publisher must invalidate before fetching source")
        source = textwrap.dedent(script.partition("\n          PY")[0])
        output = self.patterns.with_name("github-env")
        os.environ.update(GITHUB_ENV=str(output), THREAD=thread, EVENT_HEAD=event_head,
                          IS_PR=is_pr, RUN_HEAD=run_head)
        exec(compile(source, "workflow-invalidation", "exec"), {})
        if fetch_source:
            _, name, step = workflow.partition("      - name: Fetch trusted scanner files\n")
            self.assertTrue(name, "the publisher needs a shell fetch after invalidation")
            self.assertLess(workflow.index(marker), workflow.index(name))
            source = step.partition("        run: |\n")[2].split("\n      - name:", 1)[0]
            self.assertTrue(source)
            self.fetch_result = subprocess.run(
                ["/bin/bash", "-c", textwrap.dedent(source)], capture_output=True, text=True,
                env={**os.environ, "PATH": os.defpath, "RUNNER_TEMP": str(output.parent), "LC_ALL": "C",
                     "GITHUB_SERVER_URL": output.parent.as_uri(), "DEFAULT_BRANCH": "main"},
                cwd=output.parent, timeout=10,
            )
            if self.fetch_result.returncode:
                return 2
        variables = dict(line.split("=", 1) for line in output.read_text().splitlines())
        return gate.main(["--thread", variables["THREAD"], "--pending-head", variables["PENDING_HEAD"]])
