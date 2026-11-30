"""Regression checks for the split Chromatic workflows."""
import unittest
from pathlib import Path

from scripts.check_chromatic_gates import findings


class GateTest(unittest.TestCase):
    def setUp(self):
        root = Path(__file__).resolve().parents[1] / ".github/workflows"
        self.workflows = {p.name: p.read_text(encoding="utf-8")
                          for p in root.iterdir() if p.suffix in {".yml", ".yaml"}}

    def test_workflows_obey_the_trust_boundary(self):
        self.assertEqual(findings(self.workflows), [])

    def test_requires_last_build_seeding_disabled_for_each_project(self):
        name = "chromatic-pr-publish.yml"
        option = "          ignoreLastBuildOnBranch: true\n"
        first, middle, last = self.workflows[name].split(option)
        for project, without in (("docs", first + middle + option + last),
                                 ("argus", first + option + middle + last)):
            diagnostic = f"unapproved {project} Chromatic inputs or execution environment"
            self.assertIn(diagnostic, findings(self.workflows | {name: without}))

    def test_planted_violations_are_rejected(self):
        name = "chromatic-pr-publish.yml"
        publish = self.workflows.get(name, "")
        for label, old, new, reason in (
            ("upstream branch", "ref: ${{ github.sha }}",
             "ref: ${{ github.event.workflow_run.head_branch }}", "trusted checkout"),
            ("PR head", "ref: ${{ github.sha }}", "ref: refs/pull/24/head",
             "trusted checkout"),
            ("node", "run: python3 -I scripts/chromatic_pr.py\n",
             "run: node $RUNNER_TEMP/storybook/preview.js\n", "unapproved command"),
            ("npm", "run: python3 -I scripts/chromatic_pr.py\n",
             "run: npm install --prefix $RUNNER_TEMP/storybook\n", "unapproved command"),
            ("pnpm", "run: python3 -I scripts/chromatic_pr.py\n",
             "run: pnpm --dir $RUNNER_TEMP/storybook start\n", "unapproved command"),
            ("token in env", "GH_TOKEN: ${{ github.token }}",
             "GH_TOKEN: ${{ secrets.CHROMATIC_PROJECT_TOKEN }}", "secret outside"),
        ):
            with self.subTest(reason=reason, replacement=new):
                self.assertEqual(publish.count(old), 1)
                mutant = dict(self.workflows, **{name: publish.replace(old, new, 1)})
                result = findings(mutant)
                self.assertTrue(any(reason in item for item in result), result)
                print(f"red control: {label} -> {reason}")

    def test_planted_pr_secret_is_rejected(self):
        name = "chromatic-pr.yml"
        self.assertIn(name, self.workflows)
        mutant = dict(self.workflows)
        mutant[name] += "\nenv:\n  TOKEN: ${{ secrets['CHROMATIC_PROJECT_TOKEN'] }}\n"
        self.assertTrue(any("PR workflow references" in item for item in findings(mutant)))
        print("red control: secret in PR workflow -> PR workflow references a secret")

    def test_rejects_full_command_and_action_environment_drift(self):
        name = "chromatic-pr-publish.yml"
        publish = self.workflows[name]
        command = "run: python3 -I scripts/chromatic_pr.py"
        inputs = "        with:\n          projectToken:"
        for label, old, new, reason in (
            ("YAML continuation", command, command + "\n          && node --version",
             "unapproved command"),
            ("NODE_OPTIONS", inputs,
             "        env:\n          NODE_OPTIONS: --no-warnings\n" + inputs,
             "execution environment"),
            ("workflow defaults", "jobs:\n", "defaults:\n  run:\n    shell: bash\njobs:\n",
             "top-level settings"),
            ("command directory", command, "working-directory: .\n        " + command,
             "unapproved command"),
            ("unknown action input", inputs,
             "        with:\n          unexpected: harmless\n          projectToken:",
             "Chromatic inputs"),
        ):
            with self.subTest(label=label):
                self.assertIn(old, publish)
                mutant = dict(self.workflows, **{name: publish.replace(old, new, 1)})
                result = findings(mutant)
                self.assertTrue(any(reason in item for item in result), result)
                print(f"red control: {label} -> {reason}")


if __name__ == "__main__":
    unittest.main()
