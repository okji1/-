import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { format, won } from '../../lib/number';
it('400km 20L 1700원/L은 20km/L, 34000원', () => {
  const r = calculate({ distance: '400', fuel: '20', price: '1700' });
  if ('error' in r) throw new Error();
  expect([format(r.efficiency), won(r.cost)]).toEqual(['20', '34,000원']);
});
it('사용량 0과 음수 거리는 거부', () => {
  expect(calculate({ distance: '400', fuel: '0', price: '1700' })).toMatchObject({ error: 'POSITIVE' });
  expect(calculate({ distance: '-1', fuel: '1', price: '1700' })).toMatchObject({ error: 'RANGE' });
});
