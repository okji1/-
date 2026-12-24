import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { qrOutcome } from '../../components/qr-outcome';

function compute(v: Values): Outcome | Promise<Outcome> {
  const r = calculate({ url: v.url! });
  if (isFail(r)) return failure(r);
  return qrOutcome(r.payload, 'link-qr', { copy: r.payload, note: '인쇄하기 전에 휴대폰으로 한 번 찍어 확인하세요. 주소는 암호화되지 않아요.' });
}

export default () => (
  <FormTool
    id="qr-link"
    title="연결할 주소"
    resultLabel="QR 코드"
    fields={[{ name: 'url', label: '링크', type: 'text', placeholder: 'https://example.org/' }]}
    example={{ url: 'https://example.org/' }}
    compute={compute}
  />
);
