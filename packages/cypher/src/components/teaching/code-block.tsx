import { forwardRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface CodeBlockProps extends ComponentPropsWithoutRef<'figure'> {
  code: string;
  language?: string;
  filename?: string;
  /** 1-indexed lines to emphasize. */
  highlightLines?: number[];
  showLineNumbers?: boolean;
  copyable?: boolean;
}

/*
 * The teaching code block: filename + language tab, copy, line numbers, and
 * line-range emphasis, on the theme's code palette. Full syntax
 * highlighting stays a build-time concern (shiki, PRD doctrine) — feed
 * highlighted lines as children of a wrapper if needed; this renders clean
 * mono code with the structural affordances a walkthrough needs.
 */
export const CodeBlock = forwardRef<HTMLElement, CodeBlockProps>(
  (
    {
      code,
      language,
      filename,
      highlightLines = [],
      showLineNumbers = true,
      copyable = true,
      className,
      ...props
    },
    ref,
  ) => {
    const [copied, setCopied] = useState(false);
    const lines = code.replace(/\n$/, '').split('\n');
    const hot = new Set(highlightLines);
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      } catch {
        /* clipboard unavailable */
      }
    };
    return (
      <figure
        ref={ref}
        className={cn(
          'my-6 overflow-hidden rounded-surface border border-line bg-[var(--cy-code-bg)]',
          className,
        )}
        {...props}
      >
        {(filename || language || copyable) && (
          <figcaption className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
            <span className="flex items-center gap-2.5 pointer-coarse:min-w-0 pointer-coarse:[overflow-wrap:anywhere] font-mono text-[0.7rem] text-[var(--cy-code-comment)]">
              {filename && <span className="text-[var(--cy-code-fg)]">{filename}</span>}
              {language && (
                <span className="rounded-plate border border-line px-1.5 py-px text-[0.58rem] tracking-[0.08em] uppercase">
                  {language}
                </span>
              )}
            </span>
            {copyable && (
              <button
                type="button"
                onClick={copy}
                className="cy-tap-target cursor-pointer rounded-control border border-line px-2.5 py-0.5 font-mono text-[0.6rem] font-medium tracking-[0.1em] text-[var(--cy-code-comment)] uppercase transition-colors duration-[var(--cy-dur-productive)] ease-productive hover:text-[var(--cy-code-fg)]"
              >
                {copied ? 'copied ✓' : 'copy'}
              </button>
            )}
          </figcaption>
        )}
        <pre className="m-0 overflow-x-auto py-2.5 font-mono text-[0.8rem] leading-[1.7]">
          <code>
            {lines.map((line, i) => (
              <span
                key={i}
                className={cn(
                  'flex px-4',
                  hot.has(i + 1) &&
                    'bg-accent-soft/50 shadow-[inset_var(--cy-border-heavy)_0_0_var(--cy-accent)]',
                )}
              >
                {showLineNumbers && (
                  <span
                    aria-hidden="true"
                    className="mr-4 inline-block w-6 shrink-0 text-right text-[var(--cy-code-comment)] select-none tabular-nums opacity-90"
                  >
                    {i + 1}
                  </span>
                )}
                <span className="text-[var(--cy-code-fg)] whitespace-pre">{line || ' '}</span>
              </span>
            ))}
          </code>
        </pre>
      </figure>
    );
  },
);
CodeBlock.displayName = 'CodeBlock';
