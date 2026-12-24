import { describe, expect, it } from 'vitest';
import type { Day, Shift } from './calculate';
import { parsePasted, toCsv, type PastedLine } from './paste';

const T = '\t';
const row = (...cells: string[]) => cells.join(T);
/** 월 09:00-18:00 60 · 금 22:00-+06:00 30 · 토 쉼 · 오류면 메시지 */
const brief = (line: PastedLine) =>
  line.kind === 'shift'
    ? `${line.day} ${line.shift.start}-${line.shift.nextDay ? '+' : ''}${line.shift.end} ${line.shift.breakMinutes}${line.assumed ? ' ?' : ''}`
    : line.kind === 'off' ? `${line.day} 쉼` : `${line.line}: ${line.message}`;
const read = (text: string, from?: number) => parsePasted(text, from).lines.map(brief);

describe('엑셀에서 붙여넣기', () => {
  it('제목 줄이 있는 표를 읽고 빈 요일은 쉬는 날로 본다', () => {
    const text = [row('요일', '출근', '퇴근', '휴게(분)'), row('월', '09:00', '18:00', '60'), row('화', '9:00', '18:30', '60'), row('토', '', '', ''), row('일', '휴무', '', '')].join('\r\n');
    expect(read(text)).toEqual(['mon 09:00-18:00 60', 'tue 09:00-18:30 60', 'sat 쉼', 'sun 쉼']);
  });
  it('제목으로 칸을 찾으므로 순서가 달라도 된다', () => {
    const text = [row('날짜', '이름', '휴게(시간)', '출근시간', '퇴근시간', '비고'), row('2026-12-21', '홍길동', '1', '09:00:00', '18:00:00', '회의 10:00'), row('2026-12-22', '홍길동', '0.5', '0900', '1800', '')].join('\n');
    expect(read(text)).toEqual(['mon 09:00-18:00 60', 'tue 09:00-18:00 30']);
  });
  it('요일이 하나도 없으면 고른 요일부터 차례로 넣고, 빈 줄은 하루를 건너뛴다', () => {
    const text = `${row('09:00', '18:00', '60')}\n${row('', '', '')}\n${row('10:00', '15:00', '')}`;
    expect(parsePasted(text).ordered).toBe(true);
    expect(read(text)).toEqual(['mon 09:00-18:00 60', 'wed 10:00-15:00 0']);
    expect(read(text, 2)).toEqual(['wed 09:00-18:00 60', 'fri 10:00-15:00 0']);
    expect(read(Array(8).fill(row('09:00', '18:00', '60')).join('\n')).at(-1)).toMatch(/^8: 일요일을 넘는/);
  });
  it('날짜에서 요일을 찾고 다른 주는 돌려준다', () => {
    expect(read(['2026. 12. 21', '2026/12/25(금)', '2026년 12월 27일', '2026-12-28'].map((d) => row(d, '09:00', '18:00', '60')).join('\n'))).toEqual([
      'mon 09:00-18:00 60', 'fri 09:00-18:00 60', 'sun 09:00-18:00 60', '4: 다른 주의 날짜예요. 한 주씩 넣어 주세요.',
    ]);
    expect(read(row('12/21(월)', '09:00', '18:00'))).toEqual(['mon 09:00-18:00 0']);
    expect(read('12월 21일 월요일 09:00 18:00 60')).toEqual(['mon 09:00-18:00 60']);
    expect(read(row('12월 21일', '09:00', '18:00'))[0]).toMatch(/연도가 없어/);
    expect(read(row('2026-12-21', '화', '09:00', '18:00'))[0]).toMatch(/월요일이에요/);
  });
  it('날짜와 시각이 한 칸에 있는 출퇴근 기록을 읽는다', () => {
    expect(read(`${row('2026-12-21 09:00:00', '2026-12-21 18:00:00', '60')}\n${row('2026-12-25 22:00', '2026-12-26 06:00', '30')}`)).toEqual(['mon 09:00-18:00 60', 'fri 22:00-+06:00 30']);
    expect(read(row('2026-12-21 09:00', '2026-12-23 09:00'))[0]).toMatch(/퇴근 날짜/);
  });
  it('자정을 넘긴 근무: 표시가 있으면 따르고, 없으면 다음 날로 보되 알린다', () => {
    expect(read(row('금', '22:00', '익일 06:00', '30'))).toEqual(['fri 22:00-+06:00 30']);
    expect(read(row('금', '18:00', '24:00', '0'))).toEqual(['fri 18:00-+00:00 0']);
    expect(read(row('금', '22:00', '06:00', '30'))).toEqual(['fri 22:00-+06:00 30 ?']);
    expect(read('금 22:00 06:00 30 다음 날')).toEqual(['fri 22:00-+06:00 30']);
  });
  it('여러 표기를 같은 시각으로 읽는다', () => {
    for (const text of ['월 09:00~18:00 60', '월,09:00,18:00,60', '월요일 9시 18시 1시간', '(월) 오전 9:00 오후 6:00 60분', 'Mon 9:00 AM 6:00 PM 1:00', '월 ０９：００ １８：００ ６０', '"월","09:00","18:00","60"', `월${T}09:00 - 18:00${T}60`])
      expect(read(text), text).toEqual(['mon 09:00-18:00 60']);
    expect(read(row('월', '9시', '18시', '30분'))).toEqual(['mon 09:00-18:00 30']);
    expect(read(row('월', '9시 반', '18시반', '0'))).toEqual(['mon 09:30-18:30 0']);
    expect(read('월 오전 12:30 오후 12:00 1시간 30분')).toEqual(['mon 00:30-12:00 90']);
  });
  it('잘못된 줄은 이유를 알려 준다', () => {
    expect(read(row('월', '9시쯤', '18:00', '60'))[0]).toBe('1: 출근 시각을 읽지 못했어요. 09:00처럼 적어 주세요.');
    expect(read(row('월', '09:00', '', '60'))[0]).toBe('1: 퇴근 시각이 없어요.');
    expect(read(row('월', '09:00', '25:00', '60'))[0]).toBe('1: 퇴근 시각을 읽지 못했어요 (25:00). 18:00처럼 적어 주세요.');
    expect(read(row('월', '09:00', '18:00', '한 시간'))[0]).toMatch(/휴게시간/);
    expect(read(row('월', '09:00', '10:00', '61'))[0]).toBe('1: 휴게시간이 근무한 시간보다 길어요.');
    expect(read(`${row('월', '09:00', '12:00')}\n${row('월', '13:00', '18:00')}`)[1]).toMatch(/^2: 월요일이 1번째 줄에도/);
    expect(read(`${row('월', '09:00', '18:00')}\n${row('09:00', '18:00')}`)[1]).toBe('2: 요일이나 날짜가 없어요.');
    expect(read(`${row('월', '22:00', '익일 06:00')}\n${row('화', '05:00', '12:00')}`)[1]).toBe('2: 월요일 근무와 시간이 겹쳐요.');
    expect(read('안녕하세요')).toHaveLength(1);
    expect(read('')).toEqual([]);
    expect(read('\n\n')).toEqual([]);
  });
});

