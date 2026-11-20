import { expect, it } from 'vitest';
import { parseDrawio } from './drawio';
const xml = (value: string) => `<mxGraphModel><mxCell vertex="1" value="${value}"/></mxGraphModel>`;
it('bounds documents and labels while extracting label text in linear order', () => {
  const opens = '&lt;'.repeat(9_000);
  expect(parseDrawio(xml(`&lt;b&gt;Safe&lt;/b&gt; ${opens}`)).nodes[0]?.label).toContain(
    '<'.repeat(9_000),
  );
  expect(() => parseDrawio('x'.repeat(200_001))).toThrow(RangeError);
  expect(() => parseDrawio(xml('x'.repeat(10_001)))).toThrow(RangeError);
});
it('bounds cell count', () => {
  const cells = (n: number) =>
    `<mxGraphModel>${Array.from({ length: n }, (_, i) => `<mxCell vertex="1" id="c${i}"/>`).join('')}</mxGraphModel>`;
  expect(parseDrawio(cells(2_000)).nodes.length).toBe(2_000);
  expect(() => parseDrawio(cells(2_001))).toThrow(RangeError);
});
