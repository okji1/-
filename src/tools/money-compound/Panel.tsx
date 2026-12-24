import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { won } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ principal: v.principal!, rate: v.rate!, months: v.months! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '세전 이자', value: won(r.interest), rows: [['원금과 이자 합계', won(r.total)]], copy: `세전 이자 ${won(r.interest)}, 합계 ${won(r.total)}`, note: '매월 이자를 원금에 더하고 추가 납입은 없다고 가정해요. 세금과 수수료는 빼지 않았어요.' };
}

export default () => (
  <FormTool
    id="money-compound"
    title="원금과 이율"
    resultLabel="세전 이자"
    fields={[
      { name: 'principal', label: '원금', type: 'won', placeholder: '1200000' },
      { name: 'rate', label: '연이율', type: 'number', unit: '%', placeholder: '5', half: true },
      { name: 'months', label: '기간', type: 'number', unit: '개월', placeholder: '6', half: true },
    ]}
    example={{ principal: '1000000', rate: '12', months: '2' }}
    compute={compute}
  />
);
