export function measureLabel(element: SVGTextElement) {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return undefined;
  const style = getComputedStyle(element);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.letterSpacing = style.letterSpacing;
  return (name: string) => context.measureText(name).width;
}

export function fitRowLabels(
  labels: { label: string }[],
  width: number,
  element: SVGTextElement,
  padding = 8,
) {
  const measure = measureLabel(element);
  if (!measure) return undefined;
  const limit = Math.max(56, Math.floor(width / 2));
  let left = 56;
  const names = labels.map(({ label }) => {
    const size = Math.ceil(measure(label)) + padding;
    left = Math.max(left, Math.min(limit, size));
    if (size <= limit) return label;
    let prefix = '';
    for (const { segment } of new Intl.Segmenter().segment(label)) {
      if (measure(`${prefix}${segment}…`) > limit - padding) break;
      prefix += segment;
    }
    return `${prefix}…`;
  });
  return { left, names, measure };
}
