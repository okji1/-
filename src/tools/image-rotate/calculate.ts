export type Matrix = [number, number, number, number, number, number];

/** 시계방향으로 돌린 뒤 좌우를 뒤집는 변환. canvas setTransform에 그대로 넣는다. */
export function calculate(v: { width: number; height: number; turns: number; flip: boolean }): { width: number; height: number; matrix: Matrix } {
  const { width: w, height: h } = v;
  const turns = ((v.turns % 4) + 4) % 4;
  const matrix = ([[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, h, 0], [-1, 0, 0, -1, w, h], [0, -1, 1, 0, 0, w]] as Matrix[])[turns]!;
  const [width, height] = turns % 2 ? [h, w] : [w, h];
  const [a, b, c, d, e, f] = matrix;
  return { width, height, matrix: v.flip ? [0 - a, b, 0 - c, d, width - e, f] : matrix };
}
