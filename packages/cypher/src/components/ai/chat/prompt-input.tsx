import {
  forwardRef,
  useRef,
  useState,
  type ReactElement,
  type ComponentPropsWithRef,
  type SyntheticEvent,
  type ComponentPropsWithoutRef,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

export type PromptSuggestion = (
  input: ReactElement<ComponentPropsWithRef<'textarea'> & { value: string }>,
  change: (value: string) => void,
) => { field: ReactNode; action: ReactNode };

function atEnd(area: HTMLTextAreaElement) {
  return area.selectionStart === area.value.length && area.selectionEnd === area.value.length;
}

/** Supply the whole proposed message. Acceptance also updates onValueChange. */
export function usePromptSuggestion(
  completion: string | undefined,
  onAccept?: (message: string) => void,
): PromptSuggestion {
  const [field, setField] = useState<HTMLTextAreaElement | null>(null);
  const [dismissed, dismiss] = useState<string>();
  const [composing, compose] = useState(false);
  const [offset, setOffset] = useState(0);
  const undo = useRef<{ before: string; after: string } | null>(null);

  function check({ currentTarget: area, type }: SyntheticEvent<HTMLTextAreaElement>) {
    // During input the old height can still be one line, before auto-resize.
    const scrolledAway =
      type !== 'change' && area.scrollHeight - area.clientHeight - area.scrollTop > 1;
    setField(
      area === area.ownerDocument.activeElement && atEnd(area) && !scrolledAway ? area : null,
    );
    setOffset(area.scrollTop);
  }

  return (input, change) => {
    const { value, disabled } = input.props;
    const suffix =
      field &&
      !disabled &&
      !composing &&
      value &&
      completion !== dismissed &&
      completion?.startsWith(value)
        ? completion.slice(value.length)
        : '';
    function accept() {
      if (!suffix || !field || !atEnd(field) || field.value !== value) return;
      const after = value + suffix;
      // End the typing group without blurring. Otherwise WebKit undoes the
      // last typed characters together with the completion.
      field.setSelectionRange(0, 0);
      field.setSelectionRange(value.length, value.length);
      // Native edits participate in browser undo. Keep a single keyboard undo
      // for engines without an editing command, only until the next edit.
      if (!field.ownerDocument.execCommand?.('insertText', false, suffix)) {
        undo.current = { before: value, after };
        change(after);
      }
      onAccept?.(after);
    }
    return {
      field: (
        <div className="grid min-w-0 grid-cols-1 rounded-focus has-[:focus-visible]:shadow-[var(--cy-focus-ring)] forced-colors:has-[:focus-visible]:outline">
          {/* Auto-resize briefly clears the height. Keep the grid from
              stretching the editor past the cap and resetting its scroll. */}
          <textarea
            {...input.props}
            className={`${input.props.className} col-start-1 row-start-1 self-start focus-visible:shadow-none`}
            onFocus={check}
            onSelect={check}
            onScroll={check}
            onBlur={() => setField(null)}
            onCompositionStart={() => compose(true)}
            onCompositionEnd={(event) => {
              compose(false);
              check(event);
            }}
            onChange={(event) => {
              undo.current = null;
              check(event);
              change(event.currentTarget.value);
            }}
            onKeyDownCapture={(event) => {
              if (composing || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
                return;
              if (
                (event.ctrlKey || event.metaKey) &&
                !event.shiftKey &&
                event.key === 'z' &&
                undo.current?.after === value
              ) {
                change(undo.current.before);
                undo.current = null;
              } else if (
                !suffix ||
                !atEnd(event.currentTarget) ||
                event.shiftKey ||
                event.altKey ||
                event.ctrlKey ||
                event.metaKey
              )
                return;
              else if (event.key === 'Escape') dismiss(completion);
              else if (event.key === 'Tab') accept();
              else return;
              event.preventDefault();
            }}
          />
          {suffix && (
            <div
              aria-hidden="true"
              className="pointer-events-none col-start-1 row-start-1 overflow-hidden font-body cy-compact-field whitespace-pre-wrap wrap-break-word text-ink-muted select-none"
            >
              <div style={{ marginTop: -offset }}>
                <span className="invisible">{value}</span>
                <wbr />
                <span className="underline decoration-dotted underline-offset-2">{suffix}</span>
              </div>
            </div>
          )}
          <output className="sr-only">
            {suffix && 'Suggestion available. Tab to accept, Escape to dismiss.'}
          </output>
        </div>
      ),
      action: suffix && (
        <button
          type="button"
          dir="ltr"
          tabIndex={-1}
          className="inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-control border border-line-strong bg-transparent px-2 font-mono text-xs text-ink-muted hover:text-ink"
          onPointerDown={(event) => event.preventDefault()}
          onClick={accept}
        >
          Accept{' '}
          <kbd
            aria-hidden="true"
            className="rounded-control border border-line-strong px-1 text-[0.65rem] pointer-coarse:hidden"
          >
            Tab
          </kbd>
        </button>
      ),
    };
  };
}

export interface PromptAttachment {
  id: string;
  name: string;
  kind?: string;
}

export interface PromptInputProps extends Omit<ComponentPropsWithoutRef<'form'>, 'onSubmit'> {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: (value: string) => void;
  /** Inline completion returned by usePromptSuggestion. */
  suggestion?: PromptSuggestion;
  placeholder?: string;
  /** Streaming — swaps submit for a stop button. */
  busy?: boolean;
  onStop?: () => void;
  attachments?: PromptAttachment[];
  onAttach?: () => void;
  onRemoveAttachment?: (id: string) => void;
  /** Left-of-send slot: model picker, tools toggle, etc. */
  toolbar?: ReactNode;
  disabled?: boolean;
}

/*
 * The composer (Vercel AI-Elements PromptInput pattern, Cypher-voiced):
 * auto-growing textarea, Enter-to-send / Shift+Enter-newline, attachment
 * chips, a toolbar slot, and a submit that becomes a stop while streaming.
 */
export const PromptInput = forwardRef<HTMLTextAreaElement, PromptInputProps>(
  (
    {
      value,
      onValueChange,
      onSubmit,
      suggestion,
      placeholder = 'Ask the ledger…',
      busy,
      onStop,
      attachments = [],
      onAttach,
      onRemoveAttachment,
      toolbar,
      disabled,
      className,
      ...props
    },
    ref,
  ) => {
    const submit = (event?: FormEvent) => {
      event?.preventDefault();
      const trimmed = value.trim();
      if (!trimmed || busy || disabled) return;
      onSubmit(trimmed);
    };
    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        submit();
      }
    };
    const input = (
      <textarea
        ref={(node) => {
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
          if (node) {
            node.style.height = 'auto';
            node.style.height = `${Math.min(node.scrollHeight, 180)}px`;
          }
        }}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        rows={1}
        aria-label="Message"
        disabled={disabled}
        className="w-full resize-none border-0 bg-transparent font-body cy-compact-field text-ink outline-none placeholder:text-ink-faint"
      />
    );
    const { field = input, action } = suggestion?.(input, onValueChange) ?? {};
    return (
      <form
        onSubmit={submit}
        className={cn(
          'flex flex-col gap-2 rounded-surface border border-line-strong bg-paper-raised px-3 pt-2.5 pb-2 shadow-card transition-[border-color] duration-[var(--cy-dur-fast)] ease-cy focus-within:border-accent',
          className,
        )}
        {...props}
      >
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1.5 rounded-control bg-accent-soft px-2 py-0.5 cy-chip font-mono text-[0.66rem] text-accent"
              >
                {att.name}
                {onRemoveAttachment && (
                  <button
                    type="button"
                    aria-label={`Remove ${att.name}`}
                    onClick={() => onRemoveAttachment(att.id)}
                    className="cursor-pointer border-0 bg-transparent p-0 text-accent/70 hover:text-accent"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
        {field}
        <div className="flex items-center gap-2">
          {onAttach && (
            <button
              type="button"
              aria-label="Attach"
              onClick={onAttach}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-transparent font-mono text-[0.85rem] text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-ink hover:text-ink"
            >
              +
            </button>
          )}
          {toolbar}
          {action}
          <div className="ml-auto">
            {busy ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-line-strong bg-transparent px-3 font-mono text-[0.64rem] font-medium tracking-[0.08em] text-ink-muted uppercase transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-flag hover:text-flag"
              >
                ▪ stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!value.trim() || disabled}
                aria-label="Send"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control bg-accent px-3.5 font-mono text-[0.64rem] font-medium tracking-[0.08em] text-on-accent uppercase transition-[transform,opacity] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none active:translate-y-px disabled:pointer-events-none disabled:opacity-40"
              >
                send ↵
              </button>
            )}
          </div>
        </div>
      </form>
    );
  },
);

PromptInput.displayName = 'PromptInput';
