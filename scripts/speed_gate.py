"""Compare a completed CodSpeed CPU simulation with the reviewed CI sample."""
import json
import math
import os
import time
from pathlib import Path
from statistics import median
from urllib.request import Request, urlopen

BASELINE = Path(__file__).resolve().parents[1] / 'packages/cypher/test/perf/simulation.json'
QUERY = """
query Simulation($runId: String!) {
  repository(owner: "butshouldwe", name: "cypher") {
    run(id: $runId) {
      id status commit { hash }
      results { benchmark { uri executor } value }
    }
  }
}
"""


# The simulator omits system calls, which can dominate this mount but not the update.
REPORT_ONLY = ('packages/cypher/test/perf/hot-components.bench.tsx::CommandPalette::'
               'mount and unmount (16 units)')


def limit(samples):
    # The widest calibration range was 2.5504% of its median, rounded up to 3%.
    return max(samples) + max(max(samples) - min(samples), round(3 * median(samples) / 100))


def regressions(baseline, observed):
    if not baseline or baseline.keys() != observed.keys():
        raise ValueError('Missing baseline or benchmark inventory mismatch')
    failures = []
    for uri, samples in baseline.items():
        if (not isinstance(samples, list) or len(samples) != 10
                or any(type(n) is not int or n <= 0 for n in samples)):
            raise ValueError(f'Expected ten positive simulation samples for {uri}')
        ceiling = limit(samples)
        if uri != REPORT_ONLY and observed[uri] > ceiling:
            failures.append(f'{uri}: {observed[uri]} ns > {ceiling} ns')
    return failures

def measurements(run, run_id, commits):
    if (run['id'] != run_id or run['status'] != 'COMPLETED'
            or run['commit']['hash'] not in commits or not run['results']):
        raise ValueError('Expected a completed CodSpeed report for this upload and commit')
    observed = {}
    for result in run['results']:
        benchmark, seconds = result['benchmark'], result['value']
        uri = benchmark['uri']
        if (benchmark['executor'] != 'valgrind' or not uri or uri in observed
                or type(seconds) not in (float, int) or not math.isfinite(seconds) or seconds <= 0):
            raise ValueError(f'Invalid or duplicate simulation result: {uri}')
        observed[uri] = round(seconds * 1_000_000_000)
    return observed


def report(run_id):
    if not run_id:
        raise ValueError('CodSpeed returned no upload ID')
    body = json.dumps({'query': QUERY, 'variables': {'runId': run_id}}).encode()
    request = Request('https://gql.codspeed.io/', data=body, headers={'Content-Type': 'application/json'})
    # CI uploads asynchronously. Never use the previous commit or a branch lookup.
    for _ in range(24):
        with urlopen(request, timeout=15) as response:
            payload = json.load(response)
        if payload.get('errors'):
            raise ValueError('CodSpeed could not return the full report')
        run = payload['data']['repository']['run']
        if run and run['status'] not in ('PENDING', 'PROCESSING'):
            return run
        time.sleep(5)
    raise ValueError('Timed out waiting for CodSpeed analysis')


def main():
    try:
        baseline = json.loads(BASELINE.read_text(encoding='utf-8'))['samplesNs']
    except FileNotFoundError:
        raise SystemExit('Missing simulation baseline: restore packages/cypher/test/perf/simulation.json')
    run_id = os.environ['SIMULATION_ID']
    commits = {os.environ['GITHUB_SHA']}
    if os.environ.get('PR_HEAD'):
        commits.add(os.environ['PR_HEAD'])
    observed = measurements(report(run_id), run_id, commits)
    failures = regressions(baseline, observed)
    for uri, value in observed.items():
        bound = 'report only' if uri == REPORT_ONLY else f'limit {limit(baseline[uri])} ns'
        print(f'{uri}: {value} ns ({bound})')
    if failures:
        raise SystemExit('Simulation regression:\n' + '\n'.join(failures))


if __name__ == '__main__':
    main()
