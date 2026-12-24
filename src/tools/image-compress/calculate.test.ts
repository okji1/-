import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('80을 고르면 품질 0.8', () => expect(calculate({ quality: '80' })).toEqual({ quality: 0.8 }));
it('1~100 정수만', () => {
  for (const quality of ['0', '101']) expect(calculate({ quality })).toMatchObject({ error: 'RANGE' });
  expect(calculate({ quality: '80.5' })).toMatchObject({ error: 'INTEGER' });
});
