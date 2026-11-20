import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { useArgusContext } from './context';

const Probe = () => {
  useArgusContext('Probe');
  return null;
};

describe('useArgusContext', () => {
  it('throws a helpful error naming the part when used outside Argus.Root', () => {
    expect(() => render(<Probe />)).toThrow('Argus.Probe must be rendered inside <Argus.Root>.');
  });
});
