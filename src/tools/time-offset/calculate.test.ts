import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('00:10에서 20분을 빼면 전날 23:50', () => expect(calculate({ base: '00:10', sign: '-', span: '0:20' })).toEqual({ time: '23:50', day: -1 }));
it('여러 날을 넘겨도 내림 나눗셈으로 센다', () => {
  expect(calculate({ base: '00:00', sign: '-', span: '24:00' })).toEqual({ time: '00:00', day: -1 });
  expect(calculate({ base: '00:00', sign: '-', span: '24:01' })).toEqual({ time: '23:59', day: -2 });
  expect(calculate({ base: '23:59', sign: '+', span: '48:01' })).toEqual({ time: '00:00', day: 3 });
  expect(calculate({ base: '24:00', sign: '+', span: '0:01' })).toMatchObject({ error: 'FORMAT' });
});
