import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { format, won, type Rat } from '../../lib/number';
import { url } from '../../lib/site';
import { calculate, duration } from './calculate';
import { Ticker } from './Ticker';

const number = (value: Rat) => Number(value.n) / Number(value.d);
const terms = (v: Values) => `주 ${v.days || '0'}일 · 하루 ${v.hours || '0'}시간`;

function compute(v: Values): Outcome {
  const r = calculate({ salary: v.salary!, days: v.days!, hours: v.hours! });
  if (isFail(r)) return failure(r);
  const perSecond = number(r.second);
  const second = `${format(r.second, 2)}원`;
  const goal = 10_000 / perSecond;
  return {
    status: 'ok',
    label: '일하는 1초에',
    value: second,
    // 연봉이나 조건을 바꾸면 타이머도 처음부터 다시 센다.
    visual: <Ticker key={perSecond} perSecond={perSecond} terms={`세전 · ${terms(v)} · 공휴일 미반영`} />,
    rows: [
      ['1분에', won(r.minute)],
      ['1시간에', won(r.hour)],
      [`하루 ${v.hours}시간에`, won(r.day)],
      ['1만 원 버는 데', goal < 1 ? '1초 미만' : duration(goal)],
      ['자는 시간까지 세면 1초에', `${format(r.always, 2)}원`],
    ],
    copy: `내 연봉은 일하는 1초에 ${second}, 1분에 ${won(r.minute)}, 1시간에 ${won(r.hour)} (세전, ${terms(v)})`,
    note: (
      <>
        연 52주로 나눈 세전 금액이에요. <a className="handoff" href={url('/pay/net-salary/')}>세금을 뺀 월급 보기</a>
      </>
    ),
  };
}

export default () => (
  <FormTool
    id="pay-per-second"
    title="내 연봉"
    prompt="연봉을 넣으면 1초에 버는 돈과 실시간 타이머가 여기에 나와요."
    resultLabel="일하는 1초에"
    initial={{ days: '5', hours: '8' }}
    moreSummary={terms}
    fields={[
      { name: 'salary', label: '세전 연봉 (1년 금액)', type: 'won', placeholder: '40000000' },
      { name: 'days', label: '한 주 근무일', type: 'number', unit: '일', half: true, more: true },
      { name: 'hours', label: '하루 근무시간', type: 'number', unit: '시간', half: true, more: true, hint: '휴게시간은 빼고 넣어요.' },
    ]}
    example={{ salary: '40000000' }}
    compute={compute}
  />
);
