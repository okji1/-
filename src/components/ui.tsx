import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { isEmbedded } from '../lib/embed';
import { addRecent } from '../lib/storage';
import { track } from '../lib/analytics';

/** 스크립트가 붙기 전에는 입력을 잠가, 느린 연결에서 친 값이 사라지지 않게 한다. */
export function useHydrated(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

/** 사용자가 직접 유효한 결과를 만든 첫 순간에 한 번만 기록한다. 예시 불러오기는 세지 않는다. */
export function useCompletion(id: string, complete: boolean): void {
  const done = useRef(false);
  useEffect(() => {
    if (!complete || done.current) return;
    done.current = true;
    if (isEmbedded()) return;
    addRecent(id);
    track('tool_complete', id);
  }, [id, complete]);
}

export function useConfirm(): [ReactNode, (message: string, yes?: string) => Promise<boolean>] {
  const ref = useRef<HTMLDialogElement>(null);
  const answer = useRef<(ok: boolean) => void>(() => {});
  const [text, setText] = useState({ message: '', yes: '바꾸기' });
  const ask = useCallback((message: string, yes = '바꾸기') => {
    setText({ message, yes });
    ref.current?.showModal();
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
    });
  }, []);
  const finish = (ok: boolean) => {
    answer.current(ok);
    answer.current = () => {};
    ref.current?.close();
  };
  const titleId = useId();
  const dialog = (
    <dialog ref={ref} className="confirm" aria-labelledby={titleId} onClose={() => finish(false)}>
      <p id={titleId}>{text.message}</p>
      <div className="actions">
        <button type="button" className="btn" onClick={() => finish(false)}>취소</button>
        <button type="button" className="btn primary" onClick={() => finish(true)}>{text.yes}</button>
      </div>
    </dialog>
  );
  return [dialog, ask];
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p className="field-error" id={id}>
      {children}
    </p>
  );
}

/** 결과 이미지 미리보기. 화면에서 빠지면 임시 주소를 바로 해제한다. */
export function BlobImage({ blob, alt, className }: { blob: Blob; alt: string; className?: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    const next = URL.createObjectURL(blob);
    setSrc(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return src ? <img className={className} src={src} alt={alt} /> : <div className={className} />;
}

export function BlobDownload({ blob, name, plain, children }: { blob: Blob; name: string; plain?: boolean; children: ReactNode }) {
  const [href, setHref] = useState<string>();
  useEffect(() => {
    const next = URL.createObjectURL(blob);
    setHref(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return (
    <a className={plain ? 'btn' : 'btn primary'} href={href} download={name}>
      {children}
    </a>
  );
}
