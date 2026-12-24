import { useEffect, useRef, useState, type ReactNode } from 'react';
import { track } from '../lib/analytics';
import type { Fail } from '../lib/fail';

export type Outcome<P = Record<string, string>> =
  | { status: 'blank' | 'pending' }
  /** soft: 아직 쓰는 중인 오류. 해당 칸을 떠난 뒤에만 보여 준다. */
  | { status: 'error'; message: string; field?: string; soft?: boolean; action?: { label: string; patch: P } }
  | {
      status: 'ok';
      label: string;
      value: string;
      rows?: [label: string, value: string][];
      /** 여러 줄로 된 결과 본문. */
      text?: string;
      /** 복사할 글. 없으면 본문 또는 값을 복사한다. false면 복사 버튼을 두지 않는다. */
      copy?: string | false;
      note?: string;
      visual?: ReactNode;
      below?: ReactNode;
    };

/** 계산 함수의 실패를 화면 상태로 바꾼다. 아직 쓰는 중일 수 있는 오류는 칸을 떠난 뒤에 보인다. */
export const failure = (r: Fail, action?: { label: string; patch: Record<string, string> }): Outcome => ({
  status: 'error',
  message: r.message,
  field: r.field,
  soft: ['EMPTY', 'INCOMPLETE', 'FORMAT', 'DATE'].includes(r.error),
  action,
});

interface Props {
  id: string;
  label: string;
  outcome: Outcome<never> | Outcome;
  /** 오류 칸을 이미 떠났거나 즉시 알려야 하는 오류인지 */
  showError?: boolean;
  actions?: ReactNode;
  /** 버튼을 눌러야 실행하는 도구의 버튼 이름 */
  manual?: string;
  /** 복사할 글이 없는 도구 (파일로 내려받는 도구) */
  noCopy?: boolean;
}

export function Result({ id, label, outcome, showError, actions, manual: action, noCopy }: Props) {
  const box = useRef<HTMLElement>(null);
  const manual = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const [announcement, setAnnouncement] = useState('');
  const [floating, setFloating] = useState(false);

  const ok = outcome.status === 'ok' ? outcome : null;
  const error = outcome.status === 'error' && showError ? outcome.message : '';
  const value = ok ? ok.value : '—';
  const spoken = ok ? `${ok.label} ${ok.value}` : error;
  const copyText = ok ? (ok.copy === false ? '' : (ok.copy ?? ok.text ?? ok.value)) : '';

  useEffect(() => {
    const timer = setTimeout(() => setAnnouncement(spoken), 400);
    return () => clearTimeout(timer);
  }, [spoken]);
  useEffect(() => setCopied('no'), [copyText]);
  useEffect(() => {
    if (copied !== 'failed') return;
    manual.current?.focus();
    manual.current?.select();
  }, [copied]);

  // 결과가 화면 밖이면 하단에 요약을 띄우고, 가상 키보드가 열리면 숨긴다.
  useEffect(() => {
    const target = box.current;
    if (!target) return;
    let outside = false;
    const view = window.visualViewport;
    const update = () => {
      const keyboard = view ? window.innerHeight - view.height * view.scale > 140 : false;
      setFloating(outside && !keyboard);
    };
    const observer = new IntersectionObserver(([entry]) => {
      outside = !!entry && !entry.isIntersecting;
      update();
    });
    observer.observe(target);
    view?.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      view?.removeEventListener('resize', update);
    };
  }, []);
  const showBar = floating && !!ok;
  useEffect(() => {
    document.body.classList.toggle('has-bar', showBar);
    return () => document.body.classList.remove('has-bar');
  }, [showBar]);

  async function copy() {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied('yes');
      track('result_copy', id);
    } catch {
      setCopied('failed');
    }
  }

  return (
    <section className="panel result" ref={box} tabIndex={-1} aria-label="계산 결과" data-status={outcome.status}>
      <h2 className="result-label">{ok?.label ?? label}</h2>
      <p className={value.length > 14 ? 'result-value long' : 'result-value'} data-testid="value">{value}</p>
      {!ok && (
        <p className={error ? 'result-hint error' : 'result-hint'}>
          {error || (outcome.status === 'pending' ? '처리하고 있어요…' : action ? `‘${action}’ 버튼을 누르면 여기에 나와요.` : '값을 넣으면 여기에 바로 나와요.')}
        </p>
      )}
      {ok?.visual}
      {ok?.rows && (
        <dl>
          {ok.rows.map(([name, text]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      )}
      {ok?.text !== undefined && <textarea className="output" readOnly rows={8} value={ok.text} aria-label="결과 내용" />}
      {ok?.note && <p className="result-hint">{ok.note}</p>}
      <div className="result-actions">
        {!noCopy && !(ok && ok.copy === false) && (
          <button type="button" className="btn primary wide" disabled={!copyText} onClick={copy}>
            결과 복사
          </button>
        )}
        {actions}
      </div>
      <p className="copy-status" role="status">{copied === 'yes' ? '복사했어요' : ''}</p>
      {copied === 'failed' && (
        <label className="manual-copy">
          자동 복사가 막혀 있어요. 아래 글을 직접 복사해 주세요.
          <textarea ref={manual} readOnly rows={3} value={copyText} />
        </label>
      )}
      <p className="sr-only" aria-live="polite" data-testid="live">{announcement}</p>
      {showBar && (
        <div className="result-bar">
          <span>{ok.label} <strong>{ok.value}</strong></span>
          <button
            type="button"
            className="btn"
            onClick={() => {
              box.current?.scrollIntoView({ block: 'center' });
              box.current?.focus({ preventScroll: true });
            }}
          >
            결과 보기
          </button>
        </div>
      )}
    </section>
  );
}
