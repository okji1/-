import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (patch: object) => calculate({ wage: '10000', overtime: '', night: '', holiday: '', holidayOver: '', ...patch });

it('연장 1.5배, 야간 0.5배 가산, 휴일 1.5배와 2배', () => {
  expect(run({ overtime: '2' })).toMatchObject({ overtime: 30_000n, total: 30_000n });
  expect(run({ overtime: '3', night: '1.5' })).toMatchObject({ overtime: 45_000n, night: 7_500n, total: 52_500n });
  expect(run({ holiday: '8', holidayOver: '2' })).toMatchObject({ holiday: 120_000n, holidayOver: 40_000n, total: 160_000n });
});
it('시간이 하나도 없거나 음수면 거부한다', () => {
  expect(run({})).toMatchObject({ error: 'INCOMPLETE' });
  expect(run({ night: '-1' })).toMatchObject({ field: 'night' });
});
