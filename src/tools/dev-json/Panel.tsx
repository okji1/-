import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text!, mode: v.mode! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '검사 결과', value: '올바른 JSON', text: r.text };
}

export default () => (
  <FormTool
    id="dev-json"
    title="JSON 입력"
    resultLabel="검사 결과"
    initial={{ mode: 'pretty' }}
    fields={[
      { name: 'mode', label: '출력', type: 'segment', options: [['pretty', '들여쓰기 2칸'], ['minify', '한 줄로 압축']] },
      { name: 'text', label: 'JSON', type: 'textarea', rows: 12, placeholder: '{"name": "인슈위브"}' },
    ]}
    example={{ mode: 'minify', text: '[1, 2]' }}
    compute={compute}
  />
);
