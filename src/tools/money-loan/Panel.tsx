import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';
import { won } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ principal: v.principal!, rate: v.rate!, months: v.months! });
  if (isFail(r)) return failure(r);
  const last = r.schedule.at(-1)!;
  return {
    status: 'ok',
    label: '매월 낼 돈',
    value: won(r.payment),
    rows: [['총 이자', won(r.interest)], ['총 상환액', won(r.total)], [`마지막 ${group(last.month)}회차`, won(last.payment)]],
    copy: `매월 ${won(r.payment)}, 총 이자 ${won(r.interest)}, 총 상환액 ${won(r.total)}`,
    note: '원리금균등, 고정금리로 가정했어요. 수수료와 세금은 들어 있지 않아요.',
    below: (
      <section className="panel schedule" aria-labelledby="schedule-title">
        <h2 id="schedule-title">상환표</h2>
        <div tabIndex={0} role="region" aria-label="회차별 상환표, 좌우와 위아래로 움직일 수 있어요">
          <table>
            <thead><tr><th scope="col">회차</th><th scope="col">낼 돈</th><th scope="col">원금</th><th scope="col">이자</th><th scope="col">남은 원금</th></tr></thead>
            <tbody>
              {r.schedule.map((x) => (
                <tr key={x.month}><th scope="row">{x.month}</th><td>{won(x.payment)}</td><td>{won(x.principal)}</td><td>{won(x.interest)}</td><td>{won(x.balance)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    ),
  };
}

export default () => (
  <FormTool
    id="money-loan"
    title="대출 조건"
    resultLabel="매월 낼 돈"
    fields={[
      { name: 'principal', label: '원금', type: 'won', placeholder: '1200000' },
      { name: 'rate', label: '연이율', type: 'number', unit: '%', placeholder: '5', half: true },
      { name: 'months', label: '기간', type: 'number', unit: '개월', placeholder: '6', half: true },
    ]}
    example={{ principal: '1200000', rate: '0', months: '12' }}
    compute={compute}
  />
);
