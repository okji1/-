import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (text: string) => calculate({ text });
it('‘가 A’는 3자, 공백 제외 2자, 5바이트', () => expect(run('가 A')).toEqual({ characters: 3, withoutSpaces: 2, bytes: 5, lines: 1 }));
it('빈 글은 0줄, 개행은 LF 하나로 센다', () => {
  expect(run('')).toEqual({ characters: 0, withoutSpaces: 0, bytes: 0, lines: 0 });
  expect(run('a\r\nb\r')).toEqual({ characters: 4, withoutSpaces: 2, bytes: 4, lines: 3 });
});
it('이모지 묶음과 풀어쓴 한글을 한 글자로 센다', () => {
  expect(run('👨‍👩‍👧')).toMatchObject({ characters: 1, bytes: 18 });
  expect(run('\u1112\u1161\u11ab')).toMatchObject({ characters: 1 });
  expect(run('가\u3000나\u00a0')).toMatchObject({ characters: 4, withoutSpaces: 2 });
});
it('1MiB를 넘으면 거부', () => {
  expect(run('a'.repeat(1024 * 1024))).toMatchObject({ characters: 1048576 });
  expect(run('가'.repeat(400_000))).toMatchObject({ error: 'LIMIT' });
});
