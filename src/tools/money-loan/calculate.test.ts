import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (principal: string, rate: string, months: string) => {
  const r = calculate({ principal, rate, months });
  if ('error' in r) throw new Error(r.error);
  return r;
};
it('120만원 0% 12개월은 매월 10만원', () => {
  const r = run('1200000', '0', '12');
  expect(r).toMatchObject({ payment: 100000n, interest: 0n, total: 1200000n });
  expect(r.schedule).toHaveLength(12);
});
it('1억원 4% 360개월의 알려진 월 납입액 477,415원', () => {
  const r = run('100000000', '4', '360');
  expect(r.payment).toBe(477415n);
  expect(r.schedule[0]).toMatchObject({ interest: 333333n, principal: 144082n, balance: 99855918n });
});
it('상환 원금의 합은 언제나 원금이고 잔액은 0으로 끝난다', () => {
  for (const [p, r, n] of [['1', '0', '12'], ['100', '100', '600'], ['1000', '3', '7'], ['999999999999', '17.35', '599'], ['12345678', '0.01', '600'], ['50', '1', '600']] as const) {
    const { schedule, interest, total } = run(p, r, n);
    expect(schedule.reduce((s, x) => s + x.principal, 0n)).toBe(BigInt(p));
    expect(schedule.reduce((s, x) => s + x.payment, 0n)).toBe(total);
    expect(total - interest).toBe(BigInt(p));
    expect(schedule.at(-1)!.balance).toBe(0n);
    expect(schedule.every((x) => x.principal >= 0n && x.balance >= 0n)).toBe(true);
  }
});
it('반올림으로 먼저 갚으면 거기서 끝낸다', () => expect(run('50', '0', '60').schedule).toHaveLength(50));
