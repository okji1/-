import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '줄어든 글자', value: `${group(r.removed)}자`, text: r.text };
}

export default () => (
  <FormTool
    id="text-spaces"
    title="정리할 글"
    resultLabel="정리한 글"
    fields={[{ name: 'text', label: '글', type: 'textarea', rows: 10, hint: '줄 양끝 공백을 지우고, 이어진 공백과 탭은 한 칸으로 줄여요. 빈 줄은 남깁니다.' }]}
    example={{ text: '  a   b\n\n오늘   할\t일  ' }}
    compute={compute}
  />
);
