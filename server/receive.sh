#!/bin/bash
# 서버의 ~/insuweave/receive.sh. 배포 전용 키로는 이 스크립트만 실행할 수 있다.
#   deploy <버전>   표준 입력으로 받은 tar.gz를 새 버전으로 풀고 전환
#   rollback        바로 전 버전으로 전환
set -euo pipefail
set -f
umask 022
KEEP=3
LIMIT=$((50 * 1024 * 1024))
root="$HOME/insuweave/site"
cd "$root"

# 전용 키로 접속하면 sshd가 원래 명령을 SSH_ORIGINAL_COMMAND에 넣어 준다. 첫 단어(스크립트 경로)는 버린다.
if [ -n "${SSH_ORIGINAL_COMMAND:-}" ]; then
  read -r -a words <<<"$SSH_ORIGINAL_COMMAND"
  set -- "${words[@]:1}"
fi
action="${1:-}"
id="${2:-}"
name='^[0-9]{14}-[0-9a-f]{7,40}$'

exec 9>"$root/.lock"
flock -w 60 9 || { echo "다른 배포가 진행 중입니다." >&2; exit 1; }

current() { basename "$(readlink current 2>/dev/null || true)"; }
versions() { ls -1 releases | grep -E "$name" | sort; }
activate() {
  test -f "releases/$1/index.html"
  ln -sfn "releases/$1" current.next
  mv -Tf current.next current
}

case "$action" in
  deploy)
    [[ "$id" =~ $name ]] || { echo "버전 이름이 올바르지 않습니다." >&2; exit 2; }
    [ ! -e "releases/$id" ] || { echo "이미 있는 버전입니다." >&2; exit 2; }
    new="releases/.incoming"
    rm -rf "$new"
    mkdir "$new"
    trap 'rm -rf "$root/releases/.incoming"' EXIT
    head -c "$LIMIT" | tar -xzf - --no-same-owner --no-same-permissions -C "$new"
    # 링크 같은 특수 파일이 섞이면 사이트 밖의 파일이 공개될 수 있어 거부한다.
    if [ -n "$(find "$new" ! -type f ! -type d -print -quit)" ]; then echo "일반 파일만 올릴 수 있습니다." >&2; exit 2; fi
    test -f "$new/index.html" && test -f "$new/404.html" && test -d "$new/_astro"
    chmod -R u=rwX,go=rX "$new"
    ls "$new/_astro" > "releases/.$id.assets"
    # 이전 화면을 열어 둔 방문자를 위해 직전 버전의 해시 파일도 함께 둔다.
    old="$(current)"
    if [ -n "$old" ] && [ -f "releases/.$old.assets" ]; then
      while read -r file; do
        [ -e "$new/_astro/$file" ] || cp "releases/$old/_astro/$file" "$new/_astro/$file"
      done < "releases/.$old.assets"
    fi
    mv "$new" "releases/$id"
    activate "$id"
    versions | head -n "-$KEEP" | while read -r stale; do
      [ "$stale" = "$id" ] || rm -rf "releases/$stale" "releases/.$stale.assets"
    done
    echo "$id"
    ;;
  rollback)
    now="$(current)"
    previous="$(versions | awk -v now="$now" '$0 < now' | tail -1)"
    [ -n "$previous" ] || { echo "되돌릴 이전 버전이 없습니다." >&2; exit 3; }
    activate "$previous"
    echo "$previous"
    ;;
  *)
    echo "deploy 또는 rollback만 쓸 수 있습니다." >&2
    exit 2
    ;;
esac
