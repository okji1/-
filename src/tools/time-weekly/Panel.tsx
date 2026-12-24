import { navigate } from 'astro:transitions/client';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Result, type Outcome } from '../../components/Result';
import { BlobDownload, FieldError, useCompletion, useConfirm, useHydrated } from '../../components/ui';
import { decimalHours, formatShort, parseClock, tidyClock, typeClock } from '../../lib/clock';
import { todayInSeoul } from '../../lib/date';
import { giveHours, takeShift } from '../../lib/handoff';
import { url } from '../../lib/site';
import { calculate, DAYS, detail, type Day, type Shift, type WeeklyDetail } from './calculate';
import { NAMES, toCsv, type PastedLine } from './paste';
import { PasteDialog, type PasteDraft } from './PasteDialog';

interface Row {
  open: boolean;
  start: string;
  end: string;
  nextDay: boolean;
  rest: string;
}
type Rows = Record<Day, Row>;

const blankRow = (open = false): Row => ({ open, start: '', end: '', nextDay: false, rest: '' });
const makeRows = (fill: Partial<Rows> = {}): Rows =>
  Object.fromEntries(DAYS.map((day) => [day, fill[day] ?? blankRow(day === 'mon')])) as Rows;
const filled = (row: Row) => !!(row.start || row.end || row.nextDay || row.rest);
const same = (a: Row, b: Row) => a.start === b.start && a.end === b.end && a.nextDay === b.nextDay && a.rest === b.rest;
const toShift = (row: Row): Shift => ({
  start: row.start,
  end: row.end,
  nextDay: row.nextDay,
  breakMinutes: row.rest.trim() === '' ? 0 : /^-?\d+$/.test(row.rest.trim()) ? Number(row.rest) : NaN,
});
const toInput = (rows: Rows) => ({
  days: Object.fromEntries(DAYS.filter((day) => filled(rows[day])).map((day) => [day, toShift(rows[day])])) as Partial<Record<Day, Shift>>,
});
const shift = (start: string, end: string, nextDay: boolean, rest: string): Row => ({ open: true, start, end, nextDay, rest });
const weekday = () => shift('09:00', '18:00', false, '60');
const EXAMPLE = () => makeRows({ mon: weekday(), tue: weekday(), wed: weekday(), thu: weekday(), fri: shift('22:00', '06:00', true, '30') });

type Problem = { day: Day; field: 'start' | 'end' | 'rest'; message: string; soft: boolean; fix?: 'next' | 'same' };

function explain(result: Extract<WeeklyDetail, { error: string }>, rows: Rows): Problem | null {
  if (!result.day) return null;
  const day = result.day;
  const row = rows[day];
  switch (result.error) {
    case 'INCOMPLETE':
      return { day, field: row.start ? 'end' : 'start', soft: true, message: `${row.start ? '퇴근' : '출근'} 시각을 입력해 주세요.` };
    case 'FORMAT':
      return { day, field: parseClock(row.start) === null ? 'start' : 'end', soft: true, message: '00:00부터 23:59까지, 09:30처럼 입력해 주세요.' };
    case 'ORDER':
      return { day, field: 'end', soft: false, fix: 'next', message: '퇴근이 출근보다 빨라요. 자정을 넘겼다면 다음 날로 바꾸세요.' };
    case 'OVER_DAY':
      return { day, field: 'end', soft: false, fix: 'same', message: '한 번 근무가 24시간을 넘어요. ‘다음 날’을 꺼 주세요.' };
    case 'BREAK':
      return { day, field: 'rest', soft: false, message: '휴게시간은 0분부터 근무한 시간까지, 분 단위 정수로 입력해 주세요.' };
    default:
      return { day, field: 'start', soft: false, message: `${NAMES[result.other!]}요일 근무와 시간이 겹쳐요. 출근 시각이나 앞 근무의 퇴근 시각을 고쳐 주세요.` };
  }
}

