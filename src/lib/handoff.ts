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
