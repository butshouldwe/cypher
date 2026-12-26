import { Menu as BaseMenu } from '@base-ui/react/menu';
import { type ReactNode } from 'react';
import { Kbd } from './kbd';
import { menu } from './menu.variants';

/** One option inside a radio entry. */
export interface MenuRadioOption {
  label: ReactNode;
  value: string;
  disabled?: boolean;
  shortcut?: string;
}

export type MenuEntry =
  | {
      type?: 'item';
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
      label: ReactNode;
      checked?: boolean;
      defaultChecked?: boolean;
      onCheckedChange?: (checked: boolean) => void;
      disabled?: boolean;
      shortcut?: string;
    }
  | {
      type: 'radio';
      /** Optional heading rendered above the options. */
      label?: ReactNode;
      value?: string;
      defaultValue?: string;
      onValueChange?: (value: string) => void;
      options: MenuRadioOption[];
    }
  | { type: 'separator' }
  | { type: 'label'; label: ReactNode };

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

/** Shared renderer: one items model for DropdownMenu, ContextMenu and Menubar. */
export function MenuEntries({ entries }: { entries: MenuEntry[] }) {
  const slots = menu();
  const nodes: ReactNode[] = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (!entry) continue;

    if (entry.type === 'separator') {
      nodes.push(<BaseMenu.Separator key={index} className={slots.separator()} />);
      continue;
    }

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
        <BaseMenu.Group key={index}>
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
          key={index}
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
      nodes.push(
        <BaseMenu.RadioGroup
          key={index}
          value={entry.value}
          defaultValue={entry.defaultValue}
          onValueChange={entry.onValueChange}
        >
          {entry.label && (
            <BaseMenu.GroupLabel className={slots.groupLabel()}>{entry.label}</BaseMenu.GroupLabel>
          )}
          {entry.options.map((option, optionIndex) => (
            <BaseMenu.RadioItem
              key={optionIndex}
              className={slots.item()}
              value={option.value}
              disabled={option.disabled}
            >
              <span aria-hidden="true" className={slots.indicator()}>
                <BaseMenu.RadioItemIndicator>
                  <span className="size-1.5 rounded-full bg-current forced-colors:block forced-colors:border-3" />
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
        <BaseMenu.SubmenuRoot key={index}>
          <BaseMenu.SubmenuTrigger className={slots.item()} disabled={entry.disabled}>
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
        key={index}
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
