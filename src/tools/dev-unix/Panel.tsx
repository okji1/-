import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate, toKst, toUtc } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ mode: v.mode!, value: v.value!, unit: v.unit!, iso: v.iso! });
  if (isFail(r)) return failure(r);
  const seconds = String(Math.floor(r.ms / 1000));
  const rows: [string, string][] = [['UTC', toUtc(r.ms)], ['초', seconds], ['밀리초', String(r.ms)]];
  return v.mode === 'to-unix'
    ? { status: 'ok', label: '유닉스 시간 (초)', value: seconds, rows: [['밀리초', String(r.ms)], ['UTC', toUtc(r.ms)], ['한국 시각', toKst(r.ms)]] }
    : { status: 'ok', label: '한국 시각', value: toKst(r.ms), rows };
}

export default () => (
  <FormTool
    id="dev-unix"
    title="변환할 시각"
    resultLabel="변환 결과"
    initial={{ mode: 'to-date', unit: 's' }}
    fields={[
      { name: 'mode', label: '변환 방향', type: 'segment', options: [['to-date', '유닉스 → 날짜'], ['to-unix', '날짜 → 유닉스']] },
      { name: 'value', label: '유닉스 시간', type: 'number', placeholder: '1700000000', half: true, when: (v) => v.mode !== 'to-unix' },
      { name: 'unit', label: '단위', type: 'select', options: [['s', '초 (보통 10자리)'], ['ms', '밀리초 (보통 13자리)']], half: true, when: (v) => v.mode !== 'to-unix' },
      { name: 'iso', label: '날짜와 시각', type: 'text', placeholder: '2025-01-01T09:00:00+09:00', hint: '끝에 시간대를 꼭 붙여요. 한국은 +09:00, UTC는 Z입니다.', when: (v) => v.mode === 'to-unix' },
    ]}
    example={{ mode: 'to-date', value: '0', unit: 's' }}
    compute={compute}
  />
);
