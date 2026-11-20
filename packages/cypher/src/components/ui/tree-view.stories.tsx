// TODO(token): allow 320px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { TreeView } from './tree-view';

const nodes = [
  {
    id: 'themes',
    label: 'themes',
    meta: '3',
    children: [
      { id: 'core', label: 'core: Evidence Workshop' },
      { id: 'cypher', label: 'cypher: Battle Ledger' },
      { id: 'architect', label: 'architect: Signal Hierarchy' },
    ],
  },
  {
    id: 'components',
    label: 'components',
    meta: '60+',
    children: [
      { id: 'layout', label: 'layout', children: [{ id: 'frame', label: 'frame.tsx' }] },
      { id: 'ui', label: 'ui' },
    ],
  },
  { id: 'tokens', label: 'tokens.gen.css', meta: 'gen' },
];

const meta = {
  title: 'Complex/Tree View',
  component: TreeView,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof TreeView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Expanded: Story = {
  args: {
    className: 'w-80',
    nodes,
    defaultExpanded: ['themes', 'components'],
  },
};

export const Collapsed: Story = {
  args: { className: 'w-80', nodes },
};

// A disabled node is muted, not selectable, and not toggleable, yet still
// reachable by keyboard so its presence stays perceivable.
export const Disabled: Story = {
  args: {
    className: 'w-80',
    defaultExpanded: ['themes'],
    nodes: [
      {
        id: 'themes',
        label: 'themes',
        meta: '3',
        children: [
          { id: 'core', label: 'core: Evidence Workshop' },
          { id: 'cypher', label: 'cypher: Battle Ledger' },
          { id: 'architect', label: 'architect: Signal Hierarchy', disabled: true },
        ],
      },
      { id: 'tokens', label: 'tokens.gen.css', meta: 'gen' },
    ],
  },
};

// Deep nesting at phone width: indentation compounds but labels must truncate,
// never force horizontal scroll.
export const DeepNesting: Story = {
  args: {
    className: 'w-[320px]',
    defaultExpanded: ['l1', 'l2', 'l3', 'l4', 'l5'],
    nodes: [
      {
        id: 'l1',
        label: 'packages',
        children: [
          {
            id: 'l2',
            label: 'cypher',
            children: [
              {
                id: 'l3',
                label: 'components',
                children: [
                  {
                    id: 'l4',
                    label: 'ui',
                    children: [
                      {
                        id: 'l5',
                        label: 'tree-view',
                        children: [
                          {
                            id: 'l6',
                            label: 'a-genuinely-long-leaf-file-name-that-must-truncate.tsx',
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};

// Expanded resting state (nodes open); expand/collapse is interaction, not motion.
export const Snapshot: Story = {
  ...Expanded,
  parameters: { chromatic: { disableSnapshot: false } },
};
