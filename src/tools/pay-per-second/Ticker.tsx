import { useEffect, useState } from 'react';
import { duration } from './calculate';

const money = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 시작을 누른 뒤 번 돈을 실시간으로 보여 준다. 흐른 시각으로 계산해 다른 탭에 다녀와도 어긋나지 않는다. */
export function Ticker({ perSecond, terms }: { perSecond: number; terms: string }) {
  const [before, setBefore] = useState(0);
  const [since, setSince] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (since === null) return;
    const tick = () => setNow(Date.now());
    // 움직임을 줄인 기기에서는 1초에 한 번만 바꾼다.
    const timer = setInterval(tick, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1000 : 100);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [since]);

  const running = since !== null;
  const elapsed = (before + (running ? Math.max(0, now - since) : 0)) / 1000;
  const earned = `${money.format(elapsed * perSecond)}원`;

  function toggle() {
    const at = Date.now();
    if (running) {
      setBefore(before + at - since);
      setSince(null);
    } else {
      setNow(at);
      setSince(at);
    }
  }
  function restart() {
    setBefore(0);
    setSince(null);
  }

  return (
    <div className="ticker" data-running={running || undefined}>
      <div role="timer" aria-label="지금까지 번 돈">
        <p>지금까지 번 돈</p>
        <strong data-testid="earned">{earned}</strong>
        <p>{running || elapsed ? `${duration(elapsed)} 동안` : '시작을 누르면 올라가요'}</p>
      </div>
      <div className="ticker-actions">
        <button type="button" className="btn primary" onClick={toggle}>{running ? '멈춤' : before ? '이어서' : '시작'}</button>
        {(running || before > 0) && <button type="button" className="btn" onClick={restart}>처음부터</button>}
      </div>
      <p className="ticker-terms">{terms}</p>
      <p className="sr-only" role="status">{!running && before > 0 ? `멈췄어요. ${duration(elapsed)} 동안 ${earned}` : ''}</p>
    </div>
  );
}
