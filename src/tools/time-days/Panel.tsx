import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ start: v.start!, end: v.end!, inclusive: v.inclusive === '1' });
  if (isFail(r)) return failure(r, r.error === 'ORDER' ? { label: '두 날짜 바꾸기', patch: { start: v.end!, end: v.start! } } : undefined);
  return {
    status: 'ok',
    label: '날짜 차이',
    value: `${group(r.days)}일`,
    rows: [['주 단위', `${group(r.weeks)}주 ${r.rest}일`], ['세는 방법', v.inclusive === '1' ? '시작일과 종료일 모두 포함' : '시작일 제외']],
  };
}

export default () => (
  <FormTool
    id="time-days"
    title="두 날짜"
    resultLabel="날짜 차이"
    fields={[
      { name: 'start', label: '시작일', type: 'date', half: true },
      { name: 'end', label: '종료일', type: 'date', half: true },
      { name: 'inclusive', label: '시작일도 하루로 세기 (양끝 포함)', type: 'check' },
    ]}
    example={{ start: '2024-02-28', end: '2024-03-01' }}
    compute={compute}
  />
);
