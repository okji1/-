import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ min: v.min!, max: v.max!, count: v.count! });
  if (isFail(r)) return failure(r);
  const short = r.numbers.length <= 10;
  return { status: 'ok', label: '뽑은 수', value: short ? r.numbers.join(', ') : `${r.numbers.length.toLocaleString('ko-KR')}개`, text: short ? undefined : r.numbers.join('\n'), note: '뽑힌 순서대로 보여 주며, 같은 수는 두 번 나오지 않아요.' };
}

export default () => (
  <FormTool
    id="random-number"
    title="범위와 개수"
    resultLabel="뽑은 수"
    initial={{ min: '1', max: '', count: '1' }}
    fields={[
      { name: 'min', label: '가장 작은 수', type: 'number', placeholder: '1', half: true },
      { name: 'max', label: '가장 큰 수', type: 'number', placeholder: '45', half: true },
      { name: 'count', label: '뽑을 개수', type: 'number', unit: '개' },
    ]}
    example={{ min: '1', max: '3', count: '3' }}
    manual="숫자 뽑기"
    compute={compute}
  />
);
