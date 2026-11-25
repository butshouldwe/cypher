// The barrel owns membership; these roots name its supported family subpaths.
export const familyRoots = {
  ui: 'components/ui',
  ai: 'components/ai',
  brand: 'components/brand',
  charts: 'components/charts',
  diagrams: 'diagrams',
  experimental: 'components/experimental',
  expressive: 'components/expressive',
  idle: 'components/idle',
  layout: 'components/layout',
  media: 'components/media',
  stretch: 'components/stretch',
  teaching: 'components/teaching',
  theme: 'theme',
  tokens: 'tokens',
  text: 'text',
  providers: 'providers',
} as const;

export type Family = keyof typeof familyRoots;
export const families = Object.keys(familyRoots) as Family[];

export const isFamilyModule = (family: Family, specifier: string): boolean => {
  const root = `./${familyRoots[family]}`;
  return specifier === root || specifier.startsWith(`${root}/`);
};

// Parses the barrel's explicit named re-exports, including inline type exports.
// Keeping the clause intact preserves aliases, type markers and module identity.
const namedExportPattern = /export\s+(type\s+)?\{([^}]+)\}\s+from\s+['"]([^'"]+)['"];?/g;

export const namedExports = (source: string): { clause: string; specifier: string }[] => {
  const declarations = source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  if (declarations.replace(namedExportPattern, '').trim() !== '') {
    throw new Error('Family surfaces require explicit named re-exports only');
  }
  return Array.from(declarations.matchAll(namedExportPattern), (match) => ({
    clause: `${match[1] ?? ''}{${match[2]}}`,
    specifier: match[3]!,
  }));
};
