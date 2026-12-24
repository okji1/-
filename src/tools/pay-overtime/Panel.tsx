import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { won } from '../../lib/number';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ wage: v.wage!, overtime: v.overtime!, night: v.night!, holiday: v.holiday!, holidayOver: v.holidayOver! });
  if (isFail(r)) return failure(r);
  const rows = ([
    ['연장근로 (1.5배)', r.overtime],
    ['야간 가산 (0.5배)', r.night],
    ['휴일근로 (1.5배)', r.holiday],
    ['휴일 8시간 초과 (2배)', r.holidayOver],
  ] as const).filter(([, amount]) => amount > 0n);
  return {
    status: 'ok',
    label: '더 받을 수당',
    value: won(r.total),
    rows: rows.map(([name, amount]): [string, string] => [name, won(amount)]),
    note: '상시 5명 이상 사업장의 법정 최소 기준, 세전 금액이에요.',
  };
}

export default () => (
  <FormTool
    id="pay-overtime"
    title="통상시급과 시간"
    prompt="통상시급과 일한 시간을 넣으면 여기에 바로 나와요."
    resultLabel="더 받을 수당"
    fields={[
      { name: 'wage', label: '통상시급', type: 'won', placeholder: '12000', hint: '월급제라면 매달 고정으로 받는 통상임금을 209시간(주 40시간 기준)으로 나눠요.' },
      { name: 'overtime', label: '연장근로', type: 'number', unit: '시간', placeholder: '0', half: true },
      { name: 'night', label: '야간근로 (22~06시)', type: 'number', unit: '시간', placeholder: '0', half: true },
      { name: 'holiday', label: '휴일근로 (8시간까지)', type: 'number', unit: '시간', placeholder: '0', half: true },
      { name: 'holidayOver', label: '휴일 8시간 초과분', type: 'number', unit: '시간', placeholder: '0', half: true },
    ]}
    example={{ wage: '10000', overtime: '3', night: '1.5' }}
    compute={compute}
  />
);
