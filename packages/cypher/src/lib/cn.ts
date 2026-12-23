import { clsx, createTailwindMerge, getDefaultConfig, type ClassNameFunction } from 'cnfast';

const merge = createTailwindMerge(() => {
  const defaults = getDefaultConfig();
  const { theme } = defaults;
  return {
    ...defaults,
    theme: {
      ...theme,
      radius: [...theme.radius, 'surface', 'plate', 'control', 'focus'],
      ease: [...theme.ease, 'cy', 'settle', 'productive', 'expressive'],
      shadow: [
        ...theme.shadow,
        'card',
        'card-hover',
        'rest',
        'raised',
        'overlay',
        'popover',
        'toast',
      ],
    },
    // cnfast groups arbitrary properties before it checks ordinary class groups.
    // Link Text's weight property to font utilities in both directions.
    conflictingClassGroups: {
      ...defaults.conflictingClassGroups,
      'font-weight': ['arbitrary..font-weight'],
      'arbitrary..font-weight': ['font-weight'],
    },
  };
});

/** Merges conditional classes with Cypher's Tailwind theme. */
export const cn: ClassNameFunction = (...inputs) => {
  const first = inputs[0];
  if (Array.isArray(first) && 'raw' in first) {
    // Interleave cooked segments and values before merging, even inside a utility.
    let joined = String(first[0]);
    for (let i = 1; i < first.length; i++) {
      joined += clsx(inputs[i]) + first[i];
    }
    return merge.mergeString(joined);
  }
  return merge.mergeString(clsx(...inputs));
};
