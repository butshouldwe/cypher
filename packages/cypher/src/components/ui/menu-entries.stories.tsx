import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './button';
import { ContextMenu } from './context-menu';
import { DropdownMenu } from './dropdown-menu';
import { MenuEntries, type MenuEntry } from './menu-entries';
import { Menubar } from './menubar';

/*
 * MenuEntries is the shared renderer behind DropdownMenu, ContextMenu and
 * Menubar: one `items` model for plain items, shortcuts, checkbox and radio
 * rows, group labels, separators and nested submenus. It needs a live Base UI
 * menu context, so every story exercises it through a host.
 */
const meta = {
  title: 'Overlays/Menu Entries',
  component: MenuEntries,
  args: { entries: [] },
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof MenuEntries>;
export default meta;
type Story = StoryObj<typeof meta>;

const GRAMMAR: MenuEntry[] = [
  { type: 'label', label: 'Entry 002' },
  { label: 'Open', shortcut: '↵' },
  { label: 'Annotate', shortcut: '⌘A' },
  { type: 'separator' },
  { type: 'checkbox', id: 'wrap', label: 'Wrap long lines', defaultChecked: true, shortcut: '⌘L' },
  { type: 'checkbox', label: 'Show line gutters' },
  { type: 'separator' },
  {
    type: 'radio',
    label: 'Sort by',
    defaultValue: 'recent',
    options: [
      { label: 'Most recent', value: 'recent' },
      { label: 'Confidence', value: 'confidence' },
    ],
  },
  { type: 'separator' },
  {
    label: 'Move to',
    items: [{ label: 'The ledger' }, { label: 'Drafts' }, { label: 'Archive' }],
  },
  { label: 'Retract', shortcut: '⌫', disabled: true },
];

/**
 * Open the menu to try each entry kind. Reorder entries with distinct text
 * labels without losing focus or choices. Radio options follow their `value`.
 * Give an entry a stable `id` (like `wrap` below) for JSX, missing or repeated
 * labels, or to keep state when renaming it. The id overrides the label and
 * never becomes a DOM id. Otherwise a new text label means a new entry.
 * Within one group or menu, entries of the same kind with duplicate ids,
 * repeated text without ids, or no text or id match by occurrence, not by
 * which copy moved. Use distinct ids to tell those copies apart.
 */
export const EveryEntryKind: Story = {
  render: () => (
    <DropdownMenu
      trigger={
        <Button intent="secondary" size="sm">
          Entry actions
        </Button>
      }
      items={GRAMMAR}
    />
  ),
};

/** The same array feeds all three hosts — click the dropdown, right-click the surface, or open the menubar. One grammar, three surfaces. */
export const OneModelThreeSurfaces: Story = {
  render: () => (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-center gap-6">
        <DropdownMenu
          trigger={
            <Button intent="secondary" size="sm">
              Dropdown
            </Button>
          }
          items={GRAMMAR}
        />
        <Menubar menus={[{ label: 'Entry', items: GRAMMAR }]} />
      </div>
      <ContextMenu items={GRAMMAR}>
        <div className="grid h-24 w-72 place-items-center rounded-surface border border-dashed border-line bg-paper font-mono text-[0.68rem] tracking-[0.08em] text-ink-muted uppercase">
          Right-click this record
        </div>
      </ContextMenu>
    </div>
  ),
};

// No Snapshot story: interaction-gated popups (only closed triggers paint) — the replica specimens in Overlays/Dropdown Menu carry the visual diff.
