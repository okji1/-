import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { formatLong, group } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ mode: v.mode!, clock: v.clock!, hours: v.hours! });
  if (isFail(r)) return failure(r);
  const decimal: [string, string] = ['소수 시간', `${r.decimal}시간`];
  const total: [string, string] = ['총 분', `${group(r.minutes)}분`];
  return v.mode === 'to-clock'
    ? { status: 'ok', label: '시간과 분', value: formatLong(r.minutes), rows: [total, decimal], note: '분은 가장 가까운 정수로 반올림했어요.' }
    : { status: 'ok', label: '소수 시간', value: `${r.decimal}시간`, rows: [total, ['시간과 분', formatLong(r.minutes)]] };
}

export default () => (
  <FormTool
    id="time-decimal"
    title="변환할 시간"
    resultLabel="변환 결과"
    initial={{ mode: 'to-decimal' }}
    fields={[
      { name: 'mode', label: '변환 방향', type: 'segment', options: [['to-decimal', '시:분 → 소수'], ['to-clock', '소수 → 시:분']] },
      { name: 'clock', label: '시간과 분', type: 'duration', placeholder: '7:30', when: (v) => v.mode !== 'to-clock' },
      { name: 'hours', label: '소수 시간', type: 'number', unit: '시간', placeholder: '7.5', when: (v) => v.mode === 'to-clock' },
    ]}
    example={{ mode: 'to-decimal', clock: '7:30', hours: '' }}
    compute={compute}
  />
);
