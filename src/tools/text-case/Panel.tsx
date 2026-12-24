import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text!, mode: v.mode! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '바꾼 글자', value: `${group(r.changed)}자`, text: r.text };
}

export default () => (
  <FormTool
    id="text-case"
    title="변환할 글"
    resultLabel="바꾼 글자"
    initial={{ mode: 'upper' }}
    fields={[
      { name: 'mode', label: '변환', type: 'segment', options: [['upper', '대문자로 (ABC)'], ['lower', '소문자로 (abc)']] },
      { name: 'text', label: '글', type: 'textarea' },
    ]}
    example={{ mode: 'upper', text: 'Ab한' }}
    compute={compute}
  />
);
