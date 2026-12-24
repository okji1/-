import { drawWhole, ImageTool } from '../../components/ImageTool';
import { isFail } from '../../lib/fail';
import { exportImage } from '../../lib/image-canvas';
import { calculate } from './calculate';

export default () => (
  <ImageTool
    id="image-resize"
    title="사진과 새 크기"
    action="크기 바꾸기"
    initial={{ side: 'width', size: '' }}
    fields={[
      { name: 'side', label: '기준으로 삼을 변', type: 'segment', options: [['width', '가로'], ['height', '세로']] },
      { name: 'size', label: '새 길이', type: 'number', unit: 'px', placeholder: '800', hint: '나머지 변은 원본 비율에 맞춰 자동으로 정해요.' },
    ]}
    make={async (source, v) => {
      const size = calculate({ width: source.width, height: source.height, side: v.side!, size: v.size! });
      if (isFail(size)) return size;
      const made = await exportImage({ ...size, mime: 'image/png', draw: drawWhole(source, size.width, size.height) });
      return isFail(made) ? made : { blob: made.blob, ...size, extension: 'png', suffix: `${size.width}x${size.height}`, note: size.width > source.width ? '원본보다 크게 늘리면 흐려 보일 수 있어요.' : undefined };
    }}
  />
);
