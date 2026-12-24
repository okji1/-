import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { formatSeconds } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ length: v.length!, rate: v.rate! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '실제 보는 시간',
    value: formatSeconds(r.seconds),
    rows: [
      ['원래 길이', formatSeconds(r.original)],
      r.saved < 0 ? ['늘어나는 시간', formatSeconds(-r.saved)] : ['아끼는 시간', formatSeconds(r.saved)],
    ],
  };
}

export default () => (
  <FormTool
    id="time-speed"
    title="영상 길이와 배속"
    resultLabel="실제 보는 시간"
    fields={[
      { name: 'length', label: '영상 길이', type: 'hms', placeholder: '1:30:00', hint: '시:분:초로 적어요. 30분 영상은 0:30:00.', half: true },
      { name: 'rate', label: '배속', type: 'number', unit: '배', placeholder: '1.5', half: true },
    ]}
    example={{ length: '1:30:00', rate: '1.5' }}
    compute={compute}
  />
);
