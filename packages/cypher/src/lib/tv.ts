import { cn } from 'cnfast';
import { tv as lite } from 'tailwind-variants/lite';

export type { VariantProps } from 'tailwind-variants/lite';

// Public recipes use standard Tailwind groups. Components apply Cypher's
// extended groups separately when they merge the consumer's className.
function merge(classes: string | undefined): string | undefined {
  return classes && cn(classes);
}

// Wrap the factory, not the render path, so the generic slot and variant
// signatures stay intact without restating the library's types.
export const tv: typeof lite = new Proxy(lite, {
  apply(create, _this, [options]: Parameters<typeof lite>) {
    const recipe = create(options);
    type Props = Parameters<typeof recipe>[0];
    type Slots = Record<string, (input?: Props) => string | undefined>;
    let previous: Slots | undefined;
    let slots: Slots | undefined;

    function mergeResult(result: string | Slots | undefined) {
      if (!(result instanceof Object)) return merge(result);

      // Lite reuses the slot functions across calls with different props.
      if (result !== previous) {
        previous = result;
        slots = Object.fromEntries(
          Object.entries(result).map(([key, slot]) => [key, (input?: Props) => merge(slot(input))]),
        );
      }
      return slots;
    }

    return Object.assign((props?: Props) => mergeResult(recipe(props)), recipe);
  },
});
