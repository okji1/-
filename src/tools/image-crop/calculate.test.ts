import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (x: string, y: string, width: string, height: string) => calculate({ sourceWidth: 100, sourceHeight: 80, x, y, width, height });
it('0,0,50,50은 50×50', () => expect(run('0', '0', '50', '50')).toEqual({ x: 0, y: 0, width: 50, height: 50 }));
it('경계까지 허용하고 범위 밖은 거부', () => {
  expect(run('50', '30', '50', '50')).toHaveProperty('width', 50);
  expect(run('51', '0', '50', '50')).toMatchObject({ error: 'OUTSIDE', field: 'width' });
  expect(run('0', '31', '50', '50')).toMatchObject({ error: 'OUTSIDE', field: 'height' });
  expect(run('-1', '0', '50', '50')).toMatchObject({ error: 'RANGE' });
  expect(run('0', '0', '0', '50')).toMatchObject({ error: 'RANGE' });
});
