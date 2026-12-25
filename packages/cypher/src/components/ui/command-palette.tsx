import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { useEffect, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Kbd } from './kbd';
import { commandPalette } from './command-palette.variants';

export interface CommandItem {
  id: string;
  label: string;
  /** Group heading this command files under. */
  group?: string;
  /** Leading glyph, sized to the row's icon box. */
  icon?: ReactNode;
  /** Keyboard shortcut drawn as keycaps, e.g. ['⌘', 'N']. */
  shortcut?: string[];
  /** Supplementary trailing note, e.g. "recent". */
  hint?: string;
  keywords?: string;
  /** Render the command but keep it unrunnable (skipped by keyboard nav). */
  disabled?: boolean;
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CommandItem[];
  placeholder?: string;
  emptyMessage?: string;
  /** Bind ⌘K/ctrl+K globally (default true). */
  hotkey?: boolean;
  className?: string;
}

// A live status outside the listbox, so the message is announced.
function EmptyResults({ message }: { message: string }) {
  const slots = commandPalette();
  const groups = BaseCombobox.useFilteredItems();
  return (
    <BaseCombobox.Status className={slots.empty()}>
      {groups.length === 0 && (
        <div className={slots.emptyBox()}>
          <span aria-hidden="true" className={slots.emptyMark()}>
            ?
          </span>
          <p className={slots.emptyText()}>{message}</p>
        </div>
      )}
    </BaseCombobox.Status>
  );
}

/**
 * Keyboard-first command surface: Dialog chrome, Base UI filtering and roving
 * highlight, Enter runs the command. Arrows rove across every group; ⌘K opens
 * it. Icons, keycap shortcuts and grouped sections are optional per command.
 * @summary Finds and runs commands from a searchable dialog.
 */
export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder = 'Type a command or search…',
  emptyMessage = 'Nothing matches. Try fewer words.',
  hotkey = true,
  className,
}: CommandPaletteProps) {
  const slots = commandPalette();

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    // perf-source: allow window.addEventListener('keydown') — the scenario dispatches Ctrl+K inside act before counting.
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hotkey, open, onOpenChange]);

  const groups = [...new Set(items.map((item) => item.group ?? ''))];
  const grouped = groups.map((value) => ({
    value,
    items: items.filter((item) => (item.group ?? '') === value),
  }));
  // Reserve a leading icon column only when the list actually uses icons, so
  // labels align in an iconful list without indenting a plain one.
  const hasIcons = items.some((item) => item.icon != null);

  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={slots.backdrop()} />
        <BaseDialog.Popup className={cn(slots.popup(), className)} aria-label="Command palette">
          <BaseCombobox.Root
            items={grouped}
            // The list sits in the dialog, not in a popup of its own. Without
            // `inline` the combobox takes Escape to close a popup that isn't there.
            inline
            open
            autoHighlight
            itemToStringLabel={(item: CommandItem) => `${item.label} ${item.keywords ?? ''}`}
            onValueChange={(item: CommandItem | null) => {
              if (item) {
                onOpenChange(false);
                item.onSelect?.();
              }
            }}
          >
            <div className={slots.search()}>
              <svg
                className={slots.searchIcon()}
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="m11.2 11.2 3 3"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <BaseCombobox.Input
                placeholder={placeholder}
                aria-label="Search commands"
                type="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="go"
                className={slots.input()}
              />
            </div>
            <EmptyResults message={emptyMessage} />
            <BaseCombobox.List className={slots.list()}>
              {(group: (typeof grouped)[number]) => (
                <BaseCombobox.Group key={group.value || 'ungrouped'} items={group.items}>
                  {group.value && (
                    <BaseCombobox.GroupLabel className={slots.groupLabel()}>
                      <span>{group.value}</span>
                      <span aria-hidden="true" className={slots.groupRule()} />
                    </BaseCombobox.GroupLabel>
                  )}
                  <BaseCombobox.Collection>
                    {(item: CommandItem) => (
                      <BaseCombobox.Item
                        key={item.id}
                        value={item}
                        disabled={item.disabled}
                        className={slots.item()}
                      >
                        {hasIcons && (
                          <span aria-hidden="true" className={slots.icon()}>
                            {item.icon}
                          </span>
                        )}
                        <span className={slots.label()}>{item.label}</span>
                        {item.hint && <span className={slots.hint()}>{item.hint}</span>}
                        {item.shortcut && item.shortcut.length > 0 && (
                          <span className={slots.shortcut()}>
                            <Kbd combo={item.shortcut} />
                          </span>
                        )}
                      </BaseCombobox.Item>
                    )}
                  </BaseCombobox.Collection>
                </BaseCombobox.Group>
              )}
            </BaseCombobox.List>
          </BaseCombobox.Root>
          <div className={slots.footer()}>
            <span className={slots.legend()}>
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              navigate
            </span>
            <span className={slots.legend()}>
              <Kbd>↵</Kbd>
              run
            </span>
            <span className={slots.legend()}>
              <Kbd>esc</Kbd>
              dismiss
            </span>
          </div>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

CommandPalette.displayName = 'CommandPalette';
