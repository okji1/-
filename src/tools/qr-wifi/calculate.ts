import { fail, type Fail } from '../../lib/fail';
import { checkCapacity } from '../../lib/qr';
import { byteLength } from '../../lib/text';

const escape = (text: string) => text.replace(/[\\;,:"]/g, '\\$&');

export function calculate({ ssid, password, hidden }: { ssid: string; password: string; hidden: boolean }): { payload: string } | Fail {
  if (!ssid) return fail('INCOMPLETE', '와이파이 이름을 입력해 주세요.', 'ssid');
  if (byteLength(ssid) > 32) return fail('SSID', '와이파이 이름은 32바이트(한글 약 10자)까지예요.', 'ssid');
  if (!password) return fail('INCOMPLETE', '와이파이 암호를 입력해 주세요.', 'password');
  // WPA 암호는 인쇄 가능한 ASCII 8~63자 또는 16진수 64자다.
  if (!/^[\x20-\x7e]{8,63}$/.test(password) && !/^[0-9a-f]{64}$/i.test(password)) return fail('FORMAT', 'WPA 암호는 영문, 숫자, 기호로 8자부터 63자까지예요.', 'password');
  const payload = `WIFI:T:WPA;S:${escape(ssid)};P:${escape(password)};H:${hidden};;`;
  return checkCapacity(payload, 'ssid') ?? { payload };
}
