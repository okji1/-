import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { group } from '../../lib/clock';
import { calculate } from './calculate';

type DiffResult = ReturnType<typeof calculate>;
const LONG = 5_000;

/** 긴 글은 Worker에서 비교해 화면이 멈추지 않게 한다. Worker를 못 쓰면 그 자리에서 계산한다. */
function inWorker(input: { before: string; after: string }): Promise<DiffResult> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    } catch {
      resolve(calculate(input));
      return;
    }
    const finish = (result: DiffResult) => {
      worker.terminate();
      resolve(result);
    };
    worker.onmessage = (event: MessageEvent<DiffResult>) => finish(event.data);
    worker.onerror = () => finish(calculate(input));
    worker.postMessage(input);
  });
}

function show(r: DiffResult): Outcome {
  if (isFail(r)) return failure(r);
  const text = r.edits.map(([kind, line]) => `${kind === '-' ? '-' : kind === '+' ? '+' : ' '} ${line}`).join('\n');
  return {
    status: 'ok',
    label: '달라진 줄',
    value: r.added + r.removed === 0 ? '똑같아요' : `−${group(r.removed)} / +${group(r.added)}`,
    rows: [['삭제된 줄', `${group(r.removed)}줄`], ['추가된 줄', `${group(r.added)}줄`]],
    copy: text,
    below: (
      <section className="panel diff" aria-label="줄별 비교">
        <h2>줄별 비교</h2>
        <ol>
          {r.edits.map(([kind, line], i) => (
            <li key={i} className={kind === '-' ? 'removed' : kind === '+' ? 'added' : undefined}>
              <span className="mark">{kind === '-' ? '−' : kind === '+' ? '+' : ''}</span>
              {kind !== ' ' && <span className="sr-only">{kind === '-' ? '삭제' : '추가'}</span>}
              <code>{line || ' '}</code>
            </li>
          ))}
        </ol>
      </section>
    ),
  };
}

function compute(v: Values): Outcome | Promise<Outcome> {
  const input = { before: v.before!, after: v.after! };
  return input.before.length + input.after.length > LONG ? inWorker(input).then(show) : show(calculate(input));
}

export default () => (
  <FormTool
    id="text-diff"
    title="비교할 두 글"
    resultLabel="달라진 줄"
    fields={[
      { name: 'before', label: '이전 글', type: 'textarea' },
      { name: 'after', label: '바뀐 글', type: 'textarea', hint: '한쪽에 1,000줄까지 줄 단위로 비교해요.' },
    ]}
    example={{ before: '사과\na\n포도', after: '사과\nb\n포도' }}
    compute={compute}
  />
);
