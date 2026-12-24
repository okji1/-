import { expect, it } from 'vitest';
import { calculate } from './calculate';
it('형식마다 MIME과 확장자를 정한다', () => {
  expect(calculate({ format: 'jpeg', quality: '85' })).toEqual({ mime: 'image/jpeg', extension: 'jpg', quality: 0.85 });
  expect(calculate({ format: 'png', quality: '' })).toEqual({ mime: 'image/png', extension: 'png' });
});
it('미지원 형식과 품질 오류', () => {
  expect(calculate({ format: 'gif', quality: '85' })).toMatchObject({ error: 'UNSUPPORTED' });
  expect(calculate({ format: 'webp', quality: '0' })).toMatchObject({ error: 'RANGE' });
});
