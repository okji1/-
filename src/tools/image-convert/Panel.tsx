import { drawWhole, ImageTool } from '../../components/ImageTool';
import { isFail } from '../../lib/fail';
import { exportImage } from '../../lib/image-canvas';
import { calculate } from './calculate';

export default () => (
  <ImageTool
    id="image-convert"
    title="사진과 새 형식"
    action="형식 바꾸기"
    initial={{ format: 'jpeg', quality: '85' }}
    fields={[
      { name: 'format', label: '저장할 형식', type: 'segment', options: [['jpeg', 'JPEG'], ['png', 'PNG'], ['webp', 'WebP']], hint: 'JPEG로 바꾸면 투명한 부분이 흰색이 돼요.' },
      { name: 'quality', label: '품질 (1~100)', type: 'number', when: (v) => v.format !== 'png' },
    ]}
    make={async (source, v) => {
      const target = calculate({ format: v.format!, quality: v.quality! });
      if (isFail(target)) return target;
      const { width, height } = source;
      const made = await exportImage({ width, height, mime: target.mime, quality: target.quality, draw: drawWhole(source) });
      return isFail(made) ? made : { blob: made.blob, width, height, extension: target.extension, suffix: 'converted', rows: [['저장 형식', target.mime]] };
    }}
  />
);
