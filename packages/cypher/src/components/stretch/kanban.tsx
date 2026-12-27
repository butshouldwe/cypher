import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type DragEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

export interface KanbanCard {
  id: string;
  title: string;
  meta?: ReactNode;
}

export interface KanbanColumn {
  id: string;
  title: string;
  cards: KanbanCard[];
}

export interface KanbanBoardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  columns: KanbanColumn[];
  onChange: (columns: KanbanColumn[]) => void;
}

/** The work in columns: native HTML5 drag between lanes, no dependency. */
export function KanbanBoard({ columns, onChange, className, ...props }: KanbanBoardProps) {
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const pendingFocus = useRef<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    if (pendingFocus.current) {
      cardRefs.current.get(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  });

  const moveCard = (cardId: string, toColumn: string) => {
    let moved: KanbanCard | undefined;
    const without = columns.map((column) => {
      const hit = column.cards.find((card) => card.id === cardId);
      if (hit) moved = hit;
      return { ...column, cards: column.cards.filter((card) => card.id !== cardId) };
    });
    if (!moved) return;
    onChange(
      without.map((column) =>
        column.id === toColumn ? { ...column, cards: [...column.cards, moved!] } : column,
      ),
    );
  };

  const moveAdjacent = (cardId: string, fromColumnId: string, dir: -1 | 1) => {
    const index = columns.findIndex((column) => column.id === fromColumnId);
    const target = columns[index + dir];
    if (!target) return;
    pendingFocus.current = cardId;
    moveCard(cardId, target.id);
    setAnnounce(`Moved to ${target.title}`);
  };

  const onDrop = (event: DragEvent, columnId: string) => {
    event.preventDefault();
    setDragOver(null);
    const cardId = event.dataTransfer.getData('text/cypher-card');
    if (cardId) moveCard(cardId, columnId);
  };

  return (
    <div className={cn('flex w-full gap-4 overflow-x-auto pb-2', className)} {...props}>
      {columns.map((column) => (
        <section
          key={column.id}
          aria-label={column.title}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(column.id);
          }}
          onDragLeave={() => setDragOver(null)}
          onDrop={(event) => onDrop(event, column.id)}
          className={cn(
            'flex w-64 shrink-0 flex-col gap-2 rounded-surface border border-line bg-paper p-2.5',
            dragOver === column.id && 'border-accent bg-accent-soft/30',
          )}
        >
          <header className="flex items-baseline justify-between px-1 pb-1">
            <h3 className="m-0 font-mono text-[0.66rem] font-medium tracking-[0.12em] text-ink-muted uppercase">
              {column.title}
            </h3>
            <span className="font-mono text-[0.62rem] text-ink-faint tabular-nums">
              {column.cards.length}
            </span>
          </header>
          {column.cards.map((card) => (
            <div
              key={card.id}
              ref={(el) => {
                if (el) cardRefs.current.set(card.id, el);
                else cardRefs.current.delete(card.id);
              }}
              role="button"
              tabIndex={0}
              aria-label={`${card.title}. ${column.title}. Use left and right arrow keys to move between columns.`}
              draggable
              onDragStart={(event) => event.dataTransfer.setData('text/cypher-card', card.id)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') {
                  event.preventDefault();
                  moveAdjacent(card.id, column.id, 1);
                } else if (event.key === 'ArrowLeft') {
                  event.preventDefault();
                  moveAdjacent(card.id, column.id, -1);
                }
              }}
              className="cursor-grab rounded-plate border border-line bg-paper-raised px-3 py-2.5 shadow-card focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:cursor-grabbing"
            >
              <p className="m-0 font-body text-[length:var(--cy-type-compact-size,0.88rem)] leading-[var(--cy-type-compact-leading,var(--leading-snug))] font-medium text-ink">
                {card.title}
              </p>
              {card.meta && (
                <p className="m-0 mt-1 font-mono text-[0.62rem] tracking-[0.06em] text-ink-faint uppercase">
                  {card.meta}
                </p>
              )}
            </div>
          ))}
          {column.cards.length === 0 && (
            <p className="m-0 rounded-plate border border-dashed border-line-strong px-3 py-4 text-center font-mono text-[0.62rem] tracking-[0.08em] text-ink-faint uppercase">
              drop work here
            </p>
          )}
        </section>
      ))}
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>
    </div>
  );
}

KanbanBoard.displayName = 'KanbanBoard';
