import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { qrOutcome } from '../../components/qr-outcome';

function compute(v: Values): Outcome | Promise<Outcome> {
  const r = calculate({ text: v.text! });
  if (isFail(r)) return failure(r);
  return qrOutcome(r.payload, 'text-qr', { note: '글이 길수록 QR이 촘촘해져 찍기 어려워요. 내용은 암호화되지 않습니다.' });
}

export default () => (
  <FormTool
    id="qr-memo"
    title="담을 글"
    resultLabel="QR 코드"
    noCopy
    fields={[{ name: 'text', label: '글', type: 'textarea', rows: 6, hint: '1,000바이트까지. 한글은 약 330자예요.' }]}
    example={{ text: '안녕' }}
    compute={compute}
  />
);
