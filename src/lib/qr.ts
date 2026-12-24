import { fail, type Fail } from './fail';
import { byteLength } from './text';

export const MAX_QR_BYTES = 1000;
export const QUIET_ZONE = 4;
const TARGET = 1024;

export function checkCapacity(text: string, field: string): Fail | null {
  const bytes = byteLength(text);
  return bytes > MAX_QR_BYTES ? fail('CAPACITY', `QR에는 ${MAX_QR_BYTES.toLocaleString('ko-KR')}바이트까지 담을 수 있어요. 지금 ${bytes.toLocaleString('ko-KR')}바이트예요.`, field) : null;
}

/** 오류정정 M, 여백 4모듈인 흑백 행렬. 라이브러리는 처음 만들 때 불러온다. */
export async function qrMatrix(text: string): Promise<boolean[][]> {
  const { encode } = await import('uqr');
  return encode(text, { ecc: 'M', border: QUIET_ZONE, boostEcc: false }).data;
}

/** 모듈이 흐려지지 않도록 정수 배율만 쓴다. */
export const qrScale = (size: number) => Math.max(4, Math.floor(TARGET / size));

export async function qrPng(text: string): Promise<{ blob: Blob; size: number }> {
  const matrix = await qrMatrix(text);
  const scale = qrScale(matrix.length);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = matrix.length * scale;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#000';
  matrix.forEach((row, y) => row.forEach((dark, x) => dark && context.fillRect(x * scale, y * scale, scale, scale)));
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG를 만들지 못했습니다');
  return { blob, size: canvas.width };
}
