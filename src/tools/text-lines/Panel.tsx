import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { group } from '../../lib/clock';

const PRESETS: Record<string, string> = { comma: ',', 'comma-space': ', ', tab: '\t', semicolon: ';', space: ' ' };

function compute(v: Values): Outcome {
  const r = calculate({ text: v.text!, mode: v.mode!, separator: PRESETS[v.separator!] ?? v.custom! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: v.mode === 'split' ? '새로 나눈 곳' : '이어 붙인 곳', value: `${group(r.count)}곳`, text: r.text };
}

export default () => (
  <FormTool
    id="text-lines"
    title="줄바꿈과 구분자"
    resultLabel="변환 결과"
    initial={{ mode: 'join', separator: 'comma' }}
    fields={[
      { name: 'mode', label: '변환 방향', type: 'segment', options: [['join', '줄바꿈 → 구분자'], ['split', '구분자 → 줄바꿈']] },
      { name: 'separator', label: '구분자', type: 'select', options: [['comma', '쉼표 ,'], ['comma-space', '쉼표와 공백'], ['tab', '탭'], ['semicolon', '세미콜론 ;'], ['space', '공백'], ['custom', '직접 입력']] },
      { name: 'custom', label: '직접 입력한 구분자', type: 'text', placeholder: ' | ', when: (v) => v.separator === 'custom' },
      { name: 'text', label: '글', type: 'textarea' },
    ]}
    example={{ mode: 'join', separator: 'comma', text: 'a\nb' }}
    compute={compute}
  />
);
