import { beforeEach } from 'vitest';
import { expectedFailures } from './story-failures.mjs';

// Storybook creates the tests. Apply Vitest's expected-failure flag only once
// the specific play assertion has failed, never on a render or setup error.
beforeEach(({ onTestFailed }) => {
  onTestFailed(({ task }) => {
    const reason = expectedFailures.get(task.meta.storyId);
    const errors = task.result.errors;
    if (
      reason &&
      errors?.length === 1 &&
      errors[0].message.includes(reason) &&
      errors[0].message.includes('expected document not to contain element')
    ) {
      task.fails = true;
      task.meta.expectedFailure = reason;
    }
  });
});
