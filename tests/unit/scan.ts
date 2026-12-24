import jsQR from 'jsqr';
import { qrMatrix } from '../../src/lib/qr';

/** 만든 QR을 이미지로 그려 다시 읽는다. */
export async function scan(text: string): Promise<string | undefined> {
  const matrix = await qrMatrix(text);
  const scale = 4;
  const size = matrix.length * scale;
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const shade = matrix[Math.floor(y / scale)]![Math.floor(x / scale)] ? 0 : 255;
      pixels.set([shade, shade, shade, 255], i);
    }
  const read = (jsQR as unknown as { default?: typeof jsQR }).default ?? jsQR;
  return read(pixels, size, size)?.data;
}
