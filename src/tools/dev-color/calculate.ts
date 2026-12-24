import { fail, isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';

export function calculate(v: { mode: string; hex: string; r: string; g: string; b: string }): { hex: string; rgb: [number, number, number] } | Fail {
  if (v.mode === 'to-hex') {
    const rgb: number[] = [];
    for (const [key, label] of [['r', '빨강 R'], ['g', '초록 G'], ['b', '파랑 B']] as const) {
      const value = readNumber(v[key], key, label, { integer: true, min: 0, max: 255 });
      if (isFail(value)) return value;
      rgb.push(Number(value.n / value.d));
    }
    return { hex: `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`, rgb: rgb as [number, number, number] };
  }
  const text = v.hex.trim();
  if (!text) return fail('INCOMPLETE', '색상 코드를 입력해 주세요.', 'hex');
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text);
  if (!m) return fail('FORMAT', '#FF0000처럼 0~9와 A~F 여섯 자리로 입력해 주세요.', 'hex');
  return { hex: `#${m.slice(1).join('').toUpperCase()}`, rgb: [parseInt(m[1]!, 16), parseInt(m[2]!, 16), parseInt(m[3]!, 16)] };
}
