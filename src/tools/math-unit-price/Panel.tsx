import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate, UNITS } from './calculate';
import { compare, format, won } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ priceA: v.priceA!, amountA: v.amountA!, unitA: v.unitA!, priceB: v.priceB!, amountB: v.amountB!, unitB: v.unitB! });
  if (isFail(r)) return failure(r);
  const same = won(r.a) === won(r.b) && compare(r.a, r.b) !== 0;
  return {
    status: 'ok',
    label: '단위 가격이 싼 쪽',
    value: r.cheaper ? `상품 ${r.cheaper}` : '똑같아요',
    rows: [
      [`상품 A ${r.per}당`, won(r.a)],
      [`상품 B ${r.per}당`, won(r.b)],
      ...(r.cheaper ? ([['가격 차이', `${format(r.gap, 1)}% 저렴`]] as [string, string][]) : []),
    ],
    copy: `상품 A ${r.per}당 ${won(r.a)}, 상품 B ${r.per}당 ${won(r.b)}`,
    note: same ? '원 단위로는 같지만 반올림하기 전 값으로 비교했어요.' : undefined,
  };
}

const side = (s: 'A' | 'B', price: string, amount: string) => [
  { name: `price${s}`, label: `상품 ${s} 가격`, type: 'won', placeholder: price },
  { name: `amount${s}`, label: `상품 ${s} 용량`, type: 'number', placeholder: amount, half: true },
  { name: `unit${s}`, label: `상품 ${s} 단위`, type: 'select', options: UNITS, half: true },
] as const;

export default () => (
  <FormTool
    id="math-unit-price"
    title="두 상품"
    prompt="두 상품의 가격과 용량을 넣으면 어느 쪽이 싼지 바로 나와요."
    resultLabel="단위 가격이 싼 쪽"
    initial={{ unitA: 'g', unitB: 'g' }}
    fields={[...side('A', '3000', '500'), ...side('B', '5500', '1000')]}
    example={{ priceA: '3000', amountA: '500', unitA: 'g', priceB: '5500', amountB: '1', unitB: 'kg' }}
    compute={compute}
  />
);
