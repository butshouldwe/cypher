import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Accordion, AccordionItem } from './accordion';

describe('Accordion', () => {
  it('expands and collapses entries', () => {
    render(
      <Accordion>
        <AccordionItem value="a" title="Frame the question">
          scope and cost
        </AccordionItem>
      </Accordion>,
    );
    const trigger = screen.getByRole('button', { name: /frame the question/i });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('scope and cost')).toBeDefined();
  });

  it('is reduced-motion safe on the animated panel and marker', () => {
    const { container } = render(
      <Accordion>
        <AccordionItem value="a" title="t">
          c
        </AccordionItem>
      </Accordion>,
    );
    expect(container.innerHTML).toContain('motion-reduce:transition-none');
  });
});
