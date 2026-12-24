/**
 * 서버 배포와 되돌리기. 서버 쪽 일은 server/receive.sh가 한다.
 *   npm run deploy             검사 → 빌드 → 올리기와 전환 → 확인
 *   npm run deploy -- --checked 검사를 이미 마쳤을 때 (GitHub Actions)
 *   npm run rollback           바로 전 버전으로 되돌린다
 */
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const { DEPLOY_TARGET, DEPLOY_KEY, DEPLOY_KNOWN_HOSTS = 'server/known_hosts', SITE_URL } = process.env;
if (!DEPLOY_TARGET || !DEPLOY_KEY || !SITE_URL) throw new Error('DEPLOY_TARGET, DEPLOY_KEY, SITE_URL이 필요해요. .env.deploy를 확인해 주세요.');

const args = new Set(process.argv.slice(2));
const ssh = ['-i', DEPLOY_KEY, '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'StrictHostKeyChecking=yes', '-o', `UserKnownHostsFile=${DEPLOY_KNOWN_HOSTS}`, DEPLOY_TARGET, 'insuweave/receive.sh'];

function npm(...command) {
  const { status } = spawnSync(['npm', ...command].join(' '), { stdio: 'inherit', shell: true });
  if (status !== 0) throw new Error(`npm ${command.join(' ')} 실패. 배포를 중단해요.`);
}

function upload(id) {
  return new Promise((done, stop) => {
    const pack = spawn('tar', ['-czf', '-', '-C', 'dist', '.'], { stdio: ['ignore', 'pipe', 'inherit'] });
    const receive = spawn('ssh', [...ssh, 'deploy', id], { stdio: ['pipe', 'inherit', 'inherit'] });
    receive.stdin.on('error', () => {}); // 서버가 먼저 끊으면 종료 코드로 알린다.
    pack.stdout.pipe(receive.stdin);
    pack.on('error', stop);
    receive.on('error', stop);
    pack.on('exit', (code) => code && stop(new Error('파일 묶기에 실패했어요.')));
    receive.on('exit', (code) => (code ? stop(new Error('서버가 배포를 받지 못했어요.')) : done()));
  });
}

async function verify(id) {
  let fine = true;
  const report = (ok, text) => {
    fine &&= ok;
    console.log(`${ok ? '정상' : '문제'} ${text}`);
  };
  for (const [path, expected] of [['/', 200], ['/time/weekly/', 200], ['/sitemap.xml', 200], ['/없는-페이지/', 404]]) {
    const { status } = await fetch(new URL(path, SITE_URL), { redirect: 'manual' });
    report(status === expected, `${status} ${path}`);
  }
  const live = (await (await fetch(new URL('/version.txt', SITE_URL))).text()).trim();
  report(live === id, `운영 버전 ${live.slice(0, 60)}`);
  return fine;
}

if (args.has('--rollback')) {
  const { status, stdout } = spawnSync('ssh', [...ssh, 'rollback'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  if (status !== 0) throw new Error('되돌리지 못했어요.');
  const id = stdout.trim();
  console.log(`${id} 버전으로 되돌렸어요.`);
  process.exitCode = (await verify(id)) ? 0 : 1;
} else {
  if (!args.has('--checked')) {
    npm('run', 'check');
    npm('test');
  }
  npm('run', 'build');
  const commit = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
  const id = `${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}-${commit}`;
  writeFileSync('dist/version.txt', `${id}\n`);
  await upload(id);
  if (!(await verify(id))) throw new Error('배포 뒤 확인에 실패했어요. npm run rollback으로 되돌릴 수 있어요.');
  console.log(`배포를 마쳤어요: ${SITE_URL}`);
}
