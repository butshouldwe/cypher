import { tv, type VariantProps } from 'tailwind-variants';

/*
 * The reading system for markup Prose does not author (MDX, CMS, rendered
 * Markdown). It styles descendants by necessity, so the whole editorial
 * voice lives in one container.
 *
 * Rhythm is single-direction: every block owns its space-before (margin-top
 * only), the first child resets flush, and the element right after a heading
 * tugs up close. That removes margin-collapse fights and makes a heading hug
 * the text it introduces. Type is fluid (clamp) so it never overflows a
 * 375px column and opens up on a wide one. Numerals read as oldstyle in
 * running text and switch to tabular inside tables. Colour comes only from
 * the theme's semantic --cy-* tokens, so all ten worlds re-voice on a
 * data-theme swap.
 *
 * Blockquote reproduces the `Blockquote` component's hanging-mark pull-quote
 * grammar for raw <blockquote> too — see the list comment further down for
 * why that lives as plain CSS in styles.css rather than here.
 */
export const prose = tv({
  base: [
    // `cy-prose` is not a styling hook here — it's the published CSS contract
    // (styles.css) that markup Prose doesn't author (MDX/CMS/rendered
    // Markdown) reaches for directly via `class="cy-prose"`. Carrying the
    // literal class name is how this component *references* that contract
    // instead of re-declaring it: the list grammar below lives in exactly
    // one place (see the list comment further down), never as parallel
    // Tailwind arbitrary variants here and plain CSS there.
    'cy-prose',
    // Reading column: essay measure, the theme's body face, fluid body size.
    // overflow-wrap keeps long URLs and inline code from breaking a phone column.
    'max-w-[var(--cy-measure-essay)] font-body text-ink break-words',
    'text-[clamp(1rem,0.965rem_+_0.18vw,1.0625rem)] leading-[1.75] oldstyle-nums',

    // Single-direction vertical rhythm.
    '[&>:first-child]:mt-0',
    '[&_p]:mt-6 [&_p]:text-pretty',
    '[&_:is(h1,h2,h3,h4,h5,h6)+*]:mt-3',
    '[&_:is(h1,h2,h3,h4,h5,h6)]:scroll-mt-20',

    // Heading scale: fluid display sizes, space-before that grows with prominence.
    '[&_h1]:mt-[1.6em] [&_h1]:font-display [&_h1]:text-[clamp(1.9rem,1.55rem_+_1.6vw,2.5rem)] [&_h1]:leading-[1.12] [&_h1]:font-semibold [&_h1]:tracking-[-0.015em] [&_h1]:text-balance',
    '[&_h2]:mt-[1.9em] [&_h2]:font-display [&_h2]:text-[clamp(1.5rem,1.3rem_+_0.9vw,1.9rem)] [&_h2]:leading-[1.18] [&_h2]:font-semibold [&_h2]:tracking-[-0.01em] [&_h2]:text-balance',
    '[&_h3]:mt-[1.8em] [&_h3]:font-display [&_h3]:text-[clamp(1.2rem,1.1rem_+_0.5vw,1.375rem)] [&_h3]:leading-[1.3] [&_h3]:font-semibold [&_h3]:tracking-[-0.005em] [&_h3]:text-balance',
    '[&_h4]:mt-[1.7em] [&_h4]:font-display [&_h4]:text-[clamp(1.05rem,1rem_+_0.25vw,1.15rem)] [&_h4]:leading-[1.4] [&_h4]:font-semibold [&_h4]:text-balance',
    '[&_h5]:mt-[1.8em] [&_h5]:font-display [&_h5]:text-[0.95rem] [&_h5]:leading-[1.45] [&_h5]:font-semibold',
    // h6 is the mono eyebrow: the technical half of the literary-technical voice.
    '[&_h6]:mt-[1.8em] [&_h6]:font-mono [&_h6]:text-[0.78rem] [&_h6]:leading-[1.4] [&_h6]:font-medium [&_h6]:tracking-[0.12em] [&_h6]:text-ink-muted [&_h6]:uppercase',

    // Links: evidence-ink with a printed underline that clears descenders and
    // thickens to solid on hover. Distinguished by more than colour alone.
    '[&_a]:text-accent [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-[0.17em] [&_a]:decoration-[color-mix(in_oklab,var(--cy-accent)_40%,transparent)] [&_a]:transition-colors [&_a]:duration-150',
    'hover:[&_a]:text-accent-deep hover:[&_a]:decoration-current',

    // Emphasis + annotation. mark echoes the ::selection tint.
    '[&_strong]:font-semibold [&_b]:font-semibold [&_em]:italic [&_i]:italic',
    '[&_mark]:box-decoration-clone [&_mark]:rounded-[var(--cy-radius-focus)] [&_mark]:bg-accent-soft [&_mark]:px-1 [&_mark]:py-0.5 [&_mark]:text-ink',

    // Inline code: the theme's dedicated code surface, tinted off the running text.
    '[&_code]:rounded-plate [&_code]:bg-[var(--cy-code-bg)] [&_code]:px-[0.4em] [&_code]:py-[0.15em] [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:normal-nums',
    // Let highlighted blocks inherit from pre, not the inline code rule.
    '[&_code:not(pre_code)]:text-[color:var(--cy-code-fg)] [&_a_code]:underline',
    // Code block: a bordered plate that scrolls rather than overflowing the page.
    // The inline-code chrome is neutralised so <pre><code> reads as one surface.
    '[&_pre]:mt-6 [&_pre]:overflow-x-auto [&_pre]:rounded-plate [&_pre]:border [&_pre]:border-line [&_pre]:bg-[var(--cy-code-bg)] [&_pre]:text-[color:var(--cy-code-fg)] [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-[0.85em] [&_pre]:leading-[1.7] [&_pre]:[tab-size:2] [&_pre]:normal-nums',
    '[&_pre_code]:rounded-none [&_pre_code]:border-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[1em]',

    // Lists: the dash bullet, mono accent ordinal, and mid-dot nesting are
    // CYPHER-LIST-STYLING's shipped CSS contract, not Tailwind here — see
    // the `.cy-prose ul/ol/li` rules in styles.css for the one definition
    // (flex-column rhythm, marker vocabulary, token-only color). Prose gets
    // it for free from the `cy-prose` class above; nothing about lists is
    // re-declared in this file.

    // Blockquote: the hanging-mark pull-quote grammar is
    // CYPHER-BLOCKQUOTE-STYLING's shipped CSS contract, not Tailwind here —
    // see the `.cy-prose blockquote` rules in styles.css for the one
    // definition (ruled frame, hanging mark, display-scale italic claim,
    // token-only color). Prose gets it for free from the `cy-prose` class
    // above; nothing about blockquote is re-declared in this file.

    // Tables: a printed ledger that scrolls inside its own box on a phone.
    // block + w-max lets a narrow table stay natural and a wide one scroll.
    // Figures align on tabular numerals.
    '[&_table]:mt-6 [&_table]:block [&_table]:w-max [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-[length:var(--cy-type-compact-size,0.9rem)] [&_table]:leading-[var(--cy-type-compact-leading,inherit)] [&_table]:tabular-nums',
    '[&_caption]:mb-3 [&_caption]:text-left [&_caption]:font-mono [&_caption]:text-[0.72rem] [&_caption]:tracking-[0.08em] [&_caption]:text-ink-muted [&_caption]:uppercase',
    '[&_th]:border-b [&_th]:border-line-strong [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-left [&_th]:font-display [&_th]:font-semibold',
    '[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-baseline',

    // Figures + images: fluid, framed with a hairline so light art holds its edge.
    '[&_figure]:mt-6 [&_img]:mt-6 [&_img]:block [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-plate [&_img]:border [&_img]:border-line',
    '[&_figure_img]:mt-0 [&_figure_img]:mx-auto',
    '[&_figcaption]:mt-3 [&_figcaption]:text-center [&_figcaption]:font-mono [&_figcaption]:text-[0.72rem] [&_figcaption]:leading-[1.5] [&_figcaption]:tracking-[0.06em] [&_figcaption]:text-ink-muted',

    // Section break.
    '[&_hr]:my-12 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-line',
  ],
  variants: {},
});

export type ProseVariants = VariantProps<typeof prose>;
