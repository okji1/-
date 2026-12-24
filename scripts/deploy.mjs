/**
 * 서버 배포와 되돌리기.
 *   npm run deploy            검사 → 빌드 → 새 버전 폴더에 올리기 → 전환 → 확인
 *   npm run deploy -- --stage 올리기만 하고 전환하지 않는다
 *   npm run rollback          바로 전 버전으로 되돌린다
 */
import { spawn, spawnSync } from 'node:child_process';

const { DEPLOY_TARGET, DEPLOY_KEY, DEPLOY_PATH = 'insuweave/site', SITE_URL } = process.env;
if (!DEPLOY_TARGET || !DEPLOY_KEY || !SITE_URL) throw new Error('.env.deploy에 DEPLOY_TARGET, DEPLOY_KEY, SITE_URL을 채워 주세요.');
if (!/^[\w./-]+$/.test(DEPLOY_PATH)) throw new Error('DEPLOY_PATH에는 영문, 숫자, . _ - / 만 쓸 수 있어요.');

const args = new Set(process.argv.slice(2));
const KEEP = 5;
const ssh = ['-i', DEPLOY_KEY, '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'StrictHostKeyChecking=accept-new', DEPLOY_TARGET];

function remote(script) {
  const { status, stdout } = spawnSync('ssh', [...ssh, 'bash -s'], { input: `set -euo pipefail\ncd "$HOME/${DEPLOY_PATH}"\n${script}\n`, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] });
  if (status !== 0) throw new Error('서버 명령이 실패했어요.');
  return stdout.trim();
}
function npm(...command) {
  const { status } = spawnSync(['npm', ...command].join(' '), { stdio: 'inherit', shell: true });
  if (status !== 0) throw new Error(`npm ${command.join(' ')} 실패. 배포를 중단해요.`);
}
/** 심볼릭 링크를 한 번에 바꿔 중간 상태가 보이지 않게 한다. */
const switchTo = (id) => `test -f "releases/${id}/index.html"\nln -sfn "releases/${id}" current.next\nmv -Tf current.next current`;

async function verify() {
  for (const [path, expected] of [['/', 200], ['/time/weekly/', 200], ['/sitemap.xml', 200], ['/없는-페이지/', 404]]) {
    const { status } = await fetch(new URL(path, SITE_URL), { redirect: 'manual' });
    console.log(`${status === expected ? '정상' : '문제'} ${status} ${path}`);
    if (status !== expected) return false;
  }
  return true;
}

if (args.has('--rollback')) {
  const id = remote(`now=$(basename "$(readlink current)")\nls -1 releases | sort | awk -v n="$now" '$0<n' | tail -1`);
  if (!id) throw new Error('되돌릴 이전 버전이 없어요.');
  remote(switchTo(id));
  console.log(`${id} 버전으로 되돌렸어요.`);
  process.exitCode = (await verify()) ? 0 : 1;
} else {
  npm('run', 'check');
  npm('test');
  npm('run', 'build');

  const commit = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
  const id = `${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}-${commit}`;
  remote(`mkdir -p "releases/${id}"`);
  await new Promise((done, stop) => {
    const pack = spawn('tar', ['-czf', '-', '-C', 'dist', '.'], { stdio: ['ignore', 'pipe', 'inherit'] });
    const unpack = spawn('ssh', [...ssh, `tar -xzf - --no-same-owner -C "$HOME/${DEPLOY_PATH}/releases/${id}"`], { stdio: ['pipe', 'inherit', 'inherit'] });
    pack.stdout.pipe(unpack.stdin);
    pack.on('exit', (code) => code && stop(new Error('파일 묶기에 실패했어요.')));
    unpack.on('exit', (code) => (code ? stop(new Error('올리기에 실패했어요.')) : done()));
  });
  // 이전 화면을 열어 둔 방문자도 쓸 수 있게 직전 버전의 해시 파일을 함께 둔다.
  remote(`chmod -R u=rwX,go=rX "releases/${id}"
ls "releases/${id}/_astro" > "releases/.${id}.assets"
if [ -L current ]; then
  old=$(basename "$(readlink current)")
  if [ -f "releases/.$old.assets" ]; then while read -r f; do cp -n "releases/$old/_astro/$f" "releases/${id}/_astro/" || true; done < "releases/.$old.assets"; fi
fi`);
  console.log(`${id} 버전을 올렸어요.`);
  if (!args.has('--stage')) {
    remote(switchTo(id));
    if (!(await verify())) throw new Error('배포 뒤 확인에 실패했어요. npm run rollback으로 되돌릴 수 있어요.');
    // 최근 ${KEEP}개와 현재 버전만 남긴다. 이 스크립트가 만든 이름만 지운다.
    remote(`now=$(basename "$(readlink current)")
ls -1 releases | grep -E '^[0-9]{14}-[0-9a-f]+$' | sort | head -n -${KEEP} | while read -r r; do [ "$r" = "$now" ] || rm -rf "releases/$r" "releases/.$r.assets"; done`);
    console.log(`배포를 마쳤어요: ${SITE_URL}`);
  }
}
