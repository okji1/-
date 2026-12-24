import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { formatDate, longDate, weekdayName } from '../../lib/date';

function compute(v: Values): Outcome {
  const r = calculate({ base: v.base!, mode: v.mode!, count: v.count! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: v.mode === 'anniversary' ? `${Number(v.count)}일째 되는 날` : '계산한 날짜',
    value: longDate(r.day),
    rows: [['요일', weekdayName(r.day)], ['숫자 표기', formatDate(r.day)]],
    copy: `${longDate(r.day)} ${weekdayName(r.day)}`,
  };
}

export default () => (
  <FormTool
    id="time-date-offset"
    title="기준일과 일수"
    resultLabel="계산한 날짜"
    initial={{ mode: 'add' }}
    fields={[
      { name: 'base', label: '기준일', type: 'date' },
      { name: 'mode', label: '계산 방법', type: 'segment', options: [['add', '며칠 후'], ['subtract', '며칠 전'], ['anniversary', '며칠째']], hint: '‘며칠째’는 기준일을 1일째로 세요. 100일 기념일에 쓰세요.' },
      { name: 'count', label: '일수', type: 'number', unit: '일', placeholder: '100' },
    ]}
    example={{ base: '2024-01-01', mode: 'anniversary', count: '100' }}
    compute={compute}
  />
);
