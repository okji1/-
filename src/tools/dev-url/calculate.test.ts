import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (text: string, mode = 'encode') => calculate({ text, mode });
it('공백은 %20', () => expect(run(' ')).toEqual({ text: '%20' }));
it('한글과 기호를 왕복한다', () => {
  expect(run('가&b=1')).toEqual({ text: '%EA%B0%80%26b%3D1' });
  expect(run('%EA%B0%80+%26', 'decode')).toEqual({ text: '가+&' });
});
it('잘못된 %와 깨진 문자는 거부', () => {
  for (const bad of ['%', '%2', '%ZZ', '%EA%B0', '100%']) expect(run(bad, 'decode')).toMatchObject({ error: 'PERCENT' });
  expect(run('\ud800')).toMatchObject({ error: 'UNICODE' });
});
