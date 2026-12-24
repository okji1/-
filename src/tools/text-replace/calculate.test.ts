import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (text: string, find: string, to: string) => calculate({ text, find, to });
it('aaa에서 aa를 b로 바꾸면 ba', () => expect(run('aaa', 'aa', 'b')).toEqual({ text: 'ba', count: 1 }));
it('정규식과 $ 치환 문법을 해석하지 않는다', () => {
  expect(run('a.b*c', '.', '$&')).toEqual({ text: 'a$&b*c', count: 1 });
  expect(run('abc', '.*', 'x')).toEqual({ text: 'abc', count: 0 });
});
it('빈 검색어 거부, 결과 폭증 차단', () => {
  expect(run('a', '', 'x')).toMatchObject({ error: 'INCOMPLETE', field: 'find' });
  expect(run('a'.repeat(1_000_000), 'a', 'x'.repeat(100))).toMatchObject({ error: 'LIMIT' });
});
