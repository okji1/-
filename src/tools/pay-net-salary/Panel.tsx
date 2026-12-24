import type { Values } from '../../components/FormTool';
import { YearFormTool, yearField } from '../../components/PayYear';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { groupDigits, won as format } from '../../lib/number';
import { calculate } from './calculate';

const won = (n: number) => format(BigInt(n));

const typed = (v: Values) => (/^\d{1,15}$/.test(v.amount!) && Number(v.amount) ? BigInt(v.amount!) : null);

/** 연봉과 월급을 바꿔도 금액은 그대로 두고, 지금 어떤 기준으로 읽는지 알려 준다. */
function basis(v: Values): string {
  const amount = typed(v);
  if (amount === null) return '퇴직금은 빼고 넣어요.';
  return v.unit === 'year' ? `한 달 ${format(amount / 12n)}으로 나눠 계산해요.` : `1년이면 ${format(amount * 12n)}이에요.`;
}

/** 기준을 바꾸면 넣어 둔 금액은 그대로 두되, 같은 급여가 되게 바꾸는 버튼을 준다. */
function onSwitch(v: Values) {
  const amount = typed(v);
  if (amount === null) return null;
  const [name, same] = v.unit === 'year' ? ['연봉', amount * 12n] : ['월급', amount / 12n];
  if (!same) return null;
  return { text: `넣어 둔 ${format(amount)}을 이제 ${name}으로 계산해요.`, action: { label: `${name} ${format(same)}으로 바꾸기`, patch: { amount: String(same) }, focus: 'amount' } };
}

function compute(v: Values): Outcome {
  const r = calculate({ unit: v.unit!, amount: v.amount!, exempt: v.exempt!, family: v.family!, children: v.children!, year: v.year! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '한 달 예상 실수령액',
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
    note: (
      <>
        {v.year}년 보험료율과 2026년 간이세액표로 구한 예상 금액이에요. 회사의 보수 신고와 연말정산에 따라 달라집니다.
        {v.year === '2027' && ' 고용보험은 1.0% 인상안이 확정되기 전이라 0.9%로 계산했어요.'}{' '}
        <a className="handoff" href="#계산-방식">계산 근거 보기</a>
      </>
    ),
  };
}

export default () => (
  <YearFormTool
    id="pay-net-salary"
    title="급여 조건"
    resultLabel="한 달 예상 실수령액"
    moreSummary={(v) => `비과세 ${groupDigits(v.exempt || '0')}원 · 가족 ${v.family || '0'}명 · 자녀 ${v.children || '0'}명`}
    initial={{ unit: 'year', exempt: '200000', family: '1', children: '0' }}
    fields={[
      { name: 'unit', label: '기준', type: 'segment', options: [['year', '연봉'], ['month', '월급']], onSwitch },
      { name: 'amount', label: (v) => (v.unit === 'year' ? '세전 연봉 (1년 금액)' : '세전 월급 (한 달 금액)'), type: 'won', placeholder: (v) => (v.unit === 'year' ? '36000000' : '3000000'), hint: basis },
      yearField,
      { name: 'exempt', label: '한 달 비과세 금액', type: 'won', hint: '식대는 월 20만 원까지 비과세예요. 없으면 0을 넣어요.', more: true },
      { name: 'family', label: '부양가족 (본인 포함)', type: 'number', unit: '명', half: true, more: true },
      { name: 'children', label: '그중 8~20세 자녀', type: 'number', unit: '명', half: true, more: true },
    ]}
    example={{ unit: 'year', amount: '36000000', exempt: '200000', family: '1', children: '0', year: '2026' }}
    compute={compute}
  />
);
