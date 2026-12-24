import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';
import { format } from '../../lib/number';

function compute(v: Values): Outcome {
  const r = calculate({ a: v.a!, b: v.b!, c: v.c! });
  if (isFail(r)) return failure(r);
  return { status: 'ok', label: 'X 값', value: format(r.x), rows: [['완성한 식', `${v.a!.trim()} : ${v.b!.trim()} = ${v.c!.trim()} : ${format(r.x)}`]] };
}

export default () => (
  <FormTool
    id="math-ratio"
    title="A : B = C : X"
    resultLabel="X 값"
    fields={[
      { name: 'a', label: 'A', type: 'number', placeholder: '2', half: true },
      { name: 'b', label: 'B', type: 'number', placeholder: '3', half: true },
      { name: 'c', label: 'C', type: 'number', placeholder: '8', hint: 'A가 C로 바뀔 때 B가 얼마(X)가 되는지 구해요.' },
    ]}
    example={{ a: '2', b: '3', c: '8' }}
    compute={compute}
  />
);
