import { drawWhole, ImageTool } from '../../components/ImageTool';
import { isFail } from '../../lib/fail';
import { exportImage } from '../../lib/image-canvas';
import { calculate } from './calculate';

export default () => (
  <ImageTool
    id="image-compress"
    title="사진과 품질"
    action="용량 줄이기"
    bySize
    initial={{ quality: '85' }}
    fields={[{ name: 'quality', label: '품질 (1~100)', type: 'number', hint: '낮출수록 용량이 작아지고 화질이 떨어져요. 80 안팎이면 차이가 거의 보이지 않아요.' }]}
    make={async (source, v) => {
      const option = calculate({ quality: v.quality! });
      if (isFail(option)) return option;
      const { width, height } = source;
      const made = await exportImage({ width, height, mime: 'image/jpeg', quality: option.quality, draw: drawWhole(source) });
      if (isFail(made)) return made;
      const larger = made.blob.size >= source.file.size;
      return { blob: made.blob, width, height, extension: 'jpg', suffix: 'small', note: larger ? '원본이 이미 더 작아요. 원본을 그대로 쓰거나 품질을 낮춰 보세요.' : undefined };
    }}
  />
);
