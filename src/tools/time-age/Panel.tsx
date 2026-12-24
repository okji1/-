import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';
import { todayInSeoul } from '../../lib/date';

function compute(v: Values): Outcome {
  const base = v.base || todayInSeoul();
  const r = calculate({ birth: v.birth!, base });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '만 나이',
    value: `${r.age}세`,
    rows: [['기준일', base], ['연 나이 (연도만 뺀 나이)', `${r.yearAge}세`], ['태어난 지', `${group(r.days)}일`]],
    copy: `만 ${r.age}세 (${base} 기준)`,
  };
}

export default () => (
  <FormTool
    id="time-age"
    title="생년월일"
    resultLabel="만 나이"
    fields={[
      { name: 'birth', label: '생년월일', type: 'date', half: true },
      { name: 'base', label: '기준일', type: 'date', hint: '비워 두면 서울 기준 오늘로 계산해요.', half: true },
    ]}
    example={{ birth: '2000-12-01', base: '2025-11-30' }}
    compute={compute}
  />
);
