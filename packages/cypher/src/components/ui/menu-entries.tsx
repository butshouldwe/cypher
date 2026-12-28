import { Menu as BaseMenu } from '@base-ui/react/menu';
import { type FocusEventHandler, type ReactNode, useLayoutEffect, useRef } from 'react';
import { Kbd } from './kbd';
import { menu } from './menu.variants';

/** One option inside a radio entry. */
export interface MenuRadioOption {
  label: ReactNode;
  value: string;
  disabled?: boolean;
  shortcut?: string;
}

/**
 * Set `id` to keep an entry's state across renames or when the label is JSX.
 * It identifies siblings, not a DOM element. Without it, changing text creates
 * a new entry. Repeated identities of the same kind match in occurrence order.
 */
export type MenuEntry =
  | {
      type?: 'item';
      id?: string;
      label: ReactNode;
      icon?: ReactNode;
      shortcut?: string;
      disabled?: boolean;
      onSelect?: () => void;
      /** Nested entries render as a submenu. */
      items?: MenuEntry[];
    }
  | {
      type: 'checkbox';
      id?: string;
      label: ReactNode;
      checked?: boolean;
      defaultChecked?: boolean;
      onCheckedChange?: (checked: boolean) => void;
      disabled?: boolean;
      shortcut?: string;
    }
  | {
      type: 'radio';
      id?: string;
      /** Optional heading rendered above the options. */
      label?: ReactNode;
      value?: string;
      defaultValue?: string;
      onValueChange?: (value: string) => void;
      options: MenuRadioOption[];
    }
  | { type: 'separator' }
  | { type: 'label'; id?: string; label: ReactNode };

/** Decorative tick for a checked checkbox row. */
const checkGlyph = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-3.5"
    aria-hidden="true"
  >
    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
  </svg>
);

/** Right-aligned keycap for an item shortcut. */
function Shortcut({ combo, className }: { combo: string; className: string }) {
  return <Kbd className={className}>{combo}</Kbd>;
}

// Count only matching siblings. Prefix the occurrence so punctuation in a label
// cannot collide with a suffix added to disambiguate another label.
function siblingKeys() {
  const counts = new Map<string, number>();
  return (identity: string) => {
    const occurrence = counts.get(identity) ?? 0;
    counts.set(identity, occurrence + 1);
    return `${occurrence}:${identity}`;
  };
}

// Only primitive text identifies a row. Object leaves elements, portals and
// iterables intact, so we never stringify or consume them to build a key.
function isTextLabel(label: ReactNode): label is string | number | bigint {
  return label != null && label !== true && label !== false && Object(label) !== label;
}

function entryIdentity(entry: Exclude<MenuEntry, { type: 'separator' }>) {
  const kind = entry.type ?? 'item';
  if (entry.id !== undefined) return `${kind}:id:${entry.id}`;
  return isTextLabel(entry.label) ? `${kind}:text:${entry.label}` : kind;
}

