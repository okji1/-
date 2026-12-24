import { byteLength } from '../lib/text';
import { qrPng } from '../lib/qr';
import type { Outcome } from './Result';
import { BlobDownload, BlobImage } from './ui';

export async function qrOutcome(payload: string, name: string, extra: { copy?: string; note: string }): Promise<Outcome> {
  const { blob, size } = await qrPng(payload);
  return {
    status: 'ok',
    label: 'QR 코드',
    value: '완성',
    copy: extra.copy ?? false,
    rows: [['담은 용량', `${byteLength(payload).toLocaleString('ko-KR')} / 1,000바이트`], ['이미지 크기', `${size}×${size}`]],
    visual: (
      <div className="image-result">
        <BlobImage blob={blob} alt="만든 QR 코드" className="qr" />
        <BlobDownload blob={blob} name={`${name}.png`}>PNG 내려받기</BlobDownload>
      </div>
    ),
    note: extra.note,
  };
}
