import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text!, mode: v.mode! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: v.mode === 'decode' ? '디코딩' : '인코딩', value: '완료', text: r.text };
}

export default () => (
  <FormTool
    id="dev-base64"
    title="변환할 글"
    resultLabel="변환 결과"
    initial={{ mode: 'encode' }}
    fields={[
      { name: 'mode', label: '변환 방향', type: 'segment', options: [['encode', '인코딩 (글 → Base64)'], ['decode', '디코딩 (Base64 → 글)']] },
      { name: 'text', label: '입력', type: 'textarea' },
    ]}
    example={{ mode: 'encode', text: 'abc' }}
    compute={compute}
  />
);
