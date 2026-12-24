import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

function compute(v: Values): Outcome {
  if (v.text === '') return { status: 'blank' };
  const r = calculate({ text: v.text! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '공백 포함',
    value: `${group(r.characters)}자`,
    rows: [['공백 제외', `${group(r.withoutSpaces)}자`], ['UTF-8 용량', `${group(r.bytes)}바이트`], ['줄 수', `${group(r.lines)}줄`]],
    copy: `공백 포함 ${group(r.characters)}자, 공백 제외 ${group(r.withoutSpaces)}자, ${group(r.bytes)}바이트`,
  };
}

export default () => (
  <FormTool
    id="text-count"
    title="글 입력"
    resultLabel="공백 포함"
    fields={[{ name: 'text', label: '글', type: 'textarea', rows: 12, placeholder: '여기에 글을 쓰거나 붙여 넣으세요' }]}
    example={{ text: '가 A' }}
    compute={compute}
  />
);
