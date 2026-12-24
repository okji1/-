import { useEffect, useRef, useState } from 'react';
import { Result, type Outcome } from '../../components/Result';
import { FieldError, useCompletion, useConfirm, useHydrated } from '../../components/ui';
import { isFail } from '../../lib/fail';
import { formatDate, longDate, parseDate, todayInSeoul, weekdayName } from '../../lib/date';
import { calculate, MAX_TARGETS } from './calculate';

interface Target {
  name: string;
  date: string;
}
const DAY_MS = 86_400_000;
const KST = 9 * 3_600_000;

/** 서울 자정과 탭 복귀 때마다 다시 구하는 오늘. */
function useToday(): string {
  const [today, setToday] = useState('');
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      setToday(todayInSeoul());
      clearTimeout(timer);
      timer = setTimeout(refresh, DAY_MS - ((Date.now() + KST) % DAY_MS) + 200);
    };
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);
  return today;
}

export default function Panel() {
  const today = useToday();
  const [targets, setTargets] = useState<Target[]>([{ name: '', date: '' }]);
  const [edited, setEdited] = useState(false);
  const [left, setLeft] = useState(false);
  const [dialog, ask] = useConfirm();
  const ready = useHydrated();
  const form = useRef<HTMLFormElement>(null);

  const result = today ? calculate({ today, targets: targets.map((t) => t.date) }) : null;
  const title = (i: number) => targets[i]!.name.trim() || longDate(parseDate(targets[i]!.date)!);
  let outcome: Outcome = { status: 'blank' };
  if (result && isFail(result)) {
    if (result.error !== 'EMPTY') outcome = { status: 'error', message: result.message, soft: true };
  } else if (result) {
    const [first] = result.items;
    outcome = {
      status: 'ok',
      label: title(first!.index),
      value: first!.label,
      rows: [
        ...result.items.slice(1).map((item): [string, string] => [title(item.index), item.label]),
        ['오늘 (서울)', `${today} ${weekdayName(parseDate(today)!)}`],
      ],
      copy: result.items.map((item) => `${title(item.index)} ${item.label}`).join('\n'),
    };
  }
  const showError = outcome.status === 'error' && left;
  useCompletion('time-dday', edited && outcome.status === 'ok');

  const change = (next: Target[]) => {
    setEdited(true);
    setTargets(next);
  };
  const patch = (i: number, value: Partial<Target>) => change(targets.map((t, k) => (k === i ? { ...t, ...value } : t)));
  const focusRow = (i: number) => requestAnimationFrame(() => form.current?.querySelectorAll<HTMLInputElement>('input[type="date"]')[i]?.focus());

  async function loadExample() {
    if (targets.some((t) => t.name || t.date) && !(await ask('지금 입력한 목표일을 예시로 바꿀까요?'))) return;
    const now = parseDate(todayInSeoul())!;
    setTargets([{ name: '시험일', date: formatDate(now + 30) }, { name: '오늘', date: formatDate(now) }, { name: '시작한 날', date: formatDate(now - 10) }]);
    setEdited(false);
  }

  return (
    <div className="workbench">
      <form className="panel" ref={form} aria-label="목표일" onSubmit={(e) => e.preventDefault()}>
        <div className="panel-head">
          <h2>목표일</h2>
          <button type="button" className="link" disabled={!ready} onClick={loadExample}>예시 불러오기</button>
          <button type="button" className="link" disabled={!ready} onClick={() => { setTargets([{ name: '', date: '' }]); setEdited(false); setLeft(false); focusRow(0); }}>초기화</button>
        </div>
        <fieldset className="fields" disabled={!ready}>
          <legend className="sr-only">목표일 입력</legend>
          <div className="field">
            {targets.map((target, i) => {
              const invalid = showError && !!result && isFail(result) && result.index === i;
              return (
                <div className="target-row" key={i}>
                  <input type="date" min="1900-01-01" max="2100-12-31" aria-label={`${i + 1}번째 목표일`} aria-invalid={invalid || undefined} aria-describedby={invalid ? 'dday-error' : undefined} value={target.date} onBlur={() => setLeft(true)} onChange={(e) => patch(i, { date: e.target.value })} />
                  <input aria-label={`${i + 1}번째 이름 (선택)`} placeholder="이름 (선택)" maxLength={30} autoComplete="off" value={target.name} onChange={(e) => patch(i, { name: e.target.value })} />
                  <button type="button" className="icon" aria-label={`${i + 1}번째 목표일 삭제`} onClick={() => { change(targets.length > 1 ? targets.filter((_, k) => k !== i) : [{ name: '', date: '' }]); focusRow(Math.max(0, i - 1)); }}>✕</button>
                  {invalid && <FieldError id="dday-error">{outcome.status === 'error' && outcome.message}</FieldError>}
                </div>
              );
            })}
            <button type="button" className="btn wide" disabled={targets.length >= MAX_TARGETS} onClick={() => { change([...targets, { name: '', date: '' }]); focusRow(targets.length); }}>＋ 목표일 추가</button>
            <p className="hint">최대 {MAX_TARGETS}개. 입력한 날짜는 저장하지 않아요.</p>
          </div>
        </fieldset>
      </form>
      <Result id="time-dday" label="디데이" outcome={outcome} showError={showError} prompt="목표일을 고르면 남은 날이 바로 나와요." />
      {dialog}
    </div>
  );
}
