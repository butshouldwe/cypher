import { forwardRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';

export interface TagInputProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  value: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  label: string;
}

/** Chips in a printed-border field: Enter files, Backspace withdraws. */
export const TagInput = forwardRef<HTMLDivElement, TagInputProps>(
  (
    { value, onChange, suggestions = [], placeholder = 'add a tag…', label, className, ...props },
    ref,
  ) => {
    const [draft, setDraft] = useState('');
    const matches = draft
      ? suggestions
          .filter((s) => s.toLowerCase().includes(draft.toLowerCase()) && !value.includes(s))
          .slice(0, 5)
      : [];

    const add = (tag: string) => {
      const clean = tag.trim().toLowerCase();
      if (clean && !value.includes(clean)) onChange([...value, clean]);
      setDraft('');
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Enter' && draft) {
        event.preventDefault();
        add(
          matches[0] && draft !== matches[0] && matches[0].startsWith(draft) ? matches[0] : draft,
        );
      }
      if (event.key === 'Backspace' && !draft && value.length > 0) {
        onChange(value.slice(0, -1));
      }
    };

    return (
      <div ref={ref} className={cn('cy-page-float relative w-full', className)} {...props}>
        <div className="flex min-h-[var(--cy-target-min)] w-full flex-wrap items-center gap-1.5 rounded-plate border border-line-strong bg-paper-raised px-2.5 py-1.5 transition-[border-color] duration-[var(--cy-dur-fast)] ease-cy focus-within:border-accent hover:border-ink">
          {value.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-control bg-accent-soft px-2 py-0.5 cy-chip font-mono text-[0.68rem] tracking-[0.04em] text-accent lowercase"
            >
              #{tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                onClick={() => onChange(value.filter((item) => item !== tag))}
                className="cursor-pointer border-0 bg-transparent p-0 font-mono text-[0.75rem] leading-none text-accent/70 hover:text-accent"
              >
                ×
              </button>
            </span>
          ))}
          <input
            aria-label={label}
            value={draft}
            placeholder={value.length === 0 ? placeholder : undefined}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            className="min-w-24 flex-1 border-0 bg-transparent py-0.5 font-body cy-compact-field [--field-size:0.9rem] text-ink outline-none placeholder:text-ink-faint"
          />
        </div>
        {matches.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full rounded-surface border border-line bg-paper-raised py-1 shadow-card-hover m-0 list-none p-0">
            {matches.map((match) => (
              <li key={match}>
                <button
                  type="button"
                  onClick={() => add(match)}
                  className="w-full cursor-pointer border-0 bg-transparent px-3 py-1.5 text-left font-mono text-[0.78rem] text-ink-soft hover:bg-accent-soft hover:text-ink"
                >
                  #{match}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  },
);

TagInput.displayName = 'TagInput';
