import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

/*
 * Marginalia: numbered asides in the Evidence Workshop voice. Inside a
 * <Footnotes> region each <Footnote> takes the next number automatically;
 * its marker is a real disclosure button, and an opened note sits inline
 * on narrow screens or floats into the reserved right margin on xl+
 * (the Tufte float trick — no absolute-position gymnastics).
 */

const FootnoteContext = createContext<{ take: () => number } | null>(null);

export interface FootnotesProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
}

/** The annotated region: reserves the margin rail and numbers its notes. */
export const Footnotes = forwardRef<HTMLDivElement, FootnotesProps>(
  ({ children, className, ...props }, ref) => {
    const counter = useRef(0);
    // Stable across re-renders: numbers hand out once per Footnote instance.
    const [context] = useState(() => ({ take: () => ++counter.current }));
    return (
      <FootnoteContext.Provider value={context}>
        <div ref={ref} className={cn('xl:pr-[15rem]', className)} {...props}>
          {children}
        </div>
      </FootnoteContext.Provider>
    );
  },
);
Footnotes.displayName = 'Footnotes';

export interface FootnoteProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /** The margin note itself. */
  note: ReactNode;
  /** The annotated text (optional — a bare marker works too). */
  children?: ReactNode;
  /** Override the automatic number. */
  index?: number;
}

export const Footnote = forwardRef<HTMLSpanElement, FootnoteProps>(
  ({ note, children, index, className, ...props }, ref) => {
    const context = useContext(FootnoteContext);
    const auto = useRef<number | null>(null);
    if (auto.current === null) auto.current = index ?? context?.take() ?? 1;
    const number = index ?? auto.current;
    const noteId = useId();
    const [open, setOpen] = useState(false);

    return (
      <span ref={ref} className={cn('xl:relative', className)} {...props}>
        {children}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={noteId}
          aria-label={`Note ${number}`}
          onClick={() => setOpen((current) => !current)}
          className="relative -top-1 ml-0.5 cursor-pointer border-0 bg-transparent p-0 font-mono text-[0.68em] font-semibold text-accent after:absolute after:-inset-2.5 after:content-[''] hover:underline"
        >
          {number}
        </button>
        {open && (
          <span
            id={noteId}
            role="note"
            className={cn(
              'my-2 block rounded-plate border-l-2 border-l-accent bg-paper-raised py-2 pr-3 pl-3.5 text-[0.82rem] leading-relaxed text-ink-muted',
              // The Tufte move: float into the margin the wrapper reserved.
              'xl:float-right xl:clear-right xl:-mr-[15rem] xl:w-[13rem] xl:border-l xl:border-l-line-strong xl:bg-transparent xl:py-0',
            )}
          >
            <span className="mr-1.5 font-mono text-[0.66rem] font-semibold text-accent">
              {number}
            </span>
            {note}
          </span>
        )}
      </span>
    );
  },
);
Footnote.displayName = 'Footnote';
