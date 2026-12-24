import { fail, type Fail } from '../../lib/fail';
import { checkCapacity } from '../../lib/qr';

export function calculate({ url: raw }: { url: string }): { payload: string } | Fail {
  const text = raw.trim();
  if (!text) return fail('INCOMPLETE', '링크 주소를 입력해 주세요.', 'url');
  if (!/^https?:\/\/[^\s/?#]/i.test(text) || /\s/.test(text)) return fail('FORMAT', 'https://로 시작하는 전체 주소를 공백 없이 입력해 주세요.', 'url');
  let link: URL;
  try {
    link = new URL(text);
  } catch {
    return fail('FORMAT', '주소를 읽을 수 없어요. 브라우저 주소창에서 그대로 복사해 주세요.', 'url');
  }
  if (link.username || link.password) return fail('CREDENTIALS', '주소에 아이디나 비밀번호가 들어 있어요. @ 앞부분을 지워 주세요.', 'url');
  return checkCapacity(link.href, 'url') ?? { payload: link.href };
}
