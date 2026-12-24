import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('ASCII 영문만 바꾼다', () => {
  expect(calculate({ text: 'Ab한', mode: 'upper' })).toEqual({ text: 'AB한', changed: 1 });
  expect(calculate({ text: 'ÀÉ ßI 12', mode: 'lower' })).toEqual({ text: 'ÀÉ ßi 12', changed: 1 });
});
it('빈 입력은 EMPTY', () => expect(calculate({ text: '', mode: 'upper' })).toMatchObject({ error: 'EMPTY' }));
