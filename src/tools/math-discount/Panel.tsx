import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { won } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ price: v.price!, rate: v.rate!, coupon: v.coupon! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '결제 금액', value: won(r.pay), rows: [['아낀 금액', won(r.saved)]], copy: `결제 ${won(r.pay)}, 절약 ${won(r.saved)}` };
}

export default () => (
  <FormTool
    id="math-discount"
    title="가격과 할인"
    resultLabel="결제 금액"
    fields={[
      { name: 'price', label: '원래 가격', type: 'won', placeholder: '10000' },
      { name: 'rate', label: '할인율', type: 'number', unit: '%', placeholder: '20', half: true },
      { name: 'coupon', label: '쿠폰 (선택)', type: 'won', placeholder: '0', half: true },
    ]}
    example={{ price: '10000', rate: '20', coupon: '500' }}
    compute={compute}
  />
);
