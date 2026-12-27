// Keep the rhythmic spacing responsive to density without scaling page gutters
// or the minimum interactive target size.
export const DENSITY_SCALED = new Map([
  ['space.stackTight', 'length'],
  ['space.stack', 'length'],
  ['space.stackLoose', 'length'],
  ['space.sectionBlock', 'length-or-clamp'],
]);

/**
 * path in tokens.json → CSS custom property → Tailwind theme variables
 * (order = emit order). Deprecated shadcn-era aliases stay beside the
 * semantic entry they bridge until their components are rebuilt.
 */
export const TOKEN_MAP = [
  ['color.surface.canvas', '--cy-surface-canvas', '--color-canvas', '--color-background'],
  ['color.surface.paper', '--cy-surface-paper', '--color-paper'],
  [
    'color.surface.paperRaised',
    '--cy-surface-paper-raised',
    '--color-paper-raised',
    '--color-secondary',
  ],
  ['color.surface.pressed', '--cy-surface-pressed', '--color-pressed', '--color-muted'],
  [
    'color.ink.default',
    '--cy-ink',
    '--color-ink',
    '--color-foreground',
    '--color-secondary-foreground',
  ],
  ['color.ink.soft', '--cy-ink-soft', '--color-ink-soft'],
  ['color.ink.muted', '--cy-ink-muted', '--color-ink-muted', '--color-muted-foreground'],
  ['color.ink.faint', '--cy-ink-faint', '--color-ink-faint'],
  ['color.line.default', '--cy-line', '--color-line', '--color-border', '--color-input'],
  ['color.line.strong', '--cy-line-strong', '--color-line-strong'],
  ['color.line.grid', '--cy-line-grid'],
  ['color.accent.default', '--cy-accent', '--color-accent', '--color-primary', '--color-ring'],
  ['color.accent.deep', '--cy-accent-deep', '--color-accent-deep'],
  ['color.accent.soft', '--cy-accent-soft', '--color-accent-soft'],
  [
    'color.accent.on',
    '--cy-on-accent',
    '--color-on-accent',
    '--color-primary-foreground',
    '--color-destructive-foreground',
  ],
  ['color.state.flag', '--cy-flag', '--color-flag', '--color-destructive'],
  ['color.state.affirm', '--cy-affirm', '--color-affirm'],
  ['color.status.accepted', '--cy-status-accepted', '--color-status-accepted'],
  ['color.status.proposed', '--cy-status-proposed', '--color-status-proposed', '--color-warning'],
  ['color.status.superseded', '--cy-status-superseded', '--color-status-superseded'],
  ['color.status.rejected', '--cy-status-rejected', '--color-status-rejected'],
  ['color.code.bg', '--cy-code-bg'],
  ['color.code.fg', '--cy-code-fg'],
  ['color.code.key', '--cy-code-key'],
  ['color.code.string', '--cy-code-string'],
  ['color.code.comment', '--cy-code-comment'],
  ['color.code.keyword', '--cy-code-keyword'],
  ['color.code.symbol', '--cy-code-symbol'],
  ['color.code.constant', '--cy-code-constant'],
  ['color.code.fn', '--cy-code-fn'],
  ['typography.families.display', '--cy-font-display', '--font-display'],
  ['typography.families.body', '--cy-font-body', '--font-body'],
  ['typography.families.mono', '--cy-font-mono', '--font-mono'],
  ...['display', 'headline', 'title', 'body', 'compact', 'label', 'annotation', 'meta'].flatMap(
    (role) =>
      ['size', 'leading', 'tracking', 'weight'].map((axis) => [
        `typography.scale.${role}.${axis}`,
        `--cy-type-${role}-${axis}`,
      ]),
  ),
  ['space.pageInline', '--cy-page-inline'],
  ['space.sectionBlock', '--cy-section-block'],
  ['space.pageMax', '--cy-page-max'],
  ['space.measure', '--cy-measure'],
  ['space.measureEssay', '--cy-measure-essay'],
  ['space.stackTight', '--cy-stack-tight'],
  ['space.stack', '--cy-stack'],
  ['space.stackLoose', '--cy-stack-loose'],
  ['radius.surface', '--cy-radius-surface', '--radius-surface', '--radius-lg', '--radius-xl'],
  ['radius.plate', '--cy-radius-plate', '--radius-plate', '--radius-md'],
  ['radius.control', '--cy-radius-control', '--radius-control'],
  ['radius.focus', '--cy-radius-focus', '--radius-focus', '--radius-sm'],
  ['border.hairline', '--cy-border-hairline'],
  ['border.strong', '--cy-border-strong'],
  ['border.heavy', '--cy-border-heavy'],
  ['shadow.card', '--cy-shadow-card', '--shadow-card'],
  ['shadow.cardHover', '--cy-shadow-card-hover', '--shadow-card-hover'],
  // Elevation scale (DESIGN-DNA roadmap): named levels components share.
  ['shadow.rest', '--cy-shadow-rest', '--shadow-rest'],
  ['shadow.raised', '--cy-shadow-raised', '--shadow-raised'],
  ['shadow.overlay', '--cy-shadow-overlay', '--shadow-overlay'],
  ['shadow.popover', '--cy-shadow-popover', '--shadow-popover'],
  ['shadow.toast', '--cy-shadow-toast', '--shadow-toast'],
  ['shadow.focusRing', '--cy-focus-ring'],
  ['shadow.color', '--cy-shadow-color'],
  ['texture.image', '--cy-texture-image'],
  ['texture.size', '--cy-texture-size'],
  ['motion.ease', '--cy-ease', '--ease-cy'],
  ['motion.easeSettle', '--cy-ease-settle', '--ease-settle'],
  ['motion.durFast', '--cy-dur-fast'],
  ['motion.durBase', '--cy-dur-base'],
  ['motion.durSlow', '--cy-dur-slow'],
  ['diagram.nodeStroke', '--cy-diagram-node-stroke'],
  ['diagram.edgeStroke', '--cy-diagram-edge-stroke'],
  ['diagram.labelSize', '--cy-diagram-label-size'],
  ['diagram.labelTracking', '--cy-diagram-label-tracking'],
  ['chart.track', '--cy-chart-track'],
  ['chart.series.0', '--cy-chart-series-1'],
  ['chart.series.1', '--cy-chart-series-2'],
  ['chart.series.2', '--cy-chart-series-3'],
  ['chart.series.3', '--cy-chart-series-4'],
  ['chart.series.4', '--cy-chart-series-5'],
  ['chart.barRadius', '--cy-chart-bar-radius'],
  ['logo.font', '--cy-logo-font'],
  ['diagram.node.borderWidth', '--cy-diagram-node-border-width'],
  ['diagram.node.borderColor', '--cy-diagram-node-border'],
  ['diagram.node.backgroundColor', '--cy-diagram-node-bg'],
  ['diagram.node.fontFamily', '--cy-diagram-node-font'],
  ['diagram.node.fontSize', '--cy-diagram-node-font-size'],
  ['diagram.edge.color', '--cy-diagram-edge'],
  ['diagram.grid.size', '--cy-diagram-grid-size'],
  ['diagram.grid.color', '--cy-diagram-grid'],
  ['diagram.label.fontFamily', '--cy-diagram-label-font'],
  ['diagram.label.backgroundColor', '--cy-diagram-label-bg'],
  ['diagram.label.padding', '--cy-diagram-label-padding'],
  ['interaction.targetMin', '--cy-target-min'],
  ['interaction.stateHover', '--cy-state-hover', '--color-state-hover'],
  ['interaction.statePress', '--cy-state-press', '--color-state-press'],
  ['motion.easeProductive', '--cy-ease-productive', '--ease-productive'],
  ['motion.easeExpressive', '--cy-ease-expressive', '--ease-expressive'],
  ['motion.durProductive', '--cy-dur-productive'],
  ['motion.durExpressive', '--cy-dur-expressive'],
  ['interaction.hoverLift', '--cy-hover-lift'],
  ['interaction.pressShift', '--cy-press-shift'],
];

/**
 * Optional control typography (Button, Badge, ToggleGroup, Label).
 * path in tokens.json → CSS custom property. Unset fields reset at each theme
 * boundary so each control's own var() fallback applies, even in nested themes.
 * No Tailwind bridge: components read these properties directly.
 */
export const OPTIONAL_TOKEN_MAP = [
  ['typography.control.family', '--cy-control-font'],
  ['typography.control.weight', '--cy-control-weight'],
  ['typography.control.weightPressed', '--cy-control-weight-pressed'],
  ['typography.control.tracking', '--cy-control-tracking'],
  ['typography.control.case', '--cy-control-case'],
];

export const chartSeriesProperty = (index) => `--cy-chart-${index + 1}`;
