import { ImageTool } from '../../components/ImageTool';
import { isFail } from '../../lib/fail';
import { exportImage } from '../../lib/image-canvas';
import { calculate } from './calculate';

import { useRef } from 'react';
import type { Values } from '../../components/FormTool';
import { BlobImage } from '../../components/ui';
import type { Source } from '../../lib/image-canvas';

const read = (source: Source, v: Values) =>
  calculate({ sourceWidth: source.width, sourceHeight: source.height, x: v.x!, y: v.y!, width: v.width!, height: v.height! });
const clamp = (n: number, low: number, high: number) => Math.min(Math.max(n, low), high);

/** 미리보기 위를 끌어 영역을 고른다. 숫자 칸과 항상 같은 값을 쓴다. */
function Selector({ source, values, set }: { source: Source; values: Values; set: (patch: Values) => void }) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const box = read(source, values);
  const point = (e: React.PointerEvent) => {
    const area = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp(Math.round(((e.clientX - area.left) / area.width) * source.width), 0, source.width),
      y: clamp(Math.round(((e.clientY - area.top) / area.height) * source.height), 0, source.height),
    };
  };
  const percent = (n: number, total: number) => `${(n / total) * 100}%`;
  function square() {
    const side = Math.min(source.width, source.height);
    set({ x: String(Math.floor((source.width - side) / 2)), y: String(Math.floor((source.height - side) / 2)), width: String(side), height: String(side) });
  }
  return (
    <>
      <div
        className="crop"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = point(e);
        }}
        onPointerMove={(e) => {
          if (!start.current) return;
          const now = point(e);
          const from = start.current;
          if (now.x === from.x || now.y === from.y) return;
          set({ x: String(Math.min(now.x, from.x)), y: String(Math.min(now.y, from.y)), width: String(Math.abs(now.x - from.x)), height: String(Math.abs(now.y - from.y)) });
        }}
        onPointerUp={() => (start.current = null)}
        onPointerCancel={() => (start.current = null)}
      >
        <BlobImage blob={source.file} alt="고른 원본 이미지. 끌어서 자를 영역을 고를 수 있어요" />
        {!isFail(box) && <span style={{ left: percent(box.x, source.width), top: percent(box.y, source.height), width: percent(box.width, source.width), height: percent(box.height, source.height) }} />}
      </div>
      <button type="button" className="btn" onClick={square}>가운데 정사각형</button>
    </>
  );
}

export default () => (
  <ImageTool
    id="image-crop"
    title="사진과 자를 영역"
    action="자르기"
    initial={{ x: '', y: '', width: '', height: '' }}
    defaults={(source) => ({ x: '0', y: '0', width: String(source.width), height: String(source.height) })}
    fields={[
      { name: 'x', label: '왼쪽에서', type: 'number', unit: 'px', half: true },
      { name: 'y', label: '위에서', type: 'number', unit: 'px', half: true },
      { name: 'width', label: '폭', type: 'number', unit: 'px', half: true },
      { name: 'height', label: '높이', type: 'number', unit: 'px', half: true },
    ]}
    overlay={(form) => <Selector {...form} />}
    make={async (source, v) => {
      const box = read(source, v);
      if (isFail(box)) return box;
      const { width, height } = box;
      const made = await exportImage({ width, height, mime: 'image/png', draw: (c) => c.drawImage(source.image, box.x, box.y, width, height, 0, 0, width, height) });
      return isFail(made) ? made : { blob: made.blob, width, height, extension: 'png', suffix: 'crop' };
    }}
  />
);
