import { expect, it } from 'vitest';
import { calculate } from './calculate';
const hex = (value: string) => calculate({ mode: 'to-rgb', hex: value, r: '', g: '', b: '' });
const rgb = (r: string, g: string, b: string) => calculate({ mode: 'to-hex', hex: '', r, g, b });
it('#FF0000은 255,0,0', () => {
  expect(hex('#FF0000')).toEqual({ hex: '#FF0000', rgb: [255, 0, 0] });
  expect(hex('0a0b0c')).toEqual({ hex: '#0A0B0C', rgb: [10, 11, 12] });
  expect(rgb('255', '0', '10')).toMatchObject({ hex: '#FF000A' });
});
it('0~255와 여섯 자리를 검사한다', () => {
  expect(rgb('256', '0', '0')).toMatchObject({ error: 'RANGE', field: 'r' });
  expect(rgb('0', '-1', '0')).toMatchObject({ error: 'RANGE', field: 'g' });
  expect(rgb('0', '0', '1.5')).toMatchObject({ error: 'INTEGER', field: 'b' });
  for (const bad of ['#FFF', '#GG0000', '##FF0000']) expect(hex(bad)).toMatchObject({ error: 'FORMAT' });
});
