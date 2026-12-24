import { decimalHours } from './clock';

/** 시간 차이 → 주간표 일회성 전달. 메모리에만 두므로 새로고침하면 사라진다. */
export interface ShiftDraft {
  start: string;
  end: string;
  nextDay: boolean;
}
let draft: ShiftDraft | null = null;

export const giveShift = (value: ShiftDraft) => {
  draft = value;
};
export function takeShift(): ShiftDraft | null {
  const value = draft;
  draft = null;
  return value;
}

/** 주간 근무표 → 주휴수당. 소정근로시간 한도인 40시간까지만 건넨다. */
let hours: string | null = null;
export const giveHours = (minutes: number) => {
  hours = decimalHours(Math.min(minutes, 2400));
};
export function takeHours(): string | null {
  const value = hours;
  hours = null;
  return value;
}
