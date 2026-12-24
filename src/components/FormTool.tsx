import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { tidyClock, tidyDuration, tidyHms, typeClock } from '../lib/clock';
import { Result, type Outcome } from './Result';
import { FieldError, useCompletion, useConfirm, useHydrated } from './ui';

/** 모든 칸을 문자열로 다룬다. 체크 칸은 '1' 또는 ''. */
export type Values = Record<string, string>;

export interface Field {
  name: string;
  label: string;
  type: 'clock' | 'duration' | 'hms' | 'number' | 'won' | 'text' | 'password' | 'date' | 'textarea' | 'select' | 'segment' | 'check';
  hint?: string;
  unit?: string;
  placeholder?: string;
  options?: readonly (readonly [value: string, label: string])[];
  rows?: number;
  half?: boolean;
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
  resultActions?: (values: Values, ok: boolean) => ReactNode;
  /** 입력칸 위에 두는 화면 (파일 선택 등). 값을 함께 읽고 바꿀 수 있다. */
  before?: (form: { values: Values; set: (patch: Values) => void }) => ReactNode;
}

const HEAVY = 20_000;
const PENDING: Outcome = { status: 'pending' };
const failed: Outcome = { status: 'error', message: '이 브라우저에서 처리하지 못했어요. 입력을 줄이거나 다른 브라우저에서 시도해 주세요.' };

const tidy = (type: Field['type'], value: string) =>
  type === 'clock' ? tidyClock(value) : type === 'duration' ? tidyDuration(value) : type === 'hms' ? tidyHms(value) : value;

export function FormTool({ id, title, resultLabel, fields, initial = {}, example, compute, manual, noCopy, resultActions, before }: Props) {
  const empty = useMemo(() => ({ ...Object.fromEntries(fields.map((f) => [f.name, ''])), ...initial }) as Values, []);
  const [values, setValues] = useState<Values>(empty);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [edited, setEdited] = useState(false);
  const [settled, setSettled] = useState<{ values: Values; outcome: Outcome } | null>(null);
  const [busy, setBusy] = useState<Values | null>(null);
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
  const outcome: Outcome = manual
    ? (current ?? (busy === values ? PENDING : { status: 'blank' }))
    : direct && !(direct instanceof Promise)
      ? direct
      : (current ?? PENDING);

  const showError = outcome.status === 'error' && (!outcome.soft || !!manual || !outcome.field || !!touched[outcome.field]);
  useCompletion(id, edited && outcome.status === 'ok');

  const change = (name: string, value: string) => {
    setEdited(true);
    setValues((old) => ({ ...old, [name]: value }));
  };
  const applyPatch = (patch: Values) => {
    setEdited(true);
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
    setValues({ ...empty, ...example });
    setTouched({});
    setEdited(false);
  }
  function reset() {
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
    const hint = f.hint && <p className="hint" id={`${inputId}-hint`}>{f.hint}</p>;

    if (f.type === 'check')
      return (
        <div className="field" key={f.name}>
          <label className="check">
            <input type="checkbox" id={inputId} checked={value === '1'} aria-describedby={describedBy} onChange={(e) => change(f.name, e.target.checked ? '1' : '')} />
            {f.label}
          </label>
          {hint}
          {error}
        </div>
      );
    if (f.type === 'segment')
      return (
        <fieldset className="field segment" key={f.name} aria-describedby={describedBy}>
          <legend>{f.label}</legend>
          <div>
            {f.options!.map(([v, label]) => (
              <label key={v}>
                <input type="radio" name={inputId} value={v} checked={value === v} onChange={onChange} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          {hint}
          {error}
        </fieldset>
      );

    let control: ReactNode;
    if (f.type === 'textarea') control = <textarea {...common} rows={f.rows ?? 8} placeholder={f.placeholder} spellCheck={false} onChange={onChange} />;
    else if (f.type === 'select')
      control = (
        <select {...common} onChange={onChange}>
          {f.options!.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
      );
    else if (f.type === 'password') control = <PasswordInput {...common} onChange={onChange} />;
    else {
      const numeric = f.type === 'clock' || f.type === 'duration' || f.type === 'hms';
      control = (
        <input
          {...common}
          type={f.type === 'date' ? 'date' : 'text'}
          inputMode={numeric || f.type === 'won' ? 'numeric' : f.type === 'number' ? 'decimal' : undefined}
          placeholder={f.placeholder}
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
        <label htmlFor={inputId}>{f.label}</label>
        {unit ? <div className="with-unit">{control}<span aria-hidden="true">{unit}</span></div> : control}
        {f.type === 'won' && /^\d{4,}$/.test(value) && <p className="hint">{value.replace(/\B(?=(\d{3})+$)/g, ',')}원</p>}
        {hint}
        {error}
      </div>
    );
  };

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
            if (manual) void run();
          }}
        >
          <div className="panel-head">
            <h2>{title}</h2>
            {example && <button type="button" className="link" disabled={!ready} onClick={loadExample}>예시 불러오기</button>}
            <button type="button" className="link" disabled={!ready} onClick={reset}>초기화</button>
          </div>
          <fieldset className="fields" disabled={!ready}>
            <legend className="sr-only">입력</legend>
            {before?.({ values, set: applyPatch })}
            {fields.map(renderField)}
            {showError && !shown && <p className="field-error" role="alert">{outcome.message}</p>}
            {manual && <button type="submit" className="btn primary wide" disabled={busy === values}>{manual}</button>}
          </fieldset>
        </form>
        <Result id={id} label={resultLabel} outcome={outcome} showError={showError} manual={manual} noCopy={noCopy} actions={resultActions?.(values, outcome.status === 'ok')} />
      </div>
      {outcome.status === 'ok' && outcome.below}
      {dialog}
    </>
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
