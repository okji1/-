import { fail, isFail, type Fail } from '../../lib/fail';
import { readText } from '../../lib/text';

function encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export function calculate({ text: raw, mode }: { text: string; mode: string }): { text: string } | Fail {
  const text = readText(raw);
  if (isFail(text)) return text;
  if (mode !== 'decode') return { text: encode(text) };

  const code = text.trim();
  if (!code) return fail('EMPTY', 'Base64 글을 입력해 주세요.', 'text');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(code)) return fail('ALPHABET', 'Base64에 쓸 수 없는 글자가 있어요. 영문, 숫자, +, /, 끝의 =만 남겨 주세요.', 'text');
  if (code.length % 4) return fail('PADDING', '길이가 4의 배수가 아니에요. 잘린 곳이 없는지, 끝의 =가 빠지지 않았는지 확인해 주세요.', 'text');
  const binary = atob(code);
  // 끝자리의 남는 비트까지 표준과 같은지 다시 인코딩해 확인한다.
  if (btoa(binary) !== code) return fail('PADDING', '끝부분이 표준 Base64와 달라요. 원래 값을 다시 복사해 주세요.', 'text');
  try {
    return { text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))) };
  } catch {
    return fail('UTF8', '풀어 보니 UTF-8 글이 아니에요. 이미지 같은 파일이거나 다른 문자 인코딩일 수 있어요.', 'text');
  }
}
