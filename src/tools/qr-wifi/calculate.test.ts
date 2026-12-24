import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { scan } from '../../../tests/unit/scan';
const run = (ssid: string, password: string, hidden = false) => calculate({ ssid, password, hidden });
it('SSID A, 암호 12345678의 스캔 값이 일치한다', async () => {
  const expected = 'WIFI:T:WPA;S:A;P:12345678;H:false;;';
  expect(run('A', '12345678')).toEqual({ payload: expected });
  expect(await scan(expected)).toBe(expected);
});
it('특수문자를 이스케이프한다', () => expect(run('a;b:c', 'p\\w,"1234', true)).toEqual({ payload: 'WIFI:T:WPA;S:a\\;b\\:c;P:p\\\\w\\,\\"1234;H:true;;' }));
it('암호 길이와 이름 길이를 검사한다', () => {
  expect(run('A', '1234567')).toMatchObject({ error: 'FORMAT', field: 'password' });
  expect(run('A', '한글암호여덟글자')).toMatchObject({ error: 'FORMAT' });
  expect(run('가'.repeat(11), '12345678')).toMatchObject({ error: 'SSID' });
  expect(run('', '12345678')).toMatchObject({ error: 'INCOMPLETE', field: 'ssid' });
});
