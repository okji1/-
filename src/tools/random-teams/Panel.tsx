import { FormTool, type Values } from '../../components/FormTool';
import { failure, type Outcome } from '../../components/Result';
import { isFail } from '../../lib/fail';
import { calculate } from './calculate';

function compute(v: Values): Outcome {
  const r = calculate({ names: v.names!, teams: v.teams! });
  if (isFail(r)) return failure(r);
  return {
    status: 'ok',
    label: '나눈 결과',
    value: `${r.teams.length}팀`,
    rows: r.teams.length <= 12 ? r.teams.map((team, i): [string, string] => [`${i + 1}팀 (${team.length}명)`, team.join(', ')]) : undefined,
    text: r.teams.length > 12 ? r.teams.map((team, i) => `${i + 1}팀: ${team.join(', ')}`).join('\n') : undefined,
    copy: r.teams.map((team, i) => `${i + 1}팀: ${team.join(', ')}`).join('\n'),
  };
}

export default () => (
  <FormTool
    id="random-teams"
    title="명단과 팀 수"
    resultLabel="나눈 결과"
    initial={{ teams: '2' }}
    fields={[
      { name: 'names', label: '이름 (한 줄에 한 명)', type: 'textarea' },
      { name: 'teams', label: '팀 수', type: 'number', unit: '팀' },
    ]}
    example={{ names: '하나\n두리\n세찬\n네오\n다솜\n여름\n일곱', teams: '3' }}
    manual="팀 나누기"
    compute={compute}
  />
);
