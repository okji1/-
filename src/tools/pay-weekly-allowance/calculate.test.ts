import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (wage: string, hours: string, year = '2026') => calculate({ wage, hours, year });

it('주 40시간이면 8시간분이고, 고시된 최저임금 월 환산액과 같다', () => {
  expect(run('10320', '40')).toMatchObject({ allowance: 82_560n, weekly: 495_360n, monthlyHours: 209n, monthly: 2_156_880n, belowMinimum: false });
  expect(run('10700', '40', '2027')).toMatchObject({ monthly: 2_236_300n, belowMinimum: false });
});
it('짧게 일하면 비율대로, 15시간 미만은 없다', () => {
  expect(run('10320', '20')).toMatchObject({ allowance: 41_280n, eligible: true });
  expect(run('10320', '15')).toMatchObject({ allowance: 30_960n, eligible: true });
  expect(run('10320', '14.9')).toMatchObject({ allowance: 0n, eligible: false });
});
it('최저임금보다 낮으면 알린다', () => {
  expect(run('10320', '40', '2027')).toMatchObject({ belowMinimum: true, minimumWage: 10_700 });
});
it('40시간 초과와 잘못된 값을 거부한다', () => {
  expect(run('10320', '40.1')).toMatchObject({ error: 'RANGE', field: 'hours' });
  expect(run('10320', '0')).toMatchObject({ field: 'hours' });
  expect(run('', '40')).toMatchObject({ error: 'INCOMPLETE', field: 'wage' });
});
