import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';
import { format } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '평균',
    value: format(r.mean),
    rows: [['중앙값', format(r.median)], ['합계', format(r.sum)], ['개수', `${group(r.count)}개`]],
    copy: `평균 ${format(r.mean)}, 중앙값 ${format(r.median)}, 합계 ${format(r.sum)}`,
  };
}

export default () => (
  <FormTool
    id="math-average"
    title="숫자 목록"
    resultLabel="평균"
    fields={[{ name: 'text', label: '숫자', type: 'textarea', placeholder: '1 3 8', hint: '공백이나 줄바꿈으로 나눠요. 표에서 복사한 열을 그대로 붙여도 됩니다.' }]}
    example={{ text: '1 3 8' }}
    compute={compute}
  />
);
