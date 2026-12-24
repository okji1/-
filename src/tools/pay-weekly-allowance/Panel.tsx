import { useEffect, useState } from 'react';
import type { Values } from '../../components/FormTool';
import { YearFormTool, yearField } from '../../components/PayYear';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { takeHours } from '../../lib/handoff';
import { format, won } from '../../lib/number';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ wage: v.wage!, hours: v.hours!, year: v.year! });
  if (isFail(r)) return failure(r);
  const warning = r.belowMinimum ? `${v.year}년 최저임금 ${won(BigInt(r.minimumWage))}보다 낮은 시급이에요. ` : '';
  return {
    status: 'ok',
    label: '한 주 주휴수당',
    value: won(r.allowance),
    rows: [
      ['주휴로 인정되는 시간', `${format(r.hours, 2)}시간`],
      ['주휴 포함 주급', won(r.weekly)],
      [`월 환산 (${r.monthlyHours}시간)`, won(r.monthly)],
    ],
    copy: `주휴수당 ${won(r.allowance)}, 주휴 포함 주급 ${won(r.weekly)}, 월 환산 ${won(r.monthly)}`,
    note: warning + (r.eligible ? '그 주에 정해진 근무일을 모두 나왔을 때의 세전 금액이에요.' : '주 소정근로시간이 15시간보다 짧으면 주휴수당이 생기지 않아요.'),
  };
}

export default function Panel() {
  // 주간 근무표에서 넘어온 시간을 한 번만 받는다.
  const [hours, setHours] = useState('');
  useEffect(() => setHours(takeHours() ?? ''), []);
  return (
    <YearFormTool
      key={hours}
      id="pay-weekly-allowance"
      title="시급과 근무시간"
      resultLabel="한 주 주휴수당"
      initial={{ hours }}
      fields={[
        { name: 'wage', label: '시급', type: 'won', placeholder: '10320' },
        { name: 'hours', label: '주 소정근로시간', type: 'number', unit: '시간', placeholder: '20', hint: '계약으로 정한 한 주 근무시간이에요. 휴게시간은 빼고 7시간 30분은 7.5로 적어요.' },
        yearField,
      ]}
      example={{ wage: '10320', hours: '40', year: '2026' }}
      compute={compute}
    />
  );
}
