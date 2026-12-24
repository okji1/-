import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (before: string, after: string) => calculate({ before, after });
it('a에서 b로 바뀌면 −1/+1', () => expect(run('a', 'b')).toEqual({ edits: [['-', 'a'], ['+', 'b']], removed: 1, added: 1 }));
it('최단 편집을 찾고, 적용하면 원문이 복원된다', () => {
  const a = 'a\nb\nc\na\nb\nb\na';
  const b = 'c\nb\na\nb\na\nc';
  const r = run(a, b);
  if ('error' in r) throw new Error();
  expect(r.added + r.removed).toBe(5);
  expect(r.edits.filter(([k]) => k !== '+').map(([, l]) => l).join('\n')).toBe(a);
  expect(r.edits.filter(([k]) => k !== '-').map(([, l]) => l).join('\n')).toBe(b);
});
it('한쪽이 비어도 되고, 1000줄까지', () => {
  expect(run('', 'a\nb')).toMatchObject({ added: 2, removed: 0 });
  expect(run('', '')).toMatchObject({ error: 'EMPTY' });
  expect(run('x\n'.repeat(999), 'y\n'.repeat(999))).toMatchObject({ added: 999, removed: 999 });
  expect(run('x\n'.repeat(1000), 'a')).toMatchObject({ error: 'LIMIT', field: 'before' });
});
