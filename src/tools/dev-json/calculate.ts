import { fail, isFail, type Fail } from '../../lib/fail';
import { MAX_BYTES, readText } from '../../lib/text';

const MAX_OUTPUT = MAX_BYTES * 16;
type Failure = Fail & { line?: number; column?: number };

/** 값을 숫자나 객체로 바꾸지 않고 토큰만 옮긴다. 큰 정수와 1.0, 이스케이프가 원문 그대로 남는다. */
export function calculate({ text: raw, mode }: { text: string; mode: string }): { text: string } | Failure {
  const text = readText(raw);
  if (isFail(text)) return text;
  const pretty = mode !== 'minify';
  const out: string[] = [];
  const stack: ('{' | '[')[] = [];
  let length = 0;
  let at = 0;

  const put = (part: string) => {
    out.push(part);
    length += part.length;
  };
  const newline = () => pretty && put(`\n${'  '.repeat(stack.length)}`);
  const skip = () => {
    while (at < text.length && ' \n\r\t'.includes(text[at]!)) at++;
  };
  const wrong = (message: string, position = at): Failure => {
    const before = text.slice(0, position);
    const line = before.split('\n').length;
    const column = position - before.lastIndexOf('\n');
    return { ...fail('FORMAT', `${line}번째 줄 ${column}번째 글자: ${message}`, 'text'), line, column };
  };
  const string = (): Failure | null => {
    const start = at++;
    for (;;) {
      if (at >= text.length) return wrong('따옴표가 닫히지 않았어요.', start);
      const c = text.charCodeAt(at);
      if (c === 0x22) break;
      if (c < 0x20) return wrong('문자열 안의 줄바꿈과 탭은 \\n, \\t로 적어야 해요.');
      if (c === 0x5c) {
        const e = text[at + 1] ?? '';
        if (e === 'u' ? !/^[0-9a-fA-F]{4}$/.test(text.slice(at + 2, at + 6)) : !'"\\/bfnrt'.includes(e) || !e) return wrong('잘못된 이스케이프예요.');
        at += e === 'u' ? 6 : 2;
      } else at++;
    }
    put(text.slice(start, ++at));
    return null;
  };

  let expect: 'value' | 'value-or-end' | 'key' | 'key-or-end' | 'after' = 'value';
  for (;;) {
    skip();
    if (length > MAX_OUTPUT) return fail('LIMIT', '정리한 결과가 너무 커요. 중첩을 줄이거나 압축을 선택해 주세요.', 'text');
    const c = text[at];

    if (expect === 'after') {
      const open = stack.at(-1);
      if (!open) return c === undefined ? { text: out.join('') } : wrong('JSON이 끝난 뒤에 다른 글자가 있어요.');
      if (c === ',') {
        at++;
        put(',');
        newline();
        expect = open === '{' ? 'key' : 'value';
      } else if (c === (open === '{' ? '}' : ']')) {
        at++;
        stack.pop();
        newline();
        put(c);
      } else return wrong(c === undefined ? `${open === '{' ? '}' : ']'}로 닫아야 해요.` : '쉼표나 닫는 괄호가 필요해요.');
      continue;
    }
    if (expect === 'key' || expect === 'key-or-end') {
      if (c === '}' && expect === 'key-or-end') {
        at++;
        stack.pop();
        put('}');
        expect = 'after';
        continue;
      }
      if (c !== '"') return wrong(c === '}' ? '마지막 항목 뒤의 쉼표를 지워 주세요.' : '키는 큰따옴표로 감싸야 해요.');
      if (expect === 'key-or-end') newline();
      const failed = string();
      if (failed) return failed;
      skip();
      if (text[at] !== ':') return wrong('키 뒤에 콜론이 필요해요.');
      at++;
      put(pretty ? ': ' : ':');
      expect = 'value';
      continue;
    }

    if (c === ']' && expect === 'value-or-end') {
      at++;
      stack.pop();
      put(']');
      expect = 'after';
      continue;
    }
    if (c === undefined) return wrong('값이 필요한데 입력이 끝났어요.');
    if (expect === 'value-or-end') newline();
    if (c === '{' || c === '[') {
      at++;
      put(c);
      stack.push(c);
      expect = c === '{' ? 'key-or-end' : 'value-or-end';
      continue;
    }
    if (c === '"') {
      const failed = string();
      if (failed) return failed;
    } else {
      const token = /(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)(?![\w.+-])/y;
      token.lastIndex = at;
      const found = token.exec(text)?.[0];
      if (!found) return wrong(c === ']' ? '마지막 항목 뒤의 쉼표를 지워 주세요.' : '올바른 JSON 값이 아니에요.');
      put(found);
      at += found.length;
    }
    expect = 'after';
  }
}
