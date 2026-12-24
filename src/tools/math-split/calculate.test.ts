import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('10000원을 3명이면 3334·3333·3333', () => expect(calculate({ total: '10000', people: '3' })).toEqual({ share: 3333n, extra: 1, people: 3 }));
it('합계가 항상 원금과 같다', () => {
  for (const [total, people] of [['7', '10'], ['99999', '7'], ['0', '4']] as const) {
    const r = calculate({ total, people });
    if ('error' in r) throw new Error();
    expect(r.share * BigInt(r.people) + BigInt(r.extra)).toBe(BigInt(total));
  }
});
it('인원 1~10000 정수만', () => {
  for (const people of ['0', '10001']) expect(calculate({ total: '1000', people })).toMatchObject({ error: 'RANGE' });
  expect(calculate({ total: '1000', people: '2.5' })).toMatchObject({ error: 'INTEGER' });
});
