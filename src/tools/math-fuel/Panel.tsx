import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { format, won } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ distance: v.distance!, fuel: v.fuel!, price: v.price! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '연비', value: `${format(r.efficiency, 2)}km/L`, rows: [['연료비', won(r.cost)]], copy: `연비 ${format(r.efficiency, 2)}km/L, 연료비 ${won(r.cost)}` };
}

export default () => (
  <FormTool
    id="math-fuel"
    title="주행과 주유"
    resultLabel="연비"
    fields={[
      { name: 'distance', label: '주행 거리', type: 'number', unit: 'km', placeholder: '400' },
      { name: 'fuel', label: '사용한 연료', type: 'number', unit: 'L', placeholder: '20', half: true },
      { name: 'price', label: '리터당 가격', type: 'won', placeholder: '1700', half: true },
    ]}
    example={{ distance: '400', fuel: '20', price: '1700' }}
    compute={compute}
  />
);
