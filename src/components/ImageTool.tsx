import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { isFail, type Fail } from '../lib/fail';
import { formatBytes, openImage, release, type Source } from '../lib/image-canvas';
import { FormTool, type Field, type Values } from './FormTool';
import { failure, type Outcome } from './Result';
import { BlobDownload, BlobImage, FieldError } from './ui';

export interface Made {
  blob: Blob;
  width: number;
  height: number;
  extension: string;
  suffix: string;
  rows?: [string, string][];
  note?: string;
}

interface Props {
  id: string;
  title: string;
  action: string;
  fields?: readonly Field[];
  initial?: Values;
  /** 파일을 연 뒤 채울 기본값 */
  defaults?: (source: Source) => Values;
  make: (source: Source, values: Values) => Promise<Made | Fail>;
  overlay?: (form: { values: Values; set: (patch: Values) => void; source: Source }) => ReactNode;
}

export function ImageTool({ id, title, action, fields = [], initial = {}, defaults, make, overlay }: Props) {
  const source = useRef<Source | null>(null);

  async function compute(values: Values): Promise<Outcome> {
    const opened = source.current;
    if (!opened || !values.file) return { status: 'error', message: '먼저 이미지를 골라 주세요.' };
    const made = await make(opened, values);
    if (isFail(made)) return failure(made);
    const before = opened.file.size;
    const after = made.blob.size;
    const change = Math.round((Math.abs(after - before) / before) * 100);
    const name = `${opened.file.name.replace(/\.[^.]*$/, '') || 'image'}-${made.suffix}.${made.extension}`;
    return {
      status: 'ok',
      label: '결과 크기',
      value: `${made.width}×${made.height}`,
      copy: false,
      visual: (
        <div className="image-result">
          <BlobImage blob={made.blob} alt="처리한 이미지 미리보기" className="preview" />
          <BlobDownload blob={made.blob} name={name}>내려받기</BlobDownload>
        </div>
      ),
      rows: [
        ['원본 용량', formatBytes(before)],
        ['결과 용량', `${formatBytes(after)}${change ? ` (${change}% ${after > before ? '증가' : '감소'})` : ''}`],
        ...(made.rows ?? []),
      ],
      note: made.note,
    };
  }

  return (
    <FormTool
      id={id}
      title={title}
      resultLabel="결과"
      initial={{ ...initial, file: '' }}
      fields={fields}
      manual={action}
      noCopy
      compute={compute}
      before={({ values, set }) => (
        <Picker
          source={source}
          chosen={values.file!}
          onOpen={(token) => set({ ...(source.current && defaults ? defaults(source.current) : {}), file: token })}
          overlay={values.file && source.current && overlay ? overlay({ values, set, source: source.current }) : null}
        />
      )}
    />
  );
}

function Picker({ source, chosen, onOpen, overlay }: { source: RefObject<Source | null>; chosen: string; onOpen: (token: string) => void; overlay: ReactNode }) {
  const [state, setState] = useState<'idle' | 'loading' | { error: string }>('idle');
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const turn = useRef(0);
  const live = useRef(true);

  const drop = () => {
    release(source.current);
    source.current = null;
  };
  // 초기화하거나 페이지를 떠나면 열린 이미지의 메모리를 돌려준다.
  useEffect(() => {
    if (chosen) return;
    turn.current++;
    drop();
    setState((now) => (typeof now === 'object' ? now : 'idle'));
    if (input.current) input.current.value = '';
  }, [chosen]);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      drop();
    };
  }, []);

  async function choose(file: File | undefined) {
    if (!file) return;
    const mine = ++turn.current;
    setState('loading');
    const opened = await openImage(file).catch((): Fail => ({ error: 'READ', message: '파일을 읽지 못했어요. 다시 골라 주세요.' }));
    // 그사이 다른 파일을 골랐으면 이 결과는 버린다.
    if (mine !== turn.current || !live.current) {
      if (!isFail(opened)) release(opened);
      return;
    }
    drop();
    if (isFail(opened)) {
      onOpen('');
      setState({ error: opened.message });
      return;
    }
    source.current = opened;
    setState('idle');
    onOpen(String(mine));
  }

  const opened = chosen ? source.current : null;
  const error = typeof state === 'object' ? state.error : '';
  return (
    <div className="field">
      <label
        className={over ? 'drop over' : 'drop'}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void choose(e.dataTransfer.files[0]); }}
      >
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-describedby={error ? 'file-error' : 'file-hint'}
          aria-invalid={!!error || undefined}
          onChange={(e) => {
            const file = e.target.files?.[0];
            void choose(file);
            e.target.value = '';
          }}
        />
        <strong>{state === 'loading' ? '여는 중이에요…' : opened ? '다른 이미지 고르기' : '이미지 고르기'}</strong>
        <span id="file-hint">JPEG, PNG, WebP · 15MB, 1,600만 화소까지. 서버로 보내지 않아요.</span>
      </label>
      {error && <FieldError id="file-error">{error}</FieldError>}
      {opened && (
        <div className="source">
          {overlay ?? <BlobImage blob={opened.file} alt="고른 원본 이미지" className="preview" />}
          <p className="hint">{opened.file.name} · {opened.width}×{opened.height} · {formatBytes(opened.file.size)}</p>
        </div>
      )}
    </div>
  );
}

export const drawWhole = (source: Source, width = source.width, height = source.height) => (context: CanvasRenderingContext2D) =>
  context.drawImage(source.image, 0, 0, width, height);
