import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('첫 등장만 남긴다', () => expect(calculate({ text: 'a\nb\na' })).toEqual({ text: 'a\nb', removed: 1, kept: 2 }));
it('대소문자와 공백을 구분하고 마지막 줄바꿈을 지킨다', () => {
  expect(calculate({ text: 'a\nA\na \n' })).toEqual({ text: 'a\nA\na \n', removed: 0, kept: 3 });
  expect(calculate({ text: 'a\na\n' })).toMatchObject({ text: 'a\n', removed: 1 });
});
