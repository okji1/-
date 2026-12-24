import { isFail, type Fail } from '../../lib/fail';
import { div, mul, readNumber, type Rat } from '../../lib/number';

export function calculate(v: { distance: string; fuel: string; price: string }): { efficiency: Rat; cost: Rat } | Fail {
  const distance = readNumber(v.distance, 'distance', '주행 거리', { min: 0 });
  if (isFail(distance)) return distance;
  const fuel = readNumber(v.fuel, 'fuel', '사용한 연료', { positive: true });
  if (isFail(fuel)) return fuel;
  const price = readNumber(v.price, 'price', '리터당 가격', { min: 0 });
  if (isFail(price)) return price;
  return { efficiency: div(distance, fuel), cost: mul(fuel, price) };
}
