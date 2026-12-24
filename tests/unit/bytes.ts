/** 검사용 이미지 조각. 실제 디코딩 없이 헤더만 유효하다. */
const u32 = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const text = (s: string) => [...s].map((c) => c.charCodeAt(0));

export const pngChunk = (type: string, data: number[] = []) => [...u32(data.length), ...text(type), ...data, 0, 0, 0, 0];
export const png = (width: number, height: number, extra: number[] = []) =>
  Uint8Array.from([0x89, ...text('PNG\r\n\x1a\n'), ...pngChunk('IHDR', [...u32(width), ...u32(height), 8, 6, 0, 0, 0]), ...extra, ...pngChunk('IDAT'), ...pngChunk('IEND')]);

/** 방향과 GPS 태그를 담은 EXIF APP1 조각. */
export function exif(orientation: number, gps = true): number[] {
  const entry = (tag: number, type: number, value: number[]) => [tag >> 8, tag & 255, 0, type, 0, 0, 0, 1, ...value];
  const entries = [entry(0x0112, 3, [0, orientation, 0, 0]), ...(gps ? [entry(0x8825, 4, [0, 0, 0, 38])] : [])];
  const tiff = [...text('MM'), 0, 42, 0, 0, 0, 8, 0, entries.length, ...entries.flat(), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const body = [...text('Exif\0\0'), ...tiff];
  return [0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
}
export const jpeg = (width: number, height: number, app: number[] = []) =>
  Uint8Array.from([0xff, 0xd8, ...app, 0xff, 0xc0, 0, 11, 8, height >> 8, height & 255, width >> 8, width & 255, 1, 1, 0x11, 0, 0xff, 0xd9]);
export function webp(type: string, body: number[]): Uint8Array {
  const chunk = [...text(type), body.length, 0, 0, 0, ...body, ...(body.length % 2 ? [0] : [])];
  return Uint8Array.from([...text('RIFF'), chunk.length + 4, 0, 0, 0, ...text('WEBP'), ...chunk]);
}
