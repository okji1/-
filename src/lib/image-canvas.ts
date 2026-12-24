/** 브라우저에서만 쓰는 이미지 디코딩과 내보내기. 파일은 기기 밖으로 나가지 않는다. */
import { fail, isFail, type Fail } from './fail';
import { inspect, MAX_FILE, sniff, tooBig, type ImageInfo, type Mime } from './image-file';

export interface Source {
  file: File;
  info: ImageInfo;
  /** EXIF 방향을 한 번 반영한 그림과 크기 */
  image: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
}

export function release(source: Source | null): void {
  if (source && 'close' in source.image) source.image.close();
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // 옵션을 모르는 브라우저는 <img>가 방향을 한 번 반영해 준다.
    const src = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    } finally {
      URL.revokeObjectURL(src);
    }
  }
}

export async function openImage(file: File): Promise<Source | Fail> {
  if (file.size > MAX_FILE) return tooBig();
  const info = inspect(new Uint8Array(await file.arrayBuffer()));
  if (isFail(info)) return info;
  try {
    const image = await decode(file);
    const [width, height] = 'naturalWidth' in image ? [image.naturalWidth, image.naturalHeight] : [image.width, image.height];
    return { file, info, image, width, height };
  } catch {
    return fail('DECODE', '이 브라우저에서 이미지를 열지 못했어요. 파일이 손상됐는지 확인하거나 다른 파일을 골라 주세요.');
  }
}

export interface Drawing {
  width: number;
  height: number;
  mime: Mime;
  quality?: number;
  draw: (context: CanvasRenderingContext2D) => void;
}

/** 그려서 내보내고, 실제로 만들어진 파일 형식까지 확인한다. */
export async function exportImage({ width, height, mime, quality, draw }: Drawing): Promise<{ blob: Blob; bytes: Uint8Array } | Fail> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const context = canvas.getContext('2d');
    if (!context) return fail('MEMORY', '기기 메모리가 부족해요. 더 작은 사진으로 시도해 주세요.');
    if (mime === 'image/jpeg') {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
    }
    context.imageSmoothingQuality = 'high';
    draw(context);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
    if (!blob) return fail('MEMORY', '이미지를 만들지 못했어요. 더 작은 사진으로 시도해 주세요.');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (sniff(bytes) !== mime) return fail('UNSUPPORTED', '이 브라우저는 고른 형식으로 저장할 수 없어요. 다른 형식을 고르거나 다른 브라우저를 이용해 주세요.', 'format');
    return { blob, bytes };
  } finally {
    // 큰 캔버스의 메모리를 바로 돌려준다.
    canvas.width = canvas.height = 0;
  }
}

export function formatBytes(size: number): string {
  if (size < 1024) return `${size}B`;
  return size < 1024 * 1024 ? `${(size / 1024).toFixed(1)}KB` : `${(size / 1024 / 1024).toFixed(2)}MB`;
}
