import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { format, rat } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ mode: v.mode!, a: v.a!, b: v.b!, p: v.p! });
  if (isFail(r)) return failure(r);
  const text = format(r.value);
  if (v.mode === 'part') return { status: 'ok', label: `A의 ${v.p!.trim()}%`, value: text };
  if (v.mode === 'ratio') return { status: 'ok', label: 'A에 대한 B의 비율', value: `${text}%` };
  const size = format(r.value.n < 0n ? rat(-r.value.n, r.value.d) : r.value);
  const direction = r.value.n === 0n ? '변화 없음' : r.value.n > 0n ? '증가' : '감소';
  return { status: 'ok', label: '증감률', value: r.value.n === 0n ? '0%' : `${size}% ${direction}`, rows: [['부호로 쓰면', `${r.value.n > 0n ? '+' : ''}${text}%`]] };
}

export default () => (
  <FormTool
    id="math-percent"
    title="무엇을 구할까요?"
    resultLabel="결과"
    initial={{ mode: 'change' }}
    fields={[
      { name: 'mode', label: '계산 종류', type: 'segment', options: [['change', 'A에서 B 증감률'], ['ratio', 'B는 A의 몇 %'], ['part', 'A의 몇 %는 얼마']] },
      { name: 'a', label: '기준 값 A', type: 'number', placeholder: '80', half: true },
      { name: 'b', label: '비교 값 B', type: 'number', placeholder: '100', half: true, when: (v) => v.mode !== 'part' },
      { name: 'p', label: '퍼센트', type: 'number', unit: '%', placeholder: '15', half: true, when: (v) => v.mode === 'part' },
    ]}
    example={{ mode: 'change', a: '80', b: '100' }}
    compute={compute}
  />
);
