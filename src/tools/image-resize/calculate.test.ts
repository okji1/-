import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (width: number, height: number, side: string, size: string) => calculate({ width, height, side, size });
it('800×600을 폭 400으로 바꾸면 400×300', () => {
  expect(run(800, 600, 'width', '400')).toEqual({ width: 400, height: 300 });
  expect(run(800, 600, 'height', '300')).toEqual({ width: 400, height: 300 });
});
it('반대 변은 최소 1px, 출력도 상한을 지킨다', () => {
  expect(run(8000, 10, 'width', '10')).toEqual({ width: 10, height: 1 });
  expect(run(100, 100, 'width', '8192')).toMatchObject({ error: 'PIXELS' });
  expect(run(10, 1000, 'width', '100')).toMatchObject({ error: 'SIDE' });
  expect(run(10, 10, 'width', '0')).toMatchObject({ error: 'RANGE' });
});
