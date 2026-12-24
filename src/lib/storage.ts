/** 즐겨찾기·최근 기록·테마만 저장한다. 입력값과 결과는 절대 다루지 않는다. */
export type Theme = 'system' | 'light' | 'dark';
export interface Consent {
  analytics: boolean;
  ads: boolean;
}

export const KEYS = {
  favorites: 'iw:v1:favorites',
  recent: 'iw:v1:recent',
  theme: 'iw:v1:theme',
  consent: 'iw:v1:consent',
} as const;
type Name = keyof typeof KEYS;

const memory: Partial<Record<Name, unknown>> = {};
const inMemory = new Set<Name>();
const listeners = new Set<() => void>();

const isIds = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isTheme = (v: unknown): v is Theme => v === 'system' || v === 'light' || v === 'dark';
const isConsent = (v: unknown): v is Consent =>
  typeof v === 'object' && v !== null && typeof (v as Consent).analytics === 'boolean' && typeof (v as Consent).ads === 'boolean';

function read<T>(name: Name, valid: (v: unknown) => v is T, fallback: T): T {
  if (!inMemory.has(name)) {
    try {
      const raw = localStorage.getItem(KEYS[name]);
      if (raw === null) return fallback;
      // 테마는 따옴표 없는 문자열로 저장한다.
      const value: unknown = name === 'theme' ? raw : JSON.parse(raw);
      if (valid(value)) return value;
    } catch {
      /* 접근 차단 또는 손상 */
    }
    inMemory.add(name);
  }
  const kept = memory[name];
  return valid(kept) ? kept : fallback;
}

function write(name: Name, value: unknown): void {
  memory[name] = value;
  if (!inMemory.has(name)) {
    try {
      localStorage.setItem(KEYS[name], name === 'theme' ? String(value) : JSON.stringify(value));
    } catch {
      inMemory.add(name);
    }
  }
  listeners.forEach((fn) => fn());
}

/** 저장이 막혔거나 손상되어 이번 방문에만 기억하는 상태인지. */
export const sessionOnly = () => inMemory.size > 0;

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const getFavorites = () => [...new Set(read('favorites', isIds, []))];
export function toggleFavorite(id: string): boolean {
  const ids = getFavorites();
  const added = !ids.includes(id);
  write('favorites', added ? [...ids, id] : ids.filter((x) => x !== id));
  return added;
}

export const RECENT_MAX = 6;
export const getRecent = () => [...new Set(read('recent', isIds, []))].slice(0, RECENT_MAX);
export const addRecent = (id: string) => write('recent', [id, ...getRecent().filter((x) => x !== id)].slice(0, RECENT_MAX));
export const clearRecent = () => write('recent', []);

export const getTheme = () => read('theme', isTheme, 'system' as Theme);
export const setTheme = (theme: Theme) => write('theme', theme);

export const getConsent = () => read<Consent | null>('consent', (v): v is Consent | null => v === null || isConsent(v), null);
export const setConsent = (consent: Consent) => write('consent', consent);

/** 이 사이트가 남긴 값을 모두 지우고, 손상 때문에 멈춘 저장도 다시 시작한다. */
export function clearAll(): void {
  for (const name of Object.keys(KEYS) as Name[]) {
    delete memory[name];
    inMemory.delete(name);
    try {
      localStorage.removeItem(KEYS[name]);
    } catch {
      inMemory.add(name);
    }
  }
  listeners.forEach((fn) => fn());
}
