import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { todayInSeoul } from '../../lib/date';
it('오늘은 D-Day, 미래는 D−N, 과거는 D+N', () => {
  const r = calculate({ today: '2025-12-31', targets: ['2025-12-31', '', '2026-01-01', '2025-12-30'] });
  expect('items' in r && r.items.map((i) => [i.index, i.label])).toEqual([[0, 'D-Day'], [2, 'D-1'], [3, 'D+1']]);
});
it('11개와 잘못된 날짜는 거부', () => {
  expect(calculate({ today: '2025-01-01', targets: Array(11).fill('2025-01-01') })).toMatchObject({ error: 'LIMIT' });
  expect(calculate({ today: '2025-01-01', targets: ['', '2025-02-30'] })).toMatchObject({ error: 'DATE', index: 1 });
  expect(calculate({ today: '2025-01-01', targets: [''] })).toMatchObject({ error: 'EMPTY' });
});
it('오늘은 서울 자정에 바뀐다', () => {
  expect(todayInSeoul(new Date('2025-01-01T14:59:59Z'))).toBe('2025-01-01');
  expect(todayInSeoul(new Date('2025-01-01T15:00:00Z'))).toBe('2025-01-02');
});
