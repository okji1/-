import { parseDate } from '../../lib/date';
import { fail, type Fail } from '../../lib/fail';

export const MAX_TARGETS = 10;
export const label = (gap: number) => (gap === 0 ? 'D-Day' : gap > 0 ? `D-${gap}` : `D+${-gap}`);

/** 빈 날짜는 건너뛴다. index는 입력한 순서. */
export function calculate({ today, targets }: { today: string; targets: string[] }): { items: { index: number; gap: number; label: string }[] } | (Fail & { index?: number }) {
  const now = parseDate(today);
  if (now === null) return fail('TODAY', '기기의 날짜를 읽지 못했어요.');
  const used = targets.map((date, index) => ({ date, index })).filter((t) => t.date.trim() !== '');
  if (!used.length) return fail('EMPTY', '목표일을 골라 주세요.');
  if (used.length > MAX_TARGETS) return fail('LIMIT', `목표일은 ${MAX_TARGETS}개까지 넣을 수 있어요.`);
  const items = [];
  for (const { date, index } of used) {
    const day = parseDate(date);
    if (day === null) return { ...fail('DATE', '1900년부터 2100년 사이의 실제 날짜를 입력해 주세요.'), index };
    items.push({ index, gap: day - now, label: label(day - now) });
  }
  return { items };
}
