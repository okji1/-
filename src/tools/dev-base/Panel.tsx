import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate, RADIXES } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ value: v.value!, from: v.from! });
  if (isFail(r)) return failure(r);
  const to = Number(v.to);
  return { status: 'ok', label: `${to}진수`, value: r.results[to]!, rows: RADIXES.filter((x) => x !== to).map((x): [string, string] => [`${x}진수`, r.results[x]!]) };
}

const options = [['2', '2진수'], ['8', '8진수'], ['10', '10진수'], ['16', '16진수']] as const;

export default () => (
  <FormTool
    id="dev-base"
    title="바꿀 정수"
    resultLabel="변환 결과"
    initial={{ from: '10', to: '2' }}
    fields={[
      { name: 'value', label: '정수', type: 'text', placeholder: '255', hint: '음수는 앞에 -를 붙이고, 0x 같은 접두사는 빼요.' },
      { name: 'from', label: '지금 진법', type: 'select', options, half: true },
      { name: 'to', label: '바꿀 진법', type: 'select', options, half: true },
    ]}
    example={{ value: 'FF', from: '16', to: '10' }}
    compute={compute}
  />
);
