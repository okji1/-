import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ names: v.names!, count: v.count! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: `${r.total}명 중 ${r.winners.length}명`, value: r.winners.length <= 3 ? r.winners.join(', ') : `${r.winners.length}명 당첨`, text: r.winners.join('\n') };
}

export default () => (
  <FormTool
    id="random-pick"
    title="명단"
    resultLabel="당첨자"
    initial={{ count: '1' }}
    fields={[
      { name: 'names', label: '이름 (한 줄에 한 명)', type: 'textarea', placeholder: '김하나\n이두리\n박세찬' },
      { name: 'count', label: '뽑을 인원', type: 'number', unit: '명' },
    ]}
    example={{ names: 'A\nB', count: '2' }}
    manual="추첨하기"
    compute={compute}
  />
);
