import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (text: string, order = 'asc') => (calculate({ text, order }) as { text: string }).text;
it('숫자를 값으로 비교한다', () => expect(run('a10\na2')).toBe('a2\na10'));
it('가나다순, 내림차순', () => {
  expect(run('다\n가\n나')).toBe('가\n나\n다');
  expect(run('1\n10\n2', 'desc')).toBe('10\n2\n1');
});
it('동률은 원래 순서를 지킨다', () => {
  expect(run('01 b\n1 a\n001 b\n1 a'.replace(/ [ab]/g, ''))).toBe('01\n1\n001\n1');
  expect(run('01\n1\n001', 'desc')).toBe('01\n1\n001');
});
