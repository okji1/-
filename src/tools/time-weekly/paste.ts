import { formatDate, parseDate } from '../../lib/date';
import { tidyClock, parseClock } from '../../lib/clock';
import { calculate, DAYS, detail, type Day, type Shift } from './calculate';

/** 엑셀이나 CSV에서 복사한 표의 한 줄을 읽은 결과 */
export type PastedLine = { line: number; source: string } & (
  | { kind: 'shift'; day: Day; shift: Shift; minutes: number; /** 퇴근이 출근보다 빨라 다음 날로 본 줄 */ assumed: boolean }
  | { kind: 'off'; day: Day }
  | { kind: 'error'; message: string }
);
export interface Pasted {
  lines: PastedLine[];
  /** 요일이 하나도 없어 줄 순서대로 요일을 붙였는지 */
  ordered: boolean;
}

export const MAX_LINES = 60;
export const NAMES: Record<Day, string> = { mon: '월', tue: '화', wed: '수', thu: '목', fri: '금', sat: '토', sun: '일' };
const KOREAN = '월화수목금토일';
const NEXT = /익일|다음\s*날/;
const OFF = /^(휴무|휴일|휴가|연차|월차|반차|공휴일|대체휴일|결근|쉼|off|[-–—x×]?)$/i;

type Column = 'day' | 'date' | 'start' | 'end' | 'next' | 'rest' | 'restHours';

/** 한 칸 안에 띄어 쓴 날짜와 시각을 붙여, 어떤 방식으로 나눠도 갈라지지 않게 한다. */
function normalize(line: string): string {
  const pad = (n: string) => n.padStart(2, '0');
  const noon = (half: string, h: string) => String((Number(h) % 12) + (/오후|pm/i.test(half) ? 12 : 0));
  return line
    .normalize('NFKC')
    .replace(/(\d{4}) *[-./년] *(\d{1,2}) *[-./월] *(\d{1,2})(?: *일|\.)?/g, (_, y, m, d) => `${y}-${pad(m)}-${pad(d)} `)
    .replace(/(\d{1,2})월 *(\d{1,2})일/g, '$1/$2 ')
    .replace(/(\d{1,2})시간 *(\d{1,2})분/g, (_, h, m) => `${Number(h) * 60 + Number(m)}분`)
    .replace(/(\d{1,2})시간/g, (_, h) => `${Number(h) * 60}분`)
    .replace(/(\d{1,2})시 *([0-5]?\d)분/g, (_, h, m) => `${h}:${pad(m)}`)
    .replace(/(\d{1,2})시 *반/g, '$1:30')
    .replace(/(\d{1,2})시(?!간)/g, '$1:00')
    .replace(/(\d{1,2}:\d{2}):\d{2}(?!\d)/g, '$1')
    .replace(/(오전|오후) *(\d{1,2})(:\d{2})?(?!\d)/g, (_, half, h, m = ':00') => noon(half, h) + m)
    .replace(/(\d{1,2})(:\d{2})? *(am|pm)(?![a-z])/gi, (_, h, m = ':00', half) => noon(half, h) + m)
    .replace(/(익일|다음 *날) *\(? *(\d{1,2}:\d{2})\)?/g, '익일$2')
    .replace(/(\d{1,2}:\d{2}) *[~–—-] *(?=\d|익일)/g, '$1\u0001');
}

function split(line: string): string[] {
  const cells = line.includes('\t') ? line.split('\t') : line.includes(',') ? line.split(',') : line.trim().split(/\s+/);
  return cells.flatMap((cell) => cell.replace(/^\s*"|"\s*$/g, '').split('\u0001')).map((cell) => cell.trim());
}

