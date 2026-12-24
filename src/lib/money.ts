import { isFail, type Fail } from './fail';
import { add, div, rat, readNumber, type Rat } from './number';

export interface MoneyInput { principal: string; rate: string; months: string }

/** 금융 도구의 공통 입력. monthly는 한 달 이율(연이율 ÷ 1200)이다. */
export function readMoney(v: MoneyInput): { principal: bigint; rate: Rat; monthly: Rat; months: number } | Fail {
  const principal = readNumber(v.principal, 'principal', '원금', { integer: true, min: 1, max: 1_000_000_000_000 });
  if (isFail(principal)) return principal;
  const rate = readNumber(v.rate, 'rate', '연이율', { min: 0, max: 100 });
  if (isFail(rate)) return rate;
  const months = readNumber(v.months, 'months', '기간', { integer: true, min: 1, max: 600 });
  if (isFail(months)) return months;
  return { principal: principal.n / principal.d, rate, monthly: div(rate, rat(1200)), months: Number(months.n / months.d) };
}

export function growth(monthly: Rat, months: number): Rat {
  const base = add(rat(1), monthly);
  return { n: base.n ** BigInt(months), d: base.d ** BigInt(months) };
}
