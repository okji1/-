import { expect, it } from 'vitest';
import { calculate } from './calculate';
const run = (text: string, mode = 'pretty') => calculate({ text, mode });
it('[1, 2]를 압축하면 [1,2]', () => expect(run('[1, 2]', 'minify')).toEqual({ text: '[1,2]' }));
it('JSON.stringify와 같은 모양으로 들여쓴다', () => {
  const value = { a: [1, { b: null, c: [] }, 'x"\\\n한'], d: {}, e: [[true], [false]], f: -1.5e-3 };
  const source = JSON.stringify(value);
  expect(run(source)).toEqual({ text: JSON.stringify(value, null, 2) });
  expect(run(JSON.stringify(value, null, '\t'), 'minify')).toEqual({ text: source });
  for (const s of ['"a"', '0', ' null ', '[]', '{}', '[{}]']) expect(run(s)).toEqual({ text: JSON.stringify(JSON.parse(s), null, 2) });
});
it('큰 정수와 숫자 표기, 이스케이프를 그대로 둔다', () => expect(run('[12345678901234567890, 1.0, 1E+2, "\\u00e9"]', 'minify')).toEqual({ text: '[12345678901234567890,1.0,1E+2,"\\u00e9"]' }));
it('JSON.parse가 거부하는 입력을 똑같이 거부한다', () => {
  for (const bad of ['[1,]', '{"a":1,}', "{'a':1}", '{a:1}', '01', '1.', '.5', '+1', '[1 2]', '"\t"', '"\\x"', '"\\u12"', 'nul', 'truex', '[1]]', '{"a"}', '{"a":}', '[', '"abc', 'NaN', '-', '1-2', '[,]', '{,}', '\ufeff1']) {
    expect(() => JSON.parse(bad), bad).toThrow();
    expect(run(bad), bad).toHaveProperty('error', 'FORMAT');
  }
});
it('오류 위치를 줄과 칸으로 알린다', () => expect(run('{\n  "a": 1,\n  b: 2\n}')).toMatchObject({ line: 3, column: 3 }));
it('깊은 중첩에서 멈추거나 폭증하지 않는다', () => {
  expect(run('['.repeat(1000) + ']'.repeat(1000), 'minify')).toHaveProperty('text');
  expect(run('['.repeat(500_000))).toMatchObject({ error: 'LIMIT' });
});
