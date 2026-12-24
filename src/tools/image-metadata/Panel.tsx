import { drawWhole, ImageTool } from '../../components/ImageTool';
import { isFail } from '../../lib/fail';
import { exportImage } from '../../lib/image-canvas';
import { calculate } from './calculate';

export default () => (
  <ImageTool
    id="image-metadata"
    title="위치정보를 지울 사진"
    action="정보 지우기"
    make={async (source) => {
      const { width, height } = source;
      const made = await exportImage({ width, height, mime: 'image/png', draw: drawWhole(source) });
      if (isFail(made)) return made;
      const checked = calculate(made.bytes);
      if (isFail(checked)) return checked;
      return {
        blob: made.blob,
        width,
        height,
        extension: 'png',
        suffix: 'clean',
        rows: [['원본 위치정보', source.info.gps ? '있었어요' : '없었어요'], ['결과 검사', '남은 정보 없음']],
        note: '사진 속에 찍힌 간판이나 주소는 그대로 남으니 화면도 확인하세요.',
      };
    }}
  />
);
