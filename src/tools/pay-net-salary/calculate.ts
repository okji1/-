import { isPayYear, PENSION_BASE, RATES } from '../../data/pay-rates';
import { TABLE, TOP } from '../../data/withholding-2026';
import { fail, isFail, type Fail } from '../../lib/fail';
import { readNumber } from '../../lib/number';

let table: number[][] | undefined;
const rows = () => (table ??= TABLE.split(';').map((row) => (row ? row.split(',').map(Number) : [])));

/** 간이세액표의 소득세. pay는 비과세를 뺀 월급여(원), family는 본인을 포함한 1~11명. */
export function incomeTax(pay: number, family: number, children: number): number {
  const top = TOP[family - 1]!;
  let tax: number;
  if (pay < 770_000) tax = 0;
  else if (pay < 10_000_000) {
    const index =
      pay < 1_500_000 ? Math.floor((pay - 770_000) / 5_000)
      : pay < 3_000_000 ? 146 + Math.floor((pay - 1_500_000) / 10_000)
      : 296 + Math.floor((pay - 3_000_000) / 20_000);
    tax = (rows()[index]![family - 1] ?? 0) * 10;
  } else {
    // 원문의 1,000만원 초과 구간 계산식. 98%×35%처럼 곱하는 비율을 만분율로 적었다.
    const [from, plus, rate] =
      pay <= 14_000_000 ? [10_000_000, pay > 10_000_000 ? 25_000 : 0, 3430]
      : pay <= 28_000_000 ? [14_000_000, 1_397_000, 3724]
      : pay <= 30_000_000 ? [28_000_000, 6_610_600, 3920]
      : pay <= 45_000_000 ? [30_000_000, 7_394_600, 4000]
      : pay <= 87_000_000 ? [45_000_000, 13_394_600, 4200]
      : [87_000_000, 31_034_600, 4500];
    tax = top + plus! + Math.floor(((pay - from!) * rate!) / 100_000) * 10;
  }
  const credit = children === 0 ? 0 : children === 1 ? 20_830 : 45_830 + (children - 2) * 33_330;
  return Math.max(0, tax - credit);
}

/** 10원 미만을 버린다. */
const cut = (amount: number) => Math.floor(amount / 10) * 10;
const share = (base: number, ppm: number) => cut(Math.floor((base * ppm) / 1_000_000));

export interface NetSalary {
  gross: number;
  net: number;
  pension: number;
  health: number;
  care: number;
  employment: number;
  income: number;
  local: number;
  deducted: number;
}
export interface NetInput { unit: string; amount: string; exempt: string; family: string; children: string; year: string }

export function calculate(v: NetInput): NetSalary | Fail {
  const yearly = v.unit !== 'month';
  const amount = readNumber(v.amount, 'amount', yearly ? '연봉' : '월급', { integer: true, min: 1, max: yearly ? 1_000_000_000 : 80_000_000 });
  if (isFail(amount)) return amount;
  const exempt = readNumber(v.exempt.trim() || '0', 'exempt', '비과세 금액', { integer: true, min: 0, max: 80_000_000 });
  if (isFail(exempt)) return exempt;
  const family = readNumber(v.family, 'family', '부양가족 수', { integer: true, min: 1, max: 11 });
  if (isFail(family)) return family;
  const children = readNumber(v.children.trim() || '0', 'children', '자녀 수', { integer: true, min: 0, max: 10 });
  if (isFail(children)) return children;
  if (!isPayYear(v.year)) return fail('YEAR', '적용 연도를 골라 주세요.', 'year');
  if (children.n >= family.n) return fail('FAMILY', '부양가족 수에는 본인과 자녀가 모두 들어가야 해요.', 'family');

  const gross = Number(yearly ? amount.n / 12n : amount.n);
  const taxable = gross - Number(exempt.n);
  if (taxable < 0) return fail('EXEMPT', '비과세 금액이 월급보다 커요. 한 달 금액으로 넣었는지 확인해 주세요.', 'exempt');

  const rates = RATES[v.year];
  const base = Math.min(Math.max(Math.floor(taxable / 1000) * 1000, PENSION_BASE.min), PENSION_BASE.max);
  const pension = share(base, rates.pension);
  const health = share(taxable, rates.health);
  const care = cut(Math.floor((health * rates.care[0]) / rates.care[1]));
  const employment = share(taxable, rates.employment);
  const income = incomeTax(taxable, Number(family.n), Number(children.n));
  const local = cut(income / 10);
  const deducted = pension + health + care + employment + income + local;
  if (deducted > gross) return fail('LOW', '월급이 너무 적어 보험료 기준으로 계산할 수 없어요.', 'amount');
  return { gross, net: gross - deducted, pension, health, care, employment, income, local, deducted };
}
