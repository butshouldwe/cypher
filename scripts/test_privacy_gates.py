"""Shape contract for the privacy merge gates.

The workflows, the helper and the scanner keep every property the merge gate depends
on, and single-point drift in any of them is detected. These assertions cover what
cannot be exercised offline: the live status posts, the ruleset wiring, and the
event payloads. Everything else lives in the scanner suite, which runs the scanner
end to end against throwaway repositories.
"""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WF_TEXT = ROOT / ".github/workflows/privacy-text.yml"
WF_COMMIT = ROOT / ".github/workflows/privacy.yml"
WF_PUBLISH = ROOT / ".github/workflows/privacy-text-publish.yml"
HELPER = ROOT / "scripts/thread_check_run.py"
SCANNER = ROOT / "scripts/privacy_scan.py"

CHECK_NAME = "Privacy text (thread)"
# Range guards: named no-op exits plus the deny-by-default missing-input failures.
GUARDS = ("ref created and deleted", "ref deleted", "without before or after refs",
          "without a base or head ref")
# The commit scan runs from the default branch only (pull_request_target), and it
# checks out the pull request head ref with the scan-never-execute opt-in, because a
# fork head has no other fetchable name and v7 refuses it without the opt-in.
WF_COMMIT_MARKERS = ("pull_request_target:", "refs/pull/", "allow-unsafe-pr-checkout")
# The review signal has no checkout, credentials or pattern list. Only trusted
# events can invoke the direct status publisher.
DEFAULT_BRANCH = "ref: ${{ github.event.repository.default_branch }}"
TRUSTED_EVENTS = ("if: github.event_name == 'issues' || github.event_name == 'issue_comment' "
                  "|| github.event_name == 'pull_request_target'")
WF_TEXT_MARKERS = ("statuses: write", "thread_check_run.py", "pull_request_target:",
                   DEFAULT_BRANCH, TRUSTED_EVENTS, "permissions: {}", "PRIVACY_PATTERNS")
HELPER_MARKERS = ("thread_texts", "load_private_patterns", "scan.text_hits",
                  "pulls?state=open", "fingerprints", "head_pulls", "guarded_post",
                  "still_holds", "summarize(", "fingerprints(pieces[number])",
                  '"pending", PENDING', "/statuses/{head}",
                  'return "failure", HIT_SUMMARY, 1')
# The trusted republisher for review events: paged thread lookup and a checkout
# from the default branch, driven by the completion of review-triggered runs.
WF_PUBLISH_MARKERS = ("workflow_run:", "workflows: ['Privacy text']",
                      "pull_request_review", "pull_request_review_comment", DEFAULT_BRANCH,
                      "page += 1", "thread_check_run.py", "statuses: write")
# The scanner keeps the policy-b skip narrow: identity equality, strict tail, the
# private-list-only suppression, and the checker-harness allowance.
SCANNER_MARKERS = ("AGENT_TRAILER", "agent_trailer_lines", "FLEET_EVIDENCE_GUARD",
                   "<\\1@", "tail = False", "private names not checked")


