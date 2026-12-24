import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('7:30은 7.5시간', () => expect(calculate({ mode: 'to-decimal', clock: '7:30', hours: '' })).toEqual({ minutes: 450, decimal: '7.5' }));
it('소수에서 분은 정수로 반올림하고 24시간을 넘어도 된다', () => {
  expect(calculate({ mode: 'to-clock', clock: '', hours: '7.33' })).toMatchObject({ minutes: 440 });
  expect(calculate({ mode: 'to-clock', clock: '', hours: '30.5' })).toMatchObject({ minutes: 1830 });
  expect(calculate({ mode: 'to-decimal', clock: '100:20', hours: '' })).toMatchObject({ decimal: '100.333333' });
});
it('1:60과 음수는 거부', () => {
  expect(calculate({ mode: 'to-decimal', clock: '1:60', hours: '' })).toMatchObject({ error: 'FORMAT' });
  expect(calculate({ mode: 'to-clock', clock: '', hours: '-1' })).toMatchObject({ error: 'RANGE' });
});
