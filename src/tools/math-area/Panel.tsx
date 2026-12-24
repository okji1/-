import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { format } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ mode: v.mode!, value: v.value! });
  if (isFail(r)) return failure(r);
  return v.mode === 'to-meter'
    ? { status: 'ok', label: '제곱미터', value: `${format(r.value)}㎡` }
    : { status: 'ok', label: '평수', value: `${format(r.value)}평` };
}

export default () => (
  <FormTool
    id="math-area"
    title="넓이"
    resultLabel="변환 결과"
    initial={{ mode: 'to-pyeong' }}
    fields={[
      { name: 'mode', label: '변환 방향', type: 'segment', options: [['to-pyeong', '㎡ → 평'], ['to-meter', '평 → ㎡']] },
      { name: 'value', label: '넓이', type: 'number', placeholder: '84', hint: '위에서 고른 방향의 왼쪽 단위로 입력해요.' },
    ]}
    example={{ mode: 'to-pyeong', value: '100' }}
    compute={compute}
  />
);
