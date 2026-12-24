import { ImageTool } from '../../components/ImageTool';
import { isFail } from '../../lib/fail';
import { exportImage } from '../../lib/image-canvas';
import { calculate } from './calculate';

export default () => (
  <ImageTool
    id="image-rotate"
    title="사진과 방향"
    action="돌리기"
    initial={{ turns: '1', flip: '' }}
    fields={[
      { name: 'turns', label: '시계방향 회전', type: 'segment', options: [['0', '그대로'], ['1', '90도'], ['2', '180도'], ['3', '270도']] },
      { name: 'flip', label: '돌린 다음 좌우 뒤집기', type: 'check' },
    ]}
    make={async (source, v) => {
      const { width, height, matrix } = calculate({ width: source.width, height: source.height, turns: Number(v.turns), flip: v.flip === '1' });
      const made = await exportImage({
        width,
        height,
        mime: 'image/png',
        draw: (context) => {
          context.setTransform(...matrix);
          context.drawImage(source.image, 0, 0);
        },
      });
      return isFail(made) ? made : { blob: made.blob, width, height, extension: 'png', suffix: 'rotated' };
    }}
  />
);