describe('CSV 저장', () => {
  const day: Shift = { start: '09:00', end: '18:00', nextDay: false, breakMinutes: 60 };
  const week: Partial<Record<Day, Shift>> = { mon: day, tue: day, wed: day, thu: day, fri: { start: '22:00', end: '06:00', nextDay: true, breakMinutes: 30 } };
  it('요일별 근무와 합계를 적는다', () => {
    const lines = toCsv(week)!.split('\r\n');
    expect(lines[0]).toBe('\uFEFF요일,출근,퇴근,다음 날 퇴근,휴게(분),실근무(분),실근무(시간)');
    expect(lines[5]).toBe('금,22:00,06:00,Y,30,450,7.5');
    expect(lines[6]).toBe('합계,,,,270,2370,39.5');
  });
  it('저장한 파일을 그대로 붙여넣으면 같은 근무표가 된다', () => {
    for (const text of [toCsv(week)!, toCsv(week)!.replaceAll(',', '\t')]) {
      const { lines } = parsePasted(text);
      expect(Object.fromEntries(lines.map((l) => (l.kind === 'shift' ? [l.day, l.shift] : [l.line, l])))).toEqual(week);
      expect(lines.some((l) => l.kind === 'shift' && l.assumed)).toBe(false);
    }
  });
  it('오류가 있으면 만들지 않는다', () => expect(toCsv({ mon: { ...day, breakMinutes: 900 } })).toBeNull());
});
