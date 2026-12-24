import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate, dayLabel } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ base: v.base!, sign: v.sign!, span: v.span! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: '계산한 시각', value: `${r.day ? `${dayLabel(r.day)} ` : ''}${r.time}`, rows: [['날짜 이동', dayLabel(r.day)]] };
}

export default () => (
  <FormTool
    id="time-offset"
    title="기준 시각과 시간"
    resultLabel="계산한 시각"
    initial={{ sign: '+' }}
    fields={[
      { name: 'base', label: '기준 시각', type: 'clock', placeholder: '00:10' },
      { name: 'sign', label: '방향', type: 'segment', options: [['+', '더하기 (뒤)'], ['-', '빼기 (전)']] },
      { name: 'span', label: '더하거나 뺄 시간', type: 'duration', placeholder: '0:20', hint: '시간:분으로 적어요. 20분은 0:20, 1시간 반은 1:30.' },
    ]}
    example={{ base: '00:10', sign: '-', span: '0:20' }}
    compute={compute}
  />
);
