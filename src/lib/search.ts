export interface SearchItem {
  id: string;
  name: string;
  path: string;
  aliases: readonly string[];
  /** 결과 옆에 보여 줄 분류 이름. 검색 대상은 아니다. */
  group?: string;
}

export const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[\s-]+/g, '');

/** 완전 일치 → 접두 → 부분 순. 같은 순위는 목록 순서를 지킨다. */
export function search<T extends SearchItem>(items: readonly T[], query: string, limit = 8): T[] {
  const q = normalize(query);
  if (!q) return [];
  const ranks: T[][] = [[], [], []];
  for (const item of items) {
    const words = [item.name, ...item.aliases].map(normalize);
    const rank = words.includes(q) ? 0 : words.some((w) => w.startsWith(q)) ? 1 : words.some((w) => w.includes(q)) ? 2 : -1;
    if (rank >= 0) ranks[rank]!.push(item);
  }
  return ranks.flat().slice(0, limit);
}
