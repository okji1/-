import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text!, find: v.find!, to: v.to! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '바꾼 횟수', value: `${group(r.count)}번`, text: r.text, note: r.count ? undefined : '찾는 문자가 글에 없어요. 대소문자와 공백도 확인해 보세요.' };
}

export default () => (
  <FormTool
    id="text-replace"
    title="찾아 바꾸기"
    resultLabel="바꾼 횟수"
    fields={[
      { name: 'text', label: '원래 글', type: 'textarea' },
      { name: 'find', label: '찾을 문자', type: 'text', half: true },
      { name: 'to', label: '바꿀 문자', type: 'text', hint: '비워 두면 찾은 문자를 지워요.', half: true },
    ]}
    example={{ text: 'aaa', find: 'aa', to: 'b' }}
    compute={compute}
  />
);
