import { describe, expect, it } from 'vitest';
import { fail } from '../../lib/fail';
import { fit, readTarget, type Encode } from './fit';

/** 픽셀 수와 품질에 따라 커지는 가짜 압축기. 작은 파일도 머리말 600바이트는 든다. */
function fake(perPixel: number) {
  const calls: [number, number, number][] = [];
  const encode: Encode<{ size: number }> = async (w, h, q) => {
    calls.push([w, h, q]);
    return { size: Math.round(600 + w * h * perPixel * (0.15 + (q / 100) ** 3)) };
  };
  return { encode, calls };
}
const photo = { width: 4000, height: 3000 };

describe('목표 용량 읽기', () => {
  it('KB는 1,000바이트, MB는 1,000,000바이트', () => {
    expect(readTarget({ target: '100', unit: 'KB' })).toEqual({ bytes: 100_000, label: '100KB' });
    expect(readTarget({ target: '1.5', unit: 'MB' })).toEqual({ bytes: 1_500_000, label: '1.5MB' });
  });
  it('비었거나 범위를 벗어나면 칸을 가리킨다', () => {
    for (const [target, unit] of [['', 'KB'], ['4', 'KB'], ['0', 'MB'], ['16', 'MB'], ['-1', 'KB'], ['백', 'KB']] as const)
      expect(readTarget({ target, unit }), target).toMatchObject({ field: 'target' });
  });
});

describe('목표 용량에 맞추기', () => {
  it('품질만으로 되면 크기를 지키고, 목표를 지키는 가장 높은 품질을 고른다', async () => {
    const { encode } = fake(0.3);
    const r = await fit({ ...photo, bytes: 2_000_000, shrink: true }, encode);
    if ('error' in r) throw new Error(r.message);
    expect(r).toMatchObject({ width: 4000, height: 3000, met: true });
    expect(r.made.size).toBeLessThanOrEqual(2_000_000);
    expect((await encode(4000, 3000, r.quality + 1) as { size: number }).size).toBeGreaterThan(2_000_000);
  });
  it('넉넉하면 품질 92까지만 올린다', async () => expect(await fit({ ...photo, bytes: 15_000_000, shrink: true }, fake(0.3).encode)).toMatchObject({ quality: 92, met: true }));
  it('부족하면 비율을 지키며 줄이고, 목표에 가깝게 맞춘다', async () => {
    for (const bytes of [5000, 20_000, 100_000, 500_000]) {
      const { encode, calls } = fake(0.3);
      const r = await fit({ ...photo, bytes, shrink: true }, encode);
      if ('error' in r) throw new Error(r.message);
      expect(r.met).toBe(true);
      expect(r.made.size).toBeLessThanOrEqual(bytes);
      expect(r.made.size).toBeGreaterThan(bytes * 0.8);
      expect(r.quality).toBeGreaterThanOrEqual(75);
      expect(r.width / r.height).toBeCloseTo(4 / 3, 1);
      expect(calls.length).toBeLessThan(14);
    }
  });
  it('크기를 지키라고 하면 품질만 낮추고, 그래도 안 되면 못 맞췄다고 한다', async () => {
    const low = await fit({ ...photo, bytes: 800_000, shrink: false }, fake(0.3).encode);
    expect(low).toMatchObject({ width: 4000, height: 3000, met: true });
    expect((low as { quality: number }).quality).toBeLessThan(60);
    expect(await fit({ ...photo, bytes: 100_000, shrink: false }, fake(0.3).encode)).toMatchObject({ width: 4000, quality: 1, met: false });
  });
  it('압축에 실패하면 그 이유를 그대로 돌려준다', async () => {
    const reason = fail('MEMORY', '메모리 부족');
    expect(await fit({ ...photo, bytes: 100_000, shrink: true }, async () => reason)).toBe(reason);
  });
});
