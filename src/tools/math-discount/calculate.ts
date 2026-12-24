import { isFail, type Fail } from '../../lib/fail';
import { div, mul, rat, readNumber, round, sub } from '../../lib/number';

export function calculate({ price, rate, coupon }: { price: string; rate: string; coupon: string }): { pay: bigint; saved: bigint } | Fail {
  const full = readNumber(price, 'price', '가격', { min: 0 });
  if (isFail(full)) return full;
  const percent = readNumber(rate, 'rate', '할인율', { min: 0, max: 100 });
  if (isFail(percent)) return percent;
  const off = readNumber(coupon.trim() || '0', 'coupon', '쿠폰 금액', { min: 0 });
  if (isFail(off)) return off;
  const left = sub(div(mul(full, sub(rat(100), percent)), rat(100)), off);
  const pay = left.n < 0n ? 0n : round(left);
  return { pay, saved: round(full) - pay };
}
