import { DAY, parseClock } from '../../lib/clock';
import { calculate as difference, type DifferenceError } from '../time-difference/calculate';

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Day = (typeof DAYS)[number];
export interface Shift {
  start: string;
  end: string;
  nextDay: boolean;
  breakMinutes: number;
}
export type WeeklyError = DifferenceError | 'BREAK' | 'OVERLAP';
export type WeeklyDetail =
  | { minutes: number; workedDays: number; breakMinutes: number; perDay: Partial<Record<Day, number>> }
  | { error: WeeklyError; day?: Day; other?: Day };

export function detail({ days }: { days: Partial<Record<Day, Shift>> }): WeeklyDetail {
  const perDay: Partial<Record<Day, number>> = {};
  const spans: { day: Day; from: number; to: number }[] = [];
  let minutes = 0;
  let workedDays = 0;
  let breaks = 0;

  for (const [index, day] of DAYS.entries()) {
    const row = days[day];
    if (!row) continue;
    const rest = row.breakMinutes ?? 0;
    if (!row.start && !row.end && rest === 0 && !row.nextDay) continue;
    const elapsed = difference(row);
    if ('error' in elapsed) return { error: elapsed.error === 'EMPTY' ? 'INCOMPLETE' : elapsed.error, day };
    if (!Number.isInteger(rest) || rest < 0 || rest > elapsed.minutes) return { error: 'BREAK', day };
    const worked = elapsed.minutes - rest;
    perDay[day] = worked;
    minutes += worked;
    breaks += rest;
    if (worked > 0) workedDays += 1;
    const from = index * DAY + parseClock(row.start)!;
    if (elapsed.minutes > 0) spans.push({ day, from, to: from + elapsed.minutes });
  }

  if (Object.keys(perDay).length === 0) return { error: 'EMPTY' };
  spans.sort((a, b) => a.from - b.from);
  for (let i = 1; i < spans.length; i++) {
    const before = spans[i - 1]!;
    const after = spans[i]!;
    if (after.from < before.to) return { error: 'OVERLAP', day: after.day, other: before.day };
  }
  return { minutes, workedDays, breakMinutes: breaks, perDay };
}

export function calculate(input: { days: Partial<Record<Day, Shift>> }): { minutes: number } | { error: WeeklyError } {
  const result = detail(input);
  return 'error' in result ? { error: result.error } : { minutes: result.minutes };
}
