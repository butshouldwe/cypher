"""Check the parsed Chromatic workflow trust boundary (alongside actionlint)."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLISH = "chromatic-pr-publish.yml"
BUILDS = ("chromatic-pr.yml", "chromatic-argus-pr.yml")
BUILD_NAMES = ["Chromatic PR build", "Chromatic PR build (argus)"]
CHECKOUT = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"
CHROMATIC = "chromaui/action@0a7067e5ffc663a631b14db505d8a94b26e1bf2f"
REPORT = "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
TOKENS = ("CHROMATIC_PROJECT_TOKEN", "CHROMATIC_ARGUS_PROJECT_TOKEN")
PR_EVENTS = ["opened", "synchronize", "reopened", "ready_for_review"]
PREPARE = "python3 -I scripts/chromatic_pr.py"
DRAFT_GUARD = "github.event.pull_request.draft == false"
RUN_GUARD = ("github.event.workflow_run.event == 'pull_request' && "
             "github.event.workflow_run.conclusion == 'success'")
YAML_TO_JSON = """
const {readFileSync} = require('node:fs');
const {parseDocument} = require('yaml');
const workflows = JSON.parse(readFileSync(0, 'utf8'));
for (const name of Object.keys(workflows)) {
  const doc = parseDocument(workflows[name]);
  if (doc.errors.length || doc.warnings.length || doc.directives.yaml.version !== '1.2') {
    throw new Error(`Invalid workflow YAML: ${name}`);
  }
  workflows[name] = doc.toJS({maxAliasCount: 0});
}
process.stdout.write(JSON.stringify(workflows));
"""


def expression(value):
    return "${{ " + value + " }}"


def mapping(value):
    return value if isinstance(value, dict) else {}


def chromatic_step(project, token):
    inputs: dict[str, str | bool] = {
        key: expression(f"steps.artifact.outputs.{output}")
        for key, output in (("storybookBuildDir", "path"), ("branchName", "ref"),
                            ("repositorySlug", "repo"), ("chromaticSha", "sha"))
    }
    inputs.update(projectToken=expression(f"secrets.{token}"), exitZeroOnChanges=True,
                  ignoreLastBuildOnBranch=True)
    if project == "docs":
        inputs["junitReport"] = True
    return {"name": f"Publish {project} Storybook", "id": project, "uses": CHROMATIC,
            "if": f"steps.artifact.outputs.project == '{project}'", "with": inputs}


def publisher_findings(publisher):
    # Fail closed on unknown keys at every privileged scope, not just known
    # dangerous inputs. Only these commands and complete environments are allowed.
    top = {"name": "Chromatic PR publish",
           "on": {"workflow_run": {"workflows": BUILD_NAMES, "types": ["completed"]}},
           "permissions": {"actions": "read", "contents": "read", "pull-requests": "read"}}
    if (not isinstance(publisher, dict)
            or {k: v for k, v in publisher.items() if k != "jobs"} != top):
        return ["publisher workflow trigger, permissions, or top-level settings changed"]
    jobs = publisher.get("jobs")
    if not isinstance(jobs, dict) or jobs.keys() != {"publish"}:
        return ["publisher must declare one publish job"]
    job = jobs["publish"]
    settings = {"if": RUN_GUARD, "runs-on": "ubuntu-latest", "timeout-minutes": 30}
    if {k: v for k, v in mapping(job).items() if k != "steps"} != settings:
        return ["publisher job guard or execution settings changed"]
    checkout = {"uses": CHECKOUT, "with": {"ref": expression("github.sha"),
                "persist-credentials": False, "fetch-depth": 0}}
    prepare = {"name": "Verify the run artifact and current PR", "id": "artifact",
               "env": {"GH_TOKEN": expression("github.token")}, "run": PREPARE}
    summary = {
        "name": "Summarize the visual result",
        "if": "always() && steps.artifact.outputs.project != ''",
        "env": {
            key: expression(f"steps.docs.outputs.{value} || steps.argus.outputs.{value}")
            for key, value in (("BUILD_URL", "buildUrl"), ("PREVIEW", "storybookUrl"),
                               ("CHANGES", "changeCount"), ("ERRORS", "errorCount"))
        },
        "run": f"{PREPARE} summary",
    }
    report = {"if": "always() && steps.artifact.outputs.project == 'docs'", "uses": REPORT,
              "with": {"name": "chromatic-junit-report", "path": "chromatic-build-*.xml",
                       "if-no-files-found": "ignore"}}
    expected = [checkout, prepare, chromatic_step("docs", TOKENS[0]),
                chromatic_step("argus", TOKENS[1]), summary, report]
    messages = ["publisher must use a trusted checkout without credentials",
                "unapproved command, inputs, or secret outside chromaui action inputs",
                "unapproved docs Chromatic inputs or execution environment",
                "unapproved argus Chromatic inputs or execution environment",
                "unapproved summary command or environment", "unapproved report step"]
    steps = mapping(job).get("steps")
    if not isinstance(steps, list) or len(steps) != len(expected):
        return ["publisher step list changed"]
    # JSON equality also distinguishes boolean inputs from numeric inputs.
    return [error for actual, allowed, error in zip(steps, expected, messages, strict=True)
            if json.dumps(actual, sort_keys=True) != json.dumps(allowed, sort_keys=True)]


def findings(workflows):
    try:
        parsed = subprocess.run(["node", "-e", YAML_TO_JSON], cwd=ROOT / "apps/docs",
                                input=json.dumps(workflows), text=True, check=True,
                                capture_output=True, timeout=20)
        docs = json.loads(parsed.stdout)
    except (OSError, ValueError, subprocess.SubprocessError):
        return ["could not parse workflows with the locked YAML parser"]
    errors = []
    for name, doc in docs.items():
        if not isinstance(doc, dict):
            errors.append(f"{name}: workflow must be a mapping")
            continue
        on = doc.get("on")
        events = [on] if isinstance(on, str) else on or []
        bindings = re.findall(r"\$\{\{[^}]*\bsecrets\b[^}]*\}\}", json.dumps(doc), re.I)
        if (isinstance(events, (dict, list)) and "pull_request" in events
                and any(token in value.upper() for value in bindings for token in TOKENS)):
            errors.append(f"{name}: PR workflow references a Chromatic secret")
    for name in BUILDS:
        doc = mapping(docs.get(name))
        jobs = mapping(doc.get("jobs"))
        job = mapping(jobs.get("build"))
        events = mapping(doc.get("on"))
        pr = mapping(events.get("pull_request"))
        if (set(events) != {"pull_request"}
                or pr.get("types") != PR_EVENTS or job.get("if") != DRAFT_GUARD
                or jobs.keys() != {"build"} or "permissions" in job
                or doc.get("permissions") != {"contents": "read"}
                or re.search(r"\$\{\{[^}]*\bsecrets\b[^}]*\}\}", json.dumps(doc), re.I)):
            errors.append(f"{name}: expected a non-draft, read-only PR build")
    return errors + publisher_findings(docs.get(PUBLISH) or {})


if __name__ == "__main__":
    directory = ROOT / ".github/workflows"
    results = findings({path.name: path.read_text(encoding="utf-8")
                        for path in directory.iterdir()
                        if path.suffix in {".yml", ".yaml"}})
    if results:
        raise SystemExit("\n".join(results))
    print("Chromatic workflow trust-boundary check passed.")
