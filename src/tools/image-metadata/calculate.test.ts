import { expect, it } from 'vitest';
import { calculate } from './calculate';
import { inspect } from '../../lib/image-file';
import { exif, jpeg, png, pngChunk, webp } from '../../../tests/unit/bytes';
it('GPS가 든 JPEG를 알아보고, 깨끗한 PNG만 통과시킨다', () => {
  expect(inspect(jpeg(640, 480, exif(6)))).toEqual({ mime: 'image/jpeg', width: 640, height: 480, orientation: 6, gps: true });
  expect(calculate(png(1, 1, pngChunk('sRGB', [0])))).toEqual({ clean: true });
});
it('메타데이터 조각이 남으면 저장을 막는다', () => {
  for (const type of ['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME', 'prVt']) expect(calculate(png(1, 1, pngChunk(type, [1])))).toMatchObject({ error: 'LEFTOVER' });
  expect(calculate(jpeg(1, 1))).toMatchObject({ error: 'NOT_PNG' });
  expect(calculate(png(1, 1).slice(0, -4))).toMatchObject({ error: 'NOT_PNG' });
});
it('디코딩 전에 형식, 움직임, 크기를 거른다', () => {
  expect(inspect(Uint8Array.from([0x47, 0x49, 0x46, 0x38]))).toMatchObject({ error: 'TYPE' });
  expect(inspect(png(10, 10, pngChunk('acTL', [0, 0, 0, 2, 0, 0, 0, 0])))).toMatchObject({ error: 'ANIMATED' });
  expect(inspect(webp('VP8X', [2, 0, 0, 0, 9, 0, 0, 9, 0, 0]))).toMatchObject({ error: 'ANIMATED' });
  expect(inspect(webp('VP8X', [0, 0, 0, 0, 0x1f, 3, 0, 0x57, 2, 0]))).toMatchObject({ width: 800, height: 600 });
  expect(inspect(webp('VP8L', [0x2f, 0x1f, 0xc3, 0x95, 0]))).toMatchObject({ width: 800, height: 600 });
  expect(inspect(webp('VP8 ', [0, 0, 0, 0x9d, 1, 0x2a, 0x20, 3, 0x58, 2]))).toMatchObject({ width: 800, height: 600 });
  expect(inspect(png(8193, 1))).toMatchObject({ error: 'SIDE' });
  expect(inspect(png(4001, 4000))).toMatchObject({ error: 'PIXELS' });
  expect(inspect(png(4000, 4000))).toMatchObject({ width: 4000 });
  expect(inspect(jpeg(10, 10).slice(0, 8))).toMatchObject({ error: 'BROKEN' });
  expect(inspect(png(10, 10).slice(0, 40))).toMatchObject({ error: 'BROKEN' });
  expect(inspect(new Uint8Array(15 * 1024 * 1024 + 1))).toMatchObject({ error: 'FILE_SIZE' });
});
