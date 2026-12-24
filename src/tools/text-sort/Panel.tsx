import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text!, order: v.order! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '정렬한 줄', value: `${group(r.lines)}줄`, text: r.text };
}

export default () => (
  <FormTool
    id="text-sort"
    title="정렬할 목록"
    prompt="내용을 한 줄에 하나씩 넣으면 여기에 바로 나와요."
    resultLabel="정렬한 줄"
    initial={{ order: 'asc' }}
    fields={[
      { name: 'order', label: '순서', type: 'segment', options: [['asc', '오름차순 (ㄱ→ㅎ)'], ['desc', '내림차순 (ㅎ→ㄱ)']] },
      { name: 'text', label: '한 줄에 하나씩', type: 'textarea', rows: 10 },
    ]}
    example={{ order: 'asc', text: 'a10\na2\na1' }}
    compute={compute}
  />
);
