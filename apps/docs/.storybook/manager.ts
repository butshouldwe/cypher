/*
 * The manager wears the bold house colors: Cypher (the scored bout) chrome
 * around whichever theme the canvas is proving — dark ground, mono voice,
 * signal-teal accent, The Turn as the mark. Values mirror
 * themes/cypher/tokens.json — the manager can't read CSS custom
 * properties, so these are pinned copies (regenerate by eye if cypher's
 * palette ever shifts).
 */
import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

addons.setConfig({
  sidebar: { showRoots: true },
  theme: create({
    base: 'dark',

    brandTitle: 'Cypher by butshouldwe?',
    brandUrl: 'https://butshouldwe.com',
    brandImage: './cypher-wordmark.svg',
    brandTarget: '_blank',

    colorPrimary: '#4dd6c6',
    colorSecondary: '#4dd6c6',

    appBg: '#101013',
    appContentBg: '#17171c',
    appPreviewBg: '#101013',
    appBorderColor: 'rgba(240, 239, 232, 0.16)',
    appBorderRadius: 6,

    // The bout speaks mono; longform docs pages keep their own serif via
    // preview-head styles — this is chrome, not prose.
    fontBase: "'Red Hat Mono', ui-monospace, 'Cascadia Mono', monospace",
    fontCode: "'Red Hat Mono', 'Courier New', monospace",

    textColor: '#f0efe8',
    textInverseColor: '#101013',
    textMutedColor: '#a3a299',

    barTextColor: '#a3a299',
    barHoverColor: '#4dd6c6',
    barSelectedColor: '#4dd6c6',
    barBg: '#17171c',

    inputBg: '#0c0c10',
    inputBorder: 'rgba(240, 239, 232, 0.36)',
    inputTextColor: '#f0efe8',
    inputBorderRadius: 4,

    buttonBg: '#17171c',
    buttonBorder: 'rgba(240, 239, 232, 0.36)',
    booleanBg: '#1d1d23',
    booleanSelectedBg: '#0c0c10',
  }),
});
