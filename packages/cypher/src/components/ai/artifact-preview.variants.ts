import { tv, type VariantProps } from 'tailwind-variants';

export const artifactPreview = tv({
  slots: {
    root: 'flex w-full flex-col overflow-hidden rounded-surface border border-line bg-paper-raised shadow-card',
    bar: 'flex items-center gap-3 border-b border-line px-4 py-2',
    name: 'truncate font-mono text-[0.72rem] font-medium text-ink',
    kind: 'rounded-control border border-line-strong px-2 py-px font-mono text-[0.58rem] tracking-[0.1em] text-ink-muted uppercase',
    actions: 'ml-auto flex items-center gap-2',
    stage: 'relative min-h-40 bg-canvas',
    state: 'absolute inset-0 flex items-center justify-center',
  },
  variants: {},
});

export type ArtifactPreviewVariants = VariantProps<typeof artifactPreview>;
