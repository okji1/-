import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ names: v.names! });
  if (isFail(r)) return failure(r);
  const list = r.order.map((name, i) => `${i + 1}. ${name}`).join('\n');
  return { status: 'ok', label: '첫 번째', value: r.order[0]!, rows: [['전체', `${r.order.length}명`]], text: list };
}

export default () => (
  <FormTool
    id="random-shuffle"
    title="섞을 명단"
    resultLabel="첫 번째"
    fields={[{ name: 'names', label: '이름 (한 줄에 한 명)', type: 'textarea' }]}
    example={{ names: 'A\nB\nC' }}
    manual="순서 섞기"
    compute={compute}
  />
);