/** Shared renderer: one items model for DropdownMenu, ContextMenu and Menubar. */
export function MenuEntries({ entries }: { entries: MenuEntry[] }) {
  const focused = useRef<HTMLElement | null>(null);
  const rememberFocus: FocusEventHandler<HTMLElement> = (event) => {
    focused.current = event.currentTarget;
  };
  useLayoutEffect(() => {
    // React preserves DOM focus, but Base UI tracks the highlighted row by
    // index. Let its collection reindex before syncing without a blur/refocus.
    const item = focused.current;
    if (!item || item !== item.ownerDocument.activeElement) return undefined;
    const frame = requestAnimationFrame(() => {
      if (item === item.ownerDocument.activeElement && item.tabIndex < 0) {
        item.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [entries]);

  const slots = menu();
  const nodes: ReactNode[] = [];
  const nextKey = siblingKeys();
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (!entry) continue;

    if (entry.type === 'separator') {
      nodes.push(<BaseMenu.Separator key={index} className={slots.separator()} />);
      continue;
    }

    const key = nextKey(entryIdentity(entry));
    if (entry.type === 'label') {
      // A label heads a group: swallow the run of items that follows it so
      // Base UI gets the <Group><GroupLabel/>…</Group> shape it requires.
      const grouped: MenuEntry[] = [];
      let next = index + 1;
      while (next < entries.length) {
        const candidate = entries[next];
        if (!candidate || candidate.type === 'separator' || candidate.type === 'label') break;
        grouped.push(candidate);
        next++;
      }
      nodes.push(
        <BaseMenu.Group key={key}>
          <BaseMenu.GroupLabel className={slots.groupLabel()}>{entry.label}</BaseMenu.GroupLabel>
          <MenuEntries entries={grouped} />
        </BaseMenu.Group>,
      );
      index = next - 1;
      continue;
    }

    if (entry.type === 'checkbox') {
      nodes.push(
        <BaseMenu.CheckboxItem
          key={key}
          onFocus={rememberFocus}
          className={slots.item()}
          checked={entry.checked}
          defaultChecked={entry.defaultChecked}
          onCheckedChange={entry.onCheckedChange}
          disabled={entry.disabled}
        >
          <span aria-hidden="true" className={slots.indicator()}>
            <BaseMenu.CheckboxItemIndicator>{checkGlyph}</BaseMenu.CheckboxItemIndicator>
          </span>
          {entry.label}
          {entry.shortcut && <Shortcut combo={entry.shortcut} className={slots.shortcut()} />}
        </BaseMenu.CheckboxItem>,
      );
      continue;
    }

    if (entry.type === 'radio') {
      const optionKey = siblingKeys();
      nodes.push(
        <BaseMenu.RadioGroup
          key={key}
          value={entry.value}
          defaultValue={entry.defaultValue}
          onValueChange={entry.onValueChange}
        >
          {entry.label && (
            <BaseMenu.GroupLabel className={slots.groupLabel()}>{entry.label}</BaseMenu.GroupLabel>
          )}
          {entry.options.map((option) => (
            <BaseMenu.RadioItem
              key={optionKey(option.value)}
              onFocus={rememberFocus}
              className={slots.item()}
              value={option.value}
              disabled={option.disabled}
            >
              <span aria-hidden="true" className={slots.indicator()}>
                <BaseMenu.RadioItemIndicator>
                  <span className="block size-1.5 rounded-full bg-current forced-colors:border-3" />
                </BaseMenu.RadioItemIndicator>
              </span>
              {option.label}
              {option.shortcut && <Shortcut combo={option.shortcut} className={slots.shortcut()} />}
            </BaseMenu.RadioItem>
          ))}
        </BaseMenu.RadioGroup>,
      );
      continue;
    }

    if (entry.items && entry.items.length > 0) {
      nodes.push(
        <BaseMenu.SubmenuRoot key={key}>
          <BaseMenu.SubmenuTrigger
            onFocus={rememberFocus}
            className={slots.item()}
            disabled={entry.disabled}
          >
            {entry.icon && (
              <span aria-hidden="true" className={slots.icon()}>
                {entry.icon}
              </span>
            )}
            {entry.label}
            <span aria-hidden="true" className={slots.submenuMark()}>
              ›
            </span>
          </BaseMenu.SubmenuTrigger>
          <BaseMenu.Portal>
            <BaseMenu.Positioner sideOffset={2} alignOffset={-6}>
              <BaseMenu.Popup className={slots.popup()}>
                <MenuEntries entries={entry.items} />
              </BaseMenu.Popup>
            </BaseMenu.Positioner>
          </BaseMenu.Portal>
        </BaseMenu.SubmenuRoot>,
      );
      continue;
    }

    nodes.push(
      <BaseMenu.Item
        key={key}
        onFocus={rememberFocus}
        className={slots.item()}
        disabled={entry.disabled}
        onClick={entry.onSelect}
      >
        {entry.icon && (
          <span aria-hidden="true" className={slots.icon()}>
            {entry.icon}
          </span>
        )}
        {entry.label}
        {entry.shortcut && <Shortcut combo={entry.shortcut} className={slots.shortcut()} />}
      </BaseMenu.Item>,
    );
  }
  return <>{nodes}</>;
}
