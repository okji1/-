import { describe, expect, it } from 'vitest';
import cases from '../fixtures/acceptance.json';
import { calculate as difference } from '../../src/tools/time-difference/calculate';
import { calculate as sum } from '../../src/tools/time-sum/calculate';
import { calculate as weekly } from '../../src/tools/time-weekly/calculate';

const tools: Record<string, (input: never) => unknown> = {
  'time-difference': difference,
  'time-sum': sum,
  'time-weekly': weekly,
};

describe('acceptance.json', () => {
  it('30건을 모두 담고 있다', () => expect(cases).toHaveLength(30));
  it.each(cases)('$id $tool', ({ tool, input, expected }) => {
    expect(tools[tool]!(input as never)).toEqual(expected);
  });
});
