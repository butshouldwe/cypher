import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PagePresence } from './page-presence';

describe('PagePresence', () => {
  it('rests its opacity on the live page-focused var and fades only when motion is allowed', () => {
    const { container } = render(
      <PagePresence>
        <p>ambient</p>
      </PagePresence>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.opacity).toContain('var(--live-page-focused, 1)');
    expect(wrapper.className).toContain('motion-reduce:transition-none');
    expect(screen.getByText('ambient')).toBeDefined();
  });
});
