import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';
import { won } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ total: v.total!, people: v.people! });
  if (isFail(r)) return failure(r);
  if (!r.extra) return { status: 'ok', label: '한 사람이 낼 돈', value: won(r.share), rows: [['인원', `${group(r.people)}명 똑같이`]], copy: `${group(r.people)}명 각 ${won(r.share)}` };
  const more = `${group(r.extra)}명 ${won(r.share + 1n)}`;
  const rest = `${group(r.people - r.extra)}명 ${won(r.share)}`;
  return { status: 'ok', label: '한 사람이 낼 돈', value: won(r.share), rows: [['1원 더 내는 사람', more], ['나머지', rest]], copy: `${more}, ${rest}`, note: '나누어떨어지지 않는 돈은 앞사람부터 1원씩 더 내요.' };
}

export default () => (
  <FormTool
    id="math-split"
    title="금액과 인원"
    resultLabel="한 사람이 낼 돈"
    fields={[
      { name: 'total', label: '총금액', type: 'won', placeholder: '10000', half: true },
      { name: 'people', label: '인원', type: 'number', unit: '명', placeholder: '3', half: true },
    ]}
    example={{ total: '10000', people: '3' }}
    compute={compute}
  />
);
