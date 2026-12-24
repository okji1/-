import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { group } from '../../lib/clock';
import { formatDate } from '../../lib/date';
import { won } from '../../lib/number';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ start: v.start!, last: v.last!, wages: v.wages!, bonus: v.bonus!, leave: v.leave!, ordinary: v.ordinary! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '예상 퇴직금 (세전)',
    value: won(r.amount),
    rows: [
      ['계속 일한 날', `${group(r.days)}일`],
      ['1일 평균임금', won(r.average)],
      ['평균임금 기간', `${formatDate(r.from)} ~ ${formatDate(r.to)} (${r.span}일)`],
    ],
    copy: `예상 퇴직금 ${won(r.amount)} (재직 ${group(r.days)}일, 1일 평균임금 ${won(r.average)})`,
    note: `${r.usedOrdinary ? '평균임금보다 통상임금이 커서 통상임금으로 계산했어요. ' : ''}퇴직소득세를 떼기 전 금액이에요.`,
  };
}

export default () => (
  <FormTool
    id="pay-severance"
    title="근무 기간과 임금"
    resultLabel="예상 퇴직금 (세전)"
    fields={[
      { name: 'start', label: '입사일', type: 'date', half: true },
      { name: 'last', label: '마지막 근무일', type: 'date', half: true },
      { name: 'wages', label: '퇴직 전 3개월 임금 합계', type: 'won', placeholder: '9000000', hint: '세금을 떼기 전 기본급과 매달 받은 수당을 모두 더해요.' },
      { name: 'bonus', label: '1년 동안 받은 상여금 (선택)', type: 'won', placeholder: '0' },
      { name: 'leave', label: '전년도 연차로 받은 연차수당 (선택)', type: 'won', placeholder: '0' },
      { name: 'ordinary', label: '1일 통상임금 (선택)', type: 'won', placeholder: '0', hint: '넣으면 평균임금과 비교해 큰 쪽으로 계산해요.' },
    ]}
    example={{ start: '2014-10-02', last: '2017-09-15', wages: '7080000', bonus: '4000000', leave: '300000' }}
    compute={compute}
  />
);
