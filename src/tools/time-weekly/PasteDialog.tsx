import { useEffect, useMemo, useRef } from 'react';
import { formatShort } from '../../lib/clock';
import { DAYS, type Day } from './calculate';
import { MAX_LINES, NAMES, parsePasted, type Pasted, type PastedLine } from './paste';

export interface PasteDraft {
  text: string;
  /** 요일이 없는 표를 채우기 시작할 요일 */
  from: number;
}
interface Props {
  draft: PasteDraft | null;
  /** 이미 근무를 적어 둔 요일 */
  used: readonly Day[];
  onText: (text: string) => void;
  onClose: () => void;
  onApply: (lines: PastedLine[]) => void;
}

const SAMPLE = '월\t09:00\t18:00\t60\n화\t09:00\t18:00\t60\n금\t22:00\t06:00\t30';

/** 붙여넣은 표를 줄마다 확인한 뒤 한 번에 근무표로 옮기는 창 */
export function PasteDialog({ draft, used, onText, onClose, onApply }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const open = draft !== null;
  useEffect(() => {
    if (!open || ref.current?.open) return;
    ref.current?.showModal();
    area.current?.focus();
  }, [open]);

  const text = draft?.text ?? '';
  const { lines, ordered } = useMemo<Pasted>(() => (text.trim() ? parsePasted(text, draft!.from) : { lines: [], ordered: false }), [text, draft?.from]);
  const good = lines.filter((l) => l.kind === 'shift');
  const bad = lines.filter((l) => l.kind === 'error');
  const assumed = good.filter((l) => l.assumed).length;
  const touched = new Set(lines.flatMap((l) => (l.kind === 'error' ? [] : [l.day])));
  const replaced = used.filter((day) => touched.has(day));
  const cut = text.replace(/\s+$/, '').split('\n').length > MAX_LINES;
  const summary = !text.trim() ? '' : `${good.length}일을 읽었어요.${bad.length ? ` ${bad.length}줄은 확인이 필요해요.` : ''}`;

  return (
    <dialog ref={ref} className="paste" aria-labelledby="paste-title" onClose={onClose}>
      <h2 id="paste-title">엑셀에서 붙여넣기</h2>
      <p className="hint" id="paste-hint">요일, 출근, 퇴근, 휴게(분) 칸을 복사해 넣으세요. 제목 줄이 있어도 되고, 요일 대신 날짜를 써도 돼요.</p>
      <textarea ref={area} rows={5} value={text} aria-label="붙여넣을 근무표" aria-describedby="paste-hint" placeholder={SAMPLE} spellCheck={false} autoCapitalize="off" onChange={(e) => onText(e.target.value)} />
      <p className="paste-summary" role="status">{summary}</p>
      {lines.length > 0 && (
        <ul className="paste-lines" aria-label="읽은 결과">
          {lines.map((l) => (
            <li key={l.line} data-kind={l.kind}>
              {l.kind === 'error' ? (
                <>
                  <b>{l.line}번째 줄</b>
                  <span className="raw">{l.source || '(빈 줄)'}</span>
                  <span className="field-error">{l.message}</span>
                </>
              ) : (
                <>
                  <b>{NAMES[l.day]}</b>
                  {l.kind === 'off' ? <span>근무 없음</span> : (
                    <>
                      <span>{l.shift.start}~{l.shift.nextDay && '다음 날 '}{l.shift.end}{l.shift.breakMinutes > 0 && <small> 휴게 {l.shift.breakMinutes}분</small>}</span>
                      <span className="worked">{formatShort(l.minutes)}</span>
                    </>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="paste-notes">
        {ordered && lines.length > 0 && <p>요일이 없어 {NAMES[DAYS[draft!.from]!]}요일부터 차례로 넣어요.</p>}
        {assumed > 0 && <p>퇴근이 출근보다 빠른 {assumed}줄은 다음 날 퇴근으로 봤어요.</p>}
        {replaced.length > 0 && <p>{replaced.map((d) => NAMES[d]).join('·')}요일에 적어 둔 근무는 붙여넣은 내용으로 바뀌어요.</p>}
        {cut && <p>앞의 {MAX_LINES}줄만 읽었어요. 한 주씩 넣어 주세요.</p>}
      </div>
      <div className="actions">
        <button type="button" className="btn" onClick={() => ref.current?.close()}>취소</button>
        <button type="button" className="btn primary" data-apply disabled={!good.length} onClick={() => { onApply(lines); ref.current?.close(); }}>
          {!good.length ? '반영하기' : bad.length ? `${bad.length}줄 빼고 ${good.length}일 반영` : `${good.length}일 반영하기`}
        </button>
      </div>
    </dialog>
  );
}
