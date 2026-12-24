/** 이미지 헤더만 읽는다. 디코딩하기 전에 형식과 크기를 확인하고, 내보낸 PNG에 남은 정보가 없는지 검사한다. */
import { fail, isFail, type Fail } from './fail';

export type Mime = 'image/jpeg' | 'image/png' | 'image/webp';
export interface ImageInfo {
  mime: Mime;
  width: number;
  height: number;
  /** EXIF 방향 1~8 */
  orientation: number;
  gps: boolean;
}

export const MAX_FILE = 15 * 1024 * 1024;
export const MAX_PIXELS = 16_000_000;
export const MAX_SIDE = 8192;

const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const ascii = (b: Uint8Array, at: number, length: number) => String.fromCharCode(...b.subarray(at, at + length));

export function sniff(b: Uint8Array): Mime | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && ascii(b, 1, 7) === 'PNG\r\n\x1a\n') return 'image/png';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'image/webp';
  return null;
}

/** 출력 크기도 입력과 같은 상한을 지킨다. */
export function checkSize(width: number, height: number, field?: string): Fail | null {
  if (width < 1 || height < 1) return fail('SIZE', '가로와 세로는 1px 이상이어야 해요.', field);
  if (width > MAX_SIDE || height > MAX_SIDE) return fail('SIDE', '한 변이 8,192px를 넘을 수 없어요. 더 작은 크기를 골라 주세요.', field);
  if (width * height > MAX_PIXELS) return fail('PIXELS', '전체 1,600만 화소를 넘을 수 없어요. 더 작은 크기를 골라 주세요.', field);
  return null;
}

function readTiff(b: Uint8Array): { orientation: number; gps: boolean } {
  const found = { orientation: 1, gps: false };
  if (b.length < 14) return found;
  const little = ascii(b, 0, 2) === 'II';
  if (!little && ascii(b, 0, 2) !== 'MM') return found;
  const data = view(b);
  const start = data.getUint32(4, little);
  if (start + 2 > b.length) return found;
  const count = data.getUint16(start, little);
  for (let i = 0; i < count; i++) {
    const at = start + 2 + i * 12;
    if (at + 12 > b.length) break;
    const tag = data.getUint16(at, little);
    if (tag === 0x0112) {
      const value = data.getUint16(at + 8, little);
      if (value >= 1 && value <= 8) found.orientation = value;
    }
    if (tag === 0x8825) found.gps = true;
  }
  return found;
}

const broken = () => fail('BROKEN', '이미지 파일이 손상됐거나 끝까지 받아지지 않았어요. 다른 파일을 골라 주세요.');
const animated = () => fail('ANIMATED', '움직이는 이미지는 지원하지 않아요. 정지 이미지를 골라 주세요.');

function readJpeg(b: Uint8Array): Omit<ImageInfo, 'mime'> | Fail {
  const data = view(b);
  let extra = { orientation: 1, gps: false };
  let at = 2;
  while (at + 4 <= b.length) {
    if (b[at] !== 0xff) return broken();
    const marker = b[at + 1]!;
    if (marker === 0xff) { at++; continue; }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) { at += 2; continue; }
    if (marker === 0xd9 || marker === 0xda) return broken();
    const length = data.getUint16(at + 2);
    if (length < 2 || at + 2 + length > b.length) return broken();
    if (marker === 0xe1 && ascii(b, at + 4, 6) === 'Exif\0\0') extra = readTiff(b.subarray(at + 10, at + 2 + length));
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (length < 7) return broken();
      return { height: data.getUint16(at + 5), width: data.getUint16(at + 7), ...extra };
    }
    at += 2 + length;
  }
  return broken();
}

function* pngChunks(b: Uint8Array): Generator<{ type: string; data: Uint8Array }> {
  const data = view(b);
  let at = 8;
  while (at + 12 <= b.length) {
    const length = data.getUint32(at);
    if (at + 12 + length > b.length) return;
    yield { type: ascii(b, at + 4, 4), data: b.subarray(at + 8, at + 8 + length) };
    at += 12 + length;
  }
}

function readPng(b: Uint8Array): Omit<ImageInfo, 'mime'> | Fail {
  let size: { width: number; height: number } | null = null;
  let extra = { orientation: 1, gps: false };
  let ended = false;
  for (const { type, data } of pngChunks(b)) {
    if (type === 'IEND') ended = true;
    if (type === 'IHDR' && data.length >= 13) size = { width: view(data).getUint32(0), height: view(data).getUint32(4) };
    if (type === 'acTL') return animated();
    if (type === 'eXIf') extra = readTiff(data);
  }
  // 끝 표시가 없으면 받다가 끊긴 파일이다. 브라우저는 이런 파일도 일부만 그려 버린다.
  return size && ended ? { ...size, ...extra } : broken();
}

function readWebp(b: Uint8Array): Omit<ImageInfo, 'mime'> | Fail {
  const data = view(b);
  let size: { width: number; height: number } | null = null;
  let extra = { orientation: 1, gps: false };
  let at = 12;
  while (at + 8 <= b.length) {
    const type = ascii(b, at, 4);
    const length = data.getUint32(at + 4, true);
    const body = at + 8;
    if (body + Math.min(length, 10) > b.length) break;
    if (type === 'VP8X' && length >= 10) {
      if (b[body]! & 0x02) return animated();
      size = { width: (data.getUint32(body + 4, true) & 0xffffff) + 1, height: (b[body + 7]! | (b[body + 8]! << 8) | (b[body + 9]! << 16)) + 1 };
    } else if (type === 'VP8L' && length >= 5 && b[body] === 0x2f) {
      const bits = data.getUint32(body + 1, true);
      size ??= { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    } else if (type === 'VP8 ' && length >= 10) {
      size ??= { width: data.getUint16(body + 6, true) & 0x3fff, height: data.getUint16(body + 8, true) & 0x3fff };
    } else if (type === 'EXIF') {
      const exif = b.subarray(body, body + length);
      extra = readTiff(ascii(exif, 0, 6) === 'Exif\0\0' ? exif.subarray(6) : exif);
    }
    at = body + length + (length % 2);
  }
  return size ? { ...size, ...extra } : broken();
}

export const tooBig = () => fail('FILE_SIZE', '15MB까지 열 수 있어요. 더 작은 파일을 골라 주세요.');

export function inspect(b: Uint8Array): ImageInfo | Fail {
  if (b.length > MAX_FILE) return tooBig();
  const mime = sniff(b);
  if (!mime) return fail('TYPE', 'JPEG, PNG, WebP 이미지만 열 수 있어요. HEIC나 GIF라면 먼저 JPEG로 저장해 주세요.');
  const info = mime === 'image/jpeg' ? readJpeg(b) : mime === 'image/png' ? readPng(b) : readWebp(b);
  if (isFail(info)) return info;
  const over = checkSize(info.width, info.height);
  if (over) return fail(over.error, '한 변 8,192px, 전체 1,600만 화소까지 열 수 있어요. 더 작은 사진을 골라 주세요.');
  return { mime, ...info };
}

/** 색 재현에만 필요한 조각. 이 밖의 조각이 있으면 정보가 남은 것으로 본다. */
const PLAIN = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'pHYs', 'cICP']);

export function pngLeftovers(b: Uint8Array): string[] | null {
  if (sniff(b) !== 'image/png') return null;
  const types = [...pngChunks(b)].map((chunk) => chunk.type);
  if (types[0] !== 'IHDR' || types.at(-1) !== 'IEND') return null;
  return [...new Set(types.filter((type) => !PLAIN.has(type)))];
}
