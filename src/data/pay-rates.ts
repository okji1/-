import { todayInSeoul } from '../lib/date';

/**
 * 해마다 바뀌는 급여 기준. 새해 값이 고시되면 여기에 한 줄을 더한다.
 * 비율은 정확한 계산을 위해 백만분율(ppm)로 적는다. 연금·건강·고용은 근로자 부담분이다.
 */
export const RATES = {
  '2026': {
    minimumWage: 10_320,
    pension: 47_500, // 9.5%의 절반
    health: 35_950, // 7.19%의 절반
    care: [9_448, 71_900], // 장기요양 0.9448% ÷ 건강보험 7.19%
    employment: 9_000, // 0.9%
  },
  '2027': {
    minimumWage: 10_700, // 고용노동부고시 제2026-60호
    pension: 50_000, // 10%의 절반
    health: 35_950, // 7.19% 동결
    care: [9_994, 71_900], // 0.9994%
    employment: 9_000, // 1.0% 인상안은 2026-12-23 기준 공포 전이라 현행 요율을 쓴다
  },
} as const;

/** 국민연금 기준소득월액 하한과 상한. 2026년 7월부터 2027년 6월까지. */
export const PENSION_BASE = { min: 410_000, max: 6_590_000 } as const;
export const RATES_CHECKED = '2026-12-24';

export type PayYear = keyof typeof RATES;
export const PAY_YEARS = Object.keys(RATES) as PayYear[];
export const isPayYear = (value: string): value is PayYear => value in RATES;
export const yearOptions = PAY_YEARS.map((year) => [year, `${year}년`] as const);

/** 오늘 적용되는 해. 아직 기준이 없는 해라면 가장 최근 해를 쓴다. */
export function currentPayYear(today = todayInSeoul()): PayYear {
  const year = today.slice(0, 4);
  return isPayYear(year) ? year : year < PAY_YEARS[0]! ? PAY_YEARS[0]! : PAY_YEARS.at(-1)!;
}
