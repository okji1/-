import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

function compute(v: Values): Outcome {
  const r = calculate({ start: v.start!, end: v.end!, except: v.except! });
  if (isFail(r)) return failure(r, r.error === 'ORDER' ? { label: '두 날짜 바꾸기', patch: { start: v.end!, end: v.start! } } : undefined);
  return {
    status: 'ok',
    label: '평일 수',
    value: `${group(r.count)}일`,
    rows: [['전체 기간', `${group(r.total)}일`], ['월~금', `${group(r.weekdays)}일`], ['뺀 제외일', `${group(r.removed)}일`]],
    note: '시작일과 종료일을 모두 포함해요. 공휴일은 자동으로 빼지 않습니다.',
  };
}

export default () => (
  <FormTool
    id="time-weekdays"
    title="기간과 제외일"
    resultLabel="평일 수"
    fields={[
      { name: 'start', label: '시작일', type: 'date', half: true },
      { name: 'end', label: '종료일', type: 'date', half: true },
      { name: 'except', label: '뺄 날짜 (선택)', type: 'textarea', rows: 4, placeholder: '2025-01-28\n2025-01-29', hint: '공휴일이나 휴가를 한 줄에 하나씩 적어요. 주말과 중복은 다시 빼지 않아요.' },
    ]}
    example={{ start: '2025-01-03', end: '2025-01-06' }}
    compute={compute}
  />
);
