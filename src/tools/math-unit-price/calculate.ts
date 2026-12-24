import { fail, isFail, type Fail } from '../../lib/fail';
import { compare, div, mul, rat, readNumber, sub, type Rat } from '../../lib/number';

export const UNITS = [['g', 'g'], ['kg', 'kg'], ['mL', 'mL'], ['L', 'L']] as const;
const isMass = (unit: string) => unit === 'g' || unit === 'kg';
const scale = (unit: string) => (unit === 'kg' || unit === 'L' ? 1000 : 1);

export interface UnitPriceInput {
  priceA: string; amountA: string; unitA: string;
  priceB: string; amountB: string; unitB: string;
}

export function calculate(v: UnitPriceInput): { a: Rat; b: Rat; cheaper: 'A' | 'B' | null; gap: Rat; per: string } | Fail {
  const read = (side: 'A' | 'B'): Rat | Fail => {
    const price = readNumber(v[`price${side}`], `price${side}`, `상품 ${side} 가격`, { min: 0 });
    if (isFail(price)) return price;
    const amount = readNumber(v[`amount${side}`], `amount${side}`, `상품 ${side} 용량`, { positive: true });
    if (isFail(amount)) return amount;
    return div(mul(price, rat(100)), mul(amount, rat(scale(v[`unit${side}`]))));
  };
  const a = read('A');
  if (isFail(a)) return a;
  const b = read('B');
  if (isFail(b)) return b;
  if (isMass(v.unitA) !== isMass(v.unitB)) return fail('MIXED', '무게(g, kg)와 부피(mL, L)는 비교할 수 없어요. 단위를 맞춰 주세요.', 'unitB');
  const order = compare(a, b);
  const [high, low] = order > 0 ? [a, b] : [b, a];
  return { a, b, cheaper: order === 0 ? null : order < 0 ? 'A' : 'B', gap: high.n === 0n ? rat(0) : div(mul(sub(high, low), rat(100)), high), per: isMass(v.unitA) ? '100g' : '100mL' };
}
