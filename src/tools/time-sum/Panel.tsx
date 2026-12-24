import { useRef, useState } from 'react';
import { Result, type Outcome } from '../../components/Result';
import { FieldError, useCompletion, useConfirm, useHydrated } from '../../components/ui';
import { decimalHours, formatLong, group, tidyDuration } from '../../lib/clock';
import { detail, MAX_ROWS, toLines } from './calculate';

const BLANK = '\n';
const EXAMPLE = '1:45\n2:30\n0:50';

function toOutcome(text: string): Outcome & { line?: number } {
  const r = detail({ text });
  if ('minutes' in r)
    return {
      status: 'ok',
      label: '시간 합계',
      value: formatLong(r.minutes),
      rows: [
        ['총 분', `${group(r.minutes)}분`],
        ['소수 시간', `${decimalHours(r.minutes)}시간`],
        ['더한 줄', `${r.count}줄`],
      ],
      copy: `${formatLong(r.minutes)} (${decimalHours(r.minutes)}시간)`,
    };
  if (r.error === 'EMPTY') return { status: 'blank' };
  if (r.error === 'LIMIT') return { status: 'error', line: r.line, message: `한 번에 ${MAX_ROWS}줄까지 더할 수 있어요. 나눠서 계산해 주세요.` };
  return { status: 'error', soft: true, line: r.line, message: `${r.line}번째 줄을 확인해 주세요. 1:30처럼 시간은 0~999, 분은 00~59로 씁니다.` };
}

export default function Panel() {
  const [text, setText] = useState(BLANK);
  const [mode, setMode] = useState<'rows' | 'text'>('rows');
  const [left, setLeft] = useState<Set<number>>(new Set());
  const [edited, setEdited] = useState(false);
  const [dialog, ask] = useConfirm();
  const ready = useHydrated();
  const list = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  const lines = toLines(text);
  const outcome = toOutcome(text);
  const showError = outcome.status === 'error' && (!outcome.soft || left.has(mode === 'text' ? 0 : outcome.line!));
  useCompletion('time-sum', edited && outcome.status === 'ok');

  const update = (next: string[]) => {
    setEdited(true);
    setText(next.join('\n'));
  };
  const focusRow = (i: number) =>
    requestAnimationFrame(() => list.current?.querySelectorAll<HTMLInputElement>('input')[i]?.focus());
  const leave = (line: number) => setLeft((old) => new Set(old).add(line));

  function addRow(after = lines.length - 1) {
    if (lines.length >= MAX_ROWS) return;
    update([...lines.slice(0, after + 1), '', ...lines.slice(after + 1)]);
    focusRow(after + 1);
  }
  function removeRow(i: number) {
    const next = lines.filter((_, k) => k !== i);
    update(next.length ? next : ['']);
    setLeft(new Set());
    focusRow(Math.min(i, Math.max(next.length - 1, 0)));
  }
  async function loadExample() {
    if (text.trim() && !(await ask('지금 입력한 값을 예시로 바꿀까요?'))) return;
    setText(EXAMPLE);
    setLeft(new Set());
    setEdited(false);
  }
  function reset() {
    setText(BLANK);
    setLeft(new Set());
    setEdited(false);
    if (mode === 'rows') focusRow(0);
    else area.current?.focus();
  }

  return (
    <div className="workbench">
      <form className="panel" aria-label="더할 시간" onSubmit={(e) => e.preventDefault()}>
        <div className="panel-head">
          <h2>더할 시간</h2>
          <button type="button" className="link" disabled={!ready} onClick={loadExample}>예시 불러오기</button>
          <button type="button" className="link" disabled={!ready} onClick={reset}>초기화</button>
        </div>
        <fieldset className="fields" disabled={!ready}>
          <legend className="sr-only">입력</legend>
          <fieldset className="field segment">
            <legend>입력 방식</legend>
            <div>
              {([['rows', '한 줄씩'], ['text', '한꺼번에 붙여넣기']] as const).map(([v, label]) => (
                <label key={v}>
                  <input type="radio" name="mode" value={v} checked={mode === v} onChange={() => { setMode(v); setLeft(new Set()); }} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {mode === 'rows' ? (
            <div className="field" ref={list}>
              {lines.map((line, i) => {
                const invalid = showError && outcome.line === i + 1;
                return (
                  <div className="sum-row" key={i}>
                    <span aria-hidden="true">{i + 1}</span>
                    <input
                      aria-label={`${i + 1}번째 시간`}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? 'sum-error' : undefined}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="1:45"
                      value={line}
                      onChange={(e) => update(lines.map((old, k) => (k === i ? e.target.value : old)))}
                      onBlur={() => {
                        leave(i + 1);
                        const tidied = tidyDuration(line);
                        if (tidied !== line) setText(lines.map((old, k) => (k === i ? tidied : old)).join('\n'));
                      }}
                      onPaste={(e) => {
                        const pasted = toLines(e.clipboardData.getData('text').trim());
                        if (pasted.length < 2) return;
                        e.preventDefault();
                        update([...lines.slice(0, i), ...pasted, ...lines.slice(i + 1)]);
                      }}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                        e.preventDefault();
                        if (i === lines.length - 1) addRow(i);
                        else focusRow(i + 1);
                      }}
                    />
                    <button type="button" className="icon" aria-label={`${i + 1}번째 줄 삭제`} onClick={() => removeRow(i)}>✕</button>
                    {invalid && <FieldError id="sum-error">{outcome.message}</FieldError>}
                  </div>
                );
              })}
              <button type="button" className="btn wide" disabled={lines.length >= MAX_ROWS} onClick={() => addRow()}>＋ 한 줄 추가</button>
              <p className="hint">숫자만 입력해도 돼요. 130은 1:30, 045는 0:45가 됩니다.</p>
            </div>
          ) : (
            <div className="field">
              <label htmlFor="sum-text">한 줄에 하나씩, 최대 {MAX_ROWS}줄</label>
              <textarea
                id="sum-text"
                ref={area}
                rows={10}
                spellCheck={false}
                placeholder={'1:45\n2:30'}
                value={text}
                aria-invalid={showError || undefined}
                aria-describedby={showError ? 'sum-error' : undefined}
                onChange={(e) => { setEdited(true); setText(e.target.value); }}
                onBlur={() => leave(0)}
              />
              {showError && <FieldError id="sum-error">{outcome.message}</FieldError>}
            </div>
          )}
        </fieldset>
      </form>
      <Result id="time-sum" label="시간 합계" outcome={outcome} showError={showError} prompt="시간을 한 줄에 하나씩 넣으면 바로 더해 드려요." />
      {dialog}
    </div>
  );
}
