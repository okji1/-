import { fail, isFail, type Fail } from '../../lib/fail';
import type { Mime } from '../../lib/image-file';
import { readNumber } from '../../lib/number';

const FORMATS: Record<string, { mime: Mime; extension: string }> = {
  jpeg: { mime: 'image/jpeg', extension: 'jpg' },
  png: { mime: 'image/png', extension: 'png' },
  webp: { mime: 'image/webp', extension: 'webp' },
};

export function calculate({ format, quality }: { format: string; quality: string }): { mime: Mime; extension: string; quality?: number } | Fail {
  const target = FORMATS[format];
  if (!target) return fail('UNSUPPORTED', '지원하지 않는 형식이에요. JPEG, PNG, WebP 중에서 골라 주세요.', 'format');
  if (format === 'png') return target;
  const value = readNumber(quality, 'quality', '품질', { integer: true, min: 1, max: 100 });
  return isFail(value) ? value : { ...target, quality: Number(value.n / value.d) / 100 };
}
