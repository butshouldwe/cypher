"""Exercise the same comparison as CI without running a benchmark or using the network."""
import sys
import tempfile
import unittest
from pathlib import Path
from subprocess import run

from scripts import speed_gate


class SpeedTest(unittest.TestCase):
    def test_limit_is_inclusive_and_one_nanosecond_over_fails(self):
        # 100–110 ms, median 105 ms. The observed range adds 10 ms above the max.
        samples = [100_000_000, 110_000_000] * 5
        for value, passed in [(119_999_999, True), (120_000_000, True), (120_000_001, False)]:
            with self.subTest(value=value):
                self.assertEqual(speed_gate.regressions({'example': samples}, {'example': value}),
                                 [] if passed else ['example: 120000001 ns > 120000000 ns'])

    def test_empty_incomplete_or_mismatched_samples_cannot_pass(self):
        observed = {'example': 100}
        for baseline in [{}, {'example': [100] * 9}, {'example': [False] * 10},
                         {'example': [0] * 10}, {'different': [100] * 10}]:
            with self.subTest(baseline=baseline), self.assertRaises(ValueError):
                speed_gate.regressions(baseline, observed)

    def test_only_palette_mount_is_advisory(self):
        update = ('packages/cypher/test/perf/interactions.bench.tsx::CommandPalette update::'
                  'type a query over 32 commands')
        baseline = {speed_gate.REPORT_ONLY: [100] * 10, update: [100] * 10}
        observed = {speed_gate.REPORT_ONLY: 500, update: 104}
        self.assertEqual(speed_gate.regressions(baseline, observed), [f'{update}: 104 ns > 103 ns'])
        del observed[speed_gate.REPORT_ONLY]
        with self.assertRaises(ValueError):
            speed_gate.regressions(baseline, observed)

    def test_only_the_uploaded_completed_simulation_can_pass(self):
        row = {'benchmark': {'uri': 'example', 'executor': 'valgrind'}, 'value': 0.012}
        report = {'id': 'run', 'commit': {'hash': 'head'}, 'status': 'COMPLETED', 'results': [row]}
        self.assertEqual(speed_gate.measurements(report, 'run', {'head'}), {'example': 12_000_000})
        for change in [{'id': 'other'}, {'commit': {'hash': 'old'}}, {'status': 'FAILURE'},
                       {'results': []}, {'results': [row, row]},
                       {'results': [dict(row, benchmark={'uri': 'example', 'executor': 'walltime'})]},
                       *({'results': [dict(row, value=v)]} for v in (None, True, 0, -1, float('nan')))]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                speed_gate.measurements(report | change, 'run', {'head'})

    def test_missing_upload_never_uses_a_previous_run(self):
        with self.assertRaises(ValueError):
            speed_gate.report('')

    def test_missing_file_explains_what_to_restore(self):
        with tempfile.TemporaryDirectory() as directory:
            script = Path(directory) / 'scripts' / 'speed_gate.py'
            script.parent.mkdir()
            script.write_bytes(Path(speed_gate.__file__).read_bytes())
            result = run([sys.executable, '-I', str(script)], capture_output=True, text=True, timeout=10)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('Missing simulation baseline', result.stderr)
