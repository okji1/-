import { useEffect, useState } from 'react';
import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { longDate, todayInSeoul } from '../../lib/date';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ start: v.start!, base: v.base! });
  if (isFail(r)) return failure(r);
  const months = r.months % 12;
  const worked = r.years ? `${r.years}년${months ? ` ${months}개월` : ''}` : `${months}개월`;
  return {
    status: 'ok',
    label: r.years ? `${r.years}년을 채워 생긴 연차` : '지금까지 매달 생긴 연차',
    value: `${r.days}일`,
    rows: [
      ['꽉 채운 근무 기간', worked],
      ['다음에 생기는 날', longDate(r.next.on)],
      ['그날 생기는 연차', `${r.next.days}일`],
    ],
    copy: `근무 ${worked}, 연차 ${r.days}일. 다음은 ${longDate(r.next.on)}에 ${r.next.days}일`,
    note: '상시 5명 이상 사업장에서 결근 없이, 1년에 80% 이상 출근했을 때 기준이에요. 이미 쓴 날은 빼지 않았어요.',
  };
}

export default function Panel() {
  const [today, setToday] = useState('');
  useEffect(() => setToday(todayInSeoul()), []);
  return (
    <FormTool
      key={today}
      id="pay-annual-leave"
      title="입사일과 기준일"
      resultLabel="생긴 연차"
      initial={{ base: today }}
      fields={[
        { name: 'start', label: '입사일', type: 'date' },
        { name: 'base', label: '기준일', type: 'date', hint: '오늘로 채워 두었어요. 퇴사 예정일로 바꿔 볼 수도 있어요.' },
      ]}
      example={{ start: '2023-03-02', base: '2026-03-02' }}
      compute={compute}
    />
  );
}
