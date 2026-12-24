import { useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { tidyClock, tidyDuration, tidyHms, typeClock } from '../lib/clock';
import { josa } from '../lib/fail';
import { Result, type Outcome } from './Result';
import { FieldError, useCompletion, useConfirm, useHydrated } from './ui';

/** 모든 칸을 문자열로 다룬다. 체크 칸은 '1' 또는 ''. */
export type Values = Record<string, string>;

export interface Field {
  name: string;
  /** 다른 칸의 값에 따라 달라질 수 있다. */
  label: string | ((values: Values) => string);
  type: 'clock' | 'duration' | 'hms' | 'number' | 'won' | 'text' | 'password' | 'date' | 'textarea' | 'select' | 'segment' | 'check';
  hint?: string | ((values: Values) => string);
  unit?: string;
  placeholder?: string | ((values: Values) => string);
  /** 고른 값을 바꿨을 때, 이미 넣은 다른 값이 어떻게 되는지 알리고 바꿀 방법을 준다. (segment) */
  onSwitch?: (values: Values) => { text: string; action: { label: string; patch: Values; focus: string } } | null;
  options?: readonly (readonly [value: string, label: string])[];
  rows?: number;
  half?: boolean;
  /** 기본값이 있어 접어 두는 추가 조건 */
  more?: boolean;
  when?: (values: Values) => boolean;
}

interface Props {
  id: string;
  title: string;
  resultLabel: string;
  fields: readonly Field[];
  initial?: Values;
  example?: Values;
  compute: (values: Values) => Outcome | Promise<Outcome>;
  /** 누를 때만 실행하는 도구의 버튼 이름 */
  manual?: string;
  noCopy?: boolean;
  /** 빈 결과 자리에 보일 한 줄. 없으면 아직 비어 있는 칸 이름으로 만든다. */
  prompt?: string;
  /** 접어 둔 조건이 지금 어떤 값인지 한 줄로 알려 준다. */
  moreSummary?: (values: Values) => string;
  /** 아직 실행할 수 없는 이유. 실행 버튼에 그대로 적고 이전 결과를 숨긴다. */
  blocked?: (values: Values) => string;
  /** 결과가 나온 뒤에 보일 버튼 */
  resultActions?: (values: Values) => ReactNode;
  /** 입력칸 위에 두는 화면 (파일 선택 등). 값을 함께 읽고 바꿀 수 있다. */
  before?: (form: { values: Values; set: (patch: Values) => void }) => ReactNode;
}

const HEAVY = 20_000;
const PENDING: Outcome = { status: 'pending' };
const failed: Outcome = { status: 'error', message: '이 브라우저에서 처리하지 못했어요. 입력을 줄이거나 다른 브라우저에서 시도해 주세요.' };

const read = (text: string | ((values: Values) => string), values: Values) => (typeof text === 'function' ? text(values) : text);

/** 아직 비어 있는 칸의 이름으로 다음에 할 일을 알려 준다. */
function nextStep(fields: readonly Field[], values: Values): string {
  const names = fields
    .filter((f) => !['check', 'segment', 'select'].includes(f.type) && (!f.when || f.when(values)) && !values[f.name])
    .map((f) => read(f.label, values))
    .filter((label) => !label.includes('(선택)'))
    .map((label) => label.replace(/ \(.*\)$/, ''));
  return names.length ? `${josa(names.join(', '), '을', '를')} 넣으면 여기에 바로 나와요.` : '값을 넣으면 여기에 바로 나와요.';
}

const tidy = (type: Field['type'], value: string) =>
  type === 'clock' ? tidyClock(value) : type === 'duration' ? tidyDuration(value) : type === 'hms' ? tidyHms(value) : value;

export function FormTool({ id, title, resultLabel, fields, initial = {}, example, compute, manual, noCopy, prompt, moreSummary, blocked, resultActions, before }: Props) {
  const empty = useMemo(() => ({ ...Object.fromEntries(fields.map((f) => [f.name, ''])), ...initial }) as Values, []);
  const [values, setValues] = useState<Values>(empty);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [edited, setEdited] = useState(false);
  const [settled, setSettled] = useState<{ values: Values; outcome: Outcome } | null>(null);
  const [busy, setBusy] = useState<Values | null>(null);
  const [switched, setSwitched] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [dialog, ask] = useConfirm();
  const form = useRef<HTMLFormElement>(null);
  const ready = useHydrated();
  const uid = useId();

  // 짧은 입력은 즉시, 긴 입력과 비동기 작업은 뒤에서 계산한다. 그동안 이전 결과는 숨긴다.
  const heavy = Object.values(values).reduce((n, v) => n + v.length, 0) > HEAVY;
  const direct = useMemo(() => (manual || heavy ? null : compute(values)), [values, manual, heavy]);
  useEffect(() => {
    if (manual || (direct && !(direct instanceof Promise))) return;
    let live = true;
    const finish = (outcome: Outcome) => live && setSettled({ values, outcome });
    const run = async () => {
      try {
        finish(await (direct ?? compute(values)));
      } catch {
        finish(failed);
      }
    };
    const timer = setTimeout(run, heavy ? 250 : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [values, direct, heavy, manual]);

  const current = settled?.values === values ? settled.outcome : null;
  const reason = blocked?.(values) ?? '';
  const outcome: Outcome = reason
    ? { status: 'blank' }
    : manual
    ? (current ?? (busy === values ? PENDING : { status: 'blank' }))
    : direct && !(direct instanceof Promise)
      ? direct
      : (current ?? PENDING);

  const showError = outcome.status === 'error' && (!outcome.soft || !!manual || !outcome.field || !!touched[outcome.field]);
  useCompletion(id, edited && outcome.status === 'ok');

  const change = (name: string, value: string) => {
    setEdited(true);
    setSwitched(fields.find((f) => f.name === name)?.onSwitch ? name : '');
    setValues((old) => ({ ...old, [name]: value }));
  };
  const applyPatch = (patch: Values) => {
    setEdited(true);
    setSwitched('');
    setValues((old) => ({ ...old, ...patch }));
  };
  const focusFirst = () => form.current?.querySelector<HTMLElement>('input, textarea, select')?.focus();
  const hasInput = fields.some((f) => values[f.name] !== empty[f.name]);

  async function run() {
    setEdited(true);
    const snapshot = values;
    setSettled(null);
    setBusy(snapshot);
    let next: Outcome;
    try {
      next = await compute(snapshot);
    } catch {
      next = failed;
    }
    // 그사이 값이 바뀌었으면 snapshot이 현재 값과 달라 결과가 표시되지 않는다.
    setSettled({ values: snapshot, outcome: next });
    setBusy((now) => (now === snapshot ? null : now));
  }
  async function loadExample() {
    if (hasInput && !(await ask('지금 입력한 값을 예시로 바꿀까요?'))) return;
    setSwitched('');
    setValues({ ...empty, ...example });
    setTouched({});
    setEdited(false);
  }
  function reset() {
    setSwitched('');
    setValues({ ...empty });
    setTouched({});
    setEdited(false);
    setSettled(null);
    focusFirst();
  }

  const renderField = (f: Field) => {
    if (f.when && !f.when(values)) return null;
    const inputId = `${uid}-${f.name}`;
    const invalid = showError && outcome.field === f.name;
    const describedBy = [f.hint && `${inputId}-hint`, invalid && `${inputId}-error`].filter(Boolean).join(' ') || undefined;
    const value = values[f.name] ?? '';
    const common = {
      id: inputId,
      name: f.name,
      value,
      'aria-invalid': invalid || undefined,
      'aria-describedby': describedBy,
      autoComplete: 'off',
      onBlur: () => {
        setTouched((old) => ({ ...old, [f.name]: true }));
        const tidied = tidy(f.type, value);
        if (tidied !== value) setValues((old) => ({ ...old, [f.name]: tidied }));
      },
    };
    const onChange = (e: { target: { value: string } }) => change(f.name, e.target.value);
    const error = invalid && (
      <FieldError id={`${inputId}-error`}>
        {outcome.message}
        {outcome.action && (
          <button type="button" className="btn small" onClick={() => applyPatch(outcome.action!.patch)}>
            {outcome.action.label}
          </button>
        )}
      </FieldError>
    );
    const label = read(f.label, values);
    const placeholder = f.placeholder && read(f.placeholder, values);
    const hint = f.hint && <p className="hint" id={`${inputId}-hint`}>{read(f.hint, values)}</p>;

    if (f.type === 'check')
      return (
        <div className="field" key={f.name}>
          <label className="check">
            <input type="checkbox" id={inputId} checked={value === '1'} aria-describedby={describedBy} onChange={(e) => change(f.name, e.target.checked ? '1' : '')} />
            {label}
          </label>
          {hint}
          {error}
        </div>
      );
    const note = switched === f.name ? f.onSwitch?.(values) : null;
    if (f.type === 'segment')
      return (
        <fieldset className="field segment" key={f.name} aria-describedby={describedBy}>
          <legend>{label}</legend>
          <div>
            {f.options!.map(([v, text]) => (
              <label key={v}>
                <input type="radio" name={inputId} value={v} checked={value === v} onChange={onChange} />
                <span>{text}</span>
              </label>
            ))}
          </div>
          {hint}
          {error}
          {f.onSwitch && (
            <p role="status" className="switch-note">
              {note && (
                <>
                  {note.text}
                  <button type="button" className="btn small" onClick={() => { applyPatch(note.action.patch); form.current?.querySelector<HTMLElement>(`[name="${note.action.focus}"]`)?.focus(); }}>{note.action.label}</button>
                </>
              )}
            </p>
          )}
        </fieldset>
      );

    let control: ReactNode;
    if (f.type === 'textarea') control = <textarea {...common} rows={f.rows ?? 8} placeholder={placeholder} spellCheck={false} onChange={onChange} />;
    else if (f.type === 'select')
      control = (
        <select {...common} onChange={onChange}>
          {f.options!.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
        </select>
      );
    else if (f.type === 'password') control = <PasswordInput {...common} onChange={onChange} />;
    else if (f.type === 'won') control = <WonInput {...common} placeholder={placeholder && `예: ${groupWon(placeholder)}`} onValue={(raw) => change(f.name, raw)} />;
    else {
      const numeric = f.type === 'clock' || f.type === 'duration' || f.type === 'hms';
      control = (
        <input
          {...common}
          type={f.type === 'date' ? 'date' : 'text'}
          inputMode={numeric ? 'numeric' : f.type === 'number' ? 'decimal' : undefined}
          placeholder={placeholder}
          spellCheck={false}
          autoCapitalize="off"
          {...(f.type === 'date' ? { min: '1900-01-01', max: '2100-12-31' } : {})}
          onChange={(e) => change(f.name, f.type === 'clock' ? typeClock(e.target.value) : e.target.value)}
        />
      );
    }
    const unit = f.unit ?? (f.type === 'won' ? '원' : undefined);
    return (
      <div className={f.half ? 'field half' : 'field'} key={f.name}>
        <label htmlFor={inputId}>{label}</label>
        {unit ? <div className="with-unit">{control}<span aria-hidden="true">{unit}</span></div> : control}
        {hint}
        {error}
      </div>
    );
  };

  const more = fields.filter((f) => f.more);
  // 접어 둔 칸에 오류가 있으면 펼쳐 두고, 고칠 때까지 접히지 않게 한다.
  const moreError = showError && more.some((f) => f.name === outcome.field);
  const shown = fields.some((f) => outcome.status === 'error' && f.name === outcome.field && (!f.when || f.when(values)));
  return (
    <>
      <div className="workbench">
        <form
          ref={form}
          className="panel"
          aria-label={title}
          onSubmit={(e) => {
            e.preventDefault();
            if (manual && !reason) void run();
          }}
        >
          <div className="panel-head">
            <h2>{title}</h2>
            <div>
              {example && <button type="button" className="link" disabled={!ready} onClick={loadExample}>예시 불러오기</button>}
              <button type="button" className="link" disabled={!ready} onClick={reset}>초기화</button>
            </div>
          </div>
          <fieldset className="fields" disabled={!ready}>
            <legend className="sr-only">입력</legend>
            {before?.({ values, set: applyPatch })}
            {fields.filter((f) => !f.more).map(renderField)}
            {more.length > 0 && (
              <details className="field more" open={moreOpen || moreError} onToggle={(e) => { if (moreError) e.currentTarget.open = true; else setMoreOpen(e.currentTarget.open); }}>
                <summary>추가 조건{moreSummary && <span>{moreSummary(values)}</span>}</summary>
                <div className="fields">{more.map(renderField)}</div>
              </details>
            )}
            {showError && !shown && <p className="field-error" role="alert">{outcome.message}</p>}
            {manual && <button type="submit" className="btn primary wide" disabled={!!reason || busy === values}>{reason || (busy === values ? '처리하고 있어요…' : manual)}</button>}
          </fieldset>
        </form>
        <Result id={id} label={resultLabel} outcome={outcome} showError={showError} prompt={prompt ?? (manual ? `‘${manual}’ 버튼을 누르면 여기에 나와요.` : nextStep(fields, values))} noCopy={noCopy} actions={resultActions?.(values)} />
      </div>
      {outcome.status === 'ok' && outcome.below}
      {dialog}
    </>
  );
}

const groupWon = (raw: string) => (/^\d+$/.test(raw) ? raw.replace(/\B(?=(\d{3})+$)/g, ',') : raw);

/** 금액 칸. 화면에는 쉼표를 넣어 보이고 값은 숫자만 건넨다. 커서는 앞에 있던 숫자 개수를 기준으로 지킨다. */
function WonInput({ value, onValue, ...rest }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & { value: string; onValue: (raw: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const before = useRef<number | null>(null);
  // 쉼표만 지워 값이 그대로일 때도 다시 그려 쉼표와 커서를 되돌린다.
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => {
    const el = input.current;
    const count = before.current;
    before.current = null;
    if (!el || count === null || document.activeElement !== el) return;
    let at = 0;
    for (let seen = 0; seen < count && at < el.value.length; at++) if (el.value[at] !== ',') seen++;
    el.setSelectionRange(at, at);
  });
  return (
    <input
      {...rest}
      ref={input}
      type="text"
      inputMode="numeric"
      value={groupWon(value)}
      onKeyDown={(e) => {
        // 쉼표 옆에서 지우면 쉼표를 건너뛰고 숫자를 지운다.
        const el = e.currentTarget;
        const at = el.selectionStart;
        if (at === null || at !== el.selectionEnd) return;
        if (e.key === 'Backspace' && el.value[at - 1] === ',') el.setSelectionRange(at - 1, at - 1);
        if (e.key === 'Delete' && el.value[at] === ',') el.setSelectionRange(at + 1, at + 1);
      }}
      onChange={(e) => {
        const text = e.target.value;
        before.current = text.slice(0, e.target.selectionStart ?? text.length).replace(/,/g, '').length;
        onValue(text.replace(/,/g, ''));
        redraw();
      }}
    />
  );
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="with-unit">
      <input {...props} type={visible ? 'text' : 'password'} autoComplete="new-password" spellCheck={false} autoCapitalize="off" />
      <button type="button" className="link" aria-pressed={visible} onClick={() => setVisible(!visible)}>
        {visible ? '가리기' : '보기'}
      </button>
    </div>
  );
}
