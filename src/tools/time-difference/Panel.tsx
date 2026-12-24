import { navigate } from 'astro:transitions/client';
import { FormTool, type Values } from '../../components/FormTool';
import type { Outcome } from '../../components/Result';
import { decimalHours, formatLong, group, parseClock } from '../../lib/clock';
import { giveShift } from '../../lib/handoff';
import { url } from '../../lib/site';
import { calculate } from './calculate';

const input = (v: Values) => ({ start: v.start!, end: v.end!, nextDay: v.nextDay === '1' });

function compute(v: Values): Outcome {
  const r = calculate(input(v));
  if ('minutes' in r)
    return {
      status: 'ok',
      label: '지난 시간',
      value: formatLong(r.minutes),
      rows: [['총 분', `${group(r.minutes)}분`], ['소수 시간', `${decimalHours(r.minutes)}시간`]],
      copy: `${formatLong(r.minutes)} (${group(r.minutes)}분)`,
    };
  switch (r.error) {
    case 'EMPTY':
      return { status: 'blank' };
    case 'INCOMPLETE':
      return { status: 'error', soft: true, field: v.start ? 'end' : 'start', message: `${v.start ? '종료' : '시작'} 시각을 입력해 주세요.` };
    case 'FORMAT':
      return {
        status: 'error',
        soft: true,
        field: parseClock(v.start!) === null ? 'start' : 'end',
        message: '00:00부터 23:59까지, 09:30처럼 입력해 주세요.',
      };
    case 'ORDER':
      return {
        status: 'error',
        field: 'end',
        message: '종료가 시작보다 빨라요. 자정을 넘겼다면 다음 날로 계산하세요.',
        action: { label: '다음 날로 계산', patch: { nextDay: '1' } },
      };
    case 'OVER_DAY':
      return {
        status: 'error',
        field: 'nextDay',
        message: '24시간을 넘어요. 같은 날 끝났다면 ‘다음 날 종료’를 꺼 주세요.',
        action: { label: '같은 날로 계산', patch: { nextDay: '' } },
      };
  }
}

export default function Panel() {
  return (
    <FormTool
      id="time-difference"
      title="두 시각 입력"
      resultLabel="지난 시간"
      fields={[
        { name: 'start', label: '시작 시각', type: 'clock', placeholder: '22:00', half: true },
        { name: 'end', label: '종료 시각', type: 'clock', placeholder: '06:00', half: true },
        { name: 'nextDay', label: '다음 날 종료', type: 'check', hint: '숫자만 이어서 입력해도 돼요. 0900은 09:00이 됩니다.' },
      ]}
      example={{ start: '22:00', end: '06:00', nextDay: '1' }}
      compute={compute}
      resultActions={(v, ok) => (
        <button
          type="button"
          className="btn wide handoff"
          disabled={!ok}
          onClick={() => {
            giveShift(input(v));
            void navigate(url('/time/weekly/'));
          }}
        >
          주간표에 넣기
        </button>
      )}
    />
  );
}
