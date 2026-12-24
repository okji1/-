import type { Values } from '../../components/FormTool';
import { YearFormTool, yearField } from '../../components/PayYear';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { won as format } from '../../lib/number';
import { calculate } from './calculate';

const won = (n: number) => format(BigInt(n));

function compute(v: Values): Outcome {
  const r = calculate({ unit: v.unit!, amount: v.amount!, exempt: v.exempt!, family: v.family!, children: v.children!, year: v.year! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '한 달 실수령액',
    value: won(r.net),
    rows: [
      ['세전 월급', won(r.gross)],
      ['국민연금', won(r.pension)],
      ['건강보험', won(r.health)],
      ['장기요양보험', won(r.care)],
      ['고용보험', won(r.employment)],
      ['소득세', won(r.income)],
      ['지방소득세', won(r.local)],
      ['공제 합계', won(r.deducted)],
      ['1년 실수령액', won(r.net * 12)],
    ],
    copy: `세전 월급 ${won(r.gross)}, 공제 ${won(r.deducted)}, 실수령액 ${won(r.net)}`,
    note: `2026년 간이세액표로 뗀 예상 금액이에요. 회사의 보수 신고와 연말정산에 따라 달라집니다.${v.year === '2027' ? ' 고용보험은 1.0% 인상안이 확정되기 전이라 0.9%로 계산했어요.' : ''}`,
  };
}

export default () => (
  <YearFormTool
    id="pay-net-salary"
    title="급여 조건"
    resultLabel="한 달 실수령액"
    initial={{ unit: 'year', exempt: '200000', family: '1', children: '0' }}
    fields={[
      { name: 'unit', label: '기준', type: 'segment', options: [['year', '연봉'], ['month', '월급']] },
      { name: 'amount', label: '세전 금액', type: 'won', placeholder: '36000000', hint: '퇴직금은 빼고 넣어요.' },
      { name: 'exempt', label: '한 달 비과세 금액', type: 'won', hint: '식대는 월 20만 원까지 비과세예요. 없으면 0을 넣어요.' },
      { name: 'family', label: '부양가족 (본인 포함)', type: 'number', unit: '명', half: true },
      { name: 'children', label: '그중 8~20세 자녀', type: 'number', unit: '명', half: true },
      yearField,
    ]}
    example={{ unit: 'month', amount: '3000000', exempt: '200000', family: '1', children: '0', year: '2026' }}
    compute={compute}
  />
);
