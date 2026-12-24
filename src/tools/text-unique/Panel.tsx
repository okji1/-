import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '제거한 줄', value: `${group(r.removed)}줄`, rows: [['남은 줄', `${group(r.kept)}줄`]], text: r.text };
}

export default () => (
  <FormTool
    id="text-unique"
    title="목록"
    prompt="내용을 한 줄에 하나씩 넣으면 여기에 바로 나와요."
    resultLabel="제거한 줄"
    fields={[{ name: 'text', label: '한 줄에 하나씩', type: 'textarea', rows: 10, hint: '글자, 대소문자, 공백까지 똑같은 줄만 중복으로 봐요.' }]}
    example={{ text: 'a\nb\na' }}
    compute={compute}
  />
);
