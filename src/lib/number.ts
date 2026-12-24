import { fail, josa, type Fail } from './fail';

/** 분수로 다루는 정확한 십진 연산. d는 항상 양수다. */
export interface Rat {
  n: bigint;
  d: bigint;
}

const NUMBER = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
const MAX_LENGTH = 40;

export const rat = (n: bigint | number, d: bigint | number = 1n): Rat => {
  const top = BigInt(n);
  const bottom = BigInt(d);
  return bottom < 0n ? { n: -top, d: -bottom } : { n: top, d: bottom };
};

/** 소수점과 부호만 허용한다. 지수 표기, 쉼표, NaN, 무한대는 null. */
export function parseNumber(raw: string): Rat | null {
  const text = raw.trim();
  if (text.length > MAX_LENGTH || !NUMBER.test(text)) return null;
  const negative = text.startsWith('-');
  const [whole = '', part = ''] = text.replace(/^[+-]/, '').split('.');
  const n = BigInt(whole + part || '0');
  return { n: negative ? -n : n, d: 10n ** BigInt(part.length) };
}

export const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rat, b: Rat) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
export const div = (a: Rat, b: Rat) => rat(a.n * b.d, a.d * b.n);
export const compare = (a: Rat, b: Rat) => {
  const gap = a.n * b.d - b.n * a.d;
  return gap < 0n ? -1 : gap > 0n ? 1 : 0;
};
export const isInteger = (a: Rat) => a.n % a.d === 0n;

/** 사사오입한 정수. 음수는 크기를 기준으로 반올림한다. */
export function round(a: Rat): bigint {
  const size = a.n < 0n ? -a.n : a.n;
  const result = (size * 2n + a.d) / (a.d * 2n);
  return a.n < 0n ? -result : result;
}

export const groupDigits = (digits: string) => digits.replace(/\B(?=(\d{3})+$)/g, ',');

/** 최대 digits자리 소수로 사사오입하고 뒤의 0을 뗀다. */
export function format(a: Rat, digits = 6): string {
  const scaled = round(mul(a, rat(10n ** BigInt(digits))));
  const text = (scaled < 0n ? -scaled : scaled).toString().padStart(digits + 1, '0');
  const whole = groupDigits(text.slice(0, text.length - digits));
  const part = digits ? text.slice(-digits).replace(/0+$/, '') : '';
  return `${scaled < 0n ? '−' : ''}${whole}${part ? `.${part}` : ''}`;
}

export const won = (amount: bigint | Rat) => `${format(typeof amount === 'bigint' ? rat(amount) : amount, 0)}원`;

interface Rules {
  min?: number;
  max?: number;
  /** 0보다 커야 한다 */
  positive?: boolean;
  integer?: boolean;
}

/** 입력칸 하나를 읽고 검사한다. 어느 칸을 어떻게 고칠지 함께 알려 준다. */
export function readNumber(raw: string, field: string, label: string, rules: Rules = {}): Rat | Fail {
  if (raw.trim() === '') return fail('INCOMPLETE', `${josa(label, '을', '를')} 입력해 주세요.`, field);
  const value = parseNumber(raw);
  if (!value) return fail('FORMAT', '숫자만 입력해 주세요. 쉼표나 단위는 빼고 1234.5처럼 씁니다.', field);
  if (rules.integer && !isInteger(value)) return fail('INTEGER', `${josa(label, '은', '는')} 소수점 없는 정수로 입력해 주세요.`, field);
  if (rules.positive && value.n <= 0n) return fail('POSITIVE', `${josa(label, '은', '는')} 0보다 커야 해요.`, field);
  const { min, max } = rules;
  if ((min !== undefined && compare(value, rat(min)) < 0) || (max !== undefined && compare(value, rat(max)) > 0)) {
    const low = min === undefined ? '' : `${groupDigits(String(min))}부터 `;
    const high = max === undefined ? '' : `${groupDigits(String(max))}까지 `;
    return fail('RANGE', max === undefined ? `${josa(label, '은', '는')} ${groupDigits(String(min))} 이상이어야 해요.` : `${josa(label, '은', '는')} ${low}${high}입력할 수 있어요.`, field);
  }
  return value;
}
