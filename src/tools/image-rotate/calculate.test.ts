import { expect, it } from 'vitest';
import { calculate } from './calculate';
import type { Matrix } from './calculate';
const move = ([a, b, c, d, e, f]: Matrix, x: number, y: number) => [a * x + c * y + e, b * x + d * y + f];
it('640×480을 90도 돌리면 480×640', () => expect(calculate({ width: 640, height: 480, turns: 1, flip: false })).toMatchObject({ width: 480, height: 640 }));
it('시계방향이다: 왼쪽 위가 오른쪽 위로 간다', () => {
  expect(move(calculate({ width: 640, height: 480, turns: 1, flip: false }).matrix, 0, 0)).toEqual([480, 0]);
  expect(move(calculate({ width: 640, height: 480, turns: 1, flip: true }).matrix, 0, 0)).toEqual([0, 0]);
});
it('네 번 돌리면 원래대로', () => {
  let point = [10, 20];
  let size = { width: 640, height: 480 };
  for (let i = 0; i < 4; i++) {
    const r = calculate({ ...size, turns: 1, flip: false });
    point = move(r.matrix, point[0]!, point[1]!);
    size = r;
  }
  expect(point).toEqual([10, 20]);
  expect(calculate({ width: 640, height: 480, turns: 4, flip: false }).matrix).toEqual([1, 0, 0, 1, 0, 0]);
});
