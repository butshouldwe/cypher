// A page can supply any data-theme, including names inherited from Object.
export function hasTheme<T extends object>(
  registry: T,
  name: string | undefined,
): name is keyof T & string {
  return name !== undefined && Object.hasOwn(registry, name);
}