def load(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def findings_for(helper: str, wf_text: str, wf_commit: str, scanner: str,
                 wf_publish: str) -> list[str]:
    out = []
    name_line = [line for line in helper.splitlines() if line.startswith("CHECK_NAME = ")]
    if not name_line:
        out.append("the helper has no CHECK_NAME")
    elif CHECK_NAME not in name_line[0]:
        out.append("the helper's CHECK_NAME is not the required context name")
    for marker in WF_TEXT_MARKERS:
        if marker not in wf_text:
            out.append(f"privacy-text.yml no longer carries {marker!r}")
    signal = wf_text.partition("  review-signal:\n")[2].partition("\n  text:\n")[0]
    if not signal or any(marker in signal for marker in ("uses:", "permissions:", "secrets.", "github.token")):
        out.append("the review signal is absent or no longer isolated from code and credentials")
    for marker in WF_PUBLISH_MARKERS:
        if marker not in wf_publish:
            out.append(f"privacy-text-publish.yml no longer carries {marker!r}")
    for marker in HELPER_MARKERS:
        if marker not in helper:
            out.append(f"the helper no longer carries {marker!r}")
    for marker in WF_COMMIT_MARKERS:
        if marker not in wf_commit:
            out.append(f"privacy.yml no longer carries {marker!r}")
    for guard in GUARDS:
        if guard not in wf_commit:
            out.append(f"privacy.yml lacks the {guard!r} range guard")
    for marker in SCANNER_MARKERS:
        if marker not in scanner:
            out.append(f"privacy_scan.py no longer carries {marker!r}")
    return out


class GateShape(unittest.TestCase):
    def test_the_committed_bit_keeps_every_promised_property(self):
        found = findings_for(load(HELPER), load(WF_TEXT), load(WF_COMMIT),
                             load(SCANNER), load(WF_PUBLISH))
        self.assertEqual([], found)

    def test_single_point_drift_is_detected(self):
        helper = load(HELPER)
        wf_text = load(WF_TEXT)
        wf_commit = load(WF_COMMIT)
        scanner = load(SCANNER)
        wf_publish = load(WF_PUBLISH)
        mutants = [
            ("check-name-renamed", helper.replace(CHECK_NAME, "Privacy text"),
             wf_text, wf_commit, scanner, wf_publish),
            ("trusted-trigger-dropped", helper,
             wf_text.replace("  pull_request_target:\n", ""), wf_commit, scanner, wf_publish),
            ("pending-step-removed", helper.replace('"pending", PENDING', '"success", PENDING'),
             wf_text, wf_commit, scanner, wf_publish),
            ("helper-step-removed", helper,
             wf_text.replace("thread_check_run.py", "x.py"), wf_commit, scanner, wf_publish),
            ("patterns-load-removed", helper,
             wf_text.replace("PRIVACY_PATTERNS", "X"), wf_commit, scanner, wf_publish),
            ("review-signal-granted-credentials", helper,
             wf_text.replace("  review-signal:\n", "  review-signal:\n    permissions: write-all\n"),
             wf_commit, scanner, wf_publish),
            ("review-can-publish", helper,
             wf_text.replace(TRUSTED_EVENTS, "if: always()"), wf_commit, scanner, wf_publish),
            ("review-publisher-loads-untrusted-code", helper, wf_text, wf_commit, scanner,
             wf_publish.replace(DEFAULT_BRANCH, "ref: ${{ github.event.workflow_run.head_sha }}")),
            ("commit-scan-untrusted", helper, wf_text,
             wf_commit.replace("pull_request_target:", "pull_request:"), scanner, wf_publish),
            ("head-ref-not-pinned", helper, wf_text,
             wf_commit.replace("refs/pull/", "x/"), scanner, wf_publish),
            ("noop-guard-removed", helper, wf_text,
             wf_commit.replace("ref deleted", ""), scanner, wf_publish),
            ("missing-input-guard-removed", helper, wf_text,
             wf_commit.replace("without a base or head ref", ""), scanner, wf_publish),
            ("self-scan-removed", helper.replace("scan.text_hits", "missing"),
             wf_text, wf_commit, scanner, wf_publish),
            ("shared-head-aggregation-removed", helper.replace("pulls?state=open", "x"),
             wf_text, wf_commit, scanner, wf_publish),
            ("snapshot-binding-removed", helper.replace("fingerprints", "fp"),
             wf_text, wf_commit, scanner, wf_publish),
            ("trailer-identity-removed", helper, wf_text, wf_commit,
             scanner.replace("<\\1@", "<any@"), wf_publish),
            ("trailer-tail-removed", helper, wf_text, wf_commit,
             scanner.replace("tail = False", "pass"), wf_publish),
            ("trailer-skip-removed", helper, wf_text, wf_commit,
             scanner.replace("AGENT_TRAILER", "SOMETHING_ELSE"), wf_publish),
            ("trailer-builtins-removed", helper, wf_text, wf_commit,
             scanner.replace("private names not checked", ""), wf_publish),
            ("harness-allowance-removed", helper, wf_text, wf_commit,
             scanner.replace("FLEET_EVIDENCE_GUARD", "SOMETHING_ELSE"), wf_publish),
            ("guarded-post-removed", helper.replace("guarded_post", "blind_post"),
             wf_text, wf_commit, scanner, wf_publish),
            ("verdict-failure-path-removed", helper.replace(
                'return "failure", HIT_SUMMARY, 1', 'return "success", HIT_SUMMARY, 1'),
             wf_text, wf_commit, scanner, wf_publish),
            ("unsafe-optin-removed", helper, wf_text,
             wf_commit.replace("allow-unsafe-pr-checkout", ""), scanner, wf_publish),
            ("publisher-pagination-removed", helper, wf_text, wf_commit, scanner,
             wf_publish.replace("page += 1", "")),
            ("publisher-removed", helper, wf_text, wf_commit, scanner,
             wf_publish.replace("workflow_run:", "")),
            ("publisher-review-events-dropped", helper, wf_text, wf_commit, scanner,
             wf_publish.replace("pull_request_review", "other_event")),
        ]
        for name, *parts in mutants:
            with self.subTest(mutant=name):
                self.assertNotEqual([], findings_for(*parts),
                                    f"drift {name!r} is not detected")

    def test_the_helper_stays_dependency_free(self):
        source = load(HELPER)
        compile(source, str(HELPER), "exec")
        self.assertNotIn("import re", source)
        self.assertNotIn("pathlib", source)
        self.assertNotIn("os.path", source)

    def test_the_verdict_function_maps_hits_to_conclusions(self):
        import importlib, sys
        sys.path.insert(0, str(ROOT / "scripts"))
        try:
            module = importlib.import_module("thread_check_run")
            self.assertEqual("success", module.summarize([], 1)[0])
            self.assertEqual("failure", module.summarize([object()], 1)[0])
            self.assertEqual(1, module.summarize([object()], 1)[2])
            self.assertEqual(0, module.summarize([], 1)[2])
        finally:
            sys.path.remove(str(ROOT / "scripts"))


if __name__ == "__main__":
    unittest.main()
