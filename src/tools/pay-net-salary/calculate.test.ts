import { expect, it } from 'vitest';
import { TABLE } from '../../data/withholding-2026';
import { calculate, incomeTax } from './calculate';
const run = (patch: object) => calculate({ unit: 'month', amount: '3000000', exempt: '200000', family: '1', children: '0', year: '2026', ...patch });

it('간이세액표 원문의 칸과 같다', () => {
  expect(TABLE.split(';')).toHaveLength(646);
  for (const [pay, family, tax] of [
    [769_999, 1, 0], [1_059_999, 1, 0], [1_060_000, 1, 1_040], [1_499_999, 1, 8_760], [1_500_000, 1, 8_920],
    [2_550_000, 1, 37_310], [2_809_999, 2, 39_300], [2_999_999, 10, 3_290], [3_000_000, 1, 74_350],
    [3_340_000, 11, 7_420], [5_180_000, 3, 261_070], [9_999_999, 1, 1_503_990], [10_000_000, 1, 1_507_400],
  ] as const) expect(incomeTax(pay, family, 0), `${pay} ${family}`).toBe(tax);
});
it('1,000만원 초과 구간의 산식이 경계에서 이어진다', () => {
  const over = (pay: number) => incomeTax(pay, 1, 0) - 1_507_400;
  expect([14, 28, 30, 45, 87].map((m) => over(m * 1_000_000))).toEqual([1_397_000, 6_610_600, 7_394_600, 13_394_600, 31_034_600]);
});
it('자녀 공제를 빼고 0원 아래로는 내려가지 않는다', () => {
  expect(incomeTax(3_340_000, 3, 1)).toBe(49_940 - 20_830);
  expect(incomeTax(5_180_000, 5, 3)).toBe(223_570 - 45_830 - 33_330);
  expect(incomeTax(3_340_000, 4, 2)).toBe(0);
});
it('월 300만원, 비과세 20만원의 2026년 공제액', () => {
  // 연금 280만×4.75%, 건강 280만×3.595%, 요양 100,660×0.9448/7.19, 고용 280만×0.9%, 소득세 표 2,800~2,810천원
  expect(run({})).toEqual({ gross: 3_000_000, pension: 133_000, health: 100_660, care: 13_220, employment: 25_200, income: 56_800, local: 5_680, deducted: 334_560, net: 2_665_440 });
});
it('2027년에는 연금과 장기요양이 오른다', () => {
  expect(run({ year: '2027' })).toMatchObject({ pension: 140_000, health: 100_660, care: 13_990, employment: 25_200, income: 56_800 });
});
it('연봉은 12로 나누고, 연금은 상한까지만 낸다', () => {
  expect(run({ unit: 'year', amount: '36000000' })).toEqual(run({}));
  expect(run({ amount: '20000000' })).toMatchObject({ pension: 313_020 });
});
it('모순된 입력을 거부한다', () => {
  expect(run({ exempt: '3000001' })).toMatchObject({ field: 'exempt' });
  expect(run({ children: '1' })).toMatchObject({ field: 'family' });
  expect(run({ family: '0' })).toMatchObject({ field: 'family' });
  expect(run({ amount: '10000', exempt: '' })).toMatchObject({ field: 'amount' });
});
