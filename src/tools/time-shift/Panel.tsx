import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { dayLabel } from '../time-offset/calculate';
import { formatShort } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ start: v.start!, work: v.work!, rest: v.rest! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '퇴근 시각',
    value: `${r.day ? `${dayLabel(r.day)} ` : ''}${r.time}`,
    rows: [['출근부터 퇴근까지', formatShort(r.total)], ['날짜', dayLabel(r.day)]],
  };
}

export default () => (
  <FormTool
    id="time-shift"
    title="오늘 근무"
    resultLabel="퇴근 시각"
    fields={[
      { name: 'start', label: '출근 시각', type: 'clock', placeholder: '09:00' },
      { name: 'work', label: '일할 시간', type: 'duration', placeholder: '8:00', hint: '휴게를 뺀 시간. 800은 8:00이 됩니다.', half: true },
      { name: 'rest', label: '휴게시간', type: 'number', unit: '분', placeholder: '0', half: true },
    ]}
    example={{ start: '09:00', work: '8:00', rest: '60' }}
    compute={compute}
  />
);
