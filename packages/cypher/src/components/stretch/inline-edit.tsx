import { forwardRef, useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface InlineEditProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  value: string;
  onChange: (next: string) => void;
  label: string;
  placeholder?: string;
}

/**
 * Click-to-edit: reads as printed text, edits as a printed-border field.
 * Enter saves, Escape cancels, blur saves.
 */
export const InlineEdit = forwardRef<HTMLDivElement, InlineEditProps>(
  (
    { value, onChange, label, placeholder = 'empty — click to write', className, ...props },
    ref,
  ) => {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      if (editing) inputRef.current?.select();
    }, [editing]);

    const commit = () => {
      setEditing(false);
      if (draft !== value) onChange(draft);
    };

    return (
      <div ref={ref} className={cn('inline-flex min-w-0 items-center', className)} {...props}>
        {editing ? (
          <input
            ref={inputRef}
            aria-label={label}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commit();
              if (event.key === 'Escape') {
                setDraft(value);
                setEditing(false);
              }
            }}
            className={cn(
              'w-full min-w-32 rounded-plate border border-accent bg-paper-raised px-2 py-1',
              'font-body cy-compact-field text-ink',
            )}
          />
        ) : (
          <button
            type="button"
            aria-label={`Edit ${label}`}
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
            className={cn(
              'cursor-text rounded-plate border border-transparent bg-transparent px-2 py-1 text-left',
              'font-body cy-compact-field text-ink transition-colors duration-[var(--cy-dur-fast)] ease-cy',
              'hover:border-line-strong',
              !value && 'text-ink-faint italic',
            )}
          >
            {value || placeholder}
          </button>
        )}
      </div>
    );
  },
);

InlineEdit.displayName = 'InlineEdit';
