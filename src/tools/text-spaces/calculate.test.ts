import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('연속 공백과 탭을 한 칸으로, 양끝은 제거', () => {
  expect(calculate({ text: 'a   b' })).toEqual({ text: 'a b', removed: 2 });
  expect(calculate({ text: ' \ta \t b \r\n\r\n  c' })).toMatchObject({ text: 'a b\n\nc' });
});
it('빈 입력은 EMPTY', () => expect(calculate({ text: '' })).toMatchObject({ error: 'EMPTY' }));
