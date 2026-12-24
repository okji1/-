import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('7명 3팀은 3·2·2명', () => {
  const r = calculate({ names: '1\n2\n3\n4\n5\n6\n7', teams: '3' });
  if ('error' in r) throw new Error();
  expect(r.teams.map((t) => t.length)).toEqual([3, 2, 2]);
  expect(r.teams.flat().sort()).toEqual(['1', '2', '3', '4', '5', '6', '7']);
});
it('팀 수는 2부터 참여자 수까지', () => {
  expect(calculate({ names: 'a\nb', teams: '1' })).toMatchObject({ error: 'RANGE' });
  expect(calculate({ names: 'a\nb', teams: '3' })).toMatchObject({ error: 'RANGE' });
  expect(calculate({ names: 'a', teams: '2' })).toMatchObject({ error: 'FEW' });
});
