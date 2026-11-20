import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HoverCard } from './hover-card';

describe('HoverCard', () => {
  it('keeps the preview closed until the trigger is engaged', () => {
    render(
      <HoverCard content="preview body">
        <a href="#x">source</a>
      </HoverCard>,
    );
    expect(screen.queryByText('preview body')).toBeNull();
  });

  it('previews content on focus', async () => {
    render(
      <HoverCard content="preview body">
        <a href="#x">source</a>
      </HoverCard>,
    );
    fireEvent.focus(screen.getByRole('link', { name: 'source' }));
    expect(await screen.findByText('preview body')).toBeDefined();
  });

  it('dismisses the preview on Escape (WCAG 1.4.13)', async () => {
    render(
      <HoverCard content="preview body">
        <a href="#x">source</a>
      </HoverCard>,
    );
    fireEvent.focus(screen.getByRole('link', { name: 'source' }));
    await screen.findByText('preview body');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText('preview body')).toBeNull());
  });

  it('leaves the trigger a real, navigable link so touch is never stranded', () => {
    render(
      <HoverCard content="preview body">
        <a href="/adr-013">source</a>
      </HoverCard>,
    );
    // The hover-only preview never becomes the only affordance: the consumer's
    // link keeps its href, so a tap on touch (where hover does not exist) still
    // navigates.
    expect(screen.getByRole('link', { name: 'source' }).getAttribute('href')).toBe('/adr-013');
  });
});
