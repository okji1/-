import { drawWhole, ImageTool, type Made } from '../../components/ImageTool';
import type { Values } from '../../components/FormTool';
import { isFail, type Fail } from '../../lib/fail';
import { exportImage, openCanvas, type Source } from '../../lib/image-canvas';
import { calculate } from './calculate';
import { fit, readTarget } from './fit';

const byQuality = (v: Values) => v.mode === 'quality';
const byTarget = (v: Values) => v.mode === 'target';

async function reduce(source: Source, v: Values): Promise<Made | Fail> {
  const option = calculate({ quality: v.quality! });
  if (isFail(option)) return option;
  const { width, height } = source;
  const made = await exportImage({ width, height, mime: 'image/jpeg', quality: option.quality, draw: drawWhole(source) });
  if (isFail(made)) return made;
  const larger = made.blob.size >= source.file.size;
  return { blob: made.blob, width, height, extension: 'jpg', suffix: 'small', note: larger ? '원본이 이미 더 작아요. 원본을 그대로 쓰거나 품질을 낮춰 보세요.' : undefined };
}

async function reach(source: Source, v: Values): Promise<Made | Fail> {
  const target = readTarget({ target: v.target!, unit: v.unit! });
  if (isFail(target)) return target;
  const { width, height, file } = source;
  if (file.size <= target.bytes)
    return { blob: file, width, height, extension: '', suffix: '', keep: true, lead: `이미 ${target.label} 이하예요`, note: '줄이지 않고 원본을 그대로 내면 돼요. JPG만 받는 곳이라면 이미지 형식 변환을 이용하세요.' };

  // 같은 크기에서 품질만 바꿀 때는 한 번 그린 캔버스를 다시 쓴다.
  let canvas: Exclude<ReturnType<typeof openCanvas>, Fail> | null = null;
  let size = '';
  try {
    const best = await fit({ width, height, bytes: target.bytes, shrink: v.shrink === '1' }, async (w, h, quality) => {
      if (!canvas || size !== `${w}×${h}`) {
        canvas?.close();
        canvas = null;
        const next = openCanvas({ width: w, height: h, mime: 'image/jpeg', draw: drawWhole(source, w, h) });
        if (isFail(next)) return next;
        canvas = next;
        size = `${w}×${h}`;
      }
      return canvas.encode(quality / 100);
    });
    if (isFail(best)) return best;
    const smaller = best.width !== width;
    const note = !best.met
      ? '품질을 가장 낮춰도 목표를 넘어요. ‘필요하면 가로세로도 줄이기’를 켜면 맞출 수 있어요.'
      : smaller
        ? '품질만으로는 부족해 가로세로도 줄였어요. 정해진 픽셀 크기가 있는 곳이라면 확인하세요.'
        : best.quality < 60
          ? '품질을 많이 낮췄어요. 글자와 얼굴이 뭉개지지 않았는지 확인하세요.'
          : undefined;
    return {
      blob: best.made, width: best.width, height: best.height, extension: 'jpg', suffix: 'small', note, weak: !best.met,
      lead: best.met ? `${target.label} 이하로 맞췄어요` : `${target.label} 이하로 맞추지 못했어요`,
      rows: [['품질', String(best.quality)]],
    };
  } finally {
    (canvas as { close: () => void } | null)?.close();
  }
}

export default () => (
  <ImageTool
    id="image-compress"
    title="사진과 줄일 방법"
    action="용량 줄이기"
    bySize
    initial={{ mode: 'quality', quality: '85', unit: 'KB', shrink: '1' }}
    fields={[
      { name: 'mode', label: '줄이는 방법', type: 'segment', options: [['quality', '품질 고르기'], ['target', '목표 용량 맞추기']] },
      { name: 'quality', label: '품질 (1~100)', type: 'number', hint: '낮출수록 용량이 작아지고 화질이 떨어져요. 80 안팎이면 차이가 거의 보이지 않아요.', when: byQuality },
      { name: 'target', label: '목표 용량 (이하)', type: 'number', placeholder: '예: 100', half: true, when: byTarget },
      { name: 'unit', label: '단위', type: 'select', options: [['KB', 'KB'], ['MB', 'MB']], half: true, when: byTarget },
      { name: 'shrink', label: '필요하면 가로세로도 줄이기', type: 'check', hint: '끄면 픽셀 크기를 지키고 품질만 낮춰요.', when: byTarget },
    ]}
    make={(source, v) => (byTarget(v) ? reach(source, v) : reduce(source, v))}
  />
);
