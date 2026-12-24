import { isFail, type Fail } from '../../lib/fail';
import { growth, readMoney, type MoneyInput } from '../../lib/money';
import { div, mul, rat, round, sub } from '../../lib/number';

export interface Installment { month: number; payment: bigint; principal: bigint; interest: bigint; balance: bigint }

/** 원리금균등. 이자와 납입액을 매월 원 단위로 반올림하고 마지막 회차에 잔액을 모두 정산한다. */
export function calculate(input: MoneyInput): { payment: bigint; interest: bigint; total: bigint; schedule: Installment[] } | Fail {
  const v = readMoney(input);
  if (isFail(v)) return v;
  const { principal, monthly, months } = v;
  let exact = rat(principal, months);
  if (monthly.n !== 0n) {
    // P×r÷(1−(1+r)^−n) = P×r×g÷(g−1), g=(1+r)^n
    const g = growth(monthly, months);
    exact = div(mul(mul(rat(principal), monthly), g), sub(g, rat(1)));
  }
  const payment = round(exact);

  const schedule: Installment[] = [];
  let balance = principal;
  let interestSum = 0n;
  for (let month = 1; month <= months && balance > 0n; month++) {
    const interest = round(mul(rat(balance), monthly));
    let part = month === months ? balance : payment - interest;
    if (part > balance) part = balance;
    if (part < 0n) part = 0n;
    balance -= part;
    interestSum += interest;
    schedule.push({ month, payment: part + interest, principal: part, interest, balance });
  }
  return { payment, interest: interestSum, total: principal + interestSum, schedule };
}