const columnOf = (title: string): Column | null => {
  const t = title.replace(/\s/g, '');
  if (/^(다음날|익일)/.test(t)) return 'next';
  if (/^요일$/.test(t)) return 'day';
  if (/^(날짜|일자|근무일|근무일자|출근일|출근일자)$/.test(t)) return 'date';
  if (/^(출근|시작)/.test(t)) return 'start';
  if (/^(퇴근|종료)/.test(t)) return 'end';
  if (/^(휴게|휴식)/.test(t)) return /\(시간\)|\(h\)/i.test(t) ? 'restHours' : 'rest';
  return null;
};

/** 월, (월), 월요일, 12/21(월), Mon */
function weekday(cell: string): Day | null {
  const korean = /^\(?([월화수목금토일])(?:요일)?\)?$/.exec(cell) ?? /\(([월화수목금토일])(?:요일)?\)/.exec(cell) ?? /(?:^|\s)([월화수목금토일])(?:요일|$)/.exec(cell);
  if (korean) return DAYS[KOREAN.indexOf(korean[1]!)]!;
  const english = /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?$/i.exec(cell);
  return english ? (english[1]!.toLowerCase() as Day) : null;
}
/** 1970-01-01은 목요일 */
const dayOfDate = (date: number): Day => DAYS[(((date + 3) % 7) + 7) % 7]!;
const isoDate = (cell: string): number | null => {
  const m = /\d{4}-\d{2}-\d{2}/.exec(cell);
  return m ? parseDate(m[0]) : null;
};
const isDayCell = (cell: string) => weekday(cell) !== null || /^\d{4}-\d{2}-\d{2}(\s|$)/.test(cell) || /^\d{1,2}[/.]\d{1,2}(\s|\(|$)/.test(cell);

function time(cell: string): { clock: string; next: boolean; date: number | null } | null {
  const date = isoDate(cell);
  const next = NEXT.test(cell);
  const text = tidyClock(cell.replace(/\d{4}-\d{2}-\d{2}/, '').replace(NEXT, '').replace(/\([월화수목금토일]\)/, ''));
  if (text === '24:00') return { clock: '00:00', next: true, date };
  return parseClock(text) === null ? null : { clock: text, next, date };
}

function rest(cell: string, hours: boolean): number | null {
  if (/^([-–—]|없음)?$/.test(cell)) return 0;
  const clock = /^(\d{1,2}):([0-5]\d)$/.exec(cell);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  if (hours && /^\d{1,2}(\.\d+)?$/.test(cell)) return Math.round(Number(cell) * 60);
  const minutes = /^(\d{1,4})분?$/.exec(cell);
  return minutes ? Number(minutes[1]) : null;
}

const looksLikeTime = (cell: string) => /\d{1,2}:\d{2}/.test(cell) || /^\d{3,4}$/.test(cell);

/** 여러 줄로 붙여넣은 근무를 요일별로 읽는다. 읽지 못한 줄은 이유를 붙여 그대로 돌려준다. */
export function parsePasted(text: string, from = 0): Pasted {
  const raw = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/[\s\n]+$/, '').split('\n').slice(0, MAX_LINES);
  const table = raw.map((source, i) => ({ line: i + 1, source: source.trim(), cells: split(normalize(source)) }));

  // 제목 줄이 있으면 칸 순서가 달라도 이름으로 찾는다.
  let columns: Partial<Record<Column, number>> | null = null;
  const head = table.findIndex((row) => {
    const found = row.cells.map(columnOf);
    return found.includes('start') && found.includes('end') && !row.cells.some(looksLikeTime);
  });
  if (head >= 0) {
    columns = {};
    table[head]!.cells.forEach((cell, i) => {
      const key = columnOf(cell);
      if (key && columns![key] === undefined) columns![key] = i;
    });
  }
  const body = table.slice(head + 1).filter((row) => !/^["\s]*(합계|총계|총합|소계|계)(["\s,:]|$)/.test(row.source));
  const spaced = head >= 0 && !/[\t,]/.test(raw[head]!);

  const read = body.map((row) => {
    const { cells } = row;
    const titled = columns && !spaced && !cells.some((c) => c.includes('\u0001')) && cells.length > Math.max(columns.start!, columns.end!);
    let dayCells: string[];
    let work: { start: string; end: string; rest: string; hours: boolean; next: boolean };
    if (titled) {
      const at = (key: Column) => (columns![key] === undefined ? '' : (cells[columns![key]!] ?? ''));
      dayCells = [at('day'), at('date')].filter(Boolean);
      work = { start: at('start'), end: at('end'), rest: at('restHours') || at('rest'), hours: columns!.restHours !== undefined, next: /^(y|yes|o|ㅇ|1|true|예|네|익일|다음\s*날|✓|✔)$/i.test(at('next')) };
    } else {
      let lastDay = -1;
      cells.forEach((cell, i) => { if (isDayCell(cell) && (i === 0 || !cells.slice(0, i).some((c) => looksLikeTime(c) && !isDayCell(c)))) lastDay = i; });
      dayCells = cells.slice(0, lastDay + 1).filter(isDayCell);
      // '2026-12-21 09:00'처럼 날짜와 출근 시각이 한 칸에 있으면 그 칸부터 읽는다.
      const joined = lastDay >= 0 && looksLikeTime(cells[lastDay]!) ? lastDay : -1;
      let first = joined >= 0 ? joined : lastDay >= 0 ? lastDay + 1 : cells.findIndex(looksLikeTime);
      if (joined > 0 && isoDate(cells[joined - 1]!) !== null && looksLikeTime(cells[joined - 1]!)) first = joined - 1;
      const tail = (first < 0 ? cells : cells.slice(first)).filter((c) => !/^(익일|다음\s*날|다음|날)$/.test(c));
      // 요일 뒤에 이름 같은 글이 끼어 있으면 첫 시각까지 건너뛴다.
      const skip = tail.findIndex(looksLikeTime);
      const rest = skip > 0 && tail.slice(0, skip).every((c) => c && !OFF.test(c) && !/\d/.test(c)) ? tail.slice(skip) : tail;
      work = { start: rest[0] ?? '', end: rest[1] ?? '', rest: rest[2] ?? '', hours: false, next: cells.some((c) => /^(익일|다음\s*날|다음)$/.test(c)) };
    }
    return { ...row, dayCells, work };
  });

  const dated = (row: (typeof read)[number]) => row.dayCells.length > 0 || isoDate(row.work.start) !== null;
  const ordered = read.length > 0 && !read.some(dated);
  const seen = new Map<Day, number>();
  let week: number | null = null;

  const lines: PastedLine[] = [];
  read.forEach((row, index) => {
    const base = { line: row.line, source: row.source.replace(/\t+/g, '  ') };
    const bad = (message: string) => void lines.push({ ...base, kind: 'error', message });
    const { work } = row;
    /** 원래 줄에 그대로 있는 값만 보여 준다. */
    const unread = (name: string, value: string, sample: string) => bad(`${name}을 읽지 못했어요${row.source.includes(value) ? ` (${value})` : ''}. ${sample}처럼 적어 주세요.`);
    const empty = row.cells.every((cell) => cell === '');
    if (empty && !ordered) return;

    let day: Day | null = null;
    if (ordered) {
      if (from + index >= DAYS.length) {
        if (!empty) bad('일요일을 넘는 줄이에요. 한 주씩 넣어 주세요.');
        return;
      }
      day = DAYS[from + index]!;
      if (empty) return;
    } else {
      const date = [...row.dayCells, work.start].map(isoDate).find((d) => d !== null) ?? null;
      const named = row.dayCells.map(weekday).find((d) => d !== null) ?? null;
      if (date === null && named === null) return bad(row.dayCells.length ? '연도가 없어 요일을 알 수 없어요. 12/21(월)처럼 요일을 함께 적어 주세요.' : '요일이나 날짜가 없어요.');
      day = named ?? dayOfDate(date!);
      if (date !== null) {
        if (named && named !== dayOfDate(date)) return bad(`${formatDate(date)}은 ${NAMES[dayOfDate(date)]}요일이에요. 날짜와 요일을 확인해 주세요.`);
        const monday = date - DAYS.indexOf(day);
        week ??= monday;
        if (monday !== week) return bad('다른 주의 날짜예요. 한 주씩 넣어 주세요.');
      }
    }
    const name = `${NAMES[day]}요일`;
    if (seen.has(day)) return bad(`${name}이 ${seen.get(day)}번째 줄에도 있어요. 하루에 한 구간만 넣을 수 있어요.`);

    if (OFF.test(work.start) && (OFF.test(work.end) || !looksLikeTime(work.end))) {
      seen.set(day, row.line);
      lines.push({ ...base, kind: 'off', day });
      return;
    }
    const start = time(work.start);
    if (!start) return work.start ? unread('출근 시각', work.start, '09:00') : bad('출근 시각이 없어요.');
    const end = time(work.end);
    if (!end) return work.end ? unread('퇴근 시각', work.end, '18:00') : bad('퇴근 시각이 없어요.');
    const breakMinutes = rest(work.rest, work.hours);
    if (breakMinutes === null) return unread('휴게시간', work.rest, '60이나 1:00');

    const gap = start.date !== null && end.date !== null ? end.date - start.date : null;
    if (gap !== null && (gap < 0 || gap > 1)) return bad('퇴근 날짜는 출근한 날이거나 그다음 날이어야 해요.');
    const told = gap !== null ? gap === 1 : work.next || end.next;
    const assumed = gap === null && !told && parseClock(end.clock)! < parseClock(start.clock)!;
    const shift: Shift = { start: start.clock, end: end.clock, nextDay: told || assumed, breakMinutes };
    const result = calculate({ days: { [day]: shift } });
    if ('error' in result)
      return bad(result.error === 'BREAK' ? '휴게시간이 근무한 시간보다 길어요.' : result.error === 'OVER_DAY' ? '한 번 근무가 24시간을 넘어요.' : '퇴근이 출근보다 빨라요.');
    seen.set(day, row.line);
    lines.push({ ...base, kind: 'shift', day, shift, minutes: result.minutes, assumed });
  });

  // 전날 야간근무와 겹치는 줄은 뒤쪽을 오류로 바꾼다.
  for (;;) {
    const good = lines.filter((l) => l.kind === 'shift');
    const all = detail({ days: Object.fromEntries(good.map((l) => [l.day, l.shift])) });
    if (!('error' in all) || all.error !== 'OVERLAP') break;
    const at = lines.findIndex((l) => l.kind === 'shift' && l.day === all.day);
    lines[at] = { line: lines[at]!.line, source: lines[at]!.source, kind: 'error', message: `${NAMES[all.other!]}요일 근무와 시간이 겹쳐요.` };
  }
  return { lines, ordered };
}

/** 엑셀에서 바로 열리는 CSV. 한글이 깨지지 않게 BOM을 붙인다. */
export function toCsv(days: Partial<Record<Day, Shift>>): string | null {
  const total = detail({ days });
  if ('error' in total) return null;
  const hours = (minutes: number) => String(Math.floor((minutes * 100 + 30) / 60) / 100);
  const rows = DAYS.filter((day) => total.perDay[day] !== undefined).map((day) => {
    const s = days[day]!;
    return [NAMES[day], s.start, s.end, s.nextDay ? 'Y' : '', s.breakMinutes, total.perDay[day]!, hours(total.perDay[day]!)];
  });
  return `\uFEFF${[
    ['요일', '출근', '퇴근', '다음 날 퇴근', '휴게(분)', '실근무(분)', '실근무(시간)'],
    ...rows,
    ['합계', '', '', '', total.breakMinutes, total.minutes, hours(total.minutes)],
  ].map((r) => r.join(',')).join('\r\n')}\r\n`;
}
