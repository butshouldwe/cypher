import { fireEvent, render, waitFor } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TiltCard } from './tilt-card';
import { tiltCard } from './tilt-card.variants';

// The animation path is pure CSS calc over prop-for-that's live vars, which
// jsdom cannot evaluate (no layout, no real pointer). So the hover-capability
// gate is made observable at the binding boundary: spy on prop-for-that's
// propsFor to see whether the pointer source is bound, and drive matchMedia.
const { propsFor } = vi.hoisted(() => ({
  propsFor: vi.fn<(...args: unknown[]) => () => void>(() => () => {}),
}));
vi.mock('prop-for-that', () => ({
  isRegistered: () => true,
  register: () => {},
  propsFor,
}));

function mockMatchMedia(opts: { hoverFine: boolean; reduce: boolean }) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? opts.reduce : opts.hoverFine,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

afterEach(() => {
  propsFor.mockClear();
  vi.unstubAllGlobals();
});

describe('TiltCard', () => {
  it('renders its content in normal flow', () => {
    const { getByText } = render(<TiltCard>lean in</TiltCard>);
    expect(getByText('lean in')).toBeInstanceOf(HTMLElement);
  });

  it('leans on the live pointer-local vars, folded through the single --tilt-on gate', () => {
    const { container } = render(<TiltCard>x</TiltCard>);
    const root = container.firstElementChild as HTMLElement;
    // transform reads the centred pointer offsets and multiplies by --tilt-on
    expect(root.className).toContain('rotateX(calc(var(--dy)');
    expect(root.className).toContain('rotateY(calc(var(--dx)');
    expect(root.className).toContain('var(--tilt-on)');
    // and the gate is pointer-inside x reduced-motion x hover-capability
    expect(root.className).toContain('var(--live-local-pointer-inside,0)');
    expect(root.className).toContain('var(--cy-motion,1)');
    expect(root.className).toContain('var(--tilt-enabled,1)');
  });

  it('arms the tilt only on a hover-capable, fine pointer (off by default)', () => {
    const root = tiltCard().root();
    // default flat: touch and no-hover devices keep --tilt-enabled at 0
    expect(root).toContain('[--tilt-enabled:0]');
    // armed solely inside the hover + fine media query
    expect(root).toContain('[@media(hover:hover)_and_(pointer:fine)]:[--tilt-enabled:1]');
  });

  it('binds the pointer source on a hover-capable fine pointer', async () => {
    mockMatchMedia({ hoverFine: true, reduce: false });
    render(<TiltCard>x</TiltCard>);
    await waitFor(() => expect(propsFor).toHaveBeenCalled());
    const boundTo = propsFor.mock.calls.at(-1)?.[0];
    expect(boundTo).toBeInstanceOf(HTMLElement);
  });

  it('never binds the source under reduced motion, so there is no tilt', async () => {
    mockMatchMedia({ hoverFine: true, reduce: true });
    render(<TiltCard>x</TiltCard>);
    await waitFor(() => Promise.resolve());
    expect(propsFor).not.toHaveBeenCalled();
  });

  it('never binds the source without hover (touch / no-hover)', async () => {
    mockMatchMedia({ hoverFine: false, reduce: false });
    render(<TiltCard>x</TiltCard>);
    await waitFor(() => Promise.resolve());
    expect(propsFor).not.toHaveBeenCalled();
  });

  it('intensity sets the max lean; glare is opt-in and decorative', () => {
    expect(tiltCard({ intensity: 'subtle' }).root()).toContain('[--tilt-max:6deg]');
    expect(tiltCard({ intensity: 'dramatic' }).root()).toContain('[--tilt-max:18deg]');
    const { container } = render(<TiltCard glare>x</TiltCard>);
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    const { container: plain } = render(<TiltCard>x</TiltCard>);
    expect(plain.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('holds the transform flat under reduced motion via the --cy-motion gate', () => {
    // the class cannot be defeated by an inline pointer var: --cy-motion folds
    // into --tilt-on, and motion-reduce zeroes the settle transition too
    const { container } = render(<TiltCard>x</TiltCard>);
    const root = (container.firstElementChild as HTMLElement).className;
    expect(root).toContain('var(--cy-motion,1)');
    expect(root).toContain('motion-reduce:transition-none');
  });

  it('keeps inner controls reachable; the glare never intercepts a tap', () => {
    const onClick = vi.fn<() => void>();
    const { container, getByRole } = render(
      <TiltCard glare>
        <button type="button" onClick={onClick}>
          act
        </button>
      </TiltCard>,
    );
    const glare = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(glare.className).toContain('pointer-events-none');
    const button = getByRole('button', { name: 'act' });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders to static markup without a DOM (SSR-safe, flat on first paint)', () => {
    const html = renderToStaticMarkup(<TiltCard glare>x</TiltCard>);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('x');
  });

  it('mounts, unmounts and remounts without throwing', () => {
    mockMatchMedia({ hoverFine: true, reduce: false });
    const first = render(<TiltCard glare>x</TiltCard>);
    expect(() => first.unmount()).not.toThrow();
    const second = render(<TiltCard>y</TiltCard>);
    expect(() => second.unmount()).not.toThrow();
  });
});
