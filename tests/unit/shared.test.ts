import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import catalog from '../../src/data/catalog.json';
import { released } from '../../src/data/manifest';
import { decimalHours, formatShort, tidyClock, tidyDuration } from '../../src/lib/clock';
import { search } from '../../src/lib/search';

describe('시간 표기', () => {
  it('소수 시간은 둘째 자리에서 사사오입하고 뒤의 0을 뗀다', () => {
    expect([2370, 480, 20, 1, 0, 50, 59999].map(decimalHours)).toEqual(['39.5', '8', '0.33', '0.02', '0', '0.83', '999.98']);
  });
  it('입력 보정은 모호한 값을 건드리지 않는다', () => {
    expect(['900', '0900', '9', '9:00', '2460', 'abc'].map(tidyClock)).toEqual(['09:00', '09:00', '09:00', '09:00', '24:60', 'abc']);
    expect(['130', '045', '10030', '45', '1:30'].map(tidyDuration)).toEqual(['1:30', '0:45', '100:30', '45', '1:30']);
    expect(formatShort(450)).toBe('7시간 30분');
  });
});

describe('검색', () => {
  it('완전 일치 → 접두 → 부분, 동점은 목록 순', () => {
    expect(search(catalog, '출퇴근')[0]!.id).toBe('time-weekly');
    expect(search(catalog, 'd - DAY')[0]!.id).toBe('time-dday');
    expect(search(catalog, 'ＪＰＧ').map((t) => t.id)).toEqual(['image-compress', 'image-convert']);
    expect(search(catalog, '디코딩').map((t) => t.id)).toEqual(['dev-url', 'dev-base64']);
    expect(search(catalog, '계산기')).toHaveLength(8);
    expect(search(catalog, ' - ')).toEqual([]);
  });
});

describe('공개 목록', () => {
  const panels = readFileSync('src/components/ToolPanel.astro', 'utf8');
  it.each(catalog.map((t) => t.id))('%s: manifest와 화면 연결이 일치한다', (id) => {
    expect(panels.includes(`id === '${id}'`)).toBe(released.includes(id));
  });
});

describe('저장소', () => {
  const store = new Map<string, string>();
  let blocked = false;
  beforeEach(() => {
    store.clear();
    blocked = false;
    vi.resetModules();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => {
        if (blocked) throw new Error('blocked');
        return store.get(k) ?? null;
      },
      setItem: (k: string, v: string) => {
        if (blocked) throw new Error('blocked');
        store.set(k, v);
      },
      removeItem: (k: string) => store.delete(k),
    });
  });
  const load = () => import('../../src/lib/storage');

  it('최근 기록은 최신순, 중복 없이 6개', async () => {
    const s = await load();
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'c']) s.addRecent(id);
    expect(JSON.parse(store.get('iw:v1:recent')!)).toEqual(['c', 'g', 'f', 'e', 'd', 'b']);
  });
  it('저장이 막히면 메모리로 이어 간다', async () => {
    blocked = true;
    const s = await load();
    expect(s.toggleFavorite('a')).toBe(true);
    expect(s.getFavorites()).toEqual(['a']);
    expect(s.sessionOnly()).toBe(true);
  });
  it('손상된 값은 덮어쓰지 않고, 전체 삭제하면 다시 저장된다', async () => {
    store.set('iw:v1:favorites', '{oops');
    const s = await load();
    s.toggleFavorite('a');
    expect(store.get('iw:v1:favorites')).toBe('{oops');
    s.clearAll();
    s.toggleFavorite('b');
    expect(store.get('iw:v1:favorites')).toBe('["b"]');
  });
});
