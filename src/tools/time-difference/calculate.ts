import { DAY, parseClock } from '../../lib/clock';

export interface DifferenceInput {
  start: string;
  end: string;
  nextDay: boolean;
}
export type DifferenceError = 'EMPTY' | 'INCOMPLETE' | 'FORMAT' | 'ORDER' | 'OVER_DAY';
export type DifferenceResult = { minutes: number } | { error: DifferenceError };

export function calculate({ start, end, nextDay = false }: DifferenceInput): DifferenceResult {
  if (!start && !end) return { error: 'EMPTY' };
  if (!start || !end) return { error: 'INCOMPLETE' };
  const from = parseClock(start);
  const to = parseClock(end);
  if (from === null || to === null) return { error: 'FORMAT' };
  const minutes = to - from + (nextDay ? DAY : 0);
  if (minutes < 0) return { error: 'ORDER' };
  if (minutes > DAY) return { error: 'OVER_DAY' };
  return { minutes };
}