export default function Panel() {
  const [rows, setRows] = useState<Rows>(makeRows);
  const [left, setLeft] = useState<Record<string, boolean>>({});
  const [edited, setEdited] = useState(false);
  /** 방금 한 일을 되돌릴 근무표. 안내는 그 일을 한 자리에 보인다. */
  const [undo, setUndo] = useState<{ at: Day | 'top'; rows: Rows; text: string } | null>(null);
  const [moved, setMoved] = useState<Day | null>(null);
  const [paste, setPaste] = useState<PasteDraft | null>(null);
  const [dialog, ask] = useConfirm();
  const ready = useHydrated();
  const form = useRef<HTMLFormElement>(null);

  const result = detail(toInput(rows));
  const problem = 'error' in result ? explain(result, rows) : null;
  const showError = !!problem && (!problem.soft || !!left[`${problem.day}.${problem.field}`]);
  const outcome: Outcome =
    'minutes' in result
      ? {
          status: 'ok',
          label: '주간 합계',
          value: formatShort(result.minutes),
          rows: [
            ['소수 시간', `${decimalHours(result.minutes)}시간`],
            ['근무일 수', `${result.workedDays}일`],
            ['휴게 합계', formatShort(result.breakMinutes)],
          ],
          copy: `이번 주 ${formatShort(result.minutes)} (${decimalHours(result.minutes)}시간) · ${result.workedDays}일 근무 · 휴게 ${formatShort(result.breakMinutes)} 제외`,
        }
      : problem
        ? { status: 'error', message: `${NAMES[problem.day]}요일: ${problem.message}` }
        : { status: 'blank' };
  const csv = useMemo(() => {
    const text = toCsv(toInput(rows).days);
    return text === null ? null : new Blob([text], { type: 'text/csv;charset=utf-8' });
  }, [rows]);
  useCompletion('time-weekly', edited && outcome.status === 'ok');

  const focus = (day: Day, field = 'start') =>
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[name="${day}-${field}"]`)?.focus());

  /** 되돌리기로 초점을 옮긴다. 그사이 다른 칸에 쓰기 시작했다면 빼앗지 않는다. */
  const focusUndo = () =>
    requestAnimationFrame(() => {
      if (!document.activeElement?.matches('input')) form.current?.querySelector<HTMLElement>('[data-undo]')?.focus({ preventScroll: true });
    });

  // 시간 차이 계산기에서 넘어온 근무를 월요일에 놓는다.
  useEffect(() => {
    const draft = takeShift();
    if (!draft) return;
    setRows(makeRows({ mon: { open: true, rest: '', ...draft } }));
    setMoved('mon');
    focus('mon');
  }, []);

  const patch = (day: Day, change: Partial<Row>) => {
    setEdited(true);
    setUndo(null);
    setRows((old) => ({ ...old, [day]: { ...old[day], ...change } }));
  };
  const names = (days: readonly Day[]) => `${days.map((d) => NAMES[d]).join('·')}요일`;

  const monday = calculate({ days: { mon: toShift(rows.mon) } });
  async function copyMonday() {
    const targets = ['tue', 'wed', 'thu', 'fri'] as const;
    const used = targets.filter((day) => filled(rows[day]) && !same(rows[day], rows.mon));
    if (used.length && !(await ask(`${names(used)}에 이미 입력한 근무가 있어요. 월요일 근무로 덮어쓸까요?`, '덮어쓰기'))) return;
    setEdited(true);
    setUndo({ at: 'mon', rows, text: '화~금요일에 복사했어요.' });
    setRows((old) => ({ ...old, ...Object.fromEntries(targets.map((day) => [day, { ...old.mon }])) }));
    focusUndo();
  }
  async function moveTo(day: Day) {
    if (!moved || day === moved) return;
    if (filled(rows[day]) && !(await ask(`${NAMES[day]}요일에 이미 입력한 근무가 있어요. 덮어쓸까요?`, '덮어쓰기'))) return;
    setRows((old) => ({ ...old, [moved]: blankRow(moved === 'mon'), [day]: { ...old[moved], open: true } }));
    setMoved(day);
    focus(day);
  }
  function remove(day: Day) {
    setUndo(filled(rows[day]) ? { at: day, rows, text: '비웠어요.' } : null);
    setRows((old) => ({ ...old, [day]: blankRow() }));
    if (moved === day) setMoved(null);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[data-add="${day}"]`)?.focus());
  }
  const anyFilled = DAYS.some((day) => filled(rows[day]));
  const dirty = anyFilled || DAYS.some((day) => rows[day].open !== (day === 'mon'));
  function start(next: Rows, text: string) {
    setUndo(anyFilled ? { at: 'top', rows, text } : null);
    setRows(next);
    setLeft({});
    setEdited(false);
    setMoved(null);
  }
  function restore() {
    if (!undo) return;
    const { at } = undo;
    setRows(undo.rows);
    setUndo(null);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(at === 'mon' ? '[data-copy], [name="mon-start"]' : `[name="${at === 'top' ? 'mon' : at}-start"]`)?.focus());
  }
  const undoNote = (at: Day | 'top') =>
    undo?.at === at && (
      <span className="undo">
        {undo.text}
        <button type="button" className="link" data-undo onClick={restore}>되돌리기</button>
      </span>
    );
  function applyPaste(lines: PastedLine[]) {
    const next: Partial<Rows> = {};
    for (const l of lines) {
      if (l.kind === 'off') next[l.day] = blankRow(l.day === 'mon');
      if (l.kind === 'shift') next[l.day] = shift(l.shift.start, l.shift.end, l.shift.nextDay, l.shift.breakMinutes ? String(l.shift.breakMinutes) : '');
    }
    setUndo({ at: 'top', rows, text: `${lines.filter((l) => l.kind === 'shift').length}일 근무를 넣었어요.` });
    setRows((old) => ({ ...old, ...next }));
    setLeft({});
    setMoved(null);
    setEdited(true);
    focusUndo();
  }
  /** 표를 요일 칸에 바로 붙여넣어도 확인 창을 거쳐 여러 칸에 나눠 넣는다. */
  function pasteTable(e: React.ClipboardEvent) {
    const text = e.clipboardData.getData('text/plain');
    if (!/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    const day = (e.target as HTMLInputElement).name?.slice(0, 3) as Day;
    setPaste({ text, from: Math.max(0, DAYS.indexOf(day)) });
  }
  async function loadExample() {
    if (anyFilled && !(await ask('지금 입력한 근무표를 예시로 바꿀까요?'))) return;
    start(EXAMPLE(), '예시로 바꿨어요.');
  }

  return (
    <div className="workbench">
      <form className="panel" ref={form} aria-label="이번 주 근무표" onSubmit={(e) => e.preventDefault()}>
        <div className="panel-head">
          <h2>이번 주 근무표</h2>
          <div>
            <button type="button" className="link" disabled={!ready} onClick={loadExample}>예시 불러오기</button>
            {dirty && <button type="button" className="link" onClick={() => { start(makeRows(), '모두 지웠어요.'); focus('mon'); }}>초기화</button>}
          </div>
        </div>
        <div className="week-guide">
          <p>{undoNote('top') || '0900처럼 숫자만 써도 돼요.'}</p>
          <button type="button" className="btn small" data-paste disabled={!ready} onClick={() => setPaste({ text: '', from: 0 })}>엑셀에서 붙여넣기</button>
        </div>
        <p className="sr-only" role="status">{undo && `${undo.at === 'top' || undo.at === 'mon' ? '' : `${NAMES[undo.at]}요일을 `}${undo.text}`}</p>
        <fieldset className="fields week" disabled={!ready} onPaste={pasteTable}>
          <legend className="sr-only">요일별 출근, 퇴근, 휴게시간</legend>
          {moved && (
            <label className="notice">
              가져온 근무를 넣을 요일
              <select value={moved} onChange={(e) => void moveTo(e.target.value as Day)}>
                {DAYS.map((day) => <option key={day} value={day}>{NAMES[day]}요일</option>)}
              </select>
            </label>
          )}
          <p className="week-head" aria-hidden="true"><span>출근</span><span>퇴근</span><span>휴게(분)</span><span>실근무</span></p>
          {DAYS.map((day) => {
            const row = rows[day];
            const name = `${NAMES[day]}요일`;
            if (!row.open)
              return (
                <div className="week-row closed" key={day}>
                  <b>{NAMES[day]}</b>
                  <button type="button" className="link" data-add={day} aria-label={`${name} 근무 추가`} onClick={() => { patch(day, { open: true }); focus(day); }}>
                    ＋ 근무 추가
                  </button>
                  {undoNote(day)}
                </div>
              );
            const own = showError && problem?.day === day ? problem : null;
            const single = calculate({ days: { [day]: toShift(row) } });
            const field = (key: 'start' | 'end' | 'rest', label: string) => ({
              name: `${day}-${key}`,
              'aria-label': `${name} ${label}`,
              'aria-invalid': own?.field === key || undefined,
              'aria-describedby': own?.field === key ? `${day}-error` : undefined,
              inputMode: 'numeric' as const,
              autoComplete: 'off',
              value: row[key],
              onBlur: () => {
                setLeft((old) => ({ ...old, [`${day}.${key}`]: true }));
                const tidied = key === 'rest' ? row.rest.trim() : tidyClock(row[key]);
                if (tidied !== row[key]) setRows((old) => ({ ...old, [day]: { ...old[day], [key]: tidied } }));
              },
              onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                patch(day, { [key]: key === 'rest' ? e.target.value : typeClock(e.target.value) }),
            });
            return (
              <Fragment key={day}>
                <div className="week-row" role="group" aria-label={name}>
                  <b>{NAMES[day]}</b>
                  <label className="start"><span>출근</span><input {...field('start', '출근 시각')} placeholder="09:00" /></label>
                  <label className="end"><span>퇴근</span><input {...field('end', '퇴근 시각')} placeholder="18:00" /></label>
                  <label className="rest"><span>휴게(분)</span><input {...field('rest', '휴게(분)')} placeholder="0" /></label>
                  <label className="check next">
                    <input type="checkbox" name={`${day}-next`} aria-label={`${name} 다음 날 퇴근`} checked={row.nextDay} onChange={(e) => patch(day, { nextDay: e.target.checked })} />
                    다음 날
                  </label>
                  <span className="worked"><span>실근무 </span>{'minutes' in single ? formatShort(single.minutes) : '—'}</span>
                  <button type="button" className="icon" aria-label={`${name} 비우기`} onClick={() => remove(day)}>✕</button>
                  {own && (
                    <FieldError id={`${day}-error`}>
                      {own.message}
                      {own.fix && (
                        <button type="button" className="btn small" onClick={() => patch(day, { nextDay: own.fix === 'next' })}>
                          {own.fix === 'next' ? '다음 날로 계산' : '같은 날로 계산'}
                        </button>
                      )}
                    </FieldError>
                  )}
                </div>
                {/* 복사할 월요일 근무가 완성됐을 때만 바로 아래에 보인다. */}
                {day === 'mon' && 'minutes' in monday && (
                  <div className="week-copy">
                    {undoNote('mon') || <button type="button" className="btn small" data-copy onClick={copyMonday}>월요일 근무를 평일에 복사</button>}
                  </div>
                )}
              </Fragment>
            );
          })}
        </fieldset>
      </form>
      <Result id="time-weekly" label="주간 합계" outcome={outcome} showError={showError} prompt="출근과 퇴근 시각을 넣으면 합계가 바로 나와요." actions={<>
        <button type="button" className="btn wide handoff" disabled={!('minutes' in result) || result.minutes === 0} onClick={() => { if ('minutes' in result) giveHours(result.minutes); void navigate(url('/pay/weekly-allowance/')); }}>
          주휴수당 계산하기
        </button>
        {csv && <BlobDownload plain blob={csv} name={`주간근무표-${todayInSeoul()}.csv`}>CSV로 저장 (엑셀용)</BlobDownload>}
      </>} />
      <PasteDialog draft={paste} used={DAYS.filter((day) => filled(rows[day]))} onText={(text) => setPaste((old) => old && { ...old, text })} onClose={() => setPaste(null)} onApply={applyPaste} />
      {dialog}
    </div>
  );
}
