import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { stack } from '../entries/layout';
import { Badge, Button, badge, button } from '../entries/ui';

it('R2: consumer spacing and Cypher radii replace Button and Badge defaults', () => {
  const { container } = render(
    <>
      <Button className="px-8 rounded-none ease-in">Save</Button>
      <Badge className="px-8 rounded-none">Draft</Badge>
    </>,
  );
  expect(container.children).toHaveLength(2);
  for (const { classList } of container.children) {
    expect(classList).toContain('px-8');
    expect(classList).toContain('rounded-none');
    expect(classList).not.toContain('rounded-control');
    expect(classList).not.toContain('px-6');
    expect(classList).not.toContain('px-2.5');
  }
  expect(container.firstElementChild?.classList).toContain('ease-in');
  expect(container.firstElementChild?.classList).not.toContain('ease-productive');
});

it('R2: exported slots merge overrides even outside the component', () => {
  const slots = button({ loading: true });
  const label = slots.label({ className: 'gap-4' }).split(' ');
  expect(label).toContain('opacity-0');
  expect(label).toContain('gap-4');
  expect(label).not.toContain('gap-2.5');
  const root = badge().root({ className: 'px-8' }).split(' ');
  expect(root).toContain('px-8');
  expect(root).not.toContain('px-2.5');
});

it('R2: a slotless recipe resolves conflicts in a class array', () => {
  const classes = stack({ class: ['gap-8', 'gap-2'] }).split(' ');
  expect(classes).toContain('gap-2');
  expect(classes).not.toContain('gap-8');
  expect(classes).not.toContain('gap-[var(--cy-stack)]');
});
