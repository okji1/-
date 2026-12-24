import { fail, type Fail } from '../../lib/fail';
import { pngLeftovers } from '../../lib/image-file';

/** 새로 만든 PNG에 색 정보 말고 남은 것이 없는지 확인한다. 하나라도 있으면 저장을 막는다. */
export function calculate(png: Uint8Array): { clean: true } | Fail {
  const left = pngLeftovers(png);
  if (left === null) return fail('NOT_PNG', '결과를 확인하지 못해 저장을 막았어요. 다른 브라우저에서 다시 시도해 주세요.');
  if (left.length) return fail('LEFTOVER', `결과에 지우지 못한 정보(${left.join(', ')})가 있어 저장을 막았어요. 다른 브라우저에서 다시 시도해 주세요.`);
  return { clean: true };
}
