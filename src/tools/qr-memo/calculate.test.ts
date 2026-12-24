import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { scan } from '../../../tests/unit/scan';
it('안녕을 다시 스캔하면 안녕', async () => {
  expect(calculate({ text: '안녕' })).toEqual({ payload: '안녕' });
  expect(await scan('안녕')).toBe('안녕');
});
it('1000바이트까지 담고 다시 읽는다', async () => {
  const text = '가'.repeat(333);
  expect(calculate({ text })).toEqual({ payload: text });
  expect(await scan(text)).toBe(text);
  expect(calculate({ text: `${text}ab` })).toMatchObject({ error: 'CAPACITY' });
});
it('공백뿐이면 거부', () => expect(calculate({ text: ' \n ' })).toMatchObject({ error: 'EMPTY' }));
