import { expect, it } from 'vitest';
import { parseMermaidFlowchart } from './mermaid';
it('bounds input while preserving adversarial text and edge labels', () => {
  const spaces = ' '.repeat(15_000);
  const model = parseMermaidFlowchart(
    `flowchart TD\nA${spaces}B\nA["<b>safe</b>"] -->|go| C[Done]`,
  );
  expect(model.nodes.find((node) => node.id === 'A')?.label).toBe('<b>safe</b>');
  expect(model.edges[0]?.label).toBe('go');
  expect(() => parseMermaidFlowchart('x'.repeat(200_001))).toThrow(RangeError);
  expect(() => parseMermaidFlowchart(`flowchart TD\nA[${'x'.repeat(10_001)}]`)).toThrow(RangeError);
});
it('bounds node count', () => {
  const lines = (n: number) => Array.from({ length: n }, (_, i) => `N${i}`).join('\n');
  expect(parseMermaidFlowchart(`flowchart TD\n${lines(1_000)}`).nodes.length).toBe(1_000);
  expect(() => parseMermaidFlowchart(`flowchart TD\n${lines(1_001)}`)).toThrow(RangeError);
});
