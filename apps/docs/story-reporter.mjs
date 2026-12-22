import { expectedFailures } from './story-failures.mjs';

export default class StoryReporter {
  onTestRunEnd(modules) {
    if (expectedFailures.size > 1) throw new Error('Do not extend the story failure list');
    const seen = new Set();
    let known = 0;
    let audited = 0;
    let violations = 0;
    for (const module of modules) {
      for (const test of module.children.allTests()) {
        const { storyId, reports, expectedFailure } = test.meta();
        if (!storyId || test.result().state === 'skipped') {
          throw new Error(`Unexecuted story: ${test.fullName}`);
        }
        seen.add(storyId);
        if (expectedFailures.has(storyId)) {
          if (!expectedFailure && test.result().state === 'passed') {
            throw new Error(`Unexpected pass: remove ${storyId} from story-failures.mjs`);
          }
          if (expectedFailure) {
            known++;
            console.warn(`Expected failure: ${storyId}: ${expectedFailure}`);
          }
        }
        const audit = reports?.find((report) => report.type === 'a11y');
        if (audit?.result.violations) {
          audited++;
          violations += audit.result.violations.length;
          if (audit.result.violations.length) {
            console.log(`axe ${storyId}: ${audit.result.violations.map((v) => v.id).join(', ')}`);
          }
        }
      }
    }
    if (!seen.size) throw new Error('No stories collected');
    for (const id of expectedFailures.keys()) {
      if (!seen.has(id)) throw new Error(`Missing story: remove ${id} from story-failures.mjs`);
    }
    console.log(
      `${seen.size} stories; expected failures: ${known}; axe (report only): ${violations} violations in ${audited} audits`,
    );
  }
}
