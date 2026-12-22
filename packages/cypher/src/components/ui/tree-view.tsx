import {
  forwardRef,
  useId,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { treeView } from './tree-view.variants';

export interface TreeNode {
  id: string;
  label: ReactNode;
  /** Right-aligned mono annotation, e.g. a count or status. */
  meta?: ReactNode;
  /** Inert node: not selectable or toggleable, but still navigable. */
  disabled?: boolean;
  children?: TreeNode[];
}

export interface TreeViewProps extends Omit<ComponentPropsWithoutRef<'ul'>, 'onSelect'> {
  nodes: TreeNode[];
  defaultExpanded?: string[];
  selected?: string | null;
  onSelect?: (id: string) => void;
}

function flatten(nodes: TreeNode[], expanded: Set<string>): string[] {
  return nodes.flatMap((node) => [
    node.id,
    ...(node.children && expanded.has(node.id) ? flatten(node.children, expanded) : []),
  ]);
}

/**
 * Recursive tree on the APG tree pattern (no Base UI primitive exists):
 * arrow keys navigate visible rows, left/right collapse and expand.
 * @summary Navigates and expands hierarchical data with the keyboard.
 */
export const TreeView = forwardRef<HTMLUListElement, TreeViewProps>(
  ({ nodes, defaultExpanded = [], selected: selectedProp, onSelect, className, ...props }, ref) => {
    const slots = treeView();
    const [expanded, setExpanded] = useState(() => new Set(defaultExpanded));
    const [selectedState, setSelectedState] = useState<string | null>(null);
    const selected = selectedProp !== undefined ? selectedProp : selectedState;
    const [focusedId, setFocusedId] = useState<string | null>(nodes[0]?.id ?? null);
    const treeId = useId();
    const visibleIds = flatten(nodes, expanded);
    const effectiveFocusedId =
      focusedId && visibleIds.includes(focusedId) ? focusedId : (visibleIds[0] ?? null);

    const toggle = (id: string) => {
      setExpanded((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    };

    const select = (id: string) => {
      if (selectedProp === undefined) setSelectedState(id);
      onSelect?.(id);
    };

    const findNode = (id: string, list: TreeNode[]): TreeNode | null => {
      for (const node of list) {
        if (node.id === id) return node;
        const hit = node.children && findNode(id, node.children);
        if (hit) return hit;
      }
      return null;
    };

    const parentIdOf = (
      childId: string,
      list: TreeNode[] = nodes,
      parent?: string,
    ): string | undefined => {
      for (const node of list) {
        if (node.id === childId) return parent;
        if (node.children) {
          const hit = parentIdOf(childId, node.children, node.id);
          if (hit) return hit;
        }
      }
      return undefined;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!effectiveFocusedId) return;
      const index = visibleIds.indexOf(effectiveFocusedId);
      const node = findNode(effectiveFocusedId, nodes);
      const hasChildren = !!node?.children?.length;
      const isOpen = expanded.has(effectiveFocusedId);
      const canToggle = hasChildren && !node?.disabled;
      const focusRow = (id: string | undefined) => {
        if (!id) return;
        setFocusedId(id);
        document.getElementById(`${treeId}-row-${id}`)?.focus();
      };
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          focusRow(visibleIds[index + 1]);
          break;
        case 'ArrowUp':
          event.preventDefault();
          focusRow(visibleIds[index - 1]);
          break;
        case 'ArrowRight':
          event.preventDefault();
          if (!hasChildren) break;
          if (!isOpen) {
            if (canToggle) toggle(effectiveFocusedId);
          } else {
            focusRow(visibleIds[index + 1]);
          }
          break;
        case 'ArrowLeft':
          event.preventDefault();
          if (hasChildren && isOpen) {
            if (canToggle) toggle(effectiveFocusedId);
          } else {
            focusRow(parentIdOf(effectiveFocusedId));
          }
          break;
        case 'Home':
          event.preventDefault();
          focusRow(visibleIds[0]);
          break;
        case 'End':
          event.preventDefault();
          focusRow(visibleIds[visibleIds.length - 1]);
          break;
        default:
          // Type-ahead: jump to the next visible node whose label starts with
          // the typed character. Enter/Space activation is left to the native
          // treeitem <button> so it fires exactly once.
          if (
            event.key.length === 1 &&
            event.key !== ' ' &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
          ) {
            const char = event.key.toLowerCase();
            const order = [...visibleIds.slice(index + 1), ...visibleIds.slice(0, index + 1)];
            const match = order.find((id) => {
              const found = findNode(id, nodes);
              return typeof found?.label === 'string' && found.label.toLowerCase().startsWith(char);
            });
            if (match) {
              event.preventDefault();
              focusRow(match);
            }
          }
      }
    };

    const renderNodes = (list: TreeNode[], level: number) => (
      <ul
        role={level === 0 ? 'tree' : 'group'}
        ref={level === 0 ? ref : undefined}
        className={cn(
          'm-0 list-none p-0',
          level === 0 ? slots.root() : slots.children(),
          level === 0 && className,
        )}
        {...(level === 0 ? props : {})}
      >
        {list.map((node, i) => {
          const isExpanded = expanded.has(node.id);
          const hasChildren = !!node.children?.length;
          return (
            <li key={node.id} role="none" className={slots.item()}>
              <button
                type="button"
                role="treeitem"
                id={`${treeId}-row-${node.id}`}
                aria-level={level + 1}
                aria-setsize={list.length}
                aria-posinset={i + 1}
                aria-expanded={hasChildren ? isExpanded : undefined}
                aria-selected={selected === node.id}
                aria-disabled={node.disabled || undefined}
                tabIndex={effectiveFocusedId === node.id ? 0 : -1}
                className={slots.row()}
                onKeyDown={onKeyDown}
                onFocus={() => setFocusedId(node.id)}
                onClick={() => {
                  if (node.disabled) return;
                  select(node.id);
                  if (hasChildren) toggle(node.id);
                }}
              >
                <span aria-hidden="true" className={slots.twist()}>
                  {hasChildren ? '▸' : '·'}
                </span>
                <span className={slots.label()}>{node.label}</span>
                {node.meta && <span className={slots.meta()}>{node.meta}</span>}
              </button>
              {hasChildren && isExpanded && renderNodes(node.children!, level + 1)}
            </li>
          );
        })}
      </ul>
    );

    return renderNodes(nodes, 0);
  },
);

TreeView.displayName = 'TreeView';
