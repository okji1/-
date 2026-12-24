import { useEffect, useId, useRef, useState } from 'react';
import { search, type SearchItem } from '../lib/search';
import { url } from '../lib/site';
import { useHydrated } from './ui';

export default function Search({ items, onDialog = false }: { items: SearchItem[]; onDialog?: boolean }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const ready = useHydrated();
  const uid = useId();
  // 준비되기 전에 검색 창을 열었다면, 준비된 순간 초점을 준다.
  useEffect(() => {
    if (ready && onDialog && input.current?.closest('dialog')?.open) input.current.focus();
  }, [ready, onDialog]);
  const typed = query.trim() !== '';
  const found = search(items, query);
  const show = open && typed;

  // Safari는 버튼과 링크를 눌러도 초점을 주지 않아, 누르는 사이 목록이 닫히지 않게 막는다.
  const keepOpen = (e: React.MouseEvent) => e.preventDefault();

  function onKeyDown(e: React.KeyboardEvent) {
    // 한글 조합을 끝내는 Enter는 선택으로 보지 않는다.
    if (e.nativeEvent.isComposing || e.key === 'Process') return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!found.length) return;
      e.preventDefault();
      setOpen(true);
      setActive((i) => (show ? (i + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (show) document.getElementById(`${uid}-${active}`)?.click();
    } else if (e.key === 'Escape' && show) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      if (onDialog) input.current?.closest('dialog')?.close();
      else input.current?.focus();
    }
  }

  return (
    <div className="search" role="search" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-label="도구 검색"
        aria-expanded={show && found.length > 0}
        aria-controls={`${uid}-list`}
        aria-autocomplete="list"
        aria-activedescendant={show && found.length ? `${uid}-${active}` : undefined}
        placeholder="시간 합산, 퇴근시간, 글자수…"
        autoComplete="off"
        enterKeyHint="search"
        value={query}
        disabled={!ready}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></svg>
      <ul id={`${uid}-list`} onMouseDown={keepOpen} role="listbox" aria-label="검색 결과" hidden={!show || !found.length}>
        {found.map((item, i) => (
          <li key={item.id} role="presentation">
            <a
              id={`${uid}-${i}`}
              role="option"
              aria-selected={i === active}
              tabIndex={-1}
              href={url(item.path)}
              // 멈춰 있는 마우스 아래에 목록이 떠도 선택이 바뀌지 않게, 실제로 움직였을 때만 따라간다.
              onMouseMove={(e) => (e.movementX || e.movementY) && setActive(i)}
            >
              <span>{item.name}</span>
              {item.group && <small>{item.group}</small>}
            </a>
          </li>
        ))}
      </ul>
      {show && !found.length && (
        <div className="no-match" role="status" onMouseDown={keepOpen}>
          <p>맞는 도구를 찾지 못했어요.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setQuery('');
              input.current?.focus();
            }}
          >
            검색어 지우기
          </button>
          <a className="btn" href={url('/tools/')}>전체 보기</a>
        </div>
      )}
    </div>
  );
}
