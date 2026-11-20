import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Slider } from './slider';

describe('Slider', () => {
  it('exposes a slider role with its value, min, and max', () => {
    render(<Slider defaultValue={40} min={0} max={100} label="temp" />);
    const slider = screen.getByRole('slider');
    expect(slider.getAttribute('aria-valuenow')).toBe('40');
    // Base UI renders <input type="range">, whose native min/max the AX tree
    // exposes as valuemin/valuemax.
    expect(slider.getAttribute('min')).toBe('0');
    expect(slider.getAttribute('max')).toBe('100');
  });

  it('renders two thumbs for a range value', () => {
    render(<Slider defaultValue={[20, 70]} label="band" />);
    expect(screen.getAllByRole('slider')).toHaveLength(2);
  });

  it('names the thumb from the `label` prop', () => {
    // Base UI routes a Root aria-label to the wrapping group, not the
    // role="slider" inputs, so the component must name each thumb itself.
    render(<Slider defaultValue={40} label="Decision temperature" />);
    expect(screen.getByRole('slider').getAttribute('aria-label')).toBe('Decision temperature');
  });

  it('names the thumb from `aria-label` when no `label` is given', () => {
    render(<Slider defaultValue={40} aria-label="Fallback name" />);
    expect(screen.getByRole('slider').getAttribute('aria-label')).toBe('Fallback name');
  });

  it('gives every range thumb a unique, numbered accessible name', () => {
    render(<Slider defaultValue={[20, 70]} label="Threshold band" />);
    const names = screen.getAllByRole('slider').map((el) => el.getAttribute('aria-label'));
    expect(names).toEqual(['Threshold band 1', 'Threshold band 2']);
  });

  it('renders without any accessible-name prop', () => {
    render(<Slider defaultValue={40} />);
    expect(screen.getAllByRole('slider')).toHaveLength(1);
  });

  it('announces a formatted value through aria-valuetext', () => {
    render(
      <Slider
        defaultValue={40}
        format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
        label="Budget"
      />,
    );
    const valueText = screen.getByRole('slider').getAttribute('aria-valuetext');
    expect(valueText).toContain('40');
    expect(valueText).toContain('$');
  });

  it('steps with the keyboard and clamps at the bounds', () => {
    render(<Slider defaultValue={50} label="temp" />);
    const slider = screen.getByRole('slider');
    slider.focus();

    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuenow')).toBe('51');
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(slider.getAttribute('aria-valuenow')).toBe('49');

    fireEvent.keyDown(slider, { key: 'Home' });
    expect(slider.getAttribute('aria-valuenow')).toBe('0');
    fireEvent.keyDown(slider, { key: 'ArrowLeft' }); // clamp at min
    expect(slider.getAttribute('aria-valuenow')).toBe('0');

    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider.getAttribute('aria-valuenow')).toBe('100');
    fireEvent.keyDown(slider, { key: 'ArrowRight' }); // clamp at max
    expect(slider.getAttribute('aria-valuenow')).toBe('100');
  });

  it('honours a controlled value', () => {
    const { rerender } = render(<Slider value={30} label="temp" />);
    const slider = screen.getByRole('slider');
    expect(slider.getAttribute('aria-valuenow')).toBe('30');

    // Controlled without onValueChange: the keyboard cannot move it...
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuenow')).toBe('30');
    // ...only the prop does.
    rerender(<Slider value={60} label="temp" />);
    expect(slider.getAttribute('aria-valuenow')).toBe('60');
  });

  it('reflects disabled through Base UI v1.5 data-attributes', () => {
    // The variants key on data-[disabled]; guard against Base UI attribute drift.
    const { container } = render(<Slider defaultValue={55} disabled label="locked" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.hasAttribute('data-disabled')).toBe(true);
    expect(root.getAttribute('data-orientation')).toBe('horizontal');
    expect((screen.getByRole('slider') as HTMLInputElement).disabled).toBe(true);
  });

  it('prints an aria-hidden graduation scale from labelled marks', () => {
    const { container } = render(
      <Slider
        defaultValue={50}
        step={50}
        marks={[
          { value: 0, label: 'Doubt' },
          { value: 50, label: 'Even' },
          { value: 100, label: 'Certain' },
        ]}
        label="Conviction"
      />,
    );
    // getByText throws if absent, so reaching the expect asserts presence.
    expect(screen.getByText('Doubt')).toBeTruthy();
    expect(screen.getByText('Even')).toBeTruthy();
    expect(screen.getByText('Certain')).toBeTruthy();
    const scale = container.querySelector('[aria-hidden="true"]');
    expect(scale).not.toBeNull();
  });

  it('suppresses an auto graduation scale when the step is too fine', () => {
    // marks + step=1 over 0..100 would be a 101-tick picket fence; draw nothing.
    const { container } = render(
      <Slider defaultValue={40} min={0} max={100} step={1} marks label="temp" />,
    );
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});
