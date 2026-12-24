import { isEmbedded } from './embed';
import { config, isSensitive } from './site';
import { getConsent } from './storage';

export type EventName = 'tool_view' | 'tool_complete' | 'result_copy' | 'related_click' | 'favorite_add';

/** 도구 ID·연결 대상·단계만 보낸다. 입력값을 받을 자리가 없도록 인자를 고정했다. */
export function track(event: EventName, tool: string, target?: string): void {
  if (!config.analytics || isEmbedded() || isSensitive(tool) || !getConsent()?.analytics) return;
  try {
    navigator.sendBeacon(config.analytics, JSON.stringify({ event, tool, target }));
  } catch {
    /* 측정 실패는 사용에 영향을 주지 않는다 */
  }
}
