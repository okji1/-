import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { qrOutcome } from '../../components/qr-outcome';

function compute(v: Values): Outcome | Promise<Outcome> {
  const r = calculate({ ssid: v.ssid!, password: v.password!, hidden: v.hidden === '1' });
  if (isFail(r)) return failure(r);
  return qrOutcome(r.payload, 'wifi-qr', { note: '암호가 암호화되지 않은 채 들어 있어요. 찍는 사람은 누구나 암호를 볼 수 있습니다.' });
}

export default () => (
  <FormTool
    id="qr-wifi"
    title="와이파이 정보"
    resultLabel="QR 코드"
    noCopy
    fields={[
      { name: 'ssid', label: '와이파이 이름 (SSID)', type: 'text', hint: '대소문자와 공백까지 공유기 설정과 똑같이 적어요.' },
      { name: 'password', label: '암호 (WPA/WPA2)', type: 'password', hint: '이 기기 안에서만 쓰고 저장하지 않아요.' },
      { name: 'hidden', label: '이름을 숨긴 네트워크', type: 'check' },
    ]}
    example={{ ssid: 'A', password: '12345678' }}
    compute={compute}
  />
);
