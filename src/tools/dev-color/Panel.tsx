import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ mode: v.mode!, hex: v.hex!, r: v.r!, g: v.g!, b: v.b! });
  if (isFail(r)) return failure(r);
  const rgb = r.rgb.join(', ');
  const visual = <div className="swatch" style={{ background: r.hex }} role="img" aria-label={`색 견본 ${r.hex}`} />;
  return v.mode === 'to-hex'
    ? { status: 'ok', label: 'HEX', value: r.hex, rows: [['RGB', rgb]], visual }
    : { status: 'ok', label: 'RGB', value: rgb, rows: [['HEX', r.hex], ['CSS', `rgb(${rgb})`]], visual };
}

export default () => (
  <FormTool
    id="dev-color"
    title="색상 값"
    resultLabel="변환 결과"
    initial={{ mode: 'to-rgb' }}
    fields={[
      { name: 'mode', label: '변환 방향', type: 'segment', options: [['to-rgb', 'HEX → RGB'], ['to-hex', 'RGB → HEX']] },
      { name: 'hex', label: 'HEX 코드', type: 'text', placeholder: '#174BC7', when: (v) => v.mode !== 'to-hex' },
      { name: 'r', label: 'R (빨강)', type: 'number', placeholder: '23', when: (v) => v.mode === 'to-hex' },
      { name: 'g', label: 'G (초록)', type: 'number', placeholder: '75', half: true, when: (v) => v.mode === 'to-hex' },
      { name: 'b', label: 'B (파랑)', type: 'number', placeholder: '199', half: true, when: (v) => v.mode === 'to-hex' },
    ]}
    example={{ mode: 'to-rgb', hex: '#FF0000' }}
    compute={compute}
  />
);
