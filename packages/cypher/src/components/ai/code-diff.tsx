import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { codeDiff } from './code-diff.variants';

export interface CodeDiffProps extends ComponentPropsWithoutRef<'figure'> {
  /** Unified diff text: lines starting with +/- mark changes. */
  diff: string;
  filename?: ReactNode;
  /** Hide the copy control. */
  copyable?: boolean;
}

/*
 * Unified diff under the code-token palette. Highlighting stays a
 * build-time concern (shiki, PRD doctrine) — this renders the diff
 * structure; feed it highlighted HTML per line via <CodeDiff> children
 * replacements only if needed later.
 */
export const CodeDiff = forwardRef<HTMLElement, CodeDiffProps>(
  ({ diff, filename, copyable = true, className, ...props }, ref) => {
    const base = codeDiff();
    const [copied, setCopied] = useState(false);
    const lines = diff.replace(/\n$/, '').split('\n');

    const copy = async () => {
      try {
        await navigator.clipboard.writeText(
          lines
            .filter((l) => !l.startsWith('-'))
            .map((l) => l.replace(/^[+ ]/, ''))
            .join('\n'),
        );
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      } catch {
        /* clipboard unavailable — the button simply doesn't confirm */
      }
    };

    return (
      <figure ref={ref} className={cn(base.root(), 'm-0', className)} {...props}>
        {(filename || copyable) && (
          <figcaption className={base.bar()}>
            <span className={base.filename()}>{filename}</span>
            {copyable && (
              <button type="button" className={base.copy()} onClick={copy}>
                {copied ? 'copied ✓' : 'copy'}
              </button>
            )}
          </figcaption>
        )}
        <pre className={base.pre()}>
          <code>
            {lines.map((line, index) => {
              const kind = line.startsWith('+') ? 'add' : line.startsWith('-') ? 'del' : 'context';
              const slots = codeDiff({ kind });
              return (
                <span key={index} className={slots.line()}>
                  <span aria-hidden="true" className={slots.gutter()}>
                    {kind === 'add' ? '+' : kind === 'del' ? '−' : ''}
                  </span>
                  {line.replace(/^[+-]/, '')}
                </span>
              );
            })}
          </code>
        </pre>
      </figure>
    );
  },
);

CodeDiff.displayName = 'CodeDiff';
