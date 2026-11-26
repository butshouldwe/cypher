"""Exercise the trusted thread scanner through its HTTP boundary."""

import contextlib
from email.message import Message
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, sentinel
from urllib.error import HTTPError

from scripts import thread_check_run as gate

REPO = "example/project"
SHA = "a" * 40
CONTEXT = "Privacy text (thread)"
CANARY = "synthetic-thread-status-canary"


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
        self.reject_pending = False
        self.second_body = None

    def respond(self, request, *, timeout):
        self.assertEqual(request.get_header("Authorization"), f"Bearer {sentinel.thread_auth}")
        endpoint = request.full_url.removeprefix(f"https://api.github.com/repos/{REPO}")
        self.events.append((request.get_method(), endpoint))
        pull = {"number": 7, "head": {"sha": SHA}}
        other_pull = {"number": 8, "head": {"sha": SHA}}
        if request.get_method() == "POST":
            data = json.loads(request.data)
            if endpoint == f"/statuses/{SHA}":
                self.assertEqual(data.get("target_url"), f"https://github.com/{REPO}/actions/runs/123")
                self.assertNotIn(CANARY, request.data.decode())
            if self.reject_pending and data.get("state") == "pending":
                raise HTTPError(request.full_url, 403, "Forbidden", Message(), None)
            self.writes.append((endpoint, data.get("context"), data.get("state")))
            value = {}
        elif endpoint == "/issues/7":
            value = {"title": "A change", "body": self.body, "pull_request": {}}
            if self.body_after_first_read is not None:
                self.body = self.body_after_first_read
        elif endpoint == "/issues/8" and self.second_body is not None:
            value = {"title": "Another change", "body": self.second_body, "pull_request": {}}
        else:
            routes = {"/pulls/7": pull, "/pulls/8": other_pull,
                      "/pulls?state=open&per_page=100": [pull, other_pull] if self.second_body is not None else [pull]}
            for number in (7, 8):
                for root, collection in (("issues", "comments"), ("pulls", "reviews"),
                                         ("pulls", "comments")):
                    routes[f"/{root}/{number}/{collection}?per_page=100"] = []
            self.assertIn(endpoint, routes)
            value = routes[endpoint]
        return Response(json.dumps(value).encode())

    def run_gate(self):
        log = io.StringIO()
        with (patch.dict(os.environ, self.env, clear=True),
              patch("urllib.request.urlopen", self.respond), patch("time.sleep"),
              contextlib.redirect_stdout(log), contextlib.redirect_stderr(log)):
            rc = gate.main(["--thread", "7"])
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
