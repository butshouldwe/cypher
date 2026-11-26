// oxlint-disable jsx-a11y/no-noninteractive-tabindex -- Fixed-width specimens need a keyboard-scrollable region on phones.
import type { ComponentType } from 'react';
import { PropMatrix } from './snapshot';

export type FamilySpecimen = readonly [label: string, Story: ComponentType];

/** The portable stories keep the original args, decorators, and theme panels. */
export function FamilyMatrix({ specimens }: { specimens: readonly FamilySpecimen[] }) {
  const components = Object.fromEntries(specimens);
  return (
    <div className="[&>figure]:block">
      <PropMatrix
        rows={{ specimen: specimens.map(([label]) => label) }}
        stackRowsOnMobile
        render={({ specimen }) => {
          const Story = components[specimen]!;
          return (
            <section
              aria-label={specimen}
              className="w-full min-w-0 overflow-x-auto p-1 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
              data-specimen={specimen}
              tabIndex={0}
            >
              <Story />
            </section>
          );
        }}
      />
    </div>
  );
}
