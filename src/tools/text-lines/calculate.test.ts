import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (text: string, mode: string, separator: string) => calculate({ text, mode, separator });
it('줄바꿈을 쉼표로, 다시 줄바꿈으로', () => {
  expect(run('a\r\nb', 'join', ',')).toEqual({ text: 'a,b', count: 1 });
  expect(run('a,b', 'split', ',')).toEqual({ text: 'a\nb', count: 1 });
  expect(run('a | b', 'split', ' | ')).toEqual({ text: 'a\nb', count: 1 });
});
it('빈 구분자 거부', () => expect(run('a', 'join', '')).toMatchObject({ error: 'INCOMPLETE' }));
