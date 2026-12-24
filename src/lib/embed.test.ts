import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import catalog from '../data/catalog.json';
import { isSensitive } from './site';

test('서버의 퍼가기 제외 목록이 민감한 도구와 정확히 같다', () => {
  const line = /not path (.+)/.exec(readFileSync('server/Caddyfile', 'utf8'))![1]!;
  const blocked = line.trim().split(' ').map((path) => path.replace('*', ''));
  for (const tool of catalog) expect(blocked.some((path) => tool.path.startsWith(path)), tool.path).toBe(isSensitive(tool.id));
});
